import { useEffect, useState } from 'react';
import { studioClient } from '../memories/backend';
import type { PublishedGift } from './catalog';
import { GIFT_PREVIEW_KEY, readGiftPreview } from './placement';

export function useGiftPreview(enabled: boolean) {
  const [preview, setPreview] = useState<PublishedGift>();
  useEffect(() => {
    const client = studioClient;
    if (!client || !enabled || !new URLSearchParams(location.search).has('gift-preview')) return;
    let active = true;
    let generation = 0;
    async function refresh() {
      if (!client) return;
      const attempt = ++generation;
      const { data: session } = await client.auth.getSession();
      if (!active || attempt !== generation) return;
      if (!session.session) { setPreview(undefined); return; }
      const { data, error } = await client.rpc('is_studio_owner');
      if (active && attempt === generation) setPreview(!error && data === true ? readGiftPreview() : undefined);
    }
    const listener = (event: StorageEvent) => { if (event.key === GIFT_PREVIEW_KEY) void refresh(); };
    const { data: { subscription } } = client.auth.onAuthStateChange(() => { queueMicrotask(() => { if (active) void refresh(); }); });
    window.addEventListener('storage', listener);
    return () => { active = false; subscription.unsubscribe(); window.removeEventListener('storage', listener); };
  }, [enabled]);
  return preview;
}
