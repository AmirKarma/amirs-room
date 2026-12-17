import type { LiliTemperament } from '../../lib/liliSocialBehavior';

export type CatTrickId = 'zoomies' | 'biscuits' | 'belly_flop' | 'sneeze';

export type CatAction = 'idle' | 'pet' | 'feed' | 'play' | 'laser' | 'trick';

export type CatThoughtCategory =
  | 'pet'
  | 'boop'
  | 'feed'
  | 'play'
  | 'laser_start'
  | 'laser_chase'
  | 'zoomies'
  | 'greebles'
  | 'biscuits'
  | 'belly_flop'
  | 'sneeze'
  | 'overstimulated'
  | 'window'
  | 'music'
  | 'spidey';

export interface CatTrickSpec {
  id: CatTrickId;
  label: string;
  shortLabel: string;
  duration: number;
  statusLine: string;
}

export const CAT_TRICK_ORDER: readonly CatTrickId[] = [
  'zoomies',
  'biscuits',
  'belly_flop',
  'sneeze',
];

export const CAT_TRICKS: Record<CatTrickId, CatTrickSpec> = {
  zoomies: {
    id: 'zoomies',
    label: '3 AM Zoomies',
    shortLabel: 'Zoomies',
    duration: 5.4,
    statusLine: 'Sudden 3 AM zoomies! Crab-arch, spin, and staring at invisible greebles.',
  },
  biscuits: {
    id: 'biscuits',
    label: 'Making Biscuits',
    shortLabel: 'Biscuits',
    duration: 5.6,
    statusLine: 'Kneading rhythmically with both front paws. Frankfurt bakery is open.',
  },
  belly_flop: {
    id: 'belly_flop',
    label: 'Belly Flop',
    shortLabel: 'Flop',
    duration: 5.2,
    statusLine: 'Dramatic side-flop! Admire the fluff—touching is a gamble.',
  },
  sneeze: {
    id: 'sneeze',
    label: 'Judging Sneeze',
    shortLabel: 'Sneeze',
    duration: 4.5,
    statusLine: 'Judging you intensely… until a sudden tiny sneeze ruins the dignity.',
  },
};

export const CAT_THOUGHTS: Record<CatThoughtCategory, readonly string[]> = {
  pet: [
    'Acceptable. Do not stop.',
    'Left ear. Slightly higher. Yes, right there.',
    'Purr engine running at 100%.',
    'You have earned three more seconds of privilege.',
  ],
  boop: [
    '*boop* …How dare you.',
    'Did you just touch the sacred pink triangle?!',
    'Excuse me. I am a dignified predator.',
    '*tiny huff* …Okay, do it gently.',
  ],
  feed: [
    'Finally, the staff remembers my schedule.',
    'Crunch. Crunch. Still legally starving.',
    'Salmon kibble? I forgive everything.',
  ],
  play: [
    'Target acquired. Wiggle protocols engaged.',
    'I am apex predator. Fear this yarn.',
    'Take that, round ochre nemesis!',
  ],
  laser_start: [
    'THE RED DOT IS BACK!!',
    'ek-ek-ek-ek… HOLD STILL, RED BUG!',
    'Physics cannot explain this glowing dot.',
  ],
  laser_chase: [
    'I HAD IT!! WHERE DID IT GO?!',
    'Faster! My paws are practically supersonic!',
    'One day I will catch the crimson orb.',
  ],
  zoomies: [
    '3 AM energy at 2 PM. Zero regrets.',
    'CRAB MODE ACTIVATED!!',
    'I have no idea why I am running!!',
  ],
  greebles: [
    'GHOST ON THE CEILING!! DO YOU SEE IT?!',
    '…Nothing happened. I was just grooming.',
  ],
  biscuits: [
    'Fresh Frankfurt bakery now open.',
    'Kneading shift: 48 biscuits per minute.',
    'Extra fluffy dough today.',
  ],
  belly_flop: [
    'Look at the belly. Touch at your own risk.',
    'Gravity has won. I live here now.',
    'Air biscuits deployed. Please applaud.',
  ],
  sneeze: [
    'I am silently judging your posture…',
    'ACHOO!! …We do not speak of this.',
  ],
  overstimulated: [
    'That was 0.3 seconds too long. Goodbye.',
    'Social battery depleted. Relocating.',
  ],
  window: [
    'ek-ek-ek… that pigeon is on my street.',
    'Monitoring Frankfurt tram punctuality.',
  ],
  music: [
    'Ooh, vinyl crackle. Good choice, Amir.',
    'Purring in 3/4 time with the record.',
  ],
  spidey: [
    'I saw the red plastic guy move. Nobody believes me.',
    'He thinks he’s stealthy up there. I see everything.',
  ],
};

export function pickCatThought(category: CatThoughtCategory, seed: number): string {
  const list = CAT_THOUGHTS[category];
  const idx = Math.abs(Math.floor(seed)) % list.length;
  return list[idx];
}

export function getTrickTimedThought(trick: CatTrickId, elapsed: number, seed: number): string | null {
  if (trick === 'zoomies') {
    if (elapsed < 2.2) return pickCatThought('zoomies', seed);
    if (elapsed < 4.1) return CAT_THOUGHTS.greebles[0];
    return CAT_THOUGHTS.greebles[1];
  }
  if (trick === 'sneeze') {
    if (elapsed < 1.85) return CAT_THOUGHTS.sneeze[0];
    return CAT_THOUGHTS.sneeze[1];
  }
  if (trick === 'biscuits') {
    return pickCatThought('biscuits', seed);
  }
  return pickCatThought('belly_flop', seed);
}

export interface CatMoodSummary {
  label: string;
  tone: 'calm' | 'happy' | 'hunter' | 'chaos' | 'sleepy' | 'sassy';
}

export function deriveCatMood(opts: {
  action: CatAction;
  trick: CatTrickId | null;
  animState: string;
  temperament: LiliTemperament;
  purrLevel: number;
}): CatMoodSummary {
  const { action, trick, animState, temperament, purrLevel } = opts;
  if (action === 'laser') return { label: 'Red Dot Hunter', tone: 'hunter' };
  if (action === 'trick') {
    if (trick === 'zoomies') return { label: '3 AM Zoomies', tone: 'chaos' };
    if (trick === 'biscuits') return { label: 'Baking Biscuits', tone: 'happy' };
    if (trick === 'belly_flop') return { label: 'Belly Trap', tone: 'sassy' };
    if (trick === 'sneeze') return { label: 'Judging You', tone: 'sassy' };
  }
  if (action === 'feed') return { label: 'Snack Time', tone: 'happy' };
  if (action === 'play') return { label: 'Apex Predator', tone: 'hunter' };
  if (action === 'pet' || purrLevel > 0.35) return { label: 'Purring Bliss', tone: 'happy' };
  if (temperament === 'overstimulated') return { label: 'Needs Space', tone: 'sassy' };
  if (animState === 'sleep' || animState === 'settle_sleep') return { label: 'Sleepy Loaf', tone: 'sleepy' };
  if (animState === 'groom' || animState === 'scratch') return { label: 'Spa Session', tone: 'calm' };
  if (animState === 'walk' || animState === 'jump') return { label: 'Patrolling Room', tone: 'hunter' };
  return { label: 'Cozy & Curious', tone: 'calm' };
}
