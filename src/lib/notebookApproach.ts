import type { ScreenQuad } from './tvApproach';

export type NotebookVisit = 'idle' | 'approach' | 'open' | 'close' | 'return';

export interface NotebookSpreadProjection {
  quad: ScreenQuad;
  widthPx: number;
  heightPx: number;
  centerX: number;
  centerY: number;
}

export const NOTEBOOK_APPROACH_MS = 1150;
export const NOTEBOOK_CLOSE_MS = 480;
export const NOTEBOOK_RETURN_MS = 1020;

export const NOTEBOOK_SPREAD_ASPECT = 1.42; // 2 facing pages width / height

export function isPortraitNotebook(width: number, height: number): boolean {
  return width <= 768 && width < height;
}
