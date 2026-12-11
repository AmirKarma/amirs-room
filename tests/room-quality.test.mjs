import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdaptiveQualityMonitor, getInitialQualityProfile } from '../src/lib/adaptiveQuality3d.ts';
import { getGraphicsPreference, setGraphicsPreference } from '../src/lib/graphicsPreference.ts';

const viewport = new EventTarget();
viewport.devicePixelRatio = 3;
let coarsePointer = false;
viewport.matchMedia = () => ({ matches: coarsePointer });
const stored = new Map();

Object.defineProperties(globalThis, {
  window: { value: viewport, configurable: true },
  navigator: { value: { hardwareConcurrency: 8 }, configurable: true },
  localStorage: {
    value: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
    configurable: true,
  },
});

function schedule(monitor, frameMs, duration, changingView = false) {
  for (let t = 0; t < duration; t += frameMs) monitor.recordFrame(frameMs, changingView);
}

test('automatic graphics adapts multiple steps and recovers after longer stable windows', () => {
  setGraphicsPreference('automatic');
  const monitor = createAdaptiveQualityMonitor(getInitialQualityProfile(1366), 1366);
  assert.equal(monitor.getProfile().tier, 'high');
  schedule(monitor, 45, 6000, true);
  assert.equal(monitor.getProfile().tier, 'high');
  schedule(monitor, 45, 3200);
  assert.equal(monitor.getProfile().tier, 'balanced');
  schedule(monitor, 45, 9500);
  assert.equal(monitor.getProfile().tier, 'low');
  schedule(monitor, 16, 14500);
  assert.equal(monitor.getProfile().tier, 'low');
  schedule(monitor, 16, 2800);
  assert.equal(monitor.getProfile().tier, 'balanced');
  schedule(monitor, 16, 28000);
  assert.equal(monitor.getProfile().tier, 'high');
});

test('compact defaults work without deviceMemory and explicit preferences stay pinned', () => {
  setGraphicsPreference('automatic');
  coarsePointer = true;
  const initial = getInitialQualityProfile(900);
  assert.equal(initial.tier, 'balanced');
  assert.equal(initial.pixelRatio, 1.35);
  const monitor = createAdaptiveQualityMonitor(initial, 900);
  schedule(monitor, 45, 3500);
  assert.equal(monitor.getProfile().tier, 'low');
  schedule(monitor, 16, 50000);
  assert.equal(monitor.getProfile().tier, 'balanced');

  setGraphicsPreference('high');
  monitor.setPreference(getGraphicsPreference(), 900);
  schedule(monitor, 49, 35000);
  assert.equal(monitor.getProfile().tier, 'high');
  assert.ok([...stored.values()].includes('high'));
});
