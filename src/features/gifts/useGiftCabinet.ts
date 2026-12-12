import { useEffect, useState } from 'react';
import { galleryClient } from '../memories/backend';
import { paypalMeLink, type PublishedGift } from './catalog';

type MemoryRow = {
  id: string; name: string; story: string; model: PublishedGift['model'];
  slot: PublishedGift['slot']; public_name: string | null; message: string;
  received_on: string | null; model_path: string | null; photo_path: string | null;
  rotation: number; scale: number;
};

const empty = { memories: [] as PublishedGift[], paypalMe: null as string | null };
export function useGiftCabinet(enabled: boolean) {
  const [feed, setFeed] = useState(empty);
  useEffect(() => {
    const client = galleryClient;
    if (!client || !enabled) return;
    let active = true;
    let pending = false;
    async function refresh() {
      if (!client || pending || document.hidden) return;
      pending = true;
      try {
        await Promise.allSettled([
          Promise.resolve(client.rpc('room_gift_memories_public')).then(result => {
            if (!active || result.error || !Array.isArray(result.data)) return;
            const memories = (result.data as MemoryRow[]).map(row => ({
              id: row.id, name: row.name, story: row.story, model: row.model, slot: row.slot,
              publicName: row.public_name ?? undefined, message: row.message || undefined,
              receivedOn: row.received_on ?? undefined, modelUrl: row.model_path ?? undefined,
              photoPath: row.photo_path ?? undefined, rotation: row.rotation, scale: row.scale,
            }));
            setFeed(current => JSON.stringify(current.memories) === JSON.stringify(memories)
              ? current : { ...current, memories });
          }),
          Promise.resolve(client.rpc('room_gift_link_public')).then(result => {
            if (!active || result.error) return;
            const paypalMe = typeof result.data === 'string' ? paypalMeLink(result.data) : null;
            setFeed(current => current.paypalMe === paypalMe ? current : { ...current, paypalMe });
          }),
        ]);
      } finally { pending = false; }
    }
    void refresh();
    const timer = window.setInterval(refresh, 25000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [enabled]);
  return feed;
}
