import assert from 'node:assert/strict';
import test from 'node:test';
import { findRestFits } from '../src/lib/zuckerwatteRestSupport.ts';

const node = (surface, id = surface) => ({ id, surface, x: 0, y: 1, z: 0, label: id });
const poses = fits => fits.map(fit => fit.posture);

test('rest planning keeps wide poses off the footstool and the windowsill for watching', () => {
  const support = (_, x, z) => Math.abs(x) < .20 && Math.abs(z) < .13 ? 1 : undefined;
  assert.deepEqual(poses(findRestFits(node('stool'), 0, 0, 0, support)), ['curled', 'loaf']);
  assert.deepEqual(findRestFits(node('window'), 0, 0, 0, () => 1), []);
  assert.ok(!poses(findRestFits(node('bed', 'bed_foot'), 0, 0, 0, () => 1)).includes('side'));
});

test('rest planning tries a new heading and rejects a steep crest or missing contact support', () => {
  const narrow = (_, x, z) => Math.abs(x - z) < .16 ? 1 : undefined;
  assert.equal(poses(findRestFits(node('chair'), 0, 0, 0, narrow, false)).includes('curled'), false);
  assert.ok(findRestFits(node('chair'), 0, 0, 0, narrow).some(fit => Math.abs(fit.yaw) > 0));
  assert.deepEqual(findRestFits(node('floor'), 0, 0, 0, (_, x) => 1 + x * .5), []);
});
