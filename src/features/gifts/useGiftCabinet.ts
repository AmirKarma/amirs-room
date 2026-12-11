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
        const [memories, link] = await Promise.all([
          client.rpc('room_gift_memories_public'), client.rpc('room_gift_link_public'),
        ]);
        if (!active || memories.error || link.error) return;
        const next = {
          paypalMe: typeof link.data === 'string' ? paypalMeLink(link.data) : null,
          memories: (memories.data as MemoryRow[]).map(row => ({
            id: row.id, name: row.name, story: row.story, model: row.model, slot: row.slot,
            publicName: row.public_name ?? undefined, message: row.message || undefined,
            receivedOn: row.received_on ?? undefined, modelUrl: row.model_path ?? undefined,
            photoPath: row.photo_path ?? undefined, rotation: row.rotation, scale: row.scale,
          })),
        };
        setFeed(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
      } catch {
        // Keep the last published feed, or the empty shelf if the network is down.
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
