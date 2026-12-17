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

export interface NotebookPenProjection {
  x: number;
  y: number;
  lengthPx: number;
  angleDeg: number;
  visible: boolean;
}

export interface NotebookSpreadProjection {
  quad: ScreenQuad;
  widthPx: number;
  heightPx: number;
  ribbon: { x: number; y: number };
  pulseRibbon: () => void;
  pen: NotebookPenProjection;
  triggerPenClick: () => void;
}

export function computePenScreenBounds(
  tail: { x: number; y: number; ndcZ?: number },
  tip: { x: number; y: number; ndcZ?: number },
  viewportWidth: number,
  viewportHeight: number,
): NotebookPenProjection {
  const dx = tip.x - tail.x;
  const dy = tip.y - tail.y;
  const lengthPx = Math.hypot(dx, dy);
  const x = (tail.x + tip.x) * 0.5;
  const y = (tail.y + tip.y) * 0.5;
  const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
  const inFront = (tail.ndcZ ?? 0) <= 1 && (tip.ndcZ ?? 0) <= 1;
  const margin = 18;
  const minX = Math.min(tail.x, tip.x);
  const maxX = Math.max(tail.x, tip.x);
  const minY = Math.min(tail.y, tip.y);
  const maxY = Math.max(tail.y, tip.y);
  const visible = inFront
    && lengthPx >= 24
    && maxX >= margin
    && minX <= viewportWidth - margin
    && maxY >= margin
    && minY <= viewportHeight - margin;
  return { x, y, lengthPx, angleDeg, visible };
}

export const NOTEBOOK_APPROACH_MS = 1150;
export const NOTEBOOK_OPEN_MS = 940;
export const NOTEBOOK_CLOSE_MS = 480;
export const NOTEBOOK_RETURN_MS = 1020;

export const NOTEBOOK_SPREAD_ASPECT = 1.42; // 2 facing pages width / height

export function isPortraitNotebook(width: number, height: number): boolean {
  return width <= 768 && width < height;
}
