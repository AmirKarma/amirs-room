import type { NavNode } from './liliNavGraph';
import type { SleepPosture } from './zuckerwatteSleep';
import type { ZuckerwatteHeight } from './zuckerwatteSurfaces';

export type RestSurface = 'floor' | 'mattress' | 'blanket' | 'chair' | 'stool' | 'window';
type Point = readonly [forward: number, across: number];
type Footprint = { loads: readonly Point[]; length: number; width: number };

const TURN_CANDIDATES = [0, Math.PI / 8, -Math.PI / 8, Math.PI / 4, -Math.PI / 4];
// Footprints in meters relative to the rig origin, measured with the current
// body scale. Loads cover the grounded subset, rather than both raised paws.
const FOOTPRINTS: Record<SleepPosture, Footprint> = {
  curled: { length: .31, width: .22, loads: [[-.09, .02], [-.07, -.05], [.02, .05], [.06, .09]] },
  loaf: { length: .29, width: .19, loads: [[-.085, -.04], [-.085, .04], [.03, -.03], [.03, .03]] },
  chin_down: { length: .34, width: .23, loads: [[-.08, -.04], [-.08, .05], [.04, 0], [.10, -.05], [.11, .04]] },
  side: { length: .38, width: .27, loads: [[-.12, .08], [-.04, .10], [.03, .11], [.10, .12]] },
  extended: { length: .48, width: .26, loads: [[-.16, .02], [-.08, -.05], [.05, -.06], [.15, .02]] },
};
const COMPATIBLE: Record<RestSurface, readonly SleepPosture[]> = {
  floor: ['curled', 'loaf', 'chin_down', 'side', 'extended'],
  mattress: ['curled', 'loaf', 'chin_down', 'side', 'extended'],
  blanket: ['curled', 'loaf', 'chin_down', 'extended'],
  chair: ['curled', 'loaf'],
  stool: ['curled', 'loaf'],
  window: [],
};

export interface RestFit {
  posture: SleepPosture;
  yaw: number;
  supportArea: number;
  slope: number;
  relief: number;
  cost: number;
}

export function restSurface(node: NavNode): RestSurface {
  return node.surface === 'bed' ? node.id === 'bed_foot' ? 'blanket' : 'mattress' : node.surface;
}

/** Probe the proposed resting area once at planning time, using the same mesh
 * height cache as locomotion. Reject missing support and pronounced crests. */
export function findRestFits(
  node: NavNode,
  x: number,
  z: number,
  yaw: number,
  height?: ZuckerwatteHeight,
  allowTurn = true,
): RestFit[] {
  const surface = restSurface(node);
  const candidates: RestFit[] = [];
  for (const posture of COMPATIBLE[surface]) {
    const { length, width, loads } = FOOTPRINTS[posture];
    let best: RestFit | undefined;
    for (const turn of allowTurn ? TURN_CANDIDATES : [0]) {
      const angle = yaw + turn;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const sample = (u: number, v: number) => height
        ? height(node.surface, x + cos * u + sin * v, z - sin * u + cos * v) : node.y;
      const middle = sample(0, 0);
      if (middle === undefined) continue;
      const front = sample(length * .35, 0);
      const rear = sample(-length * .35, 0);
      const left = sample(0, -width * .35);
      const right = sample(0, width * .35);
      if (front === undefined || rear === undefined || left === undefined || right === undefined) continue;
      const pitch = (front - rear) / (.7 * length);
      const roll = (right - left) / (.7 * width);
      const slope = Math.hypot(pitch, roll);
      if (slope > (surface === 'floor' ? .20 : .35)) continue;
      let relief = 0;
      let covered = 0;
      let obstruction = false;
      for (const u of [-length * .46, 0, length * .46]) {
        for (const v of [-width * .42, 0, width * .42]) {
          const value = sample(u, v);
          if (value === undefined) continue;
          covered++;
          const residual = value - (middle + pitch * u + roll * v);
          if (residual > .045) obstruction = true;
          relief = Math.max(relief, Math.abs(residual));
        }
      }
      if (obstruction || covered < (surface === 'floor' || surface === 'mattress' ? 8 : 9)) continue;
      if (loads.some(([u, v]) => {
        const value = sample(u, v);
        return value === undefined || Math.abs(value - middle - pitch * u - roll * v) > .028;
      })) continue;
      if (relief > .048) continue;
      const fit = {
        posture, yaw: angle, supportArea: length * width * covered / 9,
        slope, relief, cost: relief * 12 + slope + Math.abs(turn) * .45,
      };
      if (!best || fit.cost < best.cost) best = fit;
    }
    if (best) candidates.push(best);
  }
  return candidates;
}
