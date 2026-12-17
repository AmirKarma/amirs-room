import { useEffect, useState } from 'react';
import { galleryClient } from '../memories/backend';
import { defaultLibrary, readLibrarySettings } from './librarySettings';

export function usePublicLibrary(enabled: boolean) {
  const [settings, setSettings] = useState(defaultLibrary);
  useEffect(() => {
    const client = galleryClient;
    if (!enabled || !client) return;
    const request = new AbortController();
    let retryTimer: number | undefined;

    const load = (attempt: number) => {
      void client
        .rpc('room_library_public')
        .abortSignal(request.signal)
        .then(
          ({ data, error }) => {
            if (request.signal.aborted) return;
            if (!error && data) {
              setSettings(readLibrarySettings(data));
            } else if (attempt < 2) {
              retryTimer = window.setTimeout(() => load(attempt + 1), 1200);
            }
          },
          () => {
            if (!request.signal.aborted && attempt < 2) {
              retryTimer = window.setTimeout(() => load(attempt + 1), 1200);
            }
          },
        );
    };

    load(1);
    return () => {
      request.abort();
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
    };
  }, [enabled]);
  return settings;
}
