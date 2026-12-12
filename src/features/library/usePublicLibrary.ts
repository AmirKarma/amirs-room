import { useEffect, useState } from 'react';
import { galleryClient } from '../memories/backend';
import { defaultLibrary, readLibrarySettings } from './librarySettings';

export function usePublicLibrary(enabled: boolean) {
  const [settings, setSettings] = useState(defaultLibrary);
  useEffect(() => {
    if (!enabled || !galleryClient) return;
    const request = new AbortController();
    void galleryClient.rpc('room_library_public').abortSignal(request.signal).then(({ data, error }) => {
      if (!request.signal.aborted && !error) setSettings(readLibrarySettings(data));
    });
    return () => request.abort();
  }, [enabled]);
  return settings;
}
