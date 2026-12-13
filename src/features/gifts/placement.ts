import { ROOM_D, ROOM_W } from '../../lib/iso';
import type { PublishedGift } from './catalog';
import { cabinetShelfPoint } from './cabinet';

export const PLACEMENT_ORIGINS: Record<string, [number, number, number]> = {
  sill: [3.175, .972, .044],
  desk: [2.20, .782, .24],
  rug: [3.94, .031, 4.64],
  console: [3.80, .633, 5.82],
  bookshelf: [.958, .50, 5.96],
  poster: [ROOM_W - .05, 1.53, 1.55],
};

export const giftSlotScale = (slot: string) => slot === 'bookshelf' ? .55 : slot === 'sill' ? .64 : slot === 'desk' ? .77 : 1;

export function roomGiftPosition(gift: PublishedGift, cabinetPoint?: (point: ReturnType<typeof cabinetShelfPoint>) => {
  x: number; y: number; z: number;
}) {
  const base = PLACEMENT_ORIGINS[gift.slot];
  if (base) return [base[0] - ROOM_W / 2, base[1], base[2] - ROOM_D / 2] as const;
  if (!cabinetPoint) return null;
  const local = cabinetShelfPoint(0);
  const result = cabinetPoint(local);
  return [result.x, result.y, result.z] as const;
}

export const GIFT_PREVIEW_KEY = 'amirs-room:gift-placement-preview';

export function readGiftPreview() {
  if (!new URLSearchParams(location.search).has('gift-preview')) return undefined;
  try {
    const value = JSON.parse(localStorage.getItem(GIFT_PREVIEW_KEY) ?? 'null') as PublishedGift | null;
    return value?.id && Number.isFinite(value.rotation) && Number.isFinite(value.scale) ? value : undefined;
  } catch { return undefined; }
}
