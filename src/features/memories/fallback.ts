import photos from '../../content/photos.json';
import type { GalleryPrint } from './types';

export const fallbackPrints: GalleryPrint[] = photos.map((photo, slot) => ({
  slot, id: photo.id, title: photo.title, date: photo.date, location: photo.location,
  story: photo.backNote, alt: photo.caption, imageUrl: '',
}));
