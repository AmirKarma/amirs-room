import { useEffect, useRef, useState } from 'react';
import type { GalleryPrint } from './types';
import { assetPath, cropFromFrame, galleryClient, mediaBucket, type Memory, type MemoryFrame } from './backend';

export function usePublishedGallery(selected: number | 'wall' | null, enabled: boolean) {
  const [rooms, setRooms] = useState<GalleryPrint[]>([]);
  const [detail, setDetail] = useState<{ id: string; key: string; url: string }>();
  const assets = useRef(new Map<string, string>());
  const entries = useRef(new Map<string, Memory>());

  useEffect(() => {
    const client = galleryClient;
    if (!client || !enabled) return;
    let stopped = false;
    let loading = false;
    const cache = assets.current;
    const published = entries.current;
    const clear = () => {
      cache.forEach(URL.revokeObjectURL);
      cache.clear();
      published.clear();
    };
    const refresh = async () => {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const { data, error } = await client.from('memory_frames').select('*,memory:memories!inner(*)').eq('memory.published', true);
        if (stopped) return;
        if (error) throw error;
        const incoming = data as (MemoryFrame & { memory: Memory })[];
        const prints = await Promise.all(incoming.map(async frame => {
          const photo = frame.memory;
          const path = assetPath(photo, 'room');
          let local = cache.get(path);
          if (!local) {
            const { data: blob } = await client.storage.from(mediaBucket).download(path);
            if (!blob || stopped) return;
            local = URL.createObjectURL(blob);
            cache.set(path, local);
          }
          return { slot: frame.slot, id: photo.id, title: photo.title, date: photo.capture_date,
            location: photo.location, story: photo.story, alt: photo.alt_text, imageUrl: local, crop: cropFromFrame(frame) };
        }));
        if (stopped) return;
        const shown = prints.filter(print => print !== undefined);
        const current = new Set(incoming.map(frame => assetPath(frame.memory, 'room')));
        cache.forEach((value, key) => { if (!current.has(key)) { URL.revokeObjectURL(value); cache.delete(key); } });
        published.clear();
        incoming.forEach(frame => published.set(frame.memory.id, frame.memory));
        setRooms(previous => JSON.stringify(previous) === JSON.stringify(shown) ? previous : shown);
      } catch {
        if (!stopped) { clear(); setRooms([]); }
      } finally { loading = false; }
    };
    void refresh();
    const interval = window.setInterval(refresh, 20000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      stopped = true;
      clear();
      setRooms([]);
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [enabled]);

  const selectedPrint = rooms.find(print => print.slot === selected);
  const selectedMemory = selectedPrint && entries.current.get(selectedPrint.id);
  const path = selectedMemory && assetPath(selectedMemory, 'detail');
  const id = selectedPrint?.id;
  useEffect(() => {
    if (!galleryClient || !id || !path) return;
    let active = true;
    let url = '';
    void galleryClient.storage.from(mediaBucket).download(path).then(({ data }) => {
      if (data && active) {
        url = URL.createObjectURL(data);
        setDetail({ id, key: path, url });
      }
    }).catch(() => {});
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [id, path]);
  return rooms.map(print => print.id === id && detail?.key === path && detail?.id === id
    ? { ...print, detailUrl: detail?.url } : print);
}
