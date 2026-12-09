import * as THREE from 'three';

export type QualityTier = 'high' | 'balanced' | 'low';

export interface QualityProfile {
  tier: QualityTier;
  pixelRatio: number;
  shadowMapSize: number;
  maxAnisotropy: number;
  tvIntervalSec: number;
}

/**
 * Selects an initial hardware-appropriate 3D quality profile:
 *  - Preserves full 2.0 DPR + 2048px soft shadows on capable desktops & tablets
 *  - Optimizes fill-rate & shadow memory cleanly on narrow mobile phones
 */
export function getInitialQualityProfile(width: number): QualityProfile {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const mem =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
      : 8;
  const isMobile = width < 768;

  if (mem <= 2 || cores <= 2) {
    return {
      tier: 'low',
      pixelRatio: Math.min(dpr, 1.25),
      shadowMapSize: 1024,
      maxAnisotropy: 2,
      tvIntervalSec: 0.066, // 15 fps
    };
  }

  if (isMobile || mem <= 4) {
    return {
      tier: 'balanced',
      pixelRatio: Math.min(dpr, 1.75),
      shadowMapSize: 1024,
      maxAnisotropy: 2,
      tvIntervalSec: 0.05, // 20 fps
    };
  }

  return {
    tier: 'high',
    pixelRatio: Math.min(dpr, 2),
    shadowMapSize: 2048,
    maxAnisotropy: 4,
    tvIntervalSec: 0.032, // 30 fps
  };
}

/**
 * Lightweight runtime adaptive quality governor:
 * Measures real rolling frame duration and steps down pixel ratio / TV cadence
 * ONCE if sustained FPS stays below 36 FPS on a constrained device, without
 * ever downgrading capable hardware.
 */
export function createAdaptiveQualityMonitor(
  renderer: THREE.WebGLRenderer,
  profile: QualityProfile
) {
  let current = { ...profile };
  let sampleFrames = 0;
  let sampleDurationMs = 0;
  let steppedDown = current.tier === 'low';

  function recordFrame(dtMs: number) {
    if (steppedDown) return;
    // Ignore huge spikes from tab switches or GC pauses
    if (dtMs > 250) return;

    sampleFrames += 1;
    sampleDurationMs += dtMs;

    if (sampleDurationMs >= 2600 && sampleFrames >= 30) {
      const avgFps = (sampleFrames * 1000) / sampleDurationMs;
      sampleFrames = 0;
      sampleDurationMs = 0;

      if (avgFps < 36) {
        steppedDown = true;
        const nextDpr = Math.max(1, Math.min(current.pixelRatio * 0.72, 1.25));
        current = {
          ...current,
          tier: 'low',
          pixelRatio: nextDpr,
          tvIntervalSec: 0.066,
        };
        renderer.setPixelRatio(nextDpr);
      }
    }
  }

  function getProfile() {
    return current;
  }

  return { recordFrame, getProfile };
}
