import assert from 'node:assert/strict';
import test from 'node:test';
import { SpatialVisit } from '../src/lib/spatialVisit.ts';
import { isPortraitNotebook } from '../src/lib/notebookApproach.ts';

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
