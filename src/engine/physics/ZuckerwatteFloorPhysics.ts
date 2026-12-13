import { Quaternion, Vector3, type Object3D } from 'three';
import { CHAMFER_Z, CHIMNEY_W, CHIMNEY_Z, DUCT_X, DUCT_Z, ROOM_D, ROOM_W } from '../../lib/iso';
import { roomToWorldX, roomToWorldZ } from '../../lib/liliNavGraph';
import type { ZuckerwatteFloorMotion } from '../../lib/liliBehaviorAgent';
import { PhysicsWorld } from './PhysicsWorld';
import { CollisionLayer, type ColliderShapeDesc } from './types';

interface RoomAnchors {
  floor: Object3D;
  rug: Object3D;
  bed: Object3D;
  loungeChair: Object3D;
  footstool: Object3D;
  desk: Object3D;
  deskChair: Object3D;
  sideTable: Object3D;
}

const bodyShape = { kind: 'ball', radius: .15 } as const;
const floorLayer = CollisionLayer.WORLD;

export async function createZuckerwatteFloorPhysics(anchors: RoomAnchors) {
  const world = await PhysicsWorld.create();
  const point = new Vector3();
  const rotation = new Quaternion();
  const box = (hx: number, hy: number, hz: number): ColliderShapeDesc => ({ kind: 'cuboid', hx, hy, hz });
  const add = (id: string, anchor: Object3D, x: number, y: number, z: number, shape: ColliderShapeDesc, membership: number) => {
    anchor.localToWorld(point.set(x, y, z));
    anchor.getWorldQuaternion(rotation);
    world.createBody({ id, kind: 'fixed', position: point.toArray(), rotation: rotation.toArray() });
    world.addCollider(id, { shape, membership, filter: CollisionLayer.CHARACTER });
  };
  const slab = (id: string, x1: number, z1: number, x2: number, z2: number) => {
    add(id, anchors.floor, roomToWorldX((x1 + x2) / 2), -.05, roomToWorldZ((z1 + z2) / 2),
      box((x2 - x1) / 2, .05, (z2 - z1) / 2), floorLayer);
  };
  try {
    // Split the slab around the chimney and service duct. Omit the narrow chamfer for this pilot.
    slab('oak-floor', CHIMNEY_W, 0, DUCT_X, ROOM_D);
    slab('oak-floor-east', DUCT_X, 0, ROOM_W, DUCT_Z);
    slab('oak-floor-west', 0, Math.max(CHIMNEY_Z, CHAMFER_Z), CHIMNEY_W, ROOM_D);
    add('woven-rug', anchors.rug, 0, 0, 0, box(1.45, .0125, 1.11), floorLayer);

    const furniture = CollisionLayer.FURNITURE;
    // Local dimensions follow the bed rails, swivel bases and desk/chair supports.
    add('bed', anchors.bed, 0, .28, .01, box(.80, .16, 1.10), furniture);
    add('lounge-chair', anchors.loungeChair, 0, .15, 0, box(.33, .13, .32), furniture);
    add('footstool', anchors.footstool, 0, .23, 0, box(.315, .12, .245), furniture);
    add('desk-chair', anchors.deskChair, 0, .22, 0, box(.20, .22, .19), furniture);
    for (const x of [-.57, .57]) {
      for (const z of [-.25, .25]) {
        add(`desk-leg-${x}-${z}`, anchors.desk, x, .32, z, box(.035, .32, .035), furniture);
      }
    }
    add('side-table', anchors.sideTable, 0, 0, 0, { kind: 'cylinder', radius: .066, halfHeight: .24 }, furniture);
    world.step(1 / 60);
  } catch (error) {
    world.dispose();
    throw error;
  }

  const supportAt = (x: number, z: number) =>
    world.raycast([x, .35, z], [0, -1, 0], .40, {
      filterMask: floorLayer, queryMembership: CollisionLayer.CHARACTER,
    });

  let status = { surface: '', contact: '', grounded: false };
  const move: ZuckerwatteFloorMotion = (position, dx, dz, yaw) => {
    const dist = Math.hypot(dx, dz);
    if (!dist) return null;
    const support = supportAt(position.x, position.z);
    const dir: [number, number, number] = [dx / dist, 0, dz / dist];
    const y = Math.max(position.y, support?.point[1] ?? position.y);
    // Offset toward the head while retaining clearance around the torso.
    const impact = world.shapeCast(
      [position.x + .08 * Math.cos(yaw), y + .17, position.z - .08 * Math.sin(yaw)],
      dir, bodyShape, dist + .012,
      { filterMask: CollisionLayer.FURNITURE, queryMembership: CollisionLayer.CHARACTER }
    );
    let travel = impact ? Math.max(0, Math.min(dist, impact.toi - .012)) : dist;
    const nextSupport = supportAt(position.x + dir[0] * travel, position.z + dir[2] * travel);
    if (!nextSupport) travel = 0;
    status = {
      surface: nextSupport?.surfaceTag ?? support?.surfaceTag ?? '',
      contact: impact?.surfaceTag ?? (nextSupport ? '' : 'floor edge'),
      grounded: Boolean(nextSupport ?? support),
    };
    return {
      dx: dir[0] * travel, dz: dir[2] * travel,
      height: nextSupport?.point[1] ?? position.y,
      blocked: dist - travel > 1e-5,
    };
  };
  return { move, snapshot: () => ({ ...status }), dispose: () => world.dispose() };
}
