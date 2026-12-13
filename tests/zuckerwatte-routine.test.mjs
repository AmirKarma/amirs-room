import assert from 'node:assert/strict';
import test from 'node:test';
import { CAT_ROUTINE, chooseCatWake } from '../src/lib/zuckerwatteRoutine.ts';

const range = Array.from({ length: 256 }, (_, i) => (i + .5) / 256);
const exits = (phase, compact, roll, previous) => range.map(r => chooseCatWake(r, phase, .67, compact, roll, previous));

test('night quiet and morning activity are weighted without fixed schedules', () => {
  assert.ok(CAT_ROUTINE.midnight.nap[0] > CAT_ROUTINE.morning.nap[1]);
  assert.ok(CAT_ROUTINE.morning.groom > CAT_ROUTINE.midnight.groom);
  assert.ok(CAT_ROUTINE.morning.explore > CAT_ROUTINE.midnight.explore);
  assert.ok(exits('midnight', false, true).filter(exit => exit === 'peek').length >
    exits('morning', false, true).filter(exit => exit === 'peek').length);
});

test('wake choices respect surface space and discourage repeating the previous exit', () => {
  assert.deepEqual(new Set(exits('afternoon', false, true)),
    new Set(['peek', 'observe', 'reposition', 'yawn', 'stretch', 'leave']));
  assert.ok(!exits('afternoon', true, false).includes('stretch'));
  assert.ok(!exits('afternoon', true, false).includes('reposition'));
  assert.ok(exits('afternoon', false, true, 'stretch').filter(exit => exit === 'stretch').length <
    exits('afternoon', false, true).filter(exit => exit === 'stretch').length);
});
