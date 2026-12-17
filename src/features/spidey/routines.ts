/** Pure Spider-Man comedy routine schedule & timed quip copy. */
export const SPIDEY_ROUTINES = [
  { id: 'room-tour', duration: 7.05 },
  { id: 'slingshot', duration: 7.45 },
  { id: 'wall-crawl', duration: 7.25 },
  { id: 'spider-verse', duration: 7.15 },
] as const;

export function getRoutineQuip(variant: number, t: number, reduced: boolean): string | null {
  if (reduced) return t > 0.12 && t < 2.0 ? 'Friendly neighborhood shelf ornament.' : null;
  if (variant === 0) {
    if (t >= 0.12 && t < 1.35) return 'Wait—my Spider-Sense is tingling…';
    if (t >= 3.05 && t < 4.95) return 'Friendly neighborhood room tour!';
    return null;
  }
  if (variant === 1) {
    if (t >= 0.80 && t < 2.05) return 'Come on… not in front of guests…';
    if (t >= 2.20 && t < 4.45) return 'WHOA—DOUBLE WEB!! OKAY IT WORKS!!';
    if (t >= 6.35 && t < 7.35) return 'Totally meant to do that.';
    return null;
  }
  if (variant === 2) {
    if (t >= 0.12 && t < 1.35) return 'Shh… is Zuckerwatte watching me?';
    if (t >= 1.45 && t < 2.55) return 'Wall-crawl mode: stealthy.';
    if (t >= 3.15 && t < 4.90) return 'Tell her I’m just plastic.';
    return null;
  }
  if (t >= 0.10 && t < 1.25) return '3.40 m ceiling. Watch this.';
  if (t >= 2.75 && t < 4.55) return 'Don’t tell Amir I touched his vinyls.';
  if (t >= 6.15 && t < 7.05) return 'Nailed it.';
  return null;
}
