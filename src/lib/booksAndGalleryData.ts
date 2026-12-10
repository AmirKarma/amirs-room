import photosRaw from '../content/photos.json';

/**
 * Shared Gallery Wall & Curated Bookshelf Specifications (Single Source of Truth for 2D & 3D)
 *
 * To replace any gallery image with a real photograph or artwork:
 *   1. Place your image in /public/photos/ (e.g. /public/photos/frankfurt-sunset.jpg)
 *   2. Update `"imageUrl": "/photos/frankfurt-sunset.jpg"` in src/content/photos.json
 * Both the 3D gallery frames, the 2D gallery frames, and the Photo Wall overlay update automatically!
 */

export type FrameWoodFinish = 'walnut' | 'oak' | 'chestnut' | 'ebonized' | 'cream-wood';

export interface GalleryFrameSpec {
  id: string;
  photoIndex: number;
  title: string;
  imageUrl: string;
  /** Center position on the chimney breast wall (x = CHIMNEY_W) */
  z: number;
  y: number;
  /** Outer physical frame dimensions in meters */
  w: number;
  h: number;
  /** Frame molding rail width & depth */
  rail: number;
  depth: number;
  /** Archival passepartout mat border width inside the molding */
  mat: number;
  matColor: string;
  wood: FrameWoodFinish;
}

export const FRAME_WOOD_PALETTE: Record<
  FrameWoodFinish,
  { face: string; side: string; grain: string; highlight: string }
> = {
  walnut: { face: '#563926', side: '#3C2618', grain: '#3B2416', highlight: '#7A543B' },
  oak: { face: '#B78858', side: '#8B623A', grain: '#825934', highlight: '#D5A978' },
  chestnut: { face: '#7E4A34', side: '#5A3222', grain: '#542E1E', highlight: '#A1684D' },
  ebonized: { face: '#322D2A', side: '#1E1B19', grain: '#1A1715', highlight: '#4F4843' },
  'cream-wood': { face: '#E7DEC9', side: '#C5B89E', grain: '#B9AA8F', highlight: '#F7F1E4' },
};

const BASE = import.meta.env.BASE_URL || './';
const withBase = (p: string) =>
  /^(https?:|data:|blob:)/.test(p) ? p : `${BASE}${p.replace(/^\/+/, '')}`;

const FALLBACK_URLS = [
  'gallery/01-alpine-lake.jpg',
  'gallery/02-moon-spire.jpg',
  'gallery/03-lyon-bridge.jpg',
  'gallery/04-roemer-christmas.jpg',
  'gallery/05-main-westhafen.jpg',
  'gallery/06-mainufer-bridge.jpg',
];

const photoList = photosRaw as Array<{ id: string; title: string; imageUrl?: string }>;

function resolvePhotoUrl(idx: number): string {
  const entry = photoList[idx];
  const raw = entry?.imageUrl && entry.imageUrl.trim().length > 0 ? entry.imageUrl : FALLBACK_URLS[idx] ?? FALLBACK_URLS[0];
  return withBase(raw);
}

export const GALLERY_FRAMES: GalleryFrameSpec[] = [
  {
    id: photoList[0]?.id ?? 'mainufer-dusk',
    photoIndex: 0,
    title: photoList[0]?.title ?? 'Mainufer at Blaue Stunde',
    imageUrl: resolvePhotoUrl(0),
    z: 1.22,
    y: 1.88,
    w: 0.5,
    h: 0.62,
    rail: 0.028,
    depth: 0.036,
    mat: 0.056,
    matColor: '#F6F0E3',
    wood: 'walnut',
  },
  {
    id: photoList[1]?.id ?? 'tehran-rooftop',
    photoIndex: 1,
    title: photoList[1]?.title ?? 'Alborz before sunrise',
    imageUrl: resolvePhotoUrl(1),
    z: 1.78,
    y: 2.18,
    w: 0.36,
    h: 0.44,
    rail: 0.022,
    depth: 0.03,
    mat: 0.042,
    matColor: '#FAF5EA',
    wood: 'oak',
  },
  {
    id: photoList[2]?.id ?? 'lili-sunbeam',
    photoIndex: 2,
    title: photoList[2]?.title ?? 'Lili claiming the oak sunbeam',
    imageUrl: resolvePhotoUrl(2),
    z: 1.8,
    y: 1.66,
    w: 0.44,
    h: 0.34,
    rail: 0.023,
    depth: 0.032,
    mat: 0.038,
    matColor: '#F5EFE0',
    wood: 'chestnut',
  },
  {
    id: photoList[3]?.id ?? 'heidelberg-bridge',
    photoIndex: 3,
    title: photoList[3]?.title ?? 'Rainy Sunday on the Neckar',
    imageUrl: resolvePhotoUrl(3),
    z: 1.24,
    y: 1.3,
    w: 0.34,
    h: 0.38,
    rail: 0.022,
    depth: 0.03,
    mat: 0.04,
    matColor: '#F3ECDC',
    wood: 'cream-wood',
  },
  {
    id: photoList[4]?.id ?? 'vinyl-flea-market',
    photoIndex: 4,
    title: photoList[4]?.title ?? 'Saturday morning Flohmarkt',
    imageUrl: resolvePhotoUrl(4),
    z: 2.48,
    y: 1.9,
    w: 0.58,
    h: 0.46,
    rail: 0.028,
    depth: 0.036,
    mat: 0.054,
    matColor: '#F7F1E4',
    wood: 'ebonized',
  },
  {
    id: photoList[5]?.id ?? 'december-snow',
    photoIndex: 5,
    title: photoList[5]?.title ?? 'First December snow on the sill',
    imageUrl: resolvePhotoUrl(5),
    z: 2.48,
    y: 2.46,
    w: 0.4,
    h: 0.46,
    rail: 0.024,
    depth: 0.032,
    mat: 0.044,
    matColor: '#F9F4E8',
    wood: 'oak',
  },
];

// ============================================================================
// CURATED BOOKSHELF LAYOUTS (SHARED ACROSS 2D & 3D FOR CONSISTENCY!)
// ============================================================================
export type SpineStyle = 'bands' | 'label' | 'minimal' | 'classic' | 'stripe';

export interface ShelfBook {
  /** Position along shelf axis from shelf left-start (meters) */
  offset: number;
  /** Book thickness (spine width, meters) */
  thickness: number;
  /** Book height (meters) */
  height: number;
  /** Book depth front-to-back (meters) */
  depth: number;
  /** Cover cloth/paper hex color */
  color: string;
  /** Subtle foil / ink accent hex color for bands & typography */
  accent: string;
  style: SpineStyle;
  /** Optional lean angle in radians (positive = leans toward +axis) */
  tilt?: number;
  /** Optional horizontal stack mode: lies flat on shelf at stackY above shelf top */
  horizontal?: boolean;
  /** Vertical elevation above shelf top for stacked flat books */
  stackY?: number;
  /** Slight organic depth recess offset so spines don't form a rigid robotic plane */
  recess?: number;
}

// Curated literary bookcloth & vintage paper palette
const C_TERRA = '#9C4D3B';
const C_FOREST = '#355040';
const C_OCHRE = '#C88E41';
const C_INDIGO = '#384F6B';
const C_CREAM = '#E8DEC8';
const C_UMBER = '#5E4130';
const C_BURGUNDY = '#6E3439';
const C_SAGE = '#677C6A';
const C_CHARCOAL = '#312E2C';
const C_DUSTYROSE = '#A8685B';
const C_RUST = '#B46346';
const C_SLATE = '#4C6275';

const G_GOLD = '#E4C27A';
const G_CREAM = '#F4EBDA';
const G_INK = '#3A2E25';
const G_TERRA = '#B65840';

/**
 * 1. THREE CHIMNEY-WALL FLOATING SHELVES (z: 3.12 .. 3.88, span = 0.76 m)
 *    Shelf surface heights: y = 0.94, 1.38, 1.82 (board thickness = 0.036 m)
 */
export const CHIMNEY_SHELVES: Array<{ y: number; books: ShelfBook[] }> = [
  // Bottom floating shelf: 6 varied vertical books + 1 leaning hardcover + 2 horizontally stacked books on right!
  {
    y: 0.94,
    books: [
      { offset: 0.055, thickness: 0.044, height: 0.255, depth: 0.19, color: C_FOREST, accent: G_GOLD, style: 'classic', recess: 0.008 },
      { offset: 0.102, thickness: 0.032, height: 0.215, depth: 0.175, color: C_CREAM, accent: G_INK, style: 'label', recess: 0.018 },
      { offset: 0.145, thickness: 0.048, height: 0.268, depth: 0.195, color: C_BURGUNDY, accent: G_GOLD, style: 'bands', recess: 0.004 },
      { offset: 0.192, thickness: 0.036, height: 0.23, depth: 0.18, color: C_OCHRE, accent: G_CREAM, style: 'stripe', recess: 0.012 },
      { offset: 0.232, thickness: 0.034, height: 0.205, depth: 0.17, color: C_INDIGO, accent: G_GOLD, style: 'minimal', recess: 0.02 },
      { offset: 0.278, thickness: 0.046, height: 0.245, depth: 0.185, color: C_TERRA, accent: G_CREAM, style: 'label', recess: 0.008 },
      // Naturally leaning clothbound novel resting cleanly against the vertical cluster!
      { offset: 0.38, thickness: 0.038, height: 0.228, depth: 0.18, color: C_SAGE, accent: G_CREAM, style: 'bands', tilt: -0.25, recess: 0.014 },
      // Horizontal stack of 2 flat books on right end (offset = center of flat book!)
      { offset: 0.59, thickness: 0.036, height: 0.215, depth: 0.175, color: C_UMBER, accent: G_GOLD, style: 'classic', horizontal: true, stackY: 0 },
      { offset: 0.595, thickness: 0.028, height: 0.19, depth: 0.16, color: C_CREAM, accent: G_TERRA, style: 'label', horizontal: true, stackY: 0.036 },
    ],
  },
  // Middle floating shelf: Horizontal stack of 3 slim books on left + 8 varied vertical books on right!
  {
    y: 1.38,
    books: [
      { offset: 0.145, thickness: 0.032, height: 0.205, depth: 0.175, color: C_INDIGO, accent: G_GOLD, style: 'bands', horizontal: true, stackY: 0 },
      { offset: 0.148, thickness: 0.026, height: 0.185, depth: 0.16, color: C_DUSTYROSE, accent: G_CREAM, style: 'minimal', horizontal: true, stackY: 0.032 },
      { offset: 0.142, thickness: 0.022, height: 0.168, depth: 0.148, color: C_CREAM, accent: G_INK, style: 'stripe', horizontal: true, stackY: 0.058 },
      // Varied upright literary novels & film essays on right
      { offset: 0.325, thickness: 0.046, height: 0.26, depth: 0.19, color: C_CHARCOAL, accent: G_GOLD, style: 'classic', recess: 0.006 },
      { offset: 0.372, thickness: 0.036, height: 0.225, depth: 0.175, color: C_TERRA, accent: G_CREAM, style: 'label', recess: 0.016 },
      { offset: 0.415, thickness: 0.042, height: 0.248, depth: 0.185, color: C_OCHRE, accent: G_INK, style: 'stripe', recess: 0.01 },
      { offset: 0.46, thickness: 0.034, height: 0.198, depth: 0.168, color: C_CREAM, accent: G_TERRA, style: 'minimal', recess: 0.022 },
      { offset: 0.506, thickness: 0.048, height: 0.272, depth: 0.192, color: C_FOREST, accent: G_GOLD, style: 'bands', recess: 0.004 },
      { offset: 0.556, thickness: 0.038, height: 0.236, depth: 0.18, color: C_SLATE, accent: G_CREAM, style: 'label', recess: 0.012 },
      { offset: 0.602, thickness: 0.042, height: 0.218, depth: 0.175, color: C_RUST, accent: G_GOLD, style: 'classic', recess: 0.015 },
      { offset: 0.648, thickness: 0.036, height: 0.244, depth: 0.184, color: C_BURGUNDY, accent: G_GOLD, style: 'bands', recess: 0.008 },
    ],
  },
  // Top floating shelf: 8 varied vertical monographs + 1 gently leaning volume at right end!
  {
    y: 1.82,
    books: [
      { offset: 0.06, thickness: 0.048, height: 0.265, depth: 0.192, color: C_INDIGO, accent: G_GOLD, style: 'classic', recess: 0.006 },
      { offset: 0.106, thickness: 0.034, height: 0.212, depth: 0.172, color: C_CREAM, accent: G_INK, style: 'label', recess: 0.018 },
      { offset: 0.148, thickness: 0.04, height: 0.245, depth: 0.186, color: C_TERRA, accent: G_CREAM, style: 'bands', recess: 0.008 },
      { offset: 0.192, thickness: 0.036, height: 0.228, depth: 0.178, color: C_SAGE, accent: G_GOLD, style: 'minimal', recess: 0.016 },
      { offset: 0.24, thickness: 0.05, height: 0.275, depth: 0.195, color: C_UMBER, accent: G_GOLD, style: 'classic', recess: 0.004 },
      { offset: 0.288, thickness: 0.034, height: 0.202, depth: 0.17, color: C_OCHRE, accent: G_INK, style: 'stripe', recess: 0.02 },
      { offset: 0.332, thickness: 0.042, height: 0.242, depth: 0.185, color: C_FOREST, accent: G_CREAM, style: 'label', recess: 0.01 },
      { offset: 0.378, thickness: 0.038, height: 0.224, depth: 0.178, color: C_DUSTYROSE, accent: G_CREAM, style: 'bands', recess: 0.014 },
      // Leaning poetry hardcover anchoring the right side
      { offset: 0.484, thickness: 0.042, height: 0.238, depth: 0.184, color: C_CHARCOAL, accent: G_GOLD, style: 'classic', tilt: -0.26, recess: 0.012 },
    ],
  },
];

/**
 * 2. TALL OAK BOOKCASE (x: 0.56 .. 1.36 interior width = 0.80 m, z: 5.82 .. 6.18)
 *    5 shelf surfaces at y = 0.09, 0.50, 0.91, 1.32, 1.73 (top cap sits at y = 2.12!)
 */
export const BOOKCASE_ROWS: Array<{ y: number; books: ShelfBook[] }> = [
  // Row 0 (bottom): Tall art/cinema monographs on left + horizontal stack of 2 large coffee-table folios on right
  {
    y: 0.09,
    books: [
      { offset: 0.05, thickness: 0.052, height: 0.305, depth: 0.23, color: C_CHARCOAL, accent: G_GOLD, style: 'classic', recess: 0.01 },
      { offset: 0.104, thickness: 0.044, height: 0.285, depth: 0.22, color: C_BURGUNDY, accent: G_GOLD, style: 'bands', recess: 0.016 },
      { offset: 0.15, thickness: 0.038, height: 0.258, depth: 0.205, color: C_CREAM, accent: G_INK, style: 'label', recess: 0.024 },
      { offset: 0.196, thickness: 0.048, height: 0.295, depth: 0.225, color: C_FOREST, accent: G_GOLD, style: 'classic', recess: 0.012 },
      { offset: 0.246, thickness: 0.04, height: 0.272, depth: 0.212, color: C_OCHRE, accent: G_CREAM, style: 'stripe', recess: 0.018 },
      { offset: 0.292, thickness: 0.044, height: 0.288, depth: 0.22, color: C_INDIGO, accent: G_GOLD, style: 'bands', recess: 0.012 },
      { offset: 0.34, thickness: 0.038, height: 0.248, depth: 0.202, color: C_TERRA, accent: G_CREAM, style: 'minimal', recess: 0.022 },
      // Horizontal stack of 2 oversized cinema/architecture folios on right
      { offset: 0.57, thickness: 0.042, height: 0.255, depth: 0.215, color: C_UMBER, accent: G_GOLD, style: 'classic', horizontal: true, stackY: 0 },
      { offset: 0.575, thickness: 0.034, height: 0.23, depth: 0.198, color: C_CREAM, accent: G_TERRA, style: 'label', horizontal: true, stackY: 0.042 },
    ],
  },
  // Row 1: Literary novels on left + naturally leaning volume + smaller cluster on right
  {
    y: 0.5,
    books: [
      { offset: 0.048, thickness: 0.042, height: 0.255, depth: 0.2, color: C_TERRA, accent: G_CREAM, style: 'label', recess: 0.014 },
      { offset: 0.09, thickness: 0.034, height: 0.224, depth: 0.188, color: C_SAGE, accent: G_CREAM, style: 'minimal', recess: 0.024 },
      { offset: 0.132, thickness: 0.044, height: 0.268, depth: 0.205, color: C_INDIGO, accent: G_GOLD, style: 'bands', recess: 0.01 },
      { offset: 0.178, thickness: 0.038, height: 0.238, depth: 0.195, color: C_CREAM, accent: G_INK, style: 'stripe', recess: 0.02 },
      { offset: 0.222, thickness: 0.044, height: 0.262, depth: 0.202, color: C_RUST, accent: G_GOLD, style: 'classic', recess: 0.012 },
      // Gently leaning paperback leaning back against the left row!
      { offset: 0.328, thickness: 0.038, height: 0.234, depth: 0.192, color: C_OCHRE, accent: G_INK, style: 'label', tilt: -0.26, recess: 0.018 },
      // Right side 4 upright books
      { offset: 0.565, thickness: 0.04, height: 0.246, depth: 0.196, color: C_FOREST, accent: G_GOLD, style: 'bands', recess: 0.015 },
      { offset: 0.612, thickness: 0.046, height: 0.276, depth: 0.208, color: C_UMBER, accent: G_GOLD, style: 'classic', recess: 0.01 },
      { offset: 0.658, thickness: 0.036, height: 0.218, depth: 0.185, color: C_DUSTYROSE, accent: G_CREAM, style: 'minimal', recess: 0.022 },
      { offset: 0.706, thickness: 0.048, height: 0.264, depth: 0.204, color: C_SLATE, accent: G_GOLD, style: 'label', recess: 0.012 },
    ],
  },
  // Row 2: Horizontal stack of 3 slim books on left + rich varied vertical row across center/right
  {
    y: 0.91,
    books: [
      { offset: 0.145, thickness: 0.034, height: 0.22, depth: 0.19, color: C_FOREST, accent: G_GOLD, style: 'classic', horizontal: true, stackY: 0 },
      { offset: 0.148, thickness: 0.028, height: 0.2, depth: 0.176, color: C_CREAM, accent: G_INK, style: 'label', horizontal: true, stackY: 0.034 },
      { offset: 0.142, thickness: 0.024, height: 0.182, depth: 0.162, color: C_TERRA, accent: G_CREAM, style: 'stripe', horizontal: true, stackY: 0.062 },
      // Varied upright cluster
      { offset: 0.34, thickness: 0.046, height: 0.274, depth: 0.208, color: C_BURGUNDY, accent: G_GOLD, style: 'bands', recess: 0.01 },
      { offset: 0.386, thickness: 0.036, height: 0.23, depth: 0.192, color: C_OCHRE, accent: G_CREAM, style: 'minimal', recess: 0.02 },
      { offset: 0.43, thickness: 0.042, height: 0.258, depth: 0.2, color: C_CHARCOAL, accent: G_GOLD, style: 'classic', recess: 0.012 },
      { offset: 0.474, thickness: 0.034, height: 0.212, depth: 0.185, color: C_CREAM, accent: G_TERRA, style: 'label', recess: 0.024 },
      { offset: 0.518, thickness: 0.046, height: 0.268, depth: 0.204, color: C_INDIGO, accent: G_GOLD, style: 'bands', recess: 0.01 },
      { offset: 0.566, thickness: 0.038, height: 0.242, depth: 0.194, color: C_SAGE, accent: G_CREAM, style: 'stripe', recess: 0.018 },
      { offset: 0.614, thickness: 0.044, height: 0.262, depth: 0.2, color: C_RUST, accent: G_GOLD, style: 'classic', recess: 0.012 },
      { offset: 0.662, thickness: 0.038, height: 0.228, depth: 0.188, color: C_SLATE, accent: G_CREAM, style: 'minimal', recess: 0.018 },
      { offset: 0.71, thickness: 0.046, height: 0.252, depth: 0.198, color: C_TERRA, accent: G_GOLD, style: 'label', recess: 0.014 },
    ],
  },
  // Row 3: Varied clothbound classics across left/center + naturally leaning book on right
  {
    y: 1.32,
    books: [
      { offset: 0.05, thickness: 0.046, height: 0.27, depth: 0.205, color: C_INDIGO, accent: G_GOLD, style: 'classic', recess: 0.012 },
      { offset: 0.098, thickness: 0.038, height: 0.236, depth: 0.192, color: C_CREAM, accent: G_INK, style: 'label', recess: 0.022 },
      { offset: 0.144, thickness: 0.044, height: 0.262, depth: 0.2, color: C_TERRA, accent: G_GOLD, style: 'bands', recess: 0.01 },
      { offset: 0.19, thickness: 0.036, height: 0.222, depth: 0.188, color: C_FOREST, accent: G_CREAM, style: 'stripe', recess: 0.018 },
      { offset: 0.236, thickness: 0.046, height: 0.278, depth: 0.21, color: C_UMBER, accent: G_GOLD, style: 'classic', recess: 0.008 },
      { offset: 0.284, thickness: 0.038, height: 0.242, depth: 0.195, color: C_OCHRE, accent: G_INK, style: 'label', recess: 0.016 },
      { offset: 0.33, thickness: 0.042, height: 0.254, depth: 0.2, color: C_DUSTYROSE, accent: G_CREAM, style: 'minimal', recess: 0.014 },
      { offset: 0.378, thickness: 0.044, height: 0.268, depth: 0.204, color: C_CHARCOAL, accent: G_GOLD, style: 'bands', recess: 0.01 },
      { offset: 0.424, thickness: 0.036, height: 0.226, depth: 0.188, color: C_SAGE, accent: G_CREAM, style: 'stripe', recess: 0.02 },
      { offset: 0.472, thickness: 0.044, height: 0.258, depth: 0.2, color: C_BURGUNDY, accent: G_GOLD, style: 'classic', recess: 0.012 },
      // Gently leaning end book
      { offset: 0.582, thickness: 0.04, height: 0.244, depth: 0.194, color: C_SLATE, accent: G_GOLD, style: 'label', tilt: -0.26, recess: 0.016 },
    ],
  },
  // Row 4 (top shelf): Balanced poetry volumes on left + small horizontal stack in center + tall anchors on right
  {
    y: 1.73,
    books: [
      { offset: 0.052, thickness: 0.044, height: 0.254, depth: 0.198, color: C_FOREST, accent: G_GOLD, style: 'classic', recess: 0.014 },
      { offset: 0.098, thickness: 0.036, height: 0.216, depth: 0.184, color: C_CREAM, accent: G_TERRA, style: 'label', recess: 0.022 },
      { offset: 0.142, thickness: 0.042, height: 0.244, depth: 0.194, color: C_RUST, accent: G_GOLD, style: 'bands', recess: 0.012 },
      { offset: 0.188, thickness: 0.038, height: 0.228, depth: 0.188, color: C_INDIGO, accent: G_CREAM, style: 'minimal', recess: 0.018 },
      // Small horizontal stack in center
      { offset: 0.385, thickness: 0.032, height: 0.205, depth: 0.18, color: C_OCHRE, accent: G_INK, style: 'stripe', horizontal: true, stackY: 0 },
      { offset: 0.388, thickness: 0.026, height: 0.182, depth: 0.165, color: C_CREAM, accent: G_INK, style: 'label', horizontal: true, stackY: 0.032 },
      // Right anchor books
      { offset: 0.585, thickness: 0.042, height: 0.256, depth: 0.198, color: C_BURGUNDY, accent: G_GOLD, style: 'classic', recess: 0.012 },
      { offset: 0.632, thickness: 0.038, height: 0.232, depth: 0.19, color: C_SAGE, accent: G_CREAM, style: 'bands', recess: 0.018 },
      { offset: 0.68, thickness: 0.046, height: 0.268, depth: 0.204, color: C_CHARCOAL, accent: G_GOLD, style: 'label', recess: 0.01 },
      { offset: 0.728, thickness: 0.036, height: 0.218, depth: 0.186, color: C_DUSTYROSE, accent: G_CREAM, style: 'minimal', recess: 0.02 },
    ],
  },
];

/**
 * 3. FLOATING SHELF ABOVE TV (books region x: 3.04 .. 4.14, span = 1.10 m, y = 2.09)
 *    Leaves generous untouched space for ShelfPothosPlant (x = 2.24) & Spider-Man (x = 2.64)!
 */
export const TV_SHELF_BOOKS: ShelfBook[] = [
  // Horizontal stack of 2 film/art books on the left end of the book cluster (next to Spider-Man with nice air!)
  { offset: 0.14, thickness: 0.034, height: 0.21, depth: 0.165, color: C_INDIGO, accent: G_GOLD, style: 'classic', horizontal: true, stackY: 0 },
  { offset: 0.145, thickness: 0.026, height: 0.185, depth: 0.152, color: C_CREAM, accent: G_TERRA, style: 'label', horizontal: true, stackY: 0.034 },
  // Naturally leaning hardcover leaning right into the main vertical book row!
  { offset: 0.354, thickness: 0.038, height: 0.228, depth: 0.168, color: C_OCHRE, accent: G_INK, style: 'stripe', tilt: 0.25, recess: 0.012 },
  // Varied upright film, photography & poetry books on the right
  { offset: 0.455, thickness: 0.044, height: 0.258, depth: 0.178, color: C_FOREST, accent: G_GOLD, style: 'classic', recess: 0.006 },
  { offset: 0.502, thickness: 0.036, height: 0.222, depth: 0.166, color: C_TERRA, accent: G_CREAM, style: 'label', recess: 0.014 },
  { offset: 0.546, thickness: 0.042, height: 0.246, depth: 0.174, color: C_CREAM, accent: G_INK, style: 'minimal', recess: 0.018 },
  { offset: 0.594, thickness: 0.048, height: 0.272, depth: 0.182, color: C_BURGUNDY, accent: G_GOLD, style: 'bands', recess: 0.004 },
  { offset: 0.642, thickness: 0.036, height: 0.214, depth: 0.164, color: C_SLATE, accent: G_CREAM, style: 'stripe', recess: 0.016 },
  { offset: 0.688, thickness: 0.044, height: 0.254, depth: 0.176, color: C_UMBER, accent: G_GOLD, style: 'classic', recess: 0.008 },
  { offset: 0.736, thickness: 0.04, height: 0.236, depth: 0.17, color: C_DUSTYROSE, accent: G_CREAM, style: 'label', recess: 0.014 },
  { offset: 0.784, thickness: 0.046, height: 0.264, depth: 0.18, color: C_CHARCOAL, accent: G_GOLD, style: 'bands', recess: 0.006 },
  { offset: 0.832, thickness: 0.036, height: 0.218, depth: 0.166, color: C_SAGE, accent: G_CREAM, style: 'minimal', recess: 0.016 },
  { offset: 0.88, thickness: 0.044, height: 0.248, depth: 0.175, color: C_RUST, accent: G_GOLD, style: 'classic', recess: 0.01 },
];
