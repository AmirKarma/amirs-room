import assert from 'node:assert/strict';
import test from 'node:test';
import { Object3D } from 'three';
import { PhysicsWorld } from '../src/engine/physics/PhysicsWorld.ts';
import { CollisionLayer as Layer } from '../src/engine/physics/types.ts';

const tick = 1 / 60;
const cuboid = (hx, hy, hz) => ({ kind: 'cuboid', hx, hy, hz });
const ball = (radius) => ({ kind: 'ball', radius });

async function makeWorld(t, options) {
  const world = await PhysicsWorld.create(options);
  t.after(() => world.dispose());
  return world;
}

function add(world, id, kind, position, shape, collider = {}, body = {}) {
  world.createBody({ ...body, id, kind, position, surfaceTag: id });
  world.addCollider(id, { ...collider, shape });
}

function run(world, ticks, beforeStep) {
  for (let i = 0; i < ticks; i++) world.step(tick, beforeStep);
}

test('fixed steps keep character commands equivalent at 30, 60 and 120 Hz', async (t) => {
  for (const rate of [30, 60, 120]) {
    const world = await makeWorld(t, { gravity: [0, 0, 0] });
    const mesh = new Object3D();
    add(world, 'prop', 'kinematicPosition', [0, 0, 0], ball(0.1), {}, { mesh });
    let count = 0;
    for (let i = 0; i < rate; i++) {
      world.step(1 / rate, (dt) => {
        count++;
        const [x] = world.getBodyPosition('prop');
        world.setKinematicTarget('prop', [x + dt, 0, 0]);
      });
    }
    assert.equal(count, 60);
    assert.ok(Math.abs(world.getBodyPosition('prop')[0] - 1) < 0.0001);
    assert.ok(Math.abs(mesh.position.x - (1 - tick)) < 0.0001);
    world.setPaused(true);
    assert.ok(Math.abs(mesh.position.x - 1) < 0.0001);
    world.step(5, () => assert.fail('Paused world stepped'));
    world.stepOnce(() => count++);
    assert.equal(count, 61);
    world.setPaused(false);
    world.step(5, () => count++);
    assert.equal(count, 65);
  }
});

test('gravity, restitution and friction move a ball and settle a nudged keepsake on a shelf', async (t) => {
  const world = await makeWorld(t);
  add(world, 'shelf', 'fixed', [0, 1, 0], cuboid(2, 0.05, 2), { friction: 1, restitution: 0.5 });
  add(world, 'box', 'dynamic', [-0.5, 1.4, 0], cuboid(0.1, 0.1, 0.1), { friction: 1 });
  add(world, 'ball', 'dynamic', [0.5, 1.7, 0], ball(0.09), { restitution: 0.9, friction: 1 }, { ccdEnabled: true });
  let bounced = false;
  for (let i = 0; i < 80; i++) {
    world.step(tick);
    bounced ||= world.inspectBodies().find((body) => body.id === 'ball').linearVelocity[1] > 0.1;
  }
  assert.ok(bounced);
  assert.ok(Math.abs(world.getBodyPosition('box')[1] - 1.15) < 0.02);
  world.applyImpulse('box', [0.008, 0, 0]);
  run(world, 180);
  const box = world.inspectBodies().find((body) => body.id === 'box');
  assert.ok(box.position[0] > -0.5);
  assert.ok(Math.abs(box.position[1] - 1.15) < 0.02);
  assert.ok(Math.hypot(...box.linearVelocity) < 0.02);
});

test('CCD catches a fast ball and ray and shape queries honor furniture groups', async (t) => {
  const world = await makeWorld(t, { gravity: [0, 0, 0] });
  add(world, 'thin-wall', 'fixed', [0, 0, 0], cuboid(0.01, 1, 1), { membership: Layer.FURNITURE });
  add(world, 'fast-ball', 'dynamic', [-1, 0, 0], ball(0.05), { membership: Layer.DYNAMIC_PROP }, { ccdEnabled: true });
  world.applyImpulse('fast-ball', [1, 0, 0]);
  run(world, 3);
  assert.ok(world.getBodyPosition('fast-ball')[0] < -0.025);
  const origin = [-2, 0, 0];
  const direction = [1, 0, 0];
  const options = { filterMask: Layer.FURNITURE };
  const ray = world.raycast(origin, direction, 4, options);
  const sweep = world.shapeCast(origin, direction, ball(0.25), 4, options);
  assert.equal(ray?.bodyId, 'thin-wall');
  assert.equal(sweep?.bodyId, 'thin-wall');
  assert.ok(Math.abs(ray.toi - sweep.toi - 0.25) < 0.01);
  assert.equal(world.raycast(origin, direction, 4, { filterMask: Layer.CHARACTER }), null);

  add(world, 'cat-only-wall', 'fixed', [-1, 0, 0], cuboid(0.01, 1, 1), { membership: Layer.FURNITURE, filter: Layer.CHARACTER });
  run(world, 1);
  const catQuery = { ...options, queryMembership: Layer.CHARACTER };
  const propQuery = { ...options, queryMembership: Layer.DYNAMIC_PROP };
  assert.equal(world.shapeCast(origin, direction, ball(0.25), 4, catQuery)?.bodyId, 'cat-only-wall');
  assert.equal(world.shapeCast(origin, direction, ball(0.25), 4, propQuery)?.bodyId, 'thin-wall');
  assert.equal(world.raycast(origin, direction, 4, catQuery)?.bodyId, 'cat-only-wall');
});

test('character grounds on the floor, passes through a sensor and stops at furniture', async (t) => {
  const world = await makeWorld(t);
  add(world, 'floor', 'fixed', [0, -0.1, 0], cuboid(5, 0.1, 5));
  add(world, 'desk', 'fixed', [2, 0.5, 0], cuboid(0.2, 0.5, 0.6), { membership: Layer.FURNITURE });
  add(world, 'pad', 'fixed', [0.65, 0.15, 0], cuboid(0.2, 0.15, 0.5), {
    isSensor: true, membership: Layer.SENSOR, filter: Layer.CHARACTER,
  });
  add(world, 'capsule', 'kinematicPosition', [0, 0.47, 0], { kind: 'capsule', halfHeight: 0.26, radius: 0.18 }, { membership: Layer.CHARACTER });
  world.createCharacterController('test');
  const events = [];
  world.onCollision((event) => {
    if (event.isSensor) events.push(event.type);
  });
  let grounded;
  let hitIds;
  run(world, 120, (dt) => {
    ({ grounded, hitBodyIds: hitIds } = world.moveCharacter('test', 'capsule', [2 * dt, -4 * dt, 0]));
  });
  const position = world.getBodyPosition('capsule');
  assert.deepEqual(events, ['started', 'stopped']);
  assert.ok(grounded);
  assert.ok(hitIds.includes('desk'));
  assert.ok(position[0] > 1.55 && position[0] < 1.63);
  assert.equal(world.raycast(position, [0, -1, 0], 1, { excludeBodyId: 'capsule' })?.surfaceTag, 'floor');
});

test('revolute limits constrain both directions and a spherical joint keeps its pivot', async (t) => {
  const world = await makeWorld(t, { gravity: [0, 0, 0] });
  world.createBody({ id: 'hinge', kind: 'fixed', position: [0, 0, 0] });
  add(world, 'door', 'dynamic', [0.4, 0, 0], cuboid(0.4, 0.9, 0.03), {}, { angularDamping: 1.6 });
  const limit = 105 * Math.PI / 180;
  world.createRevoluteJoint({
    id: 'door-joint', bodyA: 'hinge', bodyB: 'door', anchorA: [0, 0, 0], anchorB: [-0.4, 0, 0],
    axis: [0, -1, 0], limitsRad: [0, limit],
  });
  const angle = () => {
    const [, y, , w] = world.inspectBodies().find((body) => body.id === 'door').rotation;
    return 2 * Math.atan2(-y, w);
  };
  world.applyTorqueImpulse('door', [0, -1.15, 0]);
  run(world, 100);
  assert.ok(Math.abs(angle() - limit) < 0.07, String(angle()));
  world.applyTorqueImpulse('door', [0, 1.15, 0]);
  run(world, 100);
  assert.ok(Math.abs(angle()) < 0.07, String(angle()));
  world.createBody({ id: 'pivot', kind: 'fixed', position: [4, 1, 0] });
  add(world, 'weight', 'dynamic', [4, 0, 0], ball(0.15));
  world.createSphericalJoint({
    id: 'ball-joint', bodyA: 'pivot', bodyB: 'weight', anchorA: [0, 0, 0], anchorB: [0, 1, 0],
  });
  world.applyImpulse('weight', [0.02, 0, 0]);
  run(world, 60);
  const [x, y, z] = world.getBodyPosition('weight');
  assert.ok(Math.abs(Math.hypot(x - 4, y - 1, z) - 1) < 0.04);
});
