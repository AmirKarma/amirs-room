/**
 * Feature visibility flags for Amir's Room.
 * Flip `ENABLE_2D_MODE` back to `true` to restore the 2D/3D switcher and 2D illustrated scene.
 */
export const ENABLE_2D_MODE = false;

export type RenderDimension = '2d' | '3d';

/** Resolves any requested or persisted render mode while honoring `ENABLE_2D_MODE`. */
export function resolveRenderMode(requested?: string | null): RenderDimension {
  if (!ENABLE_2D_MODE) return '3d';
  return requested === '2d' ? '2d' : '3d';
}
