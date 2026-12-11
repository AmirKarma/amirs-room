import { createClient } from '@supabase/supabase-js';
import { isPublishableSupabaseKey } from './supabaseKey';
import type { FrameCrop } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
export const backendConfigured = !!url && !!key && isPublishableSupabaseKey(key) && (() => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(parsed.hostname);
  } catch { return false; }
})();

export const studioClient = backendConfigured ? createClient(url!, key!, { auth: { storageKey: 'amirs-room-studio' } }) : null;
export const galleryClient = backendConfigured ? createClient(url!, key!, {
  auth: { storageKey: 'amirs-room-public-gallery', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
}) : null;
export const mediaBucket = 'memories';

export interface Memory {
  id: string;
  title: string;
  location: string;
  capture_date: string;
  story: string;
  alt_text: string;
  asset_revision: string;
  asset_format: 'webp' | 'jpg';
  width: number;
  height: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}
export interface MemoryFrame {
  slot: number;
  memory_id: string | null;
  fit: FrameCrop['fit'];
  crop_x: number;
  crop_y: number;
  zoom: number;
}
export const variants = ['thumb', 'room', 'detail'] as const;
export type MediaVariant = typeof variants[number];
export const assetPath = (m: Pick<Memory, 'id' | 'asset_revision' | 'asset_format'>, variant: MediaVariant) =>
  `${m.id}/${m.asset_revision}/${variant}.${m.asset_format}`;
export const cropFromFrame = (frame: MemoryFrame): FrameCrop =>
  ({ fit: frame.fit, x: frame.crop_x, y: frame.crop_y, zoom: frame.zoom });
