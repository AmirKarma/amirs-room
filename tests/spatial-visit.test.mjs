import assert from 'node:assert/strict';
import test from 'node:test';
import { SpatialVisit } from '../src/lib/spatialVisit.ts';
import { computePenScreenBounds, isPortraitNotebook } from '../src/lib/notebookApproach.ts';
import { evaluatePenAnimation, PEN_REST_PITCH, PEN_REST_Y } from '../src/lib/notebookPen.ts';
import { getRoutineQuip, SPIDEY_ROUTINES } from '../src/features/spidey/routines.ts';
import { affineScreenTransform, coverAffineScreenTransform, screenTransform } from '../src/lib/tvApproach.ts';

test('cancel before arrival and retain the original camera when reopening during return', () => {
  const visit = new SpatialVisit();
  const origin = { pos: [1, 2, 3], target: [0, 1, 0], fov: 42, focus: 'index' };
  const save = () => origin;
  assert.equal(visit.open(undefined, save).destination, 'visit');
  assert.equal(visit.open(undefined, save), undefined);
  assert.deepEqual(visit.back(), { destination: 'room', origin });
  assert.equal(visit.back(), undefined);
  visit.open(undefined, () => assert.fail('must retain the origin'));
  assert.equal(visit.arrive().destination, 'visit');
  assert.equal(visit.state.phase, 'active');
  visit.back();
  assert.deepEqual(visit.arrive(), { destination: 'room', origin });
  assert.equal(visit.engaged, false);
});

test('rapid photo requests replace the current destination and back from a detail returns to the wall', () => {
  const visit = new SpatialVisit();
  visit.open(undefined, () => 'saved camera');
  visit.arrive();
  for (const detail of [0, 2, 4]) visit.open(detail, () => assert.fail('one origin per visit'));
  assert.deepEqual(visit.state, { phase: 'approaching', origin: 'saved camera', detail: 4 });
  assert.deepEqual(visit.back(), { destination: 'visit' });
  assert.equal(visit.arrive().destination, 'visit');
  assert.equal(visit.reset(), 'saved camera');
  assert.equal(visit.arrive(), undefined);
});

test('an outside click from a photo detail returns directly to the original room view', () => {
  const visit = new SpatialVisit();
  const origin = { pos: [1, 2, 3], target: [0, 1, 0], fov: 42, focus: 'index' };
  visit.open(0, () => origin);
  visit.arrive();
  assert.deepEqual(visit.back(true), { destination: 'room', origin });
  assert.equal(visit.back(true), undefined);
  assert.deepEqual(visit.arrive(), { destination: 'room', origin });
  assert.equal(visit.engaged, false);
});

test('single-page composition is limited to portrait widths', () => {
  assert.ok(isPortraitNotebook(390, 844));
  assert.ok(isPortraitNotebook(412, 915));
  assert.ok(!isPortraitNotebook(667, 375));
  assert.ok(!isPortraitNotebook(1280, 900));
});

test('affineScreenTransform avoids projective matrix3d while fitting inside the quad', () => {
  const quad = [
    { x: 275.37, y: 163.87 },
    { x: 1004.63, y: 163.87 },
    { x: 1034.7, y: 690.21 },
    { x: 245.3, y: 690.21 },
  ];
  const bounds = { left: 0, top: 0, width: 760, height: 528 };
  const affine = affineScreenTransform(quad, bounds);
  assert.ok(affine.startsWith('translate('));
  assert.ok(!affine.includes('matrix3d('));
  // Portrait unit-scale upright quad snaps to clean integer translate with no scale or matrix3d
  const portraitQuad = [
    { x: 29.4, y: 173.2 },
    { x: 361.4, y: 173.2 },
    { x: 361.4, y: 653.2 },
    { x: 29.4, y: 653.2 },
  ];
  assert.equal(affineScreenTransform(portraitQuad, { left: 0, top: 0, width: 332, height: 480 }), 'translate(29px, 173px)');
  const projective = screenTransform(quad, bounds);
  assert.ok(projective.startsWith('matrix3d('));
  // Tiny float dust in horizontal perspective term should be clamped to exact 0
  assert.equal(projective.split(',')[3], '0');

  // Straight-on rectangular screen skips matrix3d automatically on all browsers
  assert.equal(screenTransform(portraitQuad, { left: 0, top: 0, width: 332, height: 480 }), 'translate(29px, 173px)');

  // Cover affine projection spans full quad bounding box without matrix3d for behind-canvas cutouts
  const cover = coverAffineScreenTransform(quad, { left: 0, top: 0, width: 640, height: 362 });
  assert.ok(cover.startsWith('translate(245.3px, 163.87px) scale('));
  assert.ok(!cover.includes('matrix3d('));
});

test('pen animation starts and settles at rest with smooth lift and coupled rolling settle', () => {
  const start = evaluatePenAnimation(0);
  const end = evaluatePenAnimation(1);
  assert.deepEqual(start, { x: 0, y: PEN_REST_Y, z: 0, pitch: PEN_REST_PITCH, yaw: 0, roll: 0, lift: 0 });
  assert.deepEqual(end, start);

  let maxLift = 0;
  let prev = start;
  for (let i = 1; i <= 200; i++) {
    const u = i / 200;
    const pose = evaluatePenAnimation(u);
    assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y) && Number.isFinite(pose.z));
    assert.ok(Number.isFinite(pose.pitch) && Number.isFinite(pose.yaw) && Number.isFinite(pose.roll));
    assert.ok(pose.lift >= -1e-6, `pen should not sink below desk at u=${u}`);
    maxLift = Math.max(maxLift, pose.lift);
    // Verify smooth step-to-step continuity (no sudden teleports)
    assert.ok(Math.abs(pose.y - prev.y) < 0.004, `vertical jump too large at u=${u}`);
    assert.ok(Math.abs(pose.roll - prev.roll) < 0.12, `roll jump too large at u=${u}`);
    prev = pose;
  }
  assert.ok(maxLift > 0.015, 'pen should visibly lift during click flourish');

  // During landing roll settle (u = 0.84), rolling translation couples to roll angle
  const settle = evaluatePenAnimation(0.84);
  assert.ok(Math.abs(settle.roll) > 0.01);
  assert.equal(Math.sign(settle.x), -Math.sign(settle.roll));
});

test('computePenScreenBounds projects visible desktop pen and hides offscreen portrait pen', () => {
  const desktop = computePenScreenBounds({ x: 1150, y: 300, ndcZ: 0.4 }, { x: 1270, y: 660, ndcZ: 0.42 }, 1440, 900);
  assert.equal(desktop.visible, true);
  assert.equal(desktop.x, 1210);
  assert.equal(desktop.y, 480);
  assert.ok(Math.abs(desktop.lengthPx - Math.hypot(120, 360)) < 1e-6);
  assert.ok(desktop.angleDeg > 70 && desktop.angleDeg < 75);

  const offscreenPortrait = computePenScreenBounds({ x: 460, y: 240, ndcZ: 0.4 }, { x: 540, y: 600, ndcZ: 0.4 }, 390, 844);
  assert.equal(offscreenPortrait.visible, false);

  const behindCamera = computePenScreenBounds({ x: 200, y: 200, ndcZ: 1.2 }, { x: 220, y: 400, ndcZ: 0.5 }, 1440, 900);
  assert.equal(behindCamera.visible, false);
});

test('Spidey routines each deliver timed comic quips and clear cleanly at rest', () => {
  assert.equal(SPIDEY_ROUTINES.length, 4);
  for (let v = 0; v < SPIDEY_ROUTINES.length; v++) {
    const dur = SPIDEY_ROUTINES[v].duration;
    assert.ok(dur > 5 && dur < 8);
    assert.equal(getRoutineQuip(v, 0, false), null);
    assert.equal(getRoutineQuip(v, dur, false), null);
    let sawQuip = false;
    for (let t = 0.2; t < dur; t += 0.2) {
      if (getRoutineQuip(v, t, false)) sawQuip = true;
    }
    assert.ok(sawQuip, `routine ${v} should show at least one quip`);
  }
  assert.ok(getRoutineQuip(0, 1.0, true));
  assert.equal(getRoutineQuip(0, 2.2, true), null);
});
