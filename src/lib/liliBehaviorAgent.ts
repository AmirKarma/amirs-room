import * as THREE from 'three';
import type { LiliAction } from '../components/illustrations/LiliCat';
import type { LiliSpot } from '../components/illustrations/SanctuaryView';
import { SETTLE_SLEEP_DURATION, WAKE_STRETCH_DURATION, type LiliAnimationStateMachine } from './liliAnimationStateMachine';
import type { ZuckerwatteHeight } from './zuckerwatteSurfaces';
import { JUMP_FRONT_CONTACT, JUMP_RELEASE, jumpFlightTime } from './zuckerwatteJump';
import { SLEEP_POSTURES, type SleepPosture } from './zuckerwatteSleep';
import { LiliSocialBehavior, type LiliSocialContext, type LiliTemperament } from './liliSocialBehavior';
import {
  findNavPath,
  getFloorSurfaceY,
  getNavNode,
  getAllNavEdges,
  LILI_NAV_NODES,
  roomToWorldX,
  roomToWorldZ,
  sampleJumpArc,
  type LiliSurfaceType,
  type NavNode,
  type NavPathStep,
} from './liliNavGraph';

export type LiliActivity =
  | 'sleeping'
  | 'lying'
  | 'sitting_observing'
  | 'standing_observing'
  | 'grooming'
  | 'investigating'
  | 'scratching'
  | 'stretching'
  | 'yawning'
  | 'window_watching'
  | 'exploring'
  | 'moving_to_rest';

export interface LiliBehaviorSnapshot {
  activity: LiliActivity;
  animState: string;
  temperament: LiliTemperament;
  purrLevel: number;
  energy: number;
  curiosity: number;
  restlessness: number;
  comfort: number;
  currentNodeId: string;
  targetNodeId: string;
  surface: LiliSurfaceType;
  stepKind: 'idle' | 'turn' | 'walk' | 'jump';
  remainingSteps: number;
  statusLine: string;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Shortest signed angular difference in [-PI, PI] */
function angleDiff(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Compute world Three.js yaw for +X forward facing direction (dx, dz) */
function dirToYaw(dx: number, dz: number): number {
  // Local +X rotated by rotY points along (cos(rotY), 0, -sin(rotY))
  return Math.atan2(-dz, dx);
}

const SURFACE_COMFORT: Record<LiliSurfaceType, number> = {
  bed: 1.0,
  chair: 0.92,
  stool: 0.78,
  window: 0.72,
  floor: 0.45,
};

/**
 * Autonomous behavior, needs & room navigation agent for Lili 3D.
 * Completely independent of camera position, UI overlays, or viewport visibility.
 */
export class LiliBehaviorAgent {
  // Internal feline needs (0..1)
  public energy = 0.62;
  public curiosity = 0.44;
  public restlessness = 0.24;
  public comfort = 0.92;

  // Current logical activity & timer
  public activity: LiliActivity = 'lying';
  public readonly social = new LiliSocialBehavior();
  private _applyArrivalPose = false;
  private _activityTimer = 14;
  private _preferredRestNodeId = 'bed_foot';
  private _postArrivalActivity: LiliActivity | null = null;

  // Spatial navigation state (world Three.js coordinates + room coords)
  public currentNodeId = 'bed_foot';
  public targetNodeId = 'bed_foot';
  public readonly worldPos = new THREE.Vector3();
  public yaw = -2.35;

  private _roomX = 4.78;
  private _roomY = 0.65;
  private _roomZ = 1.92;

  private _path: NavPathStep[] = [];
  private _stepIndex = 0;
  private _stepPhase: 'idle' | 'turn' | 'walk' | 'jump' = 'idle';
  private _stepProgress = 0;
  private _jumpDuration = 1.1;
  private _jumpStart: NavNode | undefined;
  private _jumpEnd: NavNode | undefined;
  private readonly supportHeight?: ZuckerwatteHeight;
  private _groundSpeed = 0;
  private _riseTime = 0;
  private _groomCooldown = 0;
  private _sleepShiftAt = 0;

  // Per-node cooldowns (seconds) to avoid repetitive back-and-forth pacing
  private readonly _nodeCooldowns = new Map<string, number>();
  private _rngState = Math.floor(Math.random() * 0x100000000);

  // Ground speed also advances the animation cycle.
  private readonly _walkSpeed = 0.28; // m/s calm housecat stroll
  private readonly _turnSpeed = 4.6;  // rad/s natural turning speed

  // Reusable scratch vector (zero GC pressure!)
  private readonly _tmpJumpPos = new THREE.Vector3();
  private _lastInteractionAction: LiliAction = 'idle';

  constructor(initialNodeId = 'bed_foot', supportHeight?: ZuckerwatteHeight) {
    this.supportHeight = supportHeight;
    const start = getNavNode(initialNodeId) ?? LILI_NAV_NODES[0];
    this.currentNodeId = start.id;
    this.targetNodeId = start.id;
    this._preferredRestNodeId = start.id;
    this._roomX = start.x;
    this._roomY = this.heightAt(start.surface, start.x, start.z, start.y);
    this._roomZ = start.z;
    this.yaw = start.restYaw ?? -2.35;
    this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));
    this._activityTimer = 12 + this.rand() * 10;
  }

  private heightAt(surface: LiliSurfaceType, x: number, z: number, fallback: number): number {
    return this.supportHeight?.(surface, roomToWorldX(x), roomToWorldZ(z)) ?? fallback;
  }

  public getContactHeight(x: number, z: number): number | undefined {
    const surface = this._stepPhase === 'jump' && this._stepProgress >= JUMP_FRONT_CONTACT
      ? this._jumpEnd?.surface ?? this.currentSurface : this.currentSurface;
    return this.supportHeight?.(surface, x, z);
  }

  public getSocialContext(anim: LiliAnimationStateMachine): LiliSocialContext {
    return {
      stationary: this._stepPhase === 'idle',
      walking: this._stepPhase === 'walk',
      sleeping: this.activity === 'sleeping' || anim.state === 'sleep',
      comfortable: this.comfort > .58 || this.activity === 'lying',
      playful: this.curiosity > .63 && this.energy > .68,
      occupied: this.activity === 'window_watching' || this.activity === 'grooming' || this.activity === 'scratching'
        || anim.state === 'yawn' || anim.state === 'wake_stretch',
    };
  }

  /** Fast deterministic-friendly PRNG with organic variance */
  private rand(): number {
    this._rngState = (this._rngState * 1664525 + 1013904223) >>> 0;
    return this._rngState / 4294967296;
  }

  public get activePath(): NavPathStep[] {
    return this._path;
  }

  public get currentStepIndex(): number {
    return this._stepIndex;
  }

  public get routeYaw(): number | undefined {
    const step = this._path[this._stepIndex];
    if (!step || this._stepPhase === 'idle') {
      return this.activity === 'window_watching' ? angleDiff(this.yaw, Math.PI / 2) : undefined;
    }
    const ahead = this._path[this._stepIndex + 1];
    const dx = step.to.x - this._roomX;
    const dz = step.to.z - this._roomZ;
    // Look into the next bend before the paws arrive at the corner.
    if (ahead?.kind === 'walk' && this._stepPhase === 'walk') {
      const lead = .50 * (1 - clamp01(Math.hypot(dx, dz) / .32));
      return angleDiff(this.yaw, dirToYaw(dx + (ahead.to.x - step.to.x) * lead,
        dz + (ahead.to.z - step.to.z) * lead));
    }
    return angleDiff(this.yaw, dirToYaw(dx, dz));
  }

  public get wakeProgress(): number {
    return this.activity === 'sleeping' ? clamp01(1 - this._activityTimer / 1.65) : 0;
  }

  public get currentSurface(): LiliSurfaceType {
    return getNavNode(this.currentNodeId)?.surface ?? 'floor';
  }

  /** Command Lili to autonomously walk & jump to a specific room node (used by UI buttons or dev testing) */
  public commandGoToNode(nodeId: string, arrivalActivity?: LiliActivity): boolean {
    const goal = getNavNode(nodeId);
    if (!goal) return false;

    // Finish the active segment before replanning so all paths start at a real waypoint.
    const activeStep = this._stepPhase === 'walk' || this._stepPhase === 'jump'
      ? this._path[this._stepIndex] : undefined;
    const startId = activeStep?.to.id ?? this.currentNodeId;

    if (startId === nodeId && this._stepPhase === 'idle') {
      this._postArrivalActivity = null;
      this.enterArrivalActivity(goal, arrivalActivity);
      this._applyArrivalPose = true;
      return true;
    }

    const planned = findNavPath(startId, nodeId);
    if (!planned || (!activeStep && planned.length === 0)) return false;

    if (activeStep) {
      this._path = [activeStep, ...planned];
      this._stepIndex = 0;
    } else {
      this._path = planned;
      this._stepIndex = 0;
      this._stepPhase = 'turn';
      this._stepProgress = 0;
      this._riseTime = 0;
    }

    this.targetNodeId = nodeId;
    this._postArrivalActivity = arrivalActivity ?? null;
    this.activity =
      goal.surface === 'window' || arrivalActivity === 'exploring'
        ? 'exploring'
        : 'moving_to_rest';
    return true;
  }

  /** Maps legacy spot selector ('bed' | 'armchair' | 'window') to real autonomous navigation */
  public commandGoToLegacySpot(spot: LiliSpot): boolean {
    if (spot === 'bed') return this.commandGoToNode('bed_foot', 'lying');
    if (spot === 'armchair') return this.commandGoToNode('chair_seat', 'lying');
    return this.commandGoToNode('window_sill', 'window_watching');
  }

  /** Returns closest legacy spot category for camera framing compatibility */
  public getNearestLegacySpot(): LiliSpot {
    const surf = this.currentSurface;
    if (surf === 'bed') return 'bed';
    if (surf === 'window') return 'window';
    return 'armchair';
  }

  public getStatusLine(): string {
    const node = getNavNode(this.currentNodeId);
    switch (this.activity) {
      case 'sleeping':
        return `Curled up fast asleep on the ${node?.label.toLowerCase() ?? 'bed'}.`;
      case 'lying':
        return `Resting peacefully on the ${node?.label.toLowerCase() ?? 'bed'}.`;
      case 'standing_observing':
        return 'Standing quietly and listening.';
      case 'sitting_observing':
        return 'Sitting quietly and watching the room.';
      case 'grooming':
        return 'Carefully grooming her paws and cheeks.';
      case 'scratching':
        return 'Scratching behind an ear.';
      case 'investigating':
        return 'Following a scent nearby.';
      case 'stretching':
        return 'Waking up with a long, cozy stretch.';
      case 'yawning':
        return 'Letting out a sleepy afternoon yawn.';
      case 'window_watching':
        return 'Watching Frankfurt rooftops from the sunlit windowsill.';
      case 'exploring':
        return 'Strolling curiously around the room.';
      case 'moving_to_rest':
        return 'Heading over to a cozy spot to rest.';
    }
  }

  public getDebugSnapshot(anim: LiliAnimationStateMachine): LiliBehaviorSnapshot {
    return {
      activity: this.activity,
      animState: anim.state,
      temperament: this.social.temperament,
      purrLevel: this.social.purrLevel,
      energy: Number(this.energy.toFixed(2)),
      curiosity: Number(this.curiosity.toFixed(2)),
      restlessness: Number(this.restlessness.toFixed(2)),
      comfort: Number(this.comfort.toFixed(2)),
      currentNodeId: this.currentNodeId,
      targetNodeId: this.targetNodeId,
      surface: this.currentSurface,
      stepKind: this._stepPhase,
      remainingSteps: Math.max(0, this._path.length - this._stepIndex),
      statusLine: this.getStatusLine(),
    };
  }

  /**
   * Advances Lili's autonomous needs, navigation, jumping, and animation commands.
   * Always runs cleanly regardless of camera viewport or UI overlay state.
   */
  public update(
    dt: number,
    anim: LiliAnimationStateMachine,
    interactionAction: LiliAction,
    reduced: boolean,
    socialEnabled = true
  ): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    if (safeDt <= 0) return;

    // 1. Decay per-node visit cooldowns
    for (const [id, cd] of this._nodeCooldowns) {
      if (cd <= safeDt) this._nodeCooldowns.delete(id);
      else this._nodeCooldowns.set(id, cd - safeDt);
    }

    // 2. Update internal feline needs continuously
    this._groomCooldown = Math.max(0, this._groomCooldown - safeDt);
    this.updateNeeds(safeDt);

    if (this._applyArrivalPose) {
      this._applyArrivalPose = false;
      this.applyActivityAnimation(this.activity, anim);
    }

    const context = this.getSocialContext(anim);
    this.social.update(safeDt, context, socialEnabled && interactionAction === 'idle', reduced);
    anim.setSocialReaction(this.social.reaction);

    // 3. Respect existing visitor interactions (Pet / Feed / Play) without resetting location!
    if (interactionAction !== 'idle') {
      if (this._stepPhase !== 'jump') {
        // Pause walking if visitor interacts with Lili (never cancel mid-air jump!)
        if (this._stepPhase === 'walk' || this._stepPhase === 'turn') {
          this._groundSpeed = 0;
          anim.setWalkSpeed(0);
        }
        this._lastInteractionAction = interactionAction;
        return;
      }
    } else if (this._lastInteractionAction !== 'idle') {
      this._lastInteractionAction = 'idle';
      this._activityTimer = Math.max(this._activityTimer, 6);
    }

    // Finish an airborne step before settling when the motion preference changes.
    if (reduced && this._stepPhase !== 'jump') {
      if (anim.state === 'jump') anim.setState('lie');
      return;
    }

    // 4. Advance active movement/jump path if navigating
    if (this._stepPhase !== 'idle' && this._stepIndex < this._path.length) {
      this.updateNavigationStep(safeDt, anim);
      return;
    }

    // 5. Stationary activity execution & smooth alignment toward natural resting yaw
    const curNode = getNavNode(this.currentNodeId);
    if (curNode?.restYaw !== undefined && this.activity !== 'exploring') {
      const diff = angleDiff(this.yaw, curNode.restYaw);
      // Let the landing or seated weight transfer finish before reorienting toward the room.
      const settle = clamp01((anim.stateTime - .30) / .75);
      this.yaw += diff * -Math.expm1(-1.32 * safeDt * settle);
    }

    if (this.social.takeRetreat()) {
      // Only dispatch at a settled node. Navigation owns all subsequent steps, including jumps.
      const here = this.currentNodeId;
      const edges = getAllNavEdges().filter(edge => edge.from === here || edge.to === here);
      const next = edges.find(edge => edge.kind === 'walk') ?? edges[0];
      if (next && this.commandGoToNode(next.from === here ? next.to : next.from)) return;
    }
    if (this.social.restingWithVisitor) return;
    this._activityTimer -= safeDt;
    if (this.activity === 'sleeping' && anim.state === 'sleep' && this._sleepShiftAt > 0 && this._activityTimer <= this._sleepShiftAt) {
      this._sleepShiftAt = 0;
      anim.setSleepPosture(this.pickSleepPosture(anim.sleepPosture));
    }
    if (this._activityTimer <= 0) {
      this.chooseNextBehavior(anim);
    }
  }

  private updateNeeds(dt: number): void {
    const surfaceComfort = SURFACE_COMFORT[this.currentSurface];
    const isMoving = this._stepPhase === 'walk' || this._stepPhase === 'jump';

    if (this.activity === 'sleeping') {
      this.energy = clamp01(this.energy + dt * 0.018);
      this.curiosity = clamp01(this.curiosity + dt * 0.006);
      this.restlessness = clamp01(this.restlessness + dt * 0.004);
      this.comfort = clamp01(this.comfort + (surfaceComfort - this.comfort) * dt * 0.25);
    } else if (this.activity === 'lying' || this.activity === 'grooming') {
      this.energy = clamp01(this.energy + dt * 0.009);
      this.curiosity = clamp01(this.curiosity + dt * 0.008);
      this.restlessness = clamp01(this.restlessness + dt * 0.007);
      this.comfort = clamp01(this.comfort + (surfaceComfort - this.comfort) * dt * 0.2);
    } else if (this.activity === 'window_watching') {
      this.energy = clamp01(this.energy + dt * 0.004);
      this.curiosity = clamp01(this.curiosity - dt * 0.018);
      this.restlessness = clamp01(this.restlessness + dt * 0.008);
      this.comfort = clamp01(this.comfort + (surfaceComfort - this.comfort) * dt * 0.15);
    } else if (isMoving) {
      this.energy = clamp01(this.energy - dt * (this._stepPhase === 'jump' ? 0.032 : 0.015));
      this.curiosity = clamp01(this.curiosity - dt * 0.012);
      this.restlessness = clamp01(this.restlessness - dt * 0.035);
      this.comfort = clamp01(this.comfort - dt * 0.005);
    } else {
      // sitting_observing, stretching, yawning
      this.energy = clamp01(this.energy + dt * 0.002);
      this.curiosity = clamp01(this.curiosity + dt * 0.004);
      this.restlessness = clamp01(this.restlessness + dt * 0.009);
    }
  }

  private updateNavigationStep(dt: number, anim: LiliAnimationStateMachine): void {
    const step = this._path[this._stepIndex];
    if (!step) {
      this._stepPhase = 'idle';
      return;
    }

    const dx = step.to.x - this._roomX;
    const dz = step.to.z - this._roomZ;
    const desiredYaw = dirToYaw(dx, dz);

    // Phase A: Smooth natural turn toward destination before jumping or walking far off-angle
    if (this._stepPhase === 'turn') {
      const diff = angleDiff(this.yaw, desiredYaw);
      if (anim.state === 'sleep' || anim.state === 'settle_sleep' || anim.state === 'wake_stretch') {
        anim.setState('wake_stretch', { blendDuration: .55, returnState: 'stand' });
        const release = clamp01((anim.stateTime - 2.15) / 1.0);
        const needsMoreTurning = Math.abs(diff) >= .055 && anim.stateTime < WAKE_STRETCH_DURATION - .04;
        if (anim.stateTime < 3.12 || needsMoreTurning) {
          this.yaw += this._turnSpeed * .75 * release * Math.tanh(diff * 1.65) * dt;
          return;
        }
      }
      if (anim.state === 'lie' || anim.state === 'sit') this._riseTime = .22;
      anim.setState('stand', { blendDuration: 0.44 });
      if (this._riseTime > 0) {
        this._riseTime -= dt;
        return;
      }
      if (Math.abs(diff) < 0.035) {
        this.yaw = desiredYaw;
        this._stepProgress = 0;
        if (step.kind === 'jump') {
          const dist = Math.hypot(step.to.x - step.from.x, step.to.z - step.from.z);
          this._jumpStart = { ...step.from, y: this._roomY };
          this._jumpEnd = { ...step.to, y: this.heightAt(step.to.surface, step.to.x, step.to.z, step.to.y) };
          this._jumpDuration = jumpFlightTime(this._jumpStart.y, this._jumpEnd.y, dist, step.arcClearance)
            / (JUMP_FRONT_CONTACT - JUMP_RELEASE);
          this._stepPhase = 'jump';
          anim.setState('jump', { blendDuration: 0.16 });
          anim.setJumpPhase(0, 0);
        } else {
          this._stepPhase = 'walk';
          anim.setWalkSpeed(0);
          anim.setState('walk', { blendDuration: 0.36 });
        }
      } else {
        this.yaw += this._turnSpeed * Math.tanh(diff * 1.65) * dt;
      }
      return;
    }

    // Phase B: Ground travel and the four-beat gait use the same distance per frame.
    if (this._stepPhase === 'walk') {
      const dist = Math.hypot(dx, dz);
      if (dist < 1e-5) {
        this.completeCurrentStep(step, anim);
        return;
      }

      const diff = angleDiff(this.yaw, desiredYaw);
      this.yaw += this._turnSpeed * Math.tanh(diff * 1.65) * dt;
      const alignFactor = Math.max(0.35, Math.cos(Math.min(Math.PI / 2, Math.abs(diff))));

      const next = this._path[this._stepIndex + 1];
      const corner = next?.kind === 'walk'
        ? Math.abs(angleDiff(desiredYaw, dirToYaw(next.to.x - step.to.x, next.to.z - step.to.z)))
        : Math.PI;
      // Keep momentum on straight paths and brake in advance of a sharp turn, jump, or stop.
      const exitSpeed = corner > 1.05 ? 0 : this._walkSpeed * Math.cos(corner);
      const acceleration = 0.9;
      const brakingSpeed = Math.sqrt(exitSpeed ** 2 + 2 * acceleration * dist);
      const targetSpeed = Math.min(this._walkSpeed * alignFactor, brakingSpeed);
      const speedChange = Math.max(-acceleration * dt, Math.min(acceleration * dt, targetSpeed - this._groundSpeed));
      const moveDist = Math.min(dist, (this._groundSpeed + speedChange * 0.5) * dt);
      this._groundSpeed += speedChange;
      anim.setWalkSpeed(moveDist / dt);
      anim.setState('walk', { blendDuration: 0.36 });

      this._roomX += dx / dist * moveDist;
      this._roomZ += dz / dist * moveDist;

      // Exact surface contact: smooth rug contour on floor, exact height lerp on elevated surfaces (e.g. bed)
      if (step.from.surface === 'floor' && step.to.surface === 'floor') {
        this._roomY = this.heightAt('floor', this._roomX, this._roomZ, getFloorSurfaceY(this._roomX, this._roomZ));
      } else {
        const total = Math.max(0.01, Math.hypot(step.to.x - step.from.x, step.to.z - step.from.z));
        const frac = clamp01(1 - (dist - moveDist) / total);
        const fallback = step.from.y + (step.to.y - step.from.y) * frac;
        this._roomY = this.heightAt(step.to.surface, this._roomX, this._roomZ, fallback);
      }

      this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));
      if (moveDist === dist) this.completeCurrentStep(step, anim);
      return;
    }

    // Phase C: Multi-phase parabolic feline jump (crouch -> takeoff -> flight -> front-paw touchdown -> recovery)
    if (this._stepPhase === 'jump') {
      const from = this._jumpStart ?? step.from;
      const to = this._jumpEnd ?? step.to;
      this._stepProgress += dt / this._jumpDuration;
      const u = Math.min(1, this._stepProgress);

      // Keep facing straight toward landing target
      const travelYaw = dirToYaw(step.to.x - step.from.x, step.to.z - step.from.z);
      const align = THREE.MathUtils.smoothstep(u, .44, JUMP_FRONT_CONTACT - .01);
      const heading = step.to.landingYaw === undefined ? travelYaw
        : travelYaw + angleDiff(travelYaw, step.to.landingYaw) * align;
      const diff = angleDiff(this.yaw, heading);
      const turnSpeed = step.to.landingYaw === undefined ? this._turnSpeed : 8.6;
      this.yaw += Math.max(-turnSpeed * dt, Math.min(turnSpeed * dt, diff));

      const takeoffU = JUMP_RELEASE;
      const landU = JUMP_FRONT_CONTACT;

      if (u < takeoffU) {
        // Coiled crouch & aim at takeoff point
        this._roomX = step.from.x;
        this._roomY = from.y;
        this._roomZ = step.from.z;
        this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));
        const aimPitch = Math.atan2(
          to.y - from.y + step.arcClearance * 0.5,
          Math.max(0.3, Math.hypot(step.to.x - step.from.x, step.to.z - step.from.z))
        );
        anim.setJumpPhase(u, aimPitch);
      } else if (u < landU) {
        // Natural airborne parabolic trajectory clearing furniture edges!
        const flight = (u - takeoffU) / (landU - takeoffU);
        // Ease the takeoff and landing along the existing clearance arc.
        const airU = flight * 0.4 + flight * flight * (3 - 2 * flight) * 0.6;
        const pitch = sampleJumpArc(from, to, step.arcClearance, airU, this._tmpJumpPos);
        this.worldPos.copy(this._tmpJumpPos);
        this._roomX = step.from.x + (step.to.x - step.from.x) * airU;
        this._roomY = this._tmpJumpPos.y;
        this._roomZ = step.from.z + (step.to.z - step.from.z) * airU;
        anim.setJumpPhase(u, pitch);
      } else {
        // Front-paw landing & hind-leg recovery firmly on target surface!
        this._roomX = step.to.x;
        this._roomY = to.y;
        this._roomZ = step.to.z;
        this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));
        anim.setJumpPhase(u, 0);
      }

      if (u >= 1) {
        this.completeCurrentStep(step, anim);
      }
    }
  }

  private completeCurrentStep(step: NavPathStep, anim: LiliAnimationStateMachine): void {
    this.currentNodeId = step.to.id;
    this._roomX = step.to.x;
    this._roomY = this.heightAt(step.to.surface, step.to.x, step.to.z, step.to.y);
    this._roomZ = step.to.z;
    this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));

    this._stepIndex += 1;
    this._stepProgress = 0;

    if (this._stepIndex < this._path.length) {
      const next = this._path[this._stepIndex];
      if (next.kind === 'jump') {
        this._stepPhase = 'turn';
        this._groundSpeed = 0;
      } else {
        const dx = next.to.x - this._roomX;
        const dz = next.to.z - this._roomZ;
        const ang = Math.abs(angleDiff(this.yaw, dirToYaw(dx, dz)));
        this._stepPhase = ang > 1.05 ? 'turn' : 'walk';
        if (this._stepPhase === 'turn') this._groundSpeed = 0;
      }
      return;
    }

    // Reached final destination.
    this._groundSpeed = 0;
    this._path = [];
    this._stepIndex = 0;
    this._stepPhase = 'idle';
    this._nodeCooldowns.set(step.to.id, 38 + this.rand() * 24);
    const desired = this._postArrivalActivity;
    this._postArrivalActivity = null;
    this.enterArrivalActivity(step.to, desired ?? undefined, anim);
  }

  private enterArrivalActivity(
    node: NavNode,
    override?: LiliActivity,
    anim?: LiliAnimationStateMachine
  ): void {
    const chosen: LiliActivity =
      override ??
      (node.surface === 'window'
        ? 'window_watching'
        : node.surface === 'bed' || node.surface === 'chair' || node.surface === 'stool'
          ? this.energy < 0.48
            ? 'sleeping'
            : this.rand() < 0.62
              ? 'lying'
              : this._groomCooldown === 0 ? 'grooming' : 'lying'
          : this.rand() < 0.55
            ? 'sitting_observing'
            : 'lying');

    this.activity = chosen;
    if (anim) this.applyActivityAnimation(chosen, anim);
  }

  private pickSleepPosture(previous: SleepPosture): SleepPosture {
    const candidates: readonly SleepPosture[] = this.currentSurface === 'bed'
      ? SLEEP_POSTURES : this.currentSurface === 'floor' ? ['curled', 'loaf', 'chin_down', 'extended']
      : ['curled', 'loaf', 'chin_down'];
    const alternatives = candidates.filter(posture => posture !== previous);
    return alternatives[Math.floor(this.rand() * alternatives.length)];
  }

  private applyActivityAnimation(act: LiliActivity, anim?: LiliAnimationStateMachine): void {
    switch (act) {
      case 'sleeping':
        this._activityTimer = SETTLE_SLEEP_DURATION + 30 + this.rand() * 32;
        this._sleepShiftAt = this._activityTimer > 45 ? 15 + this.rand() * 8 : 0;
        if (anim) {
          anim.setSleepPosture(this.pickSleepPosture(anim.sleepPosture));
          anim.setState('settle_sleep', { blendDuration: .60 });
        }
        break;
      case 'lying':
        this._activityTimer = 18 + this.rand() * 18;
        anim?.setState('lie', { blendDuration: 0.6 });
        break;
      case 'standing_observing':
        this._activityTimer = 4 + this.rand() * 4;
        anim?.setState('stand', { blendDuration: 0.45 });
        break;
      case 'sitting_observing':
        this._activityTimer = 9 + this.rand() * 9;
        anim?.setState('sit', { blendDuration: 0.45 });
        break;
      case 'window_watching':
        this._activityTimer = 16 + this.rand() * 14;
        anim?.setState(this.rand() < 0.65 ? 'sit' : 'lie', { blendDuration: 0.5 });
        break;
      case 'grooming':
        this._activityTimer = 6.5 + this.rand() * 3.5;
        this._groomCooldown = 48 + this.rand() * 23;
        anim?.setState('groom', { blendDuration: 0.48, returnState: anim.state === 'lie' ? 'lie' : 'sit' });
        break;
      case 'scratching':
        this._activityTimer = 3.48 + this.rand() * .28;
        this._groomCooldown = 58 + this.rand() * 28;
        anim?.setState('scratch', { blendDuration: .40, returnState: 'sit' });
        break;
      case 'investigating':
        this._activityTimer = 4.1 + this.rand() * 1.15;
        anim?.setState('sniff', { blendDuration: .32, returnState: 'stand' });
        break;
      case 'stretching':
        this._activityTimer = WAKE_STRETCH_DURATION - .34;
        anim?.setState('wake_stretch', { blendDuration: 0.55, returnState: 'sit' });
        break;
      case 'yawning':
        this._activityTimer = 3.2;
        anim?.setState('yawn', { blendDuration: 0.32, returnState: anim.state === 'lie' ? 'lie' : 'sit' });
        break;
      default:
        this._activityTimer = 8;
        anim?.setState('sit', { blendDuration: 0.45 });
        break;
    }
  }

  /**
   * Weighted autonomous behavior decision engine.
   * Strongly favors cozy resting, grooming, and quiet observation over restless constant wandering.
   */
  private chooseNextBehavior(anim: LiliAnimationStateMachine): void {
    const curNode = getNavNode(this.currentNodeId);
    const surf = curNode?.surface ?? 'floor';

    // Always wake gracefully from a nap with a feline stretch!
    if (this.activity === 'sleeping') {
      this.activity = 'stretching';
      this.applyActivityAnimation('stretching', anim);
      return;
    }

    // After waking stretch, often yawn or settle calmly before deciding to walk
    if (this.activity === 'stretching') {
      const walk = getAllNavEdges().find(edge => edge.kind === 'walk' &&
        (edge.from === this.currentNodeId || edge.to === this.currentNodeId));
      if (walk && this.rand() < .55 && this.commandGoToNode(
        walk.from === this.currentNodeId ? walk.to : walk.from, 'sitting_observing',
      )) return;
      const next: LiliActivity = this.rand() < 0.38 ? 'yawning' : 'sitting_observing';
      this.activity = next;
      this.applyActivityAnimation(next, anim);
      return;
    }

    if (this.activity === 'investigating') {
      this.activity = this.rand() < .72 ? 'sitting_observing' : 'standing_observing';
      this.applyActivityAnimation(this.activity, anim);
      return;
    }

    if (this.activity === 'grooming' || this.activity === 'scratching') {
      this.activity = anim.state === 'lie' ? 'lying' : 'sitting_observing';
      this.applyActivityAnimation(this.activity, anim);
      return;
    }

    if (this.activity === 'window_watching' && this.rand() < .52) {
      this._activityTimer = 15 + this.rand() * 12;
      anim.setState(anim.state === 'lie' ? 'sit' : 'lie', { blendDuration: .72 });
      return;
    }

    // Build weighted options based on internal needs + current surface
    const options: { id: string; weight: number; run: () => void }[] = [];

    // 1. Stay & curl up to sleep (high weight on cozy surfaces or when energy is low)
    if (surf === 'bed' || surf === 'chair' || surf === 'stool') {
      const sleepW = (1.1 - this.energy) * 3.2 + (surf === 'bed' ? 1.4 : 0.9);
      options.push({
        id: 'sleep_here',
        weight: Math.max(0.2, sleepW),
        run: () => {
          this.activity = 'sleeping';
          this.applyActivityAnimation('sleeping', anim);
        },
      });
    }

    // 2. Stay & lie down calmly
    if (this.activity !== 'lying') {
      options.push({
        id: 'lie_here',
        weight: 1.8 + (1 - this.restlessness) * 1.4,
        run: () => {
          this.activity = 'lying';
          this.applyActivityAnimation('lying', anim);
        },
      });
    }

    // 3. Groom paws & cheeks
    if (this._groomCooldown === 0) options.push({
      id: 'groom_here',
      weight: 1.25 + this.comfort * 0.6,
      run: () => {
        this.activity = 'grooming';
        this.applyActivityAnimation('grooming', anim);
      },
    });

    if (this._groomCooldown === 0 && this.activity === 'sitting_observing' && (surf === 'floor' || surf === 'bed')) {
      options.push({
        id: 'scratch_here',
        weight: .42,
        run: () => {
          this.activity = 'scratching';
          this.applyActivityAnimation('scratching', anim);
        },
      });
    }

    // 4. Sleepy yawn
    if (this.activity !== 'yawning' && (this.activity === 'lying' || this.activity === 'sitting_observing')) {
      options.push({
        id: 'yawn_here',
        weight: 0.75 + (1 - this.energy) * 0.9,
        run: () => {
          this.activity = 'yawning';
          this.applyActivityAnimation('yawning', anim);
        },
      });
    }

    // 5. Sit quietly & observe the room
    if (this.activity !== 'sitting_observing' && surf !== 'window') {
      options.push({
        id: 'sit_here',
        weight: 1.15 + this.curiosity * 0.5,
        run: () => {
          this.activity = 'sitting_observing';
          this.applyActivityAnimation('sitting_observing', anim);
        },
      });
    }

    if (surf === 'floor' && this.activity !== 'standing_observing') {
      options.push({
        id: 'stand_here',
        weight: .65 + this.curiosity * .7,
        run: () => {
          this.activity = 'standing_observing';
          this.applyActivityAnimation('standing_observing', anim);
        },
      });
    }

    // 6. Move to a cozy resting perch (Bed, Lounge Chair, or Footstool)
    const restMoveWeight =
      (this.restlessness * 2.2 + (1 - this.comfort) * 2.4 + (1 - this.energy) * 1.4) *
      (surf === 'floor' ? 1.6 : 0.75);
    options.push({
      id: 'move_rest',
      weight: Math.max(0.15, restMoveWeight),
      run: () => {
        const restChoices = ['bed_foot', 'bed_mid', 'chair_seat', 'stool_top'].filter(
          (id) => id !== this.currentNodeId && !this._nodeCooldowns.has(id)
        );
        const pool = restChoices.length > 0 ? restChoices : ['bed_foot', 'chair_seat', 'stool_top'].filter((id) => id !== this.currentNodeId);
        const pick = pool[Math.floor(this.rand() * pool.length)] ?? this._preferredRestNodeId;
        this._preferredRestNodeId = pick;
        if (!this.commandGoToNode(pick)) {
          this.activity = 'lying';
          this.applyActivityAnimation('lying', anim);
        }
      },
    });

    // 7. Jump up to the sunlit windowsill to watch Frankfurt outside!
    if (surf !== 'window' && !this._nodeCooldowns.has('window_sill')) {
      const winW = this.curiosity * 2.1 + this.energy * 0.9 + this.restlessness * 0.8;
      options.push({
        id: 'go_window',
        weight: Math.max(0.1, winW * 0.85),
        run: () => {
          if (!this.commandGoToNode('window_sill', 'window_watching')) {
            this.activity = 'sitting_observing';
            this.applyActivityAnimation('sitting_observing', anim);
          }
        },
      });
    }

    // 8. Explore the room floor (stroll across rug / near TV / bookcase / desk)
    const exploreW = (this.curiosity * 1.8 + this.restlessness * 1.5) * this.energy * 0.95;
    options.push({
      id: 'explore_floor',
      weight: Math.max(0.1, exploreW),
      run: () => {
        const floorSpots = LILI_NAV_NODES.filter(
          (n) => n.surface === 'floor' && n.isRestSpot && n.id !== this.currentNodeId && !this._nodeCooldowns.has(n.id)
        );
        const pool = floorSpots.length > 0 ? floorSpots : LILI_NAV_NODES.filter((n) => n.surface === 'floor' && n.isRestSpot && n.id !== this.currentNodeId);
        const pick = pool[Math.floor(this.rand() * pool.length)];
        const arrival = this.curiosity > .4 && this.rand() < .67 ? 'investigating' : 'sitting_observing';
        if (!pick || !this.commandGoToNode(pick.id, arrival)) {
          this.activity = 'sitting_observing';
          this.applyActivityAnimation('sitting_observing', anim);
        }
      },
    });

    // Weighted random draw
    const totalW = options.reduce((acc, o) => acc + o.weight, 0);
    let roll = this.rand() * totalW;
    for (const opt of options) {
      roll -= opt.weight;
      if (roll <= 0) {
        opt.run();
        return;
      }
    }
    options[0]?.run();
  }
}
