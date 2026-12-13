import type { ScreenQuad } from './tvApproach';

export interface NotebookTurnInk {
  front: HTMLCanvasElement;
  reverse: HTMLCanvasElement;
  underneath: HTMLCanvasElement;
}

export interface NotebookPageGrip {
  row: number;
  vertical: number;
  strength: number;
}

export type NotebookTurnFrame = (progress: number, direction: 1 | -1, ink?: NotebookTurnInk, grip?: NotebookPageGrip, afterDraw?: () => void) => void;

export type NotebookVisit = 'idle' | 'approach' | 'open' | 'close' | 'return';

export interface NotebookSpreadProjection {
  quad: ScreenQuad;
  widthPx: number;
  heightPx: number;
  ribbon: { x: number; y: number };
  pulseRibbon: () => void;
}

export const NOTEBOOK_APPROACH_MS = 1150;
export const NOTEBOOK_OPEN_MS = 940;
export const NOTEBOOK_CLOSE_MS = 480;
export const NOTEBOOK_RETURN_MS = 1020;

export const NOTEBOOK_SPREAD_ASPECT = 1.42; // 2 facing pages width / height

export function isPortraitNotebook(width: number, height: number): boolean {
  return width <= 768 && width < height;
}
