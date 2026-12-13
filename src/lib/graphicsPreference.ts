export const GRAPHICS_PREFERENCES = ['automatic', 'high', 'balanced', 'low'] as const;
export type GraphicsPreference = typeof GRAPHICS_PREFERENCES[number];

const key = 'amirs-room-graphics';
const change = 'amirs-room:graphics';
let current: GraphicsPreference | undefined;

export function getGraphicsPreference(): GraphicsPreference {
  if (current) return current;
  try {
    const saved = localStorage.getItem(key);
    if (GRAPHICS_PREFERENCES.some(value => value === saved)) return saved as GraphicsPreference;
  } catch {
    // The preference still works for the current page when storage is disabled.
  }
  return 'automatic';
}

export function setGraphicsPreference(preference: GraphicsPreference) {
  current = preference;
  try { localStorage.setItem(key, preference); } catch { /* Session preference stays available. */ }
  window.dispatchEvent(new Event(change));
}

export function onGraphicsPreferenceChange(listener: () => void) {
  window.addEventListener(change, listener);
  return () => window.removeEventListener(change, listener);
}
