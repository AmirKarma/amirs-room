import * as THREE from 'three';
import type RAPIER_NS from '@dimforge/rapier3d-compat';
import {
  CollisionLayer,
  makeCollisionGroups,
  type BodyInspection,
  type BodyKind,
  type ColliderDesc,
  type CollisionEvent,
  type DebugRayEntry,
  type PhysicsStats,
  type RaycastHit,
  type RevoluteJointDesc,
  type RigidBodyDesc,
  type ShapeCastHit,
  type SphericalJointDesc,
  type ColliderShapeDesc,
} from './types.ts';

type RapierModule = typeof RAPIER_NS;

let rapierPromise: Promise<{ RAPIER: RapierModule; initMs: number }> | null = null;

/** Lazy-load & initialize @dimforge/rapier3d-compat once (GitHub Pages safe, zero WASM bundler hacks). */
export function loadRapier(): Promise<{ RAPIER: RapierModule; initMs: number }> {
  if (!rapierPromise) {
    rapierPromise = (async () => {
      const t0 = performance.now();
      const mod = await import('@dimforge/rapier3d-compat');
      const RAPIER = (mod.default ?? mod) as RapierModule;
      await RAPIER.init();
      const initMs = +(performance.now() - t0).toFixed(2);
      return { RAPIER, initMs };
    })().catch((error: unknown) => {
      rapierPromise = null;
      throw error;
    });
  }
  return rapierPromise;
}

interface ManagedBody {
  id: string;
  label: string;
  kind: BodyKind;
  surfaceTag: string;
  body: RAPIER_NS.RigidBody;
  colliders: RAPIER_NS.Collider[];
  mesh?: THREE.Object3D;
  prevPos: THREE.Vector3;
  prevRot: THREE.Quaternion;
  currPos: THREE.Vector3;
  currRot: THREE.Quaternion;
  membershipMask: number;
  filterMask: number;
  isSensor: boolean;
}

export interface CharacterMoveResult {
  translation: [number, number, number];
  grounded: boolean;
  hitBodyIds: string[];
}

/**
 * Reusable Unity-inspired PhysicsWorld subsystem for Amir's Room.
 *
 * Responsibilities:
 * - Fixed-timestep simulation (1/60s) with accumulator & maxSubsteps spiral-of-death guard
 * - Smooth render interpolation for dynamic bodies (Rapier owns dynamic transforms)
 * - Clean collision groups, raycasting, shape casting, sensors & collision events
 * - Revolute & spherical joints, plus Rapier KinematicCharacterController
 * - Native debug render buffers + live performance metrics
 */
export class PhysicsWorld {
  private readonly RAPIER: RapierModule;
  private readonly world: RAPIER_NS.World;
  private readonly eventQueue: RAPIER_NS.EventQueue;
  private readonly bodies = new Map<string, ManagedBody>();
  private readonly colliderToBody = new Map<number, { bodyId: string; surfaceTag: string; isSensor: boolean }>();
  private readonly joints = new Map<string, RAPIER_NS.ImpulseJoint>();
  private readonly characterControllers = new Map<string, RAPIER_NS.KinematicCharacterController>();
  private readonly collisionListeners = new Set<(ev: CollisionEvent) => void>();

  private readonly fixedDt: number;
  private readonly maxSubsteps: number;
  private readonly wasmInitMs: number;
  private accumulator = 0;
  private paused = false;
  private disposed = false;

  private lastStepMs = 0;
  private stepMsSamples: number[] = [];
  private lastSubsteps = 0;
  private debugRays: DebugRayEntry[] = [];

  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpRot = new THREE.Quaternion();

  private constructor(
    RAPIER: RapierModule,
    initMs: number,
    gravity: [number, number, number],
    fixedDt: number,
    maxSubsteps: number
  ) {
    this.RAPIER = RAPIER;
    this.wasmInitMs = initMs;
    this.fixedDt = fixedDt;
    this.maxSubsteps = maxSubsteps;
    this.world = new RAPIER.World({ x: gravity[0], y: gravity[1], z: gravity[2] });
    this.world.timestep = fixedDt;
    this.eventQueue = new RAPIER.EventQueue(true);
  }

  static async create(options?: {
    gravity?: [number, number, number];
    fixedDt?: number;
    maxSubsteps?: number;
  }): Promise<PhysicsWorld> {
    if (options?.fixedDt !== undefined && (!Number.isFinite(options.fixedDt) || options.fixedDt <= 0)) {
      throw new RangeError('PhysicsWorld: fixedDt must be positive and finite');
    }
    if (options?.maxSubsteps !== undefined && (!Number.isInteger(options.maxSubsteps) || options.maxSubsteps < 1)) {
      throw new RangeError('PhysicsWorld: maxSubsteps must be a positive integer');
    }
    const { RAPIER, initMs } = await loadRapier();
    return new PhysicsWorld(
      RAPIER,
      initMs,
      options?.gravity ?? [0, -9.81, 0],
      options?.fixedDt ?? 1 / 60,
      options?.maxSubsteps ?? 4
    );
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.accumulator = 0;
      this.syncTransforms(1);
    }
  }

  isPaused(): boolean {
    return this.paused;
  }

  clearDebugRays() {
    this.debugRays.length = 0;
  }

  getDebugRays(): readonly DebugRayEntry[] {
    return this.debugRays;
  }

  onCollision(listener: (ev: CollisionEvent) => void): () => void {
    this.collisionListeners.add(listener);
    return () => this.collisionListeners.delete(listener);
  }

  createBody(desc: RigidBodyDesc): string {
    if (this.bodies.has(desc.id)) throw new Error(`PhysicsWorld: duplicate body "${desc.id}"`);
    const R = this.RAPIER;
    let rbDesc: RAPIER_NS.RigidBodyDesc;
    if (desc.kind === 'fixed') rbDesc = R.RigidBodyDesc.fixed();
    else if (desc.kind === 'dynamic') rbDesc = R.RigidBodyDesc.dynamic();
    else rbDesc = R.RigidBodyDesc.kinematicPositionBased();

    rbDesc.setTranslation(desc.position[0], desc.position[1], desc.position[2]);
    if (desc.rotation) {
      rbDesc.setRotation({
        x: desc.rotation[0],
        y: desc.rotation[1],
        z: desc.rotation[2],
        w: desc.rotation[3],
      });
    }
    if (desc.gravityScale !== undefined) rbDesc.setGravityScale(desc.gravityScale);
    if (desc.linearDamping !== undefined) rbDesc.setLinearDamping(desc.linearDamping);
    if (desc.angularDamping !== undefined) rbDesc.setAngularDamping(desc.angularDamping);
    if (desc.ccdEnabled) rbDesc.setCcdEnabled(true);
    if (desc.lockRotations) rbDesc.lockRotations();

    const body = this.world.createRigidBody(rbDesc);
    const pos = new THREE.Vector3(...desc.position);
    const rot = desc.rotation
      ? new THREE.Quaternion(desc.rotation[0], desc.rotation[1], desc.rotation[2], desc.rotation[3])
      : new THREE.Quaternion();

    if (desc.mesh) {
      desc.mesh.position.copy(pos);
      desc.mesh.quaternion.copy(rot);
    }

    this.bodies.set(desc.id, {
      id: desc.id,
      label: desc.label ?? desc.id,
      kind: desc.kind,
      surfaceTag: desc.surfaceTag ?? desc.id,
      body,
      colliders: [],
      mesh: desc.mesh,
      prevPos: pos.clone(),
      prevRot: rot.clone(),
      currPos: pos.clone(),
      currRot: rot.clone(),
      membershipMask: CollisionLayer.WORLD,
      filterMask: CollisionLayer.ALL,
      isSensor: false,
    });
    return desc.id;
  }

  private buildColliderDesc(shape: ColliderShapeDesc): RAPIER_NS.ColliderDesc {
    const R = this.RAPIER;
    switch (shape.kind) {
      case 'cuboid':
        return R.ColliderDesc.cuboid(shape.hx, shape.hy, shape.hz);
      case 'ball':
        return R.ColliderDesc.ball(shape.radius);
      case 'capsule':
        return R.ColliderDesc.capsule(shape.halfHeight, shape.radius);
      case 'cylinder':
        return R.ColliderDesc.cylinder(shape.halfHeight, shape.radius);
    }
  }

  addCollider(bodyId: string, desc: ColliderDesc): number {
    const managed = this.bodies.get(bodyId);
    if (!managed) throw new Error(`PhysicsWorld: unknown body "${bodyId}"`);

    const colDesc = this.buildColliderDesc(desc.shape);
    if (desc.offset) colDesc.setTranslation(desc.offset[0], desc.offset[1], desc.offset[2]);
    if (desc.friction !== undefined) colDesc.setFriction(desc.friction);
    if (desc.restitution !== undefined) colDesc.setRestitution(desc.restitution);
    if (desc.density !== undefined) colDesc.setDensity(desc.density);
    if (desc.isSensor) {
      colDesc.setSensor(true);
      colDesc.setActiveCollisionTypes(this.RAPIER.ActiveCollisionTypes.DEFAULT | this.RAPIER.ActiveCollisionTypes.KINEMATIC_FIXED);
    }

    const membership = desc.membership ?? (desc.isSensor ? CollisionLayer.SENSOR : CollisionLayer.WORLD);
    const filter = desc.filter ?? CollisionLayer.ALL;
    colDesc.setCollisionGroups(makeCollisionGroups(membership, filter));

    if (desc.activeEvents || desc.isSensor) {
      colDesc.setActiveEvents(this.RAPIER.ActiveEvents.COLLISION_EVENTS);
    }

    const collider = this.world.createCollider(colDesc, managed.body);
    managed.colliders.push(collider);
    const first = managed.colliders.length === 1;
    managed.membershipMask = first ? membership : managed.membershipMask | membership;
    managed.filterMask = first ? filter : managed.filterMask | filter;
    managed.isSensor = first ? Boolean(desc.isSensor) : managed.isSensor && Boolean(desc.isSensor);

    this.colliderToBody.set(collider.handle, {
      bodyId,
      surfaceTag: desc.surfaceTag ?? managed.surfaceTag,
      isSensor: Boolean(desc.isSensor),
    });
    return collider.handle;
  }

  createRevoluteJoint(desc: RevoluteJointDesc) {
    const a = this.bodies.get(desc.bodyA);
    const b = this.bodies.get(desc.bodyB);
    if (this.joints.has(desc.id)) throw new Error(`PhysicsWorld: duplicate joint "${desc.id}"`);
    if (!a || !b) throw new Error(`PhysicsWorld: missing body for revolute joint "${desc.id}"`);
    const jointData = this.RAPIER.JointData.revolute(
      { x: desc.anchorA[0], y: desc.anchorA[1], z: desc.anchorA[2] },
      { x: desc.anchorB[0], y: desc.anchorB[1], z: desc.anchorB[2] },
      { x: desc.axis[0], y: desc.axis[1], z: desc.axis[2] }
    );
    const joint = this.world.createImpulseJoint(jointData, a.body, b.body, true) as RAPIER_NS.RevoluteImpulseJoint;
    if (desc.limitsRad) joint.setLimits(...desc.limitsRad);
    joint.setContactsEnabled(false);
    this.joints.set(desc.id, joint);
  }

  createSphericalJoint(desc: SphericalJointDesc) {
    const a = this.bodies.get(desc.bodyA);
    const b = this.bodies.get(desc.bodyB);
    if (this.joints.has(desc.id)) throw new Error(`PhysicsWorld: duplicate joint "${desc.id}"`);
    if (!a || !b) throw new Error(`PhysicsWorld: missing body for spherical joint "${desc.id}"`);
    const jointData = this.RAPIER.JointData.spherical(
      { x: desc.anchorA[0], y: desc.anchorA[1], z: desc.anchorA[2] },
      { x: desc.anchorB[0], y: desc.anchorB[1], z: desc.anchorB[2] }
    );
    const joint = this.world.createImpulseJoint(jointData, a.body, b.body, true);
    this.joints.set(desc.id, joint);
  }

  createCharacterController(
    id: string,
    options?: {
      offset?: number;
      maxSlopeClimbRad?: number;
      minSlopeSlideRad?: number;
      autoStepHeight?: number;
      autoStepMinWidth?: number;
      snapToGroundDistance?: number;
    }
  ) {
    if (this.characterControllers.has(id)) throw new Error(`PhysicsWorld: duplicate character controller "${id}"`);
    const ctrl = this.world.createCharacterController(options?.offset ?? 0.015);
    ctrl.setMaxSlopeClimbAngle(options?.maxSlopeClimbRad ?? (45 * Math.PI) / 180);
    ctrl.setMinSlopeSlideAngle(options?.minSlopeSlideRad ?? (30 * Math.PI) / 180);
    if (options?.autoStepHeight !== undefined) {
      ctrl.enableAutostep(options.autoStepHeight, options.autoStepMinWidth ?? 0.12, true);
    }
    if (options?.snapToGroundDistance !== undefined) {
      ctrl.enableSnapToGround(options.snapToGroundDistance);
    }
    ctrl.setApplyImpulsesToDynamicBodies(true);
    this.characterControllers.set(id, ctrl);
  }

  moveCharacter(
    controllerId: string,
    bodyId: string,
    desiredDelta: [number, number, number],
    filterMask: number = CollisionLayer.WORLD | CollisionLayer.FURNITURE | CollisionLayer.INTERACTABLE | CollisionLayer.DYNAMIC_PROP
  ): CharacterMoveResult | null {
    const ctrl = this.characterControllers.get(controllerId);
    const managed = this.bodies.get(bodyId);
    if (!ctrl || managed?.kind !== 'kinematicPosition' || managed.colliders.length === 0) return null;

    const collider = managed.colliders[0];
    const groups = makeCollisionGroups(CollisionLayer.CHARACTER, filterMask);
    ctrl.computeColliderMovement(
      collider,
      { x: desiredDelta[0], y: desiredDelta[1], z: desiredDelta[2] },
      this.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      groups
    );

    const moved = ctrl.computedMovement();
    const t = managed.body.translation();
    const nextX = t.x + moved.x;
    const nextY = t.y + moved.y;
    const nextZ = t.z + moved.z;
    this.setKinematicTarget(bodyId, [nextX, nextY, nextZ]);

    const hitBodyIds: string[] = [];
    const count = ctrl.numComputedCollisions();
    for (let i = 0; i < count; i++) {
      const col = ctrl.computedCollision(i);
      const handle = col?.collider?.handle;
      if (handle !== undefined) {
        const meta = this.colliderToBody.get(handle);
        if (meta && !hitBodyIds.includes(meta.bodyId)) hitBodyIds.push(meta.bodyId);
      }
    }

    return {
      translation: [nextX, nextY, nextZ],
      grounded: ctrl.computedGrounded(),
      hitBodyIds,
    };
  }

  setKinematicTarget(bodyId: string, position: [number, number, number], rotation?: [number, number, number, number]) {
    const managed = this.bodies.get(bodyId);
    if (managed?.kind !== 'kinematicPosition') return;
    managed.body.setNextKinematicTranslation({ x: position[0], y: position[1], z: position[2] });
    if (rotation) managed.body.setNextKinematicRotation({ x: rotation[0], y: rotation[1], z: rotation[2], w: rotation[3] });
  }

  applyImpulse(bodyId: string, impulse: [number, number, number]) {
    const managed = this.bodies.get(bodyId);
    if (!managed) return;
    managed.body.applyImpulse({ x: impulse[0], y: impulse[1], z: impulse[2] }, true);
  }

  applyTorqueImpulse(bodyId: string, torque: [number, number, number]) {
    const managed = this.bodies.get(bodyId);
    if (!managed) return;
    managed.body.applyTorqueImpulse({ x: torque[0], y: torque[1], z: torque[2] }, true);
  }

  resetBody(bodyId: string, position: [number, number, number], rotation?: [number, number, number, number]) {
    const managed = this.bodies.get(bodyId);
    if (!managed) return;
    managed.body.setTranslation({ x: position[0], y: position[1], z: position[2] }, true);
    const q = rotation ?? [0, 0, 0, 1];
    managed.body.setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }, true);
    managed.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    managed.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    managed.prevPos.set(position[0], position[1], position[2]);
    managed.currPos.set(position[0], position[1], position[2]);
    managed.prevRot.set(q[0], q[1], q[2], q[3]);
    managed.currRot.set(q[0], q[1], q[2], q[3]);
    if (managed.kind === 'kinematicPosition') this.setKinematicTarget(bodyId, position, q);
    if (managed.mesh) {
      managed.mesh.position.copy(managed.currPos);
      managed.mesh.quaternion.copy(managed.currRot);
    }
  }

  raycast(
    origin: [number, number, number],
    dir: [number, number, number],
    maxToi: number,
    options?: { filterMask?: number; queryMembership?: number; excludeBodyId?: string; recordDebug?: boolean; debugColor?: number }
  ): RaycastHit | null {
    const ray = new this.RAPIER.Ray(
      { x: origin[0], y: origin[1], z: origin[2] },
      { x: dir[0], y: dir[1], z: dir[2] }
    );
    const groups = options?.filterMask !== undefined
      ? makeCollisionGroups(options.queryMembership ?? CollisionLayer.ALL, options.filterMask)
      : undefined;
    const excludeBody = options?.excludeBodyId ? this.bodies.get(options.excludeBodyId)?.body : undefined;

    const hit = this.world.castRayAndGetNormal(
      ray,
      maxToi,
      true,
      this.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      groups,
      undefined,
      excludeBody
    );

    if (hit) {
      const meta = this.colliderToBody.get(hit.collider.handle);
      const pt = ray.pointAt(hit.timeOfImpact);
      const result: RaycastHit = {
        bodyId: meta?.bodyId ?? 'unknown',
        surfaceTag: meta?.surfaceTag ?? 'unknown',
        toi: hit.timeOfImpact,
        point: [pt.x, pt.y, pt.z],
        normal: [hit.normal.x, hit.normal.y, hit.normal.z],
      };
      if (options?.recordDebug) {
        this.debugRays.push({
          origin,
          end: result.point,
          hit: true,
          color: options.debugColor ?? 0x52c48c,
        });
      }
      return result;
    }

    if (options?.recordDebug) {
      this.debugRays.push({
        origin,
        end: [origin[0] + dir[0] * maxToi, origin[1] + dir[1] * maxToi, origin[2] + dir[2] * maxToi],
        hit: false,
        color: options.debugColor ?? 0xd68060,
      });
    }
    return null;
  }

  shapeCast(
    position: [number, number, number],
    velocity: [number, number, number],
    geometry: ColliderShapeDesc,
    maxToi: number,
    options?: { filterMask?: number; queryMembership?: number; excludeBodyId?: string }
  ): ShapeCastHit | null {
    const shape = this.buildColliderDesc(geometry).shape;
    const groups = options?.filterMask !== undefined
      ? makeCollisionGroups(options.queryMembership ?? CollisionLayer.ALL, options.filterMask)
      : undefined;
    const excludeBody = options?.excludeBodyId ? this.bodies.get(options.excludeBodyId)?.body : undefined;

    const hit = this.world.castShape(
      { x: position[0], y: position[1], z: position[2] },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: velocity[0], y: velocity[1], z: velocity[2] },
      shape,
      0,
      maxToi,
      true,
      this.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      groups,
      undefined,
      excludeBody
    );
    if (!hit) return null;
    const meta = this.colliderToBody.get(hit.collider.handle);
    return {
      bodyId: meta?.bodyId ?? 'unknown',
      surfaceTag: meta?.surfaceTag ?? 'unknown',
      toi: hit.time_of_impact,
      witness: [hit.witness1.x, hit.witness1.y, hit.witness1.z],
      normal: [hit.normal1.x, hit.normal1.y, hit.normal1.z],
    };
  }

  private runSingleSubstep() {
    // Snapshot previous transforms before stepping for smooth render interpolation
    for (const m of this.bodies.values()) {
      if (m.kind === 'fixed') continue;
      m.prevPos.copy(m.currPos);
      m.prevRot.copy(m.currRot);
    }

    this.world.step(this.eventQueue);

    // Read new simulation transforms
    for (const m of this.bodies.values()) {
      if (m.kind === 'fixed') continue;
      const t = m.body.translation();
      const r = m.body.rotation();
      m.currPos.set(t.x, t.y, t.z);
      m.currRot.set(r.x, r.y, r.z, r.w);
    }

    // Drain sensor & contact collision events
    if (this.collisionListeners.size > 0) {
      const now = performance.now();
      this.eventQueue.drainCollisionEvents((h1, h2, started) => {
        const a = this.colliderToBody.get(h1);
        const b = this.colliderToBody.get(h2);
        if (!a || !b) return;
        const ev: CollisionEvent = {
          type: started ? 'started' : 'stopped',
          isSensor: a.isSensor || b.isSensor,
          bodyA: a.bodyId,
          bodyB: b.bodyId,
          surfaceA: a.surfaceTag,
          surfaceB: b.surfaceTag,
          timestampMs: now,
        };
        for (const fn of this.collisionListeners) fn(ev);
      });
    } else {
      this.eventQueue.drainCollisionEvents(() => {});
    }
  }

  /** Advance fixed-timestep simulation and sync interpolated transforms to Three.js meshes. */
  step(frameDt: number, beforeStep?: (fixedDt: number) => void) {
    if (this.disposed) return;
    if (this.paused) {
      this.lastSubsteps = 0;
      this.lastStepMs = 0;
      return;
    }

    const clampedDt = Number.isFinite(frameDt) ? Math.min(Math.max(frameDt, 0), 0.1) : 0;
    this.accumulator += clampedDt;

    const t0 = performance.now();
    let substeps = 0;
    while (this.accumulator >= this.fixedDt && substeps < this.maxSubsteps) {
      beforeStep?.(this.fixedDt);
      this.runSingleSubstep();
      this.accumulator -= this.fixedDt;
      substeps++;
    }
    if (substeps === this.maxSubsteps && this.accumulator >= this.fixedDt) {
      this.accumulator %= this.fixedDt;
    }

    const elapsed = performance.now() - t0;
    this.lastStepMs = elapsed;
    this.lastSubsteps = substeps;
    if (substeps > 0) {
      this.stepMsSamples.push(elapsed / substeps);
      if (this.stepMsSamples.length > 60) this.stepMsSamples.shift();
    }

    const alpha = this.accumulator / this.fixedDt;
    this.syncTransforms(alpha);
  }

  /** Advance exactly one fixed timestep (1/60s) while paused for debugging! */
  stepOnce(beforeStep?: (fixedDt: number) => void) {
    if (this.disposed || !this.paused) return;
    const t0 = performance.now();
    beforeStep?.(this.fixedDt);
    this.runSingleSubstep();
    this.lastStepMs = performance.now() - t0;
    this.lastSubsteps = 1;
    this.syncTransforms(1);
  }

  private syncTransforms(alpha: number) {
    const a = THREE.MathUtils.clamp(alpha, 0, 1);
    for (const m of this.bodies.values()) {
      if (m.kind === 'fixed' || !m.mesh) continue;
      this.tmpPos.lerpVectors(m.prevPos, m.currPos, a);
      this.tmpRot.slerpQuaternions(m.prevRot, m.currRot, a);
      m.mesh.position.copy(this.tmpPos);
      m.mesh.quaternion.copy(this.tmpRot);
    }
  }

  getBodyPosition(bodyId: string): [number, number, number] | null {
    const m = this.bodies.get(bodyId);
    if (!m) return null;
    const t = m.body.translation();
    return [t.x, t.y, t.z];
  }

  getDebugBuffers(): { vertices: Float32Array; colors: Float32Array } {
    return this.world.debugRender();
  }

  inspectBodies(): BodyInspection[] {
    const out: BodyInspection[] = [];
    for (const m of this.bodies.values()) {
      const t = m.body.translation();
      const lv = m.body.linvel();
      const av = m.body.angvel();
      const q = m.body.rotation();
      out.push({
        id: m.id,
        label: m.label,
        kind: m.kind,
        surfaceTag: m.surfaceTag,
        position: [+t.x.toFixed(3), +t.y.toFixed(3), +t.z.toFixed(3)],
        linearVelocity: [+lv.x.toFixed(2), +lv.y.toFixed(2), +lv.z.toFixed(2)],
        angularVelocity: [+av.x.toFixed(2), +av.y.toFixed(2), +av.z.toFixed(2)],
        rotation: [q.x, q.y, q.z, q.w],
        mass: +m.body.mass().toFixed(4),
        sleeping: m.body.isSleeping(),
        ccdEnabled: m.body.isCcdEnabled(),
        membershipMask: m.membershipMask,
        filterMask: m.filterMask,
        isSensor: m.isSensor,
      });
    }
    return out;
  }

  getStats(): PhysicsStats {
    let activeDynamicCount = 0;
    for (const m of this.bodies.values()) {
      if (m.kind === 'dynamic' && !m.body.isSleeping()) activeDynamicCount++;
    }
    const avgStepMs =
      this.stepMsSamples.length > 0
        ? this.stepMsSamples.reduce((s, v) => s + v, 0) / this.stepMsSamples.length
        : 0;
    return {
      wasmInitMs: this.wasmInitMs,
      fixedDt: this.fixedDt,
      lastStepMs: +this.lastStepMs.toFixed(3),
      avgStepMs: +avgStepMs.toFixed(3),
      lastSubsteps: this.lastSubsteps,
      bodyCount: this.bodies.size,
      colliderCount: this.colliderToBody.size,
      activeDynamicCount,
      paused: this.paused,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const ctrl of this.characterControllers.values()) {
      this.world.removeCharacterController(ctrl);
    }
    this.characterControllers.clear();
    this.joints.clear();
    this.bodies.clear();
    this.colliderToBody.clear();
    this.collisionListeners.clear();
    this.eventQueue.free();
    this.world.free();
  }
}
