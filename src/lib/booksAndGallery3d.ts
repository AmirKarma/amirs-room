import { printRect, type GalleryPrint } from '../features/memories/types';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  BOOKCASE_ROWS,
  CHIMNEY_SHELVES,
  FRAME_WOOD_PALETTE,
  GALLERY_FRAMES,
  TV_SHELF_BOOKS,
  type FrameWoodFinish,
  type GalleryFrameSpec,
  type ShelfBook,
  type SpineStyle,
} from './booksAndGalleryData';

/**
 * Handcrafted Gallery Wall & Curated Bookshelves for Amir's Room (3D)
 *
 * Includes:
 *  1. Chimney-Wall Gallery Wall (6 individual mitered wood frames with true rabbet depth,
 *     visible warm-ivory archival passepartouts, subtle museum glazing sheen & configurable
 *     image loading from src/content/photos.json -> /public/gallery/ or /public/photos/)
 *  2. Three Chimney-Wall Floating Solid-Oak Shelves with subtle brass brackets & curated books
 *  3. Tall Solid-Oak Bookcase (crown lip, plinth kickboard, planked walnut back & 5 curated shelves)
 *  4. Wide Floating Oak Shelf above TV (preserves ShelfPothosPlant & Spider-Man positions!)
 *
 * All books use individual proportions, refined bookcloth spine textures (subtle gold/cream
 * bands, inlaid labels, typographic lines), visible recessed cream paper edges, natural leans,
 * horizontal stacks, and soft shelf contact shadows.
 */

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ============================================================================
// 1. PROCEDURAL TEXTURES: WOODS, ARCHIVAL PASSEPARTOUT + IMAGE LOADER, BOOK SPINES & PAPER EDGES
// ============================================================================
function createRefinedWoodTexture(baseHex: string, grainHex: string, seed = 101, vertical = false): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rng = makeRng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle plank tone warmth shift
  const grad = vertical
    ? ctx.createLinearGradient(0, 0, w, 0)
    : ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255, 244, 224, 0.08)');
  grad.addColorStop(0.5, 'rgba(70, 42, 20, 0.06)');
  grad.addColorStop(1, 'rgba(255, 240, 214, 0.07)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine organic wood grain lines
  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = 0.12 + rng() * 0.16;
    ctx.lineWidth = 0.7 + rng() * 1.2;
    const pos = (i / 42) * 256;
    const amp = 1.5 + rng() * 3.5;
    const phase = rng() * Math.PI * 2;
    ctx.beginPath();
    for (let s = 0; s <= 256; s += 16) {
      const wave = pos + Math.sin(s * 0.025 + phase) * amp;
      if (vertical) {
        if (s === 0) ctx.moveTo(wave, s);
        else ctx.lineTo(wave, s);
      } else {
        if (s === 0) ctx.moveTo(s, wave);
        else ctx.lineTo(s, wave);
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function createBookCoverTexture(colorHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 64, 64);

  // Fine woven bookcloth tooth
  for (let y = 0; y < 64; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,250,240,0.055)' : 'rgba(12,10,8,0.065)';
    ctx.fillRect(0, y, 64, 1);
  }
  for (let x = 0; x < 64; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? 'rgba(255,250,240,0.04)' : 'rgba(12,10,8,0.05)';
    ctx.fillRect(x, 0, 1, 64);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBookSpineTexture(colorHex: string, accentHex: string, style: SpineStyle): THREE.CanvasTexture {
  const w = 96;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical book-spine lighting curve (convex spine shading!) + vertical French-groove creases
  const curve = ctx.createLinearGradient(0, 0, w, 0);
  curve.addColorStop(0, 'rgba(18, 12, 8, 0.34)');
  curve.addColorStop(0.14, 'rgba(255, 250, 240, 0.12)');
  curve.addColorStop(0.45, 'rgba(255, 252, 244, 0.08)');
  curve.addColorStop(0.86, 'rgba(20, 14, 10, 0.14)');
  curve.addColorStop(1, 'rgba(14, 10, 8, 0.38)');
  ctx.fillStyle = curve;
  ctx.fillRect(0, 0, w, h);

  // Woven linen cloth micro-grain
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,250,240,0.045)' : 'rgba(16,12,8,0.05)';
    ctx.fillRect(0, y, w, 1);
  }

  // Spine hinge creases near left & right borders
  ctx.fillStyle = 'rgba(20, 14, 10, 0.28)';
  ctx.fillRect(7, 0, 2, h);
  ctx.fillRect(w - 9, 0, 2, h);

  // Subtle decorative spine typography & literary binding details
  ctx.fillStyle = accentHex;
  ctx.strokeStyle = accentHex;

  if (style === 'classic') {
    // Raised gold/cream foil horizontal head & tail bands + classic centered title block + colophon dot
    ctx.globalAlpha = 0.82;
    ctx.fillRect(10, 22, w - 20, 4);
    ctx.fillRect(10, 30, w - 20, 2);
    ctx.fillRect(10, h - 34, w - 20, 2);
    ctx.fillRect(10, h - 26, w - 20, 4);

    // Subtle inlaid title typography lines
    ctx.globalAlpha = 0.78;
    ctx.fillRect(22, 64, w - 44, 5);
    ctx.fillRect(28, 76, w - 56, 3.5);
    ctx.fillRect(26, 86, w - 52, 3);
    // Tiny publisher colophon lozenge near bottom
    ctx.beginPath();
    ctx.arc(w / 2, h - 54, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'bands') {
    // Five subtle leather/cloth raised spine ribs + delicate vertical title mark
    ctx.globalAlpha = 0.75;
    [32, 74, 146, 188, 220].forEach((by) => {
      ctx.fillStyle = 'rgba(18, 12, 8, 0.25)';
      ctx.fillRect(9, by + 3, w - 18, 3);
      ctx.fillStyle = accentHex;
      ctx.fillRect(9, by, w - 18, 3.5);
    });
    ctx.fillRect(24, 96, w - 48, 5);
    ctx.fillRect(30, 108, w - 60, 3.5);
    ctx.fillRect(28, 120, w - 56, 3.5);
  } else if (style === 'label') {
    // Classic European inlaid paper title plate on the upper third of the cloth spine!
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#F5ECD8';
    ctx.fillRect(15, 42, w - 30, 62);
    ctx.strokeStyle = 'rgba(72, 54, 38, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(18, 45, w - 36, 56);
    // Tiny printed serif lines inside label
    ctx.fillStyle = '#3B2F26';
    ctx.globalAlpha = 0.75;
    ctx.fillRect(25, 58, w - 50, 4.5);
    ctx.fillRect(29, 70, w - 58, 3.5);
    ctx.fillRect(33, 82, w - 66, 3);
    // Subtle publisher line near bottom
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(28, h - 32, w - 56, 3.5);
  } else if (style === 'stripe') {
    // Suhrkamp / Insel / Penguin editorial horizontal band composition!
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = '#F3EAD7';
    ctx.fillRect(0, 44, w, 52);
    ctx.fillStyle = colorHex;
    ctx.globalAlpha = 0.82;
    ctx.fillRect(20, 58, w - 40, 5);
    ctx.fillRect(26, 70, w - 52, 3.5);
    ctx.fillRect(30, 81, w - 60, 3);
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(14, h - 38, w - 28, 4);
  } else {
    // Minimalist modern monograph: delicate vertical typography rule + tiny accent bar
    ctx.globalAlpha = 0.76;
    ctx.fillRect(w / 2 - 2.5, 44, 5, 88);
    ctx.fillRect(w / 2 + 6, 54, 2.5, 56);
    ctx.fillRect(26, h - 34, w - 52, 3.5);
  }

  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Visible cream paper page-block edge texture framed cleanly by thin overhanging cover boards!
 * Used on the +Y (top edge) and -Z (fore-edge) of each book so paper pages read immediately.
 */
function createBookPaperEdgeTexture(coverHex: string): THREE.CanvasTexture {
  const w = 96;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Overhanging cover boards on left & right sides (x = 0..10 and w-10..w)
  ctx.fillStyle = coverHex;
  ctx.fillRect(0, 0, w, h);

  // Recessed cream cotton paper page block in center
  ctx.fillStyle = '#F2E7CE';
  ctx.fillRect(10, 6, w - 20, h - 6);

  // Subtle shadow cast by cover boards onto outer page sheets
  const leftSh = ctx.createLinearGradient(10, 0, 22, 0);
  leftSh.addColorStop(0, 'rgba(62, 42, 24, 0.34)');
  leftSh.addColorStop(1, 'rgba(62, 42, 24, 0)');
  ctx.fillStyle = leftSh;
  ctx.fillRect(10, 6, 12, h - 6);

  const rightSh = ctx.createLinearGradient(w - 22, 0, w - 10, 0);
  rightSh.addColorStop(0, 'rgba(62, 42, 24, 0)');
  rightSh.addColorStop(1, 'rgba(62, 42, 24, 0.34)');
  ctx.fillStyle = rightSh;
  ctx.fillRect(w - 22, 6, 12, h - 6);

  // Crisp vertical stacked paper sheet striations
  for (let x = 13; x < w - 13; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(140, 118, 88, 0.32)' : 'rgba(176, 152, 120, 0.2)';
    ctx.fillRect(x, 6, 1, h - 6);
  }

  // Tiny woven headband detail at the spine side (y = 0..6)
  ctx.fillStyle = '#D9C8AA';
  ctx.fillRect(10, 0, w - 20, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Renders a crisp warm archival passepartout mat + center-cropped configurable image asset onto a CanvasTexture.
 * Supports ANY local or remote SVG/JPG/PNG/WebP image URL configured in src/content/photos.json!
 */
function createFramedPrintCanvasTexture(spec: GalleryFrameSpec, size = 440, print?: GalleryPrint, ready?: (ok: boolean) => void): THREE.CanvasTexture {
  const innerW = Math.max(0.1, spec.w - spec.rail * 2);
  const innerH = Math.max(0.1, spec.h - spec.rail * 2);
  const aspect = innerW / innerH;

  const baseSize = size;
  const cw = aspect >= 1 ? baseSize : Math.round(baseSize * aspect);
  const ch = aspect >= 1 ? Math.round(baseSize / aspect) : baseSize;

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  const pxPerMeter = cw / innerW;
  const matPx = Math.max(12, Math.round(spec.mat * pxPerMeter));
  const artX = matPx;
  const artY = matPx;
  const artW = Math.max(24, cw - matPx * 2);
  const artH = Math.max(24, ch - matPx * 2);

  const drawPassepartoutBase = (img?: HTMLImageElement) => {
    // 1. Archival warm-ivory cotton passepartout mat board
    ctx.fillStyle = spec.matColor;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle paper grain speckles on the passepartout board
    const rng = makeRng(spec.photoIndex * 911 + 17);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,252,245,0.22)' : 'rgba(155,140,118,0.08)';
      ctx.fillRect(rng() * cw, rng() * ch, 2, 2);
    }

    // Soft outer rabbet shadow cast by the 3D wooden frame rails onto the mat perimeter!
    const rabbetTop = ctx.createLinearGradient(0, 0, 0, 14);
    rabbetTop.addColorStop(0, 'rgba(38, 26, 18, 0.24)');
    rabbetTop.addColorStop(1, 'rgba(38, 26, 18, 0)');
    ctx.fillStyle = rabbetTop;
    ctx.fillRect(0, 0, cw, 14);

    const rabbetLeft = ctx.createLinearGradient(0, 0, 12, 0);
    rabbetLeft.addColorStop(0, 'rgba(38, 26, 18, 0.16)');
    rabbetLeft.addColorStop(1, 'rgba(38, 26, 18, 0)');
    ctx.fillStyle = rabbetLeft;
    ctx.fillRect(0, 0, 12, ch);

    // 2. Crisp 45-degree beveled white-core passepartout cut window edge
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(artX - 3, artY - 3, artW + 6, artH + 6);
    ctx.strokeStyle = 'rgba(116, 98, 78, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(artX - 3, artY - 3, artW + 6, artH + 6);

    // 3. Artwork / Photograph area (with exact object-fit: cover center crop!)
    ctx.save();
    ctx.beginPath();
    ctx.rect(artX, artY, artW, artH);
    ctx.clip();

    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const rect = printRect(artW, artH, img.naturalWidth, img.naturalHeight, print?.crop);
      ctx.fillStyle = spec.matColor;
      ctx.fillRect(artX, artY, artW, artH);
      ctx.drawImage(img, artX + rect.x, artY + rect.y, rect.w, rect.h);
    } else {
      // Soft nostalgic paper placeholder while image loads (usually < 10ms)
      ctx.fillStyle = '#D9CEBC';
      ctx.fillRect(artX, artY, artW, artH);
    }

    // Delicate inner bevel shadow cast by the passepartout thickness onto top & left of print
    const matShTop = ctx.createLinearGradient(0, artY, 0, artY + 8);
    matShTop.addColorStop(0, 'rgba(30, 22, 16, 0.34)');
    matShTop.addColorStop(1, 'rgba(30, 22, 16, 0)');
    ctx.fillStyle = matShTop;
    ctx.fillRect(artX, artY, artW, 8);

    const matShLeft = ctx.createLinearGradient(artX, 0, artX + 6, 0);
    matShLeft.addColorStop(0, 'rgba(30, 22, 16, 0.22)');
    matShLeft.addColorStop(1, 'rgba(30, 22, 16, 0)');
    ctx.fillStyle = matShLeft;
    ctx.fillRect(artX, artY, 6, artH);

    ctx.restore();
  };

  drawPassepartoutBase();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // Load configured placeholder or user-supplied image asynchronously & update texture cleanly
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    drawPassepartoutBase(img);
    tex.needsUpdate = true;
    ready?.(true);
  };
  img.onerror = () => ready?.(false);
  const fallbackPreview = spec.imageUrl.replace(
    /gallery\/(01-alpine-lake|02-moon-spire|03-lyon-bridge|04-roemer-christmas|05-main-westhafen|06-mainufer-bridge)\.jpg$/,
    'gallery/previews/$1.webp',
  );
  const source = print?.imageUrl || fallbackPreview;
  img.src = source;
  tex.addEventListener('dispose', () => {
    img.onload = null;
    img.onerror = null;
    img.removeAttribute('src');
  });

  return tex;
}

// ============================================================================
// PUBLIC FACTORY
// ============================================================================
export function createBooksAndGallery3d(
  rx: (x: number) => number,
  rz: (z: number) => number,
  CW: number
) {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const castRec = (m: THREE.Mesh, cast = true, receive = true) => {
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  };

  // --- Shared Crafted Wood Materials ---
  const oakHorizTex = trackTex(createRefinedWoodTexture('#C59665', '#7F5430', 301, false));
  const oakVertTex = trackTex(createRefinedWoodTexture('#C09060', '#7B502D', 309, true));
  const walnutBackTex = trackTex(createRefinedWoodTexture('#684630', '#412819', 317, true));

  const mShelfOak = trackMat(
    new THREE.MeshStandardMaterial({ map: oakHorizTex, roughness: 0.58, metalness: 0.02 })
  );
  const mCaseOakVert = trackMat(
    new THREE.MeshStandardMaterial({ map: oakVertTex, roughness: 0.6, metalness: 0.02 })
  );
  const mCaseWalnut = trackMat(
    new THREE.MeshStandardMaterial({ map: walnutBackTex, roughness: 0.68 })
  );
  const mBrassBracket = trackMat(
    new THREE.MeshStandardMaterial({ color: '#9D773E', roughness: 0.38, metalness: 0.68 })
  );
  const mSoftShadow = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#26180E',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
  );

  // Per-finish wooden picture frame materials (5 distinct refined wood textures!)
  const frameWoodMats: Record<FrameWoodFinish, THREE.MeshStandardMaterial> = {
    walnut: trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createRefinedWoodTexture(FRAME_WOOD_PALETTE.walnut.face, FRAME_WOOD_PALETTE.walnut.grain, 411)),
        roughness: 0.48,
        metalness: 0.03,
      })
    ),
    oak: trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createRefinedWoodTexture(FRAME_WOOD_PALETTE.oak.face, FRAME_WOOD_PALETTE.oak.grain, 421)),
        roughness: 0.54,
        metalness: 0.02,
      })
    ),
    chestnut: trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createRefinedWoodTexture(FRAME_WOOD_PALETTE.chestnut.face, FRAME_WOOD_PALETTE.chestnut.grain, 431)),
        roughness: 0.5,
        metalness: 0.03,
      })
    ),
    ebonized: trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createRefinedWoodTexture(FRAME_WOOD_PALETTE.ebonized.face, FRAME_WOOD_PALETTE.ebonized.grain, 441)),
        roughness: 0.44,
        metalness: 0.06,
      })
    ),
    'cream-wood': trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createRefinedWoodTexture(FRAME_WOOD_PALETTE['cream-wood'].face, FRAME_WOOD_PALETTE['cream-wood'].grain, 451)),
        roughness: 0.66,
      })
    ),
  };

  // Subtle museum glass glazing material (lightweight MeshBasicMaterial avoids an extra transparent PBR shader)
  const mFrameGlass = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
    })
  );

  // --- Cached Book Material Factory (Zero Duplicate Textures, Mobile-Friendly!) ---
  const coverMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const spineMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const paperMatCache = new Map<string, THREE.MeshStandardMaterial>();

  const getCoverMat = (hex: string) => {
    let m = coverMatCache.get(hex);
    if (!m) {
      m = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createBookCoverTexture(hex)), roughness: 0.84 }));
      coverMatCache.set(hex, m);
    }
    return m;
  };
  const getSpineMat = (hex: string, accent: string, style: SpineStyle) => {
    const key = `${hex}|${accent}|${style}`;
    let m = spineMatCache.get(key);
    if (!m) {
      m = trackMat(
        new THREE.MeshStandardMaterial({
          map: trackTex(createBookSpineTexture(hex, accent, style)),
          roughness: 0.78,
        })
      );
      spineMatCache.set(key, m);
    }
    return m;
  };
  const getPaperMat = (hex: string) => {
    let m = paperMatCache.get(hex);
    if (!m) {
      m = trackMat(
        new THREE.MeshStandardMaterial({
          map: trackTex(createBookPaperEdgeTexture(hex)),
          roughness: 0.9,
        })
      );
      paperMatCache.set(hex, m);
    }
    return m;
  };

  // Shared unit 1x1x1 BoxGeometry scaled per book! (Super lightweight on GPU memory!)
  const unitBookGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  // Combine scattered faces sharing a material into contiguous index ranges.
  // Box face order is right, left, top, bottom, front (spine), back.
  const faceIndices = Array.from(unitBookGeo.index!.array);
  const bookFaces = [[0, 1], [2, 3, 5], [4]];
  const sortedIndices: number[] = [];
  unitBookGeo.clearGroups();
  bookFaces.forEach((faces, materialIndex) => {
    const start = sortedIndices.length;
    for (const face of faces) sortedIndices.push(...faceIndices.slice(face * 6, face * 6 + 6));
    unitBookGeo.addGroup(start, sortedIndices.length - start, materialIndex);
  });
  unitBookGeo.setIndex(sortedIndices);

  const bookMeshes: THREE.Mesh[] = [];

  /**
   * Builds one individual book mesh in local shelf coordinates:
   *  - Local X: along shelf width (offset)
   *  - Local Y: up from shelf top surface (y = 0)
   *  - Local Z: out into the room (+Z = spine face!)
   */
  const createBookMesh = (book: ShelfBook, shelfDepth: number, bookIndex: number): THREE.Group => {
    const holder = new THREE.Group();
    const coverMat = getCoverMat(book.color);
    const spineMat = getSpineMat(book.color, book.accent, book.style);
    const paperMat = getPaperMat(book.color);

    // BoxGeometry faces: 0:+X(cover), 1:-X(cover), 2:+Y(top pages), 3:-Y(bottom pages), 4:+Z(SPINE!), 5:-Z(fore-edge pages)
    const mesh = castRec(new THREE.Mesh(unitBookGeo, [coverMat, paperMat, spineMat]));
    bookMeshes.push(mesh);

    if (book.horizontal) {
      // Lying flat horizontally on the shelf (spine facing +Z into the room, cream paper fore-edge visible!)
      mesh.scale.set(book.thickness, book.height, book.depth);
      mesh.rotation.z = Math.PI / 2;
      const stackPivot = new THREE.Group();
      const yawJitter = ((bookIndex % 3) - 1) * 0.045;
      stackPivot.rotation.y = yawJitter;
      stackPivot.position.set(
        book.offset,
        (book.stackY ?? 0) + book.thickness / 2,
        shelfDepth * 0.5 - book.depth * 0.5 - 0.015
      );
      stackPivot.add(mesh);
      holder.add(stackPivot);
    } else {
      const tilt = book.tilt ?? 0;
      const recess = book.recess ?? 0.01;
      mesh.scale.set(book.thickness, book.height, book.depth);
      // Lift bottom center slightly when tilted so lower corner rests 100% flush on wood shelf top!
      const liftY = Math.abs(Math.sin(tilt)) * (book.thickness * 0.5);
      mesh.position.y = book.height / 2;

      const pivot = new THREE.Group();
      pivot.position.set(book.offset, liftY, shelfDepth * 0.5 - book.depth * 0.5 - recess);
      pivot.rotation.z = -tilt; // +tilt leans toward +X, -tilt leans toward -X!
      pivot.add(mesh);
      holder.add(pivot);
    }

    return holder;
  };

  // =========================================================================
  // 1. GALLERY WALL ON CHIMNEY BREAST (x = CW, z ~ 0.95..2.85, y ~ 1.10..2.72)
  // =========================================================================
  const galleryGroup = new THREE.Group();
  const frameMaterials: THREE.MeshStandardMaterial[] = [];
  const defaultPrints: THREE.CanvasTexture[] = [];
  const remotePrints = new Map<number, THREE.CanvasTexture>();
  const requested = new Map<number, string>();
  const pendingPrints = new Map<number, THREE.CanvasTexture>();
  let galleryDisposed = false;

  GALLERY_FRAMES.forEach((f) => {
    const frameGroup = new THREE.Group();
    // Wall plaster face is at x = rx(CW); local +X points out into the room!
    frameGroup.position.set(rx(CW), f.y, rz(f.z));

    const woodMat = frameWoodMats[f.wood];
    const rail = f.rail;
    const depth = f.depth;
    const innerW = f.w - rail * 2;
    const innerH = f.h - rail * 2;

    // Soft plaster wall contact shadow behind & slightly below/right of frame
    const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(f.w + 0.018, f.h + 0.018)), mSoftShadow);
    shadowPlane.rotation.y = Math.PI / 2;
    shadowPlane.position.set(0.002, -0.012, 0.01);
    frameGroup.add(shadowPlane);

    // 4 distinct wooden molding rails forming a TRUE physical recessed rabbet (crisp tight miter seams!)
    const topRail = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(depth, rail, f.w, 2, 0.002)), woodMat));
    topRail.position.set(depth / 2, f.h / 2 - rail / 2, 0);

    const botRail = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(depth, rail, f.w, 2, 0.002)), woodMat));
    botRail.position.set(depth / 2, -f.h / 2 + rail / 2, 0);

    const leftRail = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(depth, innerH + 0.002, rail, 2, 0.002)), woodMat));
    leftRail.position.set(depth / 2, 0, -f.w / 2 + rail / 2);

    const rightRail = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(depth, innerH + 0.002, rail, 2, 0.002)), woodMat));
    rightRail.position.set(depth / 2, 0, f.w / 2 - rail / 2);

    frameGroup.add(topRail, botRail, leftRail, rightRail);

    // Subtle inner rabbet backing board
    const backBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, innerH + 0.008, innerW + 0.008)), mCaseWalnut);
    backBoard.position.set(0.006, 0, 0);
    frameGroup.add(backBoard);

    // Recessed archival passepartout + configurable artwork canvas (sits cleanly recessed inside wooden rails!)
    const artTex = trackTex(createFramedPrintCanvasTexture(f));
    const artMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: artTex,
        roughness: 0.84,
      })
    );
    frameGroup.userData.gallerySlot = f.photoIndex;
    frameMaterials[f.photoIndex] = artMat;
    defaultPrints[f.photoIndex] = artTex;
    const artPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(innerW + 0.004, innerH + 0.004)), artMat);
    artPlane.rotation.y = Math.PI / 2;
    artPlane.position.set(depth - 0.015, 0, 0);
    frameGroup.add(artPlane);

    // Subtle museum glazing glass plane tucked cleanly inside front rabbet lip
    const glassPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(innerW, innerH)), mFrameGlass);
    glassPlane.rotation.y = Math.PI / 2;
    glassPlane.position.set(depth - 0.007, 0, 0);
    frameGroup.add(glassPlane);

    galleryGroup.add(frameGroup);
  });

  // =========================================================================
  // 2. THREE CHIMNEY-WALL FLOATING SOLID-OAK SHELVES (z: 3.12..3.88, y: 0.94, 1.38, 1.82)
  // =========================================================================
  const chimneyShelvesGroup = new THREE.Group();
  const chimneySpan = 0.76;
  const chimneyDepth = 0.27;
  const shelfThick = 0.036;

  CHIMNEY_SHELVES.forEach((shelfSpec, sIdx) => {
    const sGroup = new THREE.Group();
    // Anchor at plaster wall surface x = rx(CW), shelf start z = rz(3.12), shelf bottom y = shelfSpec.y
    // Rotate -PI/2? Wait: local +X -> +Z, local +Z -> +X? No, right-handed:
    // If rotation.y = -Math.PI / 2: local (x, y, z) -> world (-z, y, x) -> +Z becomes -X (into wall!)
    // If rotation.y = +Math.PI / 2: local (x, y, z) -> world (+z, y, -x) -> +Z becomes +X (out into room!), +X becomes -Z!
    // So to make local +X run along +Z cleanly while local +Z faces +X, let's anchor at z = rz(3.88) and map offset -> (chimneySpan - offset), OR mirror?
    // Even cleaner: anchor at z = rz(3.12) with rotation.y = Math.PI / 2 and place books at x = -offset, z = +depth/2!
    // Let's verify: with rotation.y = +Math.PI / 2:
    //   world_x = local_z  (so local +Z = +X out into the room! Spine +Z faces straight into the room!!)
    //   world_z = -local_x (so local x = -offset -> world_z = +offset, running cleanly from z=3.12 toward z=3.88!!)
    sGroup.position.set(rx(CW), shelfSpec.y, rz(3.12));
    sGroup.rotation.y = Math.PI / 2;

    // Refined chamfered solid-oak floating shelf board
    const board = castRec(
      new THREE.Mesh(trackGeo(new RoundedBoxGeometry(chimneySpan, shelfThick, chimneyDepth, 2, 0.006)), mShelfOak)
    );
    board.position.set(-chimneySpan / 2, shelfThick / 2, chimneyDepth / 2);
    sGroup.add(board);

    // Subtle dark brushed-brass hidden L-brackets tucked cleanly underneath the oak board
    [-0.14, -(chimneySpan - 0.14)].forEach((bx) => {
      const vert = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.068, 0.008)), mBrassBracket);
      vert.position.set(bx, -0.034, 0.005);
      const horiz = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.008, 0.14)), mBrassBracket);
      horiz.position.set(bx, -0.004, 0.072);
      sGroup.add(vert, horiz);
    });

    // Soft wall contact shadow cast below the floating oak shelf
    const wallSh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(chimneySpan, 0.055)), mSoftShadow);
    wallSh.position.set(-chimneySpan / 2, -0.025, 0.002);
    sGroup.add(wallSh);

    // Soft ambient-occlusion shadow ribbon along shelf top beneath the books
    const bookSh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(chimneySpan - 0.06, chimneyDepth - 0.06)), mSoftShadow);
    bookSh.rotation.x = -Math.PI / 2;
    bookSh.position.set(-chimneySpan / 2, shelfThick + 0.001, chimneyDepth / 2);
    sGroup.add(bookSh);

    // Populate curated books (mapping book.offset along world +Z => local x = -book.offset, and flipping tilt sign so lean direction matches data!)
    shelfSpec.books.forEach((b, bIdx) => {
      const mapped: ShelfBook = {
        ...b,
        offset: -b.offset,
        tilt: b.tilt ? -b.tilt : undefined,
      };
      const bookNode = createBookMesh(mapped, chimneyDepth, sIdx * 20 + bIdx);
      bookNode.position.y = shelfThick;
      bookNode.position.z = chimneyDepth / 2;
      sGroup.add(bookNode);
    });

    chimneyShelvesGroup.add(sGroup);
  });

  // =========================================================================
  // 3. TALL SOLID-OAK BOOKCASE ON NEAR WALL (x: 0.52..1.40, y: 0.01..2.12, z: 5.82..6.18)
  // =========================================================================
  const bookcaseGroup = new THREE.Group();
  const bcW = 0.88; // 0.52 .. 1.40
  const bcH = 2.11; // 0.01 .. 2.12
  const bcD = 0.36; // 5.82 .. 6.18
  const sideW = 0.036;
  const innerSpan = bcW - sideW * 2; // 0.808 m (0.556 .. 1.364)
  const shelfD = 0.315;

  // Anchor at near-wall back-right corner (x = 1.40, y = 0.01, z = 6.18) with rotation.y = PI!
  // Verify with rotation.y = Math.PI:
  //   world_x = -local_x -> local x in [0, bcW] maps to world x from 1.40 down to 0.52!
  //   world_z = -local_z -> local +Z faces -Z (STRAIGHT OUT INTO THE ROOM!! Spines +Z face the viewer!!)
  bookcaseGroup.position.set(rx(1.4), 0.01, rz(6.18));
  bookcaseGroup.rotation.y = Math.PI;

  // Recessed warm walnut planked back panel
  const bcBack = castRec(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bcW - 0.02, bcH - 0.04, 0.022)), mCaseWalnut));
  bcBack.position.set(bcW / 2, bcH / 2, 0.014);
  bookcaseGroup.add(bcBack);

  // Solid-oak vertical side cheeks (natural vertical wood grain!)
  const leftCheek = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(sideW, bcH - 0.03, bcD, 2, 0.005)), mCaseOakVert));
  leftCheek.position.set(sideW / 2, (bcH - 0.03) / 2, bcD / 2);
  const rightCheek = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(sideW, bcH - 0.03, bcD, 2, 0.005)), mCaseOakVert));
  rightCheek.position.set(bcW - sideW / 2, (bcH - 0.03) / 2, bcD / 2);
  bookcaseGroup.add(leftCheek, rightCheek);

  // Overhanging chamfered solid-oak top crown cap (exact top surface at world y = 0.01 + 2.11 = 2.12 for BookcaseAccentLamp!)
  const bcTop = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(bcW + 0.024, 0.034, bcD + 0.018, 2, 0.007)), mShelfOak));
  bcTop.position.set(bcW / 2, bcH - 0.017, bcD / 2 + 0.006);
  bookcaseGroup.add(bcTop);

  // Subtle recessed solid-oak plinth kickboard at bottom (y = 0..0.065)
  const plinth = castRec(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(innerSpan, 0.064, bcD - 0.045)), mCaseWalnut));
  plinth.position.set(bcW / 2, 0.032, (bcD - 0.045) / 2);
  bookcaseGroup.add(plinth);

  // Grounding floor contact shadow right in front of the bookcase
  const bcFloorSh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(bcW + 0.08, bcD + 0.1)), mSoftShadow);
  bcFloorSh.rotation.x = -Math.PI / 2;
  bcFloorSh.position.set(bcW / 2, 0.002, bcD / 2 + 0.02);
  bookcaseGroup.add(bcFloorSh);

  // 5 Interior solid-oak shelves + curated books + soft shelf shadows
  BOOKCASE_ROWS.forEach((rowSpec, rIdx) => {
    const localY = rowSpec.y - 0.01;
    const sThick = 0.028;

    const shelfBoard = castRec(
      new THREE.Mesh(trackGeo(new RoundedBoxGeometry(innerSpan + 0.006, sThick, shelfD, 2, 0.004)), mShelfOak)
    );
    shelfBoard.position.set(bcW / 2, localY - sThick / 2, 0.025 + shelfD / 2);
    bookcaseGroup.add(shelfBoard);

    // Subtle interior cast shadow below each shelf on the walnut back panel
    const backSh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(innerSpan, 0.05)), mSoftShadow);
    backSh.position.set(bcW / 2, localY - sThick - 0.024, 0.027);
    bookcaseGroup.add(backSh);

    rowSpec.books.forEach((b, bIdx) => {
      // Note: in Cinema View (looking at near wall from inside the room), screen-left is larger world X (1.40) -> local x = 0!
      const mapped: ShelfBook = {
        ...b,
        offset: sideW + b.offset,
      };
      const bookNode = createBookMesh(mapped, shelfD, rIdx * 30 + bIdx);
      bookNode.position.y = localY;
      bookNode.position.z = 0.025 + shelfD / 2;
      bookcaseGroup.add(bookNode);
    });
  });

  // =========================================================================
  // 4. WIDE FLOATING OAK SHELF ABOVE TV (x: 2.08..4.20, y: 2.04..2.09, z: 5.94..6.18)
  //    Preserves ShelfPothosPlant (x = 2.24, y = 2.09) & Spider-Man (x = 2.64, y = 2.10)!
  // =========================================================================
  const tvShelfGroup = new THREE.Group();
  const tvShelfW = 2.12; // 2.08 .. 4.20
  const tvShelfD = 0.24; // 5.94 .. 6.18
  const tvShelfH = 0.048;

  // Anchor at x = 4.20, y = 2.04, z = 6.18 with rotation.y = PI (local +X runs 4.20 -> 2.08, local +Z faces into room!)
  tvShelfGroup.position.set(rx(4.2), 2.04, rz(6.18));
  tvShelfGroup.rotation.y = Math.PI;

  // Refined chamfered solid-oak floating board
  const tvBoard = castRec(
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(tvShelfW, tvShelfH, tvShelfD, 2, 0.007)), mShelfOak)
  );
  tvBoard.position.set(tvShelfW / 2, tvShelfH / 2, tvShelfD / 2);
  tvShelfGroup.add(tvBoard);

  // Subtle recessed underside shadow reveal + 3 discrete dark-brass under-brackets
  const tvUnderLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tvShelfW - 0.04, 0.008, tvShelfD - 0.03)), mCaseWalnut);
  tvUnderLip.position.set(tvShelfW / 2, 0.003, tvShelfD / 2 - 0.008);
  tvShelfGroup.add(tvUnderLip);

  [0.24, tvShelfW / 2, tvShelfW - 0.24].forEach((bx) => {
    const brV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.058, 0.008)), mBrassBracket);
    brV.position.set(bx, -0.029, 0.005);
    const brH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.008, 0.12)), mBrassBracket);
    brH.position.set(bx, -0.004, 0.062);
    tvShelfGroup.add(brV, brH);
  });

  // Soft wall contact shadow below floating TV shelf
  const tvWallSh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(tvShelfW, 0.06)), mSoftShadow);
  tvWallSh.position.set(tvShelfW / 2, -0.028, 0.002);
  tvShelfGroup.add(tvWallSh);

  // Curated books on left-to-center side in Cinema view (world x: 4.14 -> 3.04 => local x: 0.06 -> 1.16)
  // Remember in Cinema view, world x=4.20 is left of TV, world x=2.08 is right of TV (where Spider-Man & Pothos live!)
  // Let's double check! In TV_SHELF_BOOKS:
  //   offset = 0.14 (stack) -> world x = 3.04 + 0.14 = 3.18 (near Spider-Man at x=2.64!)
  //   offset = 0.88 (upright end) -> world x = 3.04 + 0.88 = 3.92 (toward left edge x=4.20!)
  // Because local x = 4.20 - worldX, we map localX = 4.20 - (3.04 + b.offset) = 1.16 - b.offset, and negate tilt!
  TV_SHELF_BOOKS.forEach((b, bIdx) => {
    const mapped: ShelfBook = {
      ...b,
      offset: 1.16 - b.offset,
      tilt: b.tilt ? -b.tilt : undefined,
    };
    const bookNode = createBookMesh(mapped, tvShelfD, 500 + bIdx);
    bookNode.position.y = tvShelfH;
    bookNode.position.z = tvShelfD / 2;
    tvShelfGroup.add(bookNode);
  });

  function setPrint(slot: number, print?: GalleryPrint, detail = false) {
    const source = detail ? print?.detailUrl || print?.imageUrl || GALLERY_FRAMES[slot].imageUrl : print?.imageUrl;
    const key = source ? JSON.stringify([source, print?.crop, detail]) : '';
    if (requested.get(slot) === key) return;
    requested.set(slot, key);
    pendingPrints.get(slot)?.dispose();
    pendingPrints.delete(slot);
    const material = frameMaterials[slot];
    const replace = (texture?: THREE.CanvasTexture) => {
      remotePrints.get(slot)?.dispose();
      remotePrints.delete(slot);
      if (texture) remotePrints.set(slot, texture);
      material.map = texture ?? defaultPrints[slot];
    };
    if (!source || !print) { replace(); return; }
    const texture = createFramedPrintCanvasTexture(GALLERY_FRAMES[slot], detail ? 1280 : 640, { ...print, imageUrl: source }, ok => {
      pendingPrints.delete(slot);
      if (!ok || galleryDisposed || requested.get(slot) !== key) {
        texture.dispose();
        if (!galleryDisposed && requested.get(slot) === key) requested.delete(slot);
        return;
      }
      replace(texture);
    });
    pendingPrints.set(slot, texture);
  }

  function dispose() {
    galleryDisposed = true;
    pendingPrints.forEach(texture => texture.dispose());
    pendingPrints.clear();
    remotePrints.forEach(texture => texture.dispose());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((tx) => tx.dispose());
  }

  return {
    galleryGroup,
    setPrint,
    chimneyShelvesGroup,
    bookcaseGroup,
    tvShelfGroup,
    bookMeshes,
    dispose,
  };
}
