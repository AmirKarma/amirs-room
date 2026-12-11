import { useEffect, useState } from 'react';
import { galleryClient } from '../memories/backend';
import { DEFAULT_DESKTOP, type DesktopSettings } from './socialLinks';

export function usePublishedDesktop(active: boolean) {
  const [settings, setSettings] = useState(DEFAULT_DESKTOP);
  useEffect(() => {
    const client = galleryClient;
    if (!active || !client) return;
    let pending: AbortController | undefined;
    function refresh() {
      if (document.hidden || !client) return;
      pending?.abort();
      const request = new AbortController();
      pending = request;
      void client.rpc('room_desktop_public').abortSignal(request.signal).then(({ data, error }) => {
        if (!request.signal.aborted && !error && data?.apps) setSettings(data as DesktopSettings);
      });
    }
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      pending?.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [active]);
  return settings;
}
