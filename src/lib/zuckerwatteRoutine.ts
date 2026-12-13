import type { TimePhase } from './frankfurtTime';

export const CAT_ROUTINE = {
  morning: { sleep: .76, groom: 1.65, window: 1.4, explore: 1.28, move: 1.05, nap: [105, 235] },
  afternoon: { sleep: 1, groom: 1.15, window: 1.25, explore: 1.05, move: 1.05, nap: [145, 325] },
  twilight: { sleep: 1.25, groom: .88, window: .65, explore: 1.1, move: .82, nap: [195, 405] },
  midnight: { sleep: 1.85, groom: .55, window: .3, explore: .52, move: .54, nap: [265, 530] },
} as const satisfies Record<TimePhase, {
  sleep: number; groom: number; window: number; explore: number; move: number;
  nap: readonly [number, number];
}>;

export type CatWake = 'peek' | 'observe' | 'reposition' | 'yawn' | 'stretch' | 'leave';

export function chooseCatWake(
  random: number, phase: TimePhase, energy: number, compact: boolean, canReposition: boolean, previous?: CatWake,
): CatWake {
  const quiet = phase === 'midnight' ? 1.7 : phase === 'twilight' ? 1.25 : 1;
  const options: [CatWake, number][] = [
    ['peek', (1.5 - energy) * quiet],
    ['observe', .95],
    ['reposition', canReposition ? .85 * quiet : 0],
    ['yawn', compact ? .9 : .65],
    ['stretch', compact ? 0 : phase === 'morning' ? 1.6 : .88],
    ['leave', (.25 + energy) / quiet],
  ];
  const weights = options.map(([name, weight]) => weight * (name === previous ? .3 : 1));
  let draw = random * weights.reduce((sum, weight) => sum + weight, 0);
  for (let i = 0; i < options.length; i++) {
    draw -= weights[i];
    if (draw < 0) return options[i][0];
  }
  return 'observe';
}
