import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAT_THOUGHTS,
  CAT_TRICKS,
  CAT_TRICK_ORDER,
  deriveCatMood,
  getTrickTimedThought,
  pickCatThought,
} from '../src/features/cat/catPersonality.ts';

test('all 4 comedy tricks define valid durations, short labels, and timed thoughts', () => {
  assert.deepEqual(CAT_TRICK_ORDER, ['zoomies', 'biscuits', 'belly_flop', 'sneeze']);

  for (const id of CAT_TRICK_ORDER) {
    const spec = CAT_TRICKS[id];
    assert.equal(spec.id, id);
    assert.ok(spec.duration >= 4 && spec.duration <= 7);
    assert.ok(spec.shortLabel.length >= 4 && spec.shortLabel.length <= 10);
    assert.ok(spec.statusLine.trim().length > 10);
  }

  // Zoomies transitions from zoomies -> ceiling ghost -> dignified groom
  assert.ok(CAT_THOUGHTS.zoomies.includes(getTrickTimedThought('zoomies', 0.5, 1)));
  assert.equal(getTrickTimedThought('zoomies', 2.8, 1), CAT_THOUGHTS.greebles[0]);
  assert.equal(getTrickTimedThought('zoomies', 4.6, 1), CAT_THOUGHTS.greebles[1]);

  // Sneeze transitions from deadpan stare -> ACHOO
  assert.equal(getTrickTimedThought('sneeze', 0.6, 0), CAT_THOUGHTS.sneeze[0]);
  assert.equal(getTrickTimedThought('sneeze', 2.2, 0), CAT_THOUGHTS.sneeze[1]);
});

test('pickCatThought deterministically cycles through every thought category', () => {
  for (const category of Object.keys(CAT_THOUGHTS)) {
    const first = pickCatThought(category, 0);
    assert.ok(first.trim().length > 0);
    assert.equal(pickCatThought(category, CAT_THOUGHTS[category].length), first);
  }
});

test('deriveCatMood prioritizes active interactions, tricks, and sleep state', () => {
  assert.deepEqual(
    deriveCatMood({ action: 'laser', trick: null, animState: 'walk', temperament: 'playful', purrLevel: 0 }),
    { label: 'Red Dot Hunter', tone: 'hunter' }
  );
  assert.deepEqual(
    deriveCatMood({ action: 'trick', trick: 'zoomies', animState: 'stand', temperament: 'playful', purrLevel: 0 }),
    { label: '3 AM Zoomies', tone: 'chaos' }
  );
  assert.deepEqual(
    deriveCatMood({ action: 'trick', trick: 'belly_flop', animState: 'sit', temperament: 'receptive', purrLevel: 0 }),
    { label: 'Belly Trap', tone: 'sassy' }
  );
  assert.deepEqual(
    deriveCatMood({ action: 'idle', trick: null, animState: 'sleep', temperament: 'sleepy', purrLevel: 0 }),
    { label: 'Sleepy Loaf', tone: 'sleepy' }
  );
  assert.deepEqual(
    deriveCatMood({ action: 'idle', trick: null, animState: 'sit', temperament: 'relaxed', purrLevel: 0.78 }),
    { label: 'Purring Bliss', tone: 'happy' }
  );
});
