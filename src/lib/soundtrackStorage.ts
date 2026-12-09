const key = 'amirs-room.soundtrack.v1';

interface SoundtrackPreferences {
  trackId?: string;
  previewId?: string;
  collection?: string;
  volume?: number;
  positions?: Record<string, number>;
}

export function readSoundtrack(): SoundtrackPreferences {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
    return saved && typeof saved === 'object' ? saved as SoundtrackPreferences : {};
  } catch {
    return {};
  }
}

export function saveSoundtrack(changes: SoundtrackPreferences) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...readSoundtrack(), ...changes }));
  } catch {
    // The deck remains usable when cookies or storage are blocked.
  }
}

export function readPosition(id: string) {
  const value = readSoundtrack().positions?.[id];
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

export function savePosition(id: string, seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0 || Math.floor(seconds) === readPosition(id)) return;
  saveSoundtrack({ positions: { ...readSoundtrack().positions, [id]: Math.floor(seconds) } });
}
