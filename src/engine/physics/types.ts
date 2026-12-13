import type * as THREE from 'three';

/**
 * Collision layers packed into Rapier's 32-bit interactionGroups format:
 *   upper 16 bits = membership mask
 *   lower 16 bits = filter mask
 */
export const CollisionLayer = {
  NONE: 0,
  WORLD: 1 << 0,          // Room floor, walls, ceiling
  FURNITURE: 1 << 1,      // Static furniture colliders (desk, shelf, bed, chair)
  DYNAMIC_PROP: 1 << 2,   // Movable rigid bodies (ball, shelf box, future gifts)
  CHARACTER: 1 << 3,      // Character controllers (Zuckerwatte, sandbox capsule)
  SENSOR: 1 << 4,         // Non-solid trigger volumes
  INTERACTABLE: 1 << 5,   // Hinged doors, drawers, interactive mechanisms
  CAMERA_BLOCKER: 1 << 6, // Surfaces that block camera collision avoidance
  ALL: 0xffff,
} as const;

export type CollisionLayerMask = number;

export const COLLISION_LAYER_NAMES: Array<{ bit: number; name: string; color: string }> = [
  { bit: CollisionLayer.WORLD, name: 'WORLD', color: '#8FB4C9' },
  { bit: CollisionLayer.FURNITURE, name: 'FURNITURE', color: '#D4A56A' },
  { bit: CollisionLayer.DYNAMIC_PROP, name: 'DYNAMIC_PROP', color: '#E07A5F' },
  { bit: CollisionLayer.CHARACTER, name: 'CHARACTER', color: '#81B29A' },
  { bit: CollisionLayer.SENSOR, name: 'SENSOR', color: '#F2CC8F' },
  { bit: CollisionLayer.CAMERA_BLOCKER, name: 'CAMERA_BLOCKER', color: '#A5A9B6' },
  { bit: CollisionLayer.INTERACTABLE, name: 'INTERACTABLE', color: '#B58DB6' },
];

/** Pack 16-bit membership & filter bitmasks into Rapier's u32 interactionGroups value. */
export function makeCollisionGroups(membership: number, filter: number = CollisionLayer.ALL): number {
  return (((membership & 0xffff) << 16) | (filter & 0xffff)) >>> 0;
}

export function unpackCollisionGroups(packed: number): { membership: number; filter: number } {
  return {
    membership: (packed >>> 16) & 0xffff,
    filter: packed & 0xffff,
  };
}

export function formatLayerMask(mask: number): string {
  if (mask === CollisionLayer.ALL) return 'ALL';
  const names = COLLISION_LAYER_NAMES.filter((l) => (mask & l.bit) !== 0).map((l) => l.name);
  return names.length ? names.join(' | ') : 'NONE';
}

/**
 * Transform ownership contract:
 * - 'fixed': Three.js sets initial transform once -> Rapier static world
 * - 'dynamic': Rapier owns simulation transform -> synced to Three.js via interpolation
 * - 'kinematicPosition': gameplay submits a target per tick; Rapier's resolved pose drives rendering
 */
export type BodyKind = 'fixed' | 'dynamic' | 'kinematicPosition';

export type ColliderShapeDesc =
  | { kind: 'cuboid'; hx: number; hy: number; hz: number }
  | { kind: 'ball'; radius: number }
  | { kind: 'capsule'; halfHeight: number; radius: number }
  | { kind: 'cylinder'; halfHeight: number; radius: number };

export interface RigidBodyDesc {
  id: string;
  label?: string;
  kind: BodyKind;
  position: [number, number, number];
  rotation?: [number, number, number, number]; // quaternion [x, y, z, w]
  gravityScale?: number;
  linearDamping?: number;
  angularDamping?: number;
  ccdEnabled?: boolean;
  lockRotations?: boolean;
  surfaceTag?: string;
  mesh?: THREE.Object3D;
}

export interface ColliderDesc {
  shape: ColliderShapeDesc;
  offset?: [number, number, number];
  friction?: number;
  restitution?: number;
  density?: number;
  isSensor?: boolean;
  membership?: number;
  filter?: number;
  activeEvents?: boolean;
  surfaceTag?: string;
}

export interface RevoluteJointDesc {
  id: string;
  bodyA: string;
  bodyB: string;
  anchorA: [number, number, number];
  anchorB: [number, number, number];
  axis: [number, number, number];
  limitsRad?: [number, number];
}

export interface SphericalJointDesc {
  id: string;
  bodyA: string;
  bodyB: string;
  anchorA: [number, number, number];
  anchorB: [number, number, number];
}

export interface RaycastHit {
  bodyId: string;
  surfaceTag: string;
  toi: number;
  point: [number, number, number];
  normal: [number, number, number];
}

export interface ShapeCastHit {
  bodyId: string;
  surfaceTag: string;
  toi: number;
  witness: [number, number, number];
  normal: [number, number, number];
}

export interface CollisionEvent {
  type: 'started' | 'stopped';
  isSensor: boolean;
  bodyA: string;
  bodyB: string;
  surfaceA: string;
  surfaceB: string;
  timestampMs: number;
}

export interface DebugRayEntry {
  origin: [number, number, number];
  end: [number, number, number];
  hit: boolean;
  color: number;
}

export interface BodyInspection {
  id: string;
  label: string;
  kind: BodyKind;
  surfaceTag: string;
  position: [number, number, number];
  linearVelocity: [number, number, number];
  angularVelocity: [number, number, number];
  rotation: [number, number, number, number];
  mass: number;
  sleeping: boolean;
  ccdEnabled: boolean;
  membershipMask: number;
  filterMask: number;
  isSensor: boolean;
}

export interface PhysicsStats {
  wasmInitMs: number;
  fixedDt: number;
  lastStepMs: number;
  avgStepMs: number;
  lastSubsteps: number;
  bodyCount: number;
  colliderCount: number;
  activeDynamicCount: number;
  paused: boolean;
}
