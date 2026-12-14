import { getGraphicsPreference, type GraphicsPreference } from './graphicsPreference.ts';

export type QualityTier = 'high' | 'balanced' | 'low';

export interface QualityProfile {
  tier: QualityTier;
  pixelRatio: number;
  shadowMapSize: number;
  maxAnisotropy: number;
  tvIntervalSec: number;
}

const tiers: QualityTier[] = ['high', 'balanced', 'low'];

function isSafariWebKit() {
  const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
  return /^((?!chrome|android|crios|fxios).)*safari/i.test(ua);
}

function profileFor(tier: QualityTier): QualityProfile {
  const dpr = window.devicePixelRatio || 1;
  const safari = isSafariWebKit();
  if (tier === 'high') {
    return {
      tier,
      pixelRatio: Math.min(dpr, safari ? 1.5 : 2),
      shadowMapSize: safari ? 1024 : 2048,
      maxAnisotropy: safari ? 2 : 4,
      tvIntervalSec: .032,
    };
  }
  if (tier === 'balanced') {
    return {
      tier,
      pixelRatio: Math.min(dpr, safari ? 1.15 : 1.35),
      shadowMapSize: safari ? 512 : 1024,
      maxAnisotropy: 2,
      tvIntervalSec: .05,
    };
  }
  return { tier, pixelRatio: Math.min(dpr, 1), shadowMapSize: 512, maxAnisotropy: 2, tvIntervalSec: .066 };
}

function isCompact(width: number) {
  return width < 768 || window.matchMedia('(pointer: coarse)').matches;
}

export function getInitialQualityProfile(width: number): QualityProfile {
  const preference = getGraphicsPreference();
  if (preference !== 'automatic') return profileFor(preference);
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (cores <= 2 || (memory !== undefined && memory <= 2)) return profileFor('low');
  return profileFor(isCompact(width) || (memory !== undefined && memory <= 4) ? 'balanced' : 'high');
}

/** Use separate down/up thresholds and wait longer before attempting to recover. */
export function createAdaptiveQualityMonitor(initial: QualityProfile, width: number) {
  let profile = initial;
  let mode = getGraphicsPreference();
  let elapsed = 0;
  let slow = 0;
  let fast = 0;
  let cooldown = 0;
  let highest = isCompact(width) ? 1 : 0;

  function reset() { elapsed = slow = fast = 0; }

  return {
    recordFrame(ms: number, changingView: boolean): QualityProfile | undefined {
      if (mode !== 'automatic' || ms <= 0 || ms > 250 || changingView) {
        reset();
        return;
      }
      cooldown = Math.max(0, cooldown - ms);
      if (cooldown > 0) return;
      elapsed += ms;
      // 30 fps is a useful floor on compact devices. Capable desktop stays tuned for 60 fps.
      const threshold = highest === 1 ? 36 : 24;
      if (ms > threshold) slow += ms;
      if (ms <= 19) fast += ms;
      if (elapsed < 3000) return;
      const index = tiers.indexOf(profile.tier);
      let next = index;
      if (slow / elapsed > .4 && index < tiers.length - 1) next++;
      else if (elapsed >= 11000 && fast / elapsed > .94 && index > highest) next--;
      else if (elapsed < 11000 && fast / elapsed > .94 && index > highest) return;
      reset();
      if (next === index) return;
      cooldown = next > index ? 6000 : 16000;
      profile = profileFor(tiers[next]);
      return profile;
    },
    setPreference(preference: GraphicsPreference, viewportWidth: number) {
      mode = preference;
      highest = isCompact(viewportWidth) ? 1 : 0;
      reset();
      cooldown = 0;
      profile = getInitialQualityProfile(viewportWidth);
      return profile;
    },
    getProfile: () => profile,
  };
}
