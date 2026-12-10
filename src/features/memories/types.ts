export interface FrameCrop {
  fit: 'cover' | 'contain';
  x: number;
  y: number;
  zoom: number;
}

export const defaultCrop: FrameCrop = { fit: 'cover', x: .5, y: .5, zoom: 1 };

export interface GalleryPrint {
  slot: number;
  id: string;
  title: string;
  date: string;
  location: string;
  story: string;
  alt: string;
  imageUrl: string;
  detailUrl?: string;
  crop?: FrameCrop;
}

/** Compute the drawn rectangle once for both the canvas print and the studio preview. */
export function printRect(width: number, height: number, imageWidth: number, imageHeight: number, crop = defaultCrop) {
  const scale = (crop.fit === 'contain' ? Math.min : Math.max)(width / imageWidth, height / imageHeight) * crop.zoom;
  const w = imageWidth * scale, h = imageHeight * scale;
  return { w, h, x: (width - w) * crop.x, y: (height - h) * crop.y };
}

export const OPEN_SPATIAL_GALLERY = 'amirs-room:open-gallery';
