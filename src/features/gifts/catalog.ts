export const GIFT_MODELS = ['plant', 'mug', 'yarn', 'candle', 'vinyl', 'print', 'hare', 'lamp'] as const;
export type GiftModel = (typeof GIFT_MODELS)[number];

export const GIFT_SLOTS = [
  { id: 'cabinet', label: 'In the cabinet' },
  { id: 'sill', label: 'On the windowsill' },
  { id: 'desk', label: 'On the writing desk' },
  { id: 'rug', label: 'Beside the rug' },
  { id: 'console', label: 'On the TV console' },
  { id: 'bookshelf', label: 'On the bookshelf' },
  { id: 'poster', label: 'On the right wall' },
] as const;
export type GiftSlot = (typeof GIFT_SLOTS)[number]['id'];
export const slotName = (id: GiftSlot) => GIFT_SLOTS.find(slot => slot.id === id)?.label;

export type PublishedGift = {
  id: string;
  name: string;
  story: string;
  model: GiftModel | null;
  slot: GiftSlot;
  publicName?: string;
  message?: string;
  receivedOn?: string;
  modelUrl?: string;
  photoPath?: string;
  rotation: number;
  scale: number;
};

export function paypalMeLink(value: string) {
  const match = /^(?:https:\/\/)?(?:www\.)?paypal\.me\/([A-Za-z0-9]{1,60})\/?$/i.exec(value.trim());
  return match ? 'https://paypal.me/' + match[1] : null;
}
