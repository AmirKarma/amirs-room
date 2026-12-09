import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Handcrafted Lived-In Writing Desk & Personal Objects for Amir's Room (3D)
 *
 * Centered locally at desk origin (room X = 1.69, Y = 0, Z = 0.40):
 *  - Solid multi-plank European oak writing desk (chamfered tabletop, natural wood grain + bump,
 *    recessed apron, two slim mid-century drawers with brushed-brass bar pulls, gently splayed
 *    tapered oak legs with brass foot ferrules & side stretchers)
 *  - Stitched charcoal-taupe wool felt desk blotter mat
 *  - Refined studio monitor (slim bezel, sculpted brushed-aluminum L-stand, warm personal screen canvas)
 *    + compact low-profile tactile keyboard with terracotta accent key
 *  - Open indigo-linen textured diary with visible stacked cream paper page edges, naturally arched
 *    open left/right pages (Persian RTL + German/English handwritten spread), draped terracotta-silk
 *    ribbon bookmark with fishtail cut, and brushed-brass fountain pen
 *  - Hand-thrown speckled stoneware coffee mug on woven cork coaster (true hollow wall thickness,
 *    raw terracotta clay foot, sculpted D-handle, dark coffee surface & gently rising steam wisps)
 *  - Intimate left-side details: wheel-thrown terracotta pen cup with pencils/pen, small stack of
 *    2 pocket poetry books, and a leaning vintage Polaroid print
 */

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ============================================================================
// 1. PROCEDURAL TEXTURES
// ============================================================================
function createDeskOakTextures() {
  const w = 512;
  const h = 256;
  const col = document.createElement('canvas');
  col.width = w;
  col.height = h;
  const ctx = col.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = w;
  bump.height = h;
  const bctx = bump.getContext('2d')!;

  const rng = makeRng(4091);

  // 4 joined solid European honey-oak planks running horizontally across the tabletop
  const plankCount = 4;
  const ph = h / plankCount;
  const plankBaseTones = ['#C79867', '#BC8D5D', '#CCA06F', '#C19261'];

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  for (let p = 0; p < plankCount; p++) {
    const py = p * ph;
    ctx.fillStyle = plankBaseTones[p];
    ctx.fillRect(0, py, w, ph);

    // Subtle longitudinal color warmth drift along each board
    const g = ctx.createLinearGradient(0, py, w, py + ph * 0.4);
    g.addColorStop(0, 'rgba(255, 240, 214, 0.08)');
    g.addColorStop(0.5, 'rgba(130, 82, 42, 0.05)');
    g.addColorStop(1, 'rgba(255, 236, 206, 0.07)');
    ctx.fillStyle = g;
    ctx.fillRect(0, py, w, ph);

    // Organic wavy oak cathedral grain fibers
    for (let i = 0; i < 24; i++) {
      const gy = py + ((i + 0.5) / 24) * ph;
      const amp = 1.5 + rng() * 3.2;
      const freq = 0.008 + rng() * 0.012;
      const phase = rng() * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(92, 56, 28, 0.24)' : 'rgba(136, 92, 52, 0.14)';
      ctx.lineWidth = 0.7 + rng() * 1.1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const y = Math.min(py + ph - 1, Math.max(py + 1, gy + Math.sin(x * freq + phase) * amp));
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      bctx.strokeStyle = i % 2 === 0 ? 'rgba(105,105,105,0.28)' : 'rgba(155,155,155,0.22)';
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.moveTo(0, gy);
      bctx.lineTo(w, gy + (rng() - 0.5) * 3);
      bctx.stroke();
    }

    // Subtle oak medullary ray flecks (authentic quartersawn oak detail!)
    for (let m = 0; m < 18; m++) {
      const mx = rng() * w;
      const my = py + 4 + rng() * (ph - 8);
      ctx.fillStyle = 'rgba(238, 206, 162, 0.16)';
      ctx.fillRect(mx, my, 6 + rng() * 12, 1.3);
    }

    // Tiny subtle knot on planks 1 & 2
    if (p === 1 || p === 2) {
      const kx = p === 1 ? 132 : 386;
      const ky = py + ph * (p === 1 ? 0.58 : 0.42);
      ctx.strokeStyle = 'rgba(84, 48, 22, 0.26)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 9, 4.2, 0.06, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(86, 52, 26, 0.22)';
      ctx.beginPath();
      ctx.ellipse(kx, ky, 3.6, 1.8, 0.06, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine joinery glue-line between planks
    if (p > 0) {
      ctx.strokeStyle = 'rgba(72, 42, 20, 0.34)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();

      bctx.strokeStyle = '#3A3A3A';
      bctx.lineWidth = 1.6;
      bctx.beginPath();
      bctx.moveTo(0, py);
      bctx.lineTo(w, py);
      bctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createBookclothTexture(baseHex = '#2D4259') {
  const w = 128;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Fine woven bookbinder's linen warp & weft
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,250,240,0.06)' : 'rgba(10,16,26,0.09)';
    ctx.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? 'rgba(255,250,240,0.05)' : 'rgba(10,16,26,0.08)';
    ctx.fillRect(x, 0, 1, h);
  }
  // Subtle debossed border trim near edges
  ctx.strokeStyle = 'rgba(218, 186, 128, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createOpenDiarySpreadTexture() {
  const w = 512;
  const h = 360;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Warm laid-cotton cream paper base
  ctx.fillStyle = '#FBF3E2';
  ctx.fillRect(0, 0, w, h);

  // Subtle paper fibers & warm vignette along outer deckle edge
  const rng = makeRng(8842);
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(196, 174, 140, 0.14)' : 'rgba(255, 255, 248, 0.22)';
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 1);
  }

  // Soft spine gutter shadow down the center
  const gutter = ctx.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
  gutter.addColorStop(0, 'rgba(90, 68, 46, 0)');
  gutter.addColorStop(0.47, 'rgba(84, 62, 42, 0.26)');
  gutter.addColorStop(0.5, 'rgba(56, 40, 26, 0.36)');
  gutter.addColorStop(0.53, 'rgba(84, 62, 42, 0.24)');
  gutter.addColorStop(1, 'rgba(90, 68, 46, 0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(w * 0.44, 0, w * 0.12, h);

  // Delicate notebook ruling lines on both pages
  ctx.strokeStyle = 'rgba(164, 146, 122, 0.34)';
  ctx.lineWidth = 1;
  for (let y = 52; y < h - 32; y += 22) {
    ctx.beginPath();
    ctx.moveTo(26, y);
    ctx.lineTo(w * 0.455, y);
    ctx.moveTo(w * 0.545, y);
    ctx.lineTo(w - 26, y);
    ctx.stroke();
  }

  // Left page: subtle date stamp, German/English handwritten rhythm & small margin crescent/cup doodle
  ctx.fillStyle = '#8F5B3C';
  ctx.fillRect(32, 28, 64, 5);

  ctx.strokeStyle = 'rgba(52, 42, 34, 0.72)';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  const leftLines = [70, 92, 114, 136, 180, 202, 224];
  leftLines.forEach((ly, idx) => {
    const len = 148 + ((idx * 37) % 42) - (idx === 3 ? 52 : 0);
    ctx.beginPath();
    ctx.moveTo(32, ly);
    for (let x = 32; x < 32 + len; x += 14) {
      ctx.quadraticCurveTo(x + 7, ly + ((x + idx * 5) % 5) - 2.5, x + 14, ly + ((x + idx) % 3) - 1);
    }
    ctx.stroke();
  });

  // Charming tiny ink crescent moon & star sketch in lower-left margin
  ctx.strokeStyle = 'rgba(66, 78, 98, 0.65)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(62, 282, 13, 0.4, Math.PI * 1.6);
  ctx.quadraticCurveTo(56, 282, 62 + Math.cos(0.4) * 13, 282 + Math.sin(0.4) * 13);
  ctx.stroke();

  // Right page: poetic Persian (RTL!) flowing calligraphic lines right-aligned!
  ctx.fillStyle = '#9C4D3A';
  ctx.fillRect(w - 94, 28, 62, 5);

  ctx.strokeStyle = 'rgba(46, 38, 32, 0.76)';
  ctx.lineWidth = 2.3;
  const rightLines = [70, 92, 114, 158, 180, 202, 246, 268];
  rightLines.forEach((ry, idx) => {
    const len = 135 + ((idx * 43) % 52) - (idx === 2 || idx === 5 ? 45 : 0);
    const startX = w - 32;
    ctx.beginPath();
    ctx.moveTo(startX, ry);
    for (let step = 0; step < len; step += 16) {
      const cx = startX - step - 8;
      const ex = startX - step - 16;
      const dip = (step / 16 + idx) % 2 === 0 ? 3.2 : -2.4;
      ctx.quadraticCurveTo(cx, ry + dip, ex, ry);
    }
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPageEdgeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EFE3C8';
  ctx.fillRect(0, 0, 64, 64);
  // Crisp individual stacked paper sheet striations
  for (let y = 2; y < 64; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(138, 116, 88, 0.36)' : 'rgba(176, 154, 122, 0.24)';
    ctx.fillRect(0, y, 64, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createMonitorDesktopTexture() {
  const w = 512;
  const h = 304;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Warm analog paper-dusk creative desktop wallpaper (anti-AI-slop, warm Frankfurt editorial vibe!)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#303C4E');
  bg.addColorStop(0.55, '#595A64');
  bg.addColorStop(0.85, '#AE7B5C');
  bg.addColorStop(1, '#D8A679');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft distant hill silhouette on wallpaper
  ctx.fillStyle = 'rgba(34, 38, 48, 0.52)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.25, h * 0.62, w * 0.52, h * 0.74);
  ctx.quadraticCurveTo(w * 0.78, h * 0.82, w, h * 0.68);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Subtle top menu bar
  ctx.fillStyle = 'rgba(26, 28, 34, 0.52)';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillStyle = 'rgba(246, 236, 218, 0.78)';
  ctx.fillRect(14, 7, 28, 4);
  ctx.fillRect(54, 7, 22, 4);
  ctx.fillRect(w - 46, 7, 32, 4);

  // Open warm cream writing/notes editor window (left-center)
  ctx.fillStyle = 'rgba(20, 18, 16, 0.25)';
  ctx.fillRect(42, 42, 244, 198);
  ctx.fillStyle = '#F8F1E3';
  ctx.fillRect(36, 36, 244, 198);
  ctx.fillStyle = '#EAE0CE';
  ctx.fillRect(36, 36, 244, 20);
  // Subtle window dots
  ['#C96D55', '#D6A44E', '#6E8F6B'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(48 + i * 11, 46, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
  // Editorial heading & prose lines inside notes app
  ctx.fillStyle = '#382E26';
  ctx.fillRect(54, 70, 96, 7);
  ctx.fillStyle = '#8F7E6D';
  for (let i = 0; i < 8; i++) {
    const lw = i === 3 || i === 7 ? 112 : 178 - (i % 3) * 16;
    ctx.fillRect(54, 92 + i * 15, lw, 4);
  }

  // Secondary warm photo / film-still preview card (right side)
  ctx.fillStyle = 'rgba(20, 18, 16, 0.26)';
  ctx.fillRect(310, 62, 166, 152);
  ctx.fillStyle = '#252321';
  ctx.fillRect(304, 56, 166, 152);
  const thumb = ctx.createLinearGradient(312, 64, 312, 178);
  thumb.addColorStop(0, '#3E576B');
  thumb.addColorStop(0.65, '#C48158');
  thumb.addColorStop(1, '#F1C584');
  ctx.fillStyle = thumb;
  ctx.fillRect(312, 64, 150, 114);
  // Tiny warm buildings in photo card
  ctx.fillStyle = '#282628';
  ctx.fillRect(326, 128, 28, 50);
  ctx.fillRect(358, 112, 34, 66);
  ctx.fillRect(398, 134, 42, 44);
  ctx.fillStyle = '#D5C7B2';
  ctx.fillRect(312, 188, 76, 4);
  ctx.fillStyle = '#8A7E70';
  ctx.fillRect(312, 197, 48, 3);

  // Minimal centered dock pill along bottom
  ctx.fillStyle = 'rgba(28, 26, 24, 0.56)';
  ctx.fillRect(184, h - 24, 144, 16);
  ['#C87A56', '#E5C07B', '#6A8B74', '#5F7A99', '#D6B898'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(198 + i * 24, h - 21, 14, 10);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createStonewareMugTexture() {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Warm cream stoneware glaze fading down to raw unglazed terracotta foot!
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#F5ECE0');
  g.addColorStop(0.72, '#EDE0CC');
  g.addColorStop(0.8, '#D7C4A8');
  g.addColorStop(0.82, '#B67854');
  g.addColorStop(1, '#9E6242');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Delicate ceramic iron-oxide speckles
  const rng = makeRng(3109);
  for (let i = 0; i < 160; i++) {
    const x = rng() * w;
    const y = rng() * h * 0.8;
    ctx.fillStyle = rng() > 0.4 ? 'rgba(116, 84, 58, 0.34)' : 'rgba(156, 120, 88, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, 0.7 + rng() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Soft warm toasted rim glaze band
  ctx.fillStyle = 'rgba(158, 108, 68, 0.25)';
  ctx.fillRect(0, 0, w, 7);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createFeltMatTexture() {
  const w = 256;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#575049';
  ctx.fillRect(0, 0, w, h);

  const rng = makeRng(6217);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(232, 220, 200, 0.055)' : 'rgba(26, 22, 18, 0.075)';
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 1 + rng() * 2);
  }
  // Delicate warm sand stitched perimeter border
  ctx.strokeStyle = 'rgba(196, 176, 148, 0.48)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPolaroidTexture() {
  const w = 128;
  const h = 152;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#F7F1E5';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#DDD2BE';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);

  // Nostalgic warm Frankfurt Mainufer sunset print inside the Polaroid frame
  const g = ctx.createLinearGradient(10, 10, 10, 114);
  g.addColorStop(0, '#3D536F');
  g.addColorStop(0.55, '#C47E5E');
  g.addColorStop(0.85, '#F0C07C');
  g.addColorStop(1, '#586A7D');
  ctx.fillStyle = g;
  ctx.fillRect(10, 10, 108, 104);

  // Tiny skyline & warm river shimmer
  ctx.fillStyle = '#2B2B36';
  ctx.fillRect(16, 62, 16, 32);
  ctx.fillRect(36, 48, 14, 46);
  ctx.fillRect(54, 58, 22, 36);
  ctx.fillRect(80, 52, 18, 42);
  ctx.fillStyle = 'rgba(255, 226, 162, 0.45)';
  ctx.fillRect(28, 100, 68, 4);

  // Faint handwritten caption line under the Polaroid photo
  ctx.strokeStyle = 'rgba(84, 70, 58, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 134);
  ctx.quadraticCurveTo(64, 131, 98, 135);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteamWispTexture() {
  const w = 64;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, 'rgba(255, 252, 246, 0)');
  g.addColorStop(0.22, 'rgba(255, 250, 240, 0.72)');
  g.addColorStop(0.62, 'rgba(255, 248, 236, 0.42)');
  g.addColorStop(1, 'rgba(255, 248, 236, 0)');

  ctx.strokeStyle = g;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.filter = 'blur(2.5px)';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.94);
  ctx.bezierCurveTo(w * 0.2, h * 0.66, w * 0.84, h * 0.36, w * 0.46, h * 0.08);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 2. CUSTOM SCULPTED GEOMETRIES (ARCHED OPEN DIARY PAGES, HOLLOW STONEWARE MUG)
// ============================================================================
function buildArchedOpenPagesGeometry(width = 0.315, depth = 0.225, thickness = 0.015): THREE.BufferGeometry {
  // Sculpted open book page surface with authentic dipped center spine crease & gracefully arched left/right leaves
  const segX = 28;
  const segZ = 8;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const nx = Math.abs(x) / (width * 0.5); // 0 at center spine gutter -> 1 at outer page edge
    // Smooth book-leaf arch: dips cleanly into center binding crease, arches gently across mid-page, settles at edge
    const arch = Math.sin(Math.pow(nx, 0.72) * Math.PI) * 0.011 + nx * 0.004;
    pos.setY(i, thickness + arch);
  }
  geo.computeVertexNormals();
  return geo;
}

/** True hollow ceramic stoneware mug with realistic wall thickness (~5mm) & rounded drinking lip */
function buildHollowMugGeometry(outerR = 0.041, height = 0.088): THREE.BufferGeometry {
  const wall = 0.0055;
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(outerR * 0.84, 0), // slightly tucked raw clay foot
    new THREE.Vector2(outerR * 0.92, 0.01),
    new THREE.Vector2(outerR, height * 0.52), // gentle hand-thrown belly
    new THREE.Vector2(outerR * 0.985, height * 0.94),
    new THREE.Vector2(outerR - wall * 0.3, height), // soft rounded drinking lip
    new THREE.Vector2(outerR - wall, height * 0.96),
    new THREE.Vector2(outerR - wall, height * 0.16), // hollow inner ceramic wall
    new THREE.Vector2(0.001, height * 0.14), // inside floor of mug
  ];
  return new THREE.LatheGeometry(pts, 24);
}

/** Wheel-thrown terracotta pen cup with subtle organic taper & wall thickness */
function buildTerracottaCupGeometry(outerR = 0.04, height = 0.098): THREE.BufferGeometry {
  const wall = 0.0055;
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(outerR * 0.86, 0),
    new THREE.Vector2(outerR * 1.02, height * 0.42),
    new THREE.Vector2(outerR * 0.96, height * 0.94),
    new THREE.Vector2(outerR * 0.92, height),
    new THREE.Vector2(outerR * 0.86 - wall * 0.4, height * 0.95),
    new THREE.Vector2(outerR * 0.84 - wall * 0.4, height * 0.14),
    new THREE.Vector2(0.001, height * 0.12),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

// ============================================================================
// PUBLIC FACTORY
// ============================================================================
export function createWritingDesk3d() {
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

  // --- Shared Textures ---
  const oakTex = createDeskOakTextures();
  trackTex(oakTex.map);
  trackTex(oakTex.bumpMap);

  const bookclothTex = trackTex(createBookclothTexture('#2C4158'));
  const diarySpreadTex = trackTex(createOpenDiarySpreadTexture());
  const pageEdgeTex = trackTex(createPageEdgeTexture());
  const monitorScreenTex = trackTex(createMonitorDesktopTexture());
  const mugTex = trackTex(createStonewareMugTexture());
  const feltTex = trackTex(createFeltMatTexture());
  const polaroidTex = trackTex(createPolaroidTexture());
  const steamTex = trackTex(createSteamWispTexture());

  // --- Shared Materials ---
  const mDeskOak = trackMat(
    new THREE.MeshStandardMaterial({
      map: oakTex.map,
      bumpMap: oakTex.bumpMap,
      bumpScale: 0.0025,
      roughness: 0.56,
      metalness: 0.02,
    })
  );
  const mOakDark = trackMat(
    new THREE.MeshStandardMaterial({
      map: oakTex.map,
      color: '#D8C2A8',
      roughness: 0.62,
    })
  );
  const mBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#CFA158',
      roughness: 0.3,
      metalness: 0.74,
    })
  );
  const mAnodizedBody = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2B2826',
      roughness: 0.44,
      metalness: 0.34,
    })
  );
  const mAnodizedAluminum = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ACA59C',
      roughness: 0.34,
      metalness: 0.66,
    })
  );
  const mMonitorScreen = trackMat(
    new THREE.MeshStandardMaterial({
      map: monitorScreenTex,
      emissive: new THREE.Color('#FFF1DC'),
      emissiveMap: monitorScreenTex,
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.04,
    })
  );
  const mFelt = trackMat(
    new THREE.MeshStandardMaterial({
      map: feltTex,
      roughness: 0.96,
    })
  );
  const mKeycap = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#EFE7D8',
      roughness: 0.72,
    })
  );
  const mKeyAccent = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B55B42',
      roughness: 0.7,
    })
  );
  const mDiaryCover = trackMat(
    new THREE.MeshStandardMaterial({
      map: bookclothTex,
      roughness: 0.88,
    })
  );
  const mDiarySpread = trackMat(
    new THREE.MeshStandardMaterial({
      map: diarySpreadTex,
      roughness: 0.92,
      side: THREE.DoubleSide,
    })
  );
  const mPageEdges = trackMat(
    new THREE.MeshStandardMaterial({
      map: pageEdgeTex,
      roughness: 0.9,
    })
  );
  const mRibbon = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B8533B',
      roughness: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const mMug = trackMat(
    new THREE.MeshStandardMaterial({
      map: mugTex,
      roughness: 0.44,
      metalness: 0.03,
    })
  );
  const mMugHandle = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#EFE4D1',
      roughness: 0.42,
    })
  );
  const mCoffee = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#432515',
      roughness: 0.14,
      metalness: 0.05,
    })
  );
  const mCork = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#A17950',
      roughness: 0.92,
    })
  );
  const mTerracottaCup = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#A95E44',
      roughness: 0.78,
    })
  );
  const mBookGreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3B5445',
      roughness: 0.85,
    })
  );
  const mBookOchre = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#CA8E44',
      roughness: 0.84,
    })
  );
  const mPolaroid = trackMat(
    new THREE.MeshStandardMaterial({
      map: polaroidTex,
      roughness: 0.56,
    })
  );
  const mSteam = trackMat(
    new THREE.MeshBasicMaterial({
      map: steamTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // Root group centered locally at room (1.69, 0, 0.40) -> local x = roomX - 1.69, local z = roomZ - 0.40
  const desk = new THREE.Group();
  const TOP_Y = 0.78;

  // =========================================================================
  // 1. SOLID EUROPEAN OAK WRITING DESK (CHAMFERED TOP + APRON + 2 DRAWERS + SPLAYED LEGS)
  // =========================================================================
  // Chamfered 2-tier solid oak tabletop (top lip bevel + warm recessed underside chamfer)
  const topSlab = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.38, 0.036, 0.68, 3, 0.011)), mDeskOak));
  topSlab.position.y = TOP_Y - 0.018;
  desk.add(topSlab);

  const underChamfer = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.33, 0.016, 0.635, 2, 0.006)), mOakDark));
  underChamfer.position.y = TOP_Y - 0.042;
  desk.add(underChamfer);

  // Recessed solid-oak apron box + two slim flush mid-century writing drawers facing +Z
  const apron = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.24, 0.088, 0.56, 2, 0.008)), mOakDark));
  apron.position.set(0, TOP_Y - 0.088, -0.01);
  desk.add(apron);

  [-0.305, 0.305].forEach((dx) => {
    // Slim oak drawer face with crisp dark shadow reveal
    const face = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.575, 0.072, 0.018, 2, 0.005)), mDeskOak));
    face.position.set(dx, TOP_Y - 0.088, 0.274);
    desk.add(face);

    // Subtle brushed-brass bar drawer pull
    const pullBar = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.088, 0.011, 0.018, 2, 0.004)), mBrass);
    pullBar.position.set(dx, TOP_Y - 0.088, 0.292);
    desk.add(pullBar);
  });

  // 4 gently tapered & splayed mid-century oak legs with brushed-brass foot ferrules + side stretchers
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.023, 0.0145, 0.725, 12));
  const ferruleGeo = trackGeo(new THREE.CylinderGeometry(0.0156, 0.0145, 0.046, 12));
  const legSpecs: Array<[number, number, number, number]> = [
    [-0.61, -0.255, -0.052, 0.042], // back-left: splays outward (-X, -Z)
    [0.61, -0.255, 0.052, 0.042],   // back-right: splays outward (+X, -Z)
    [-0.61, 0.255, -0.052, -0.042], // front-left: splays outward (-X, +Z)
    [0.61, 0.255, 0.052, -0.042],   // front-right: splays outward (+X, +Z)
  ];
  legSpecs.forEach(([lx, lz, rzTilt, rxTilt]) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(lx, TOP_Y - 0.095, lz);
    legGroup.rotation.set(rxTilt, 0, rzTilt);

    const legMesh = castRec(new THREE.Mesh(legGeo, mOakDark));
    legMesh.position.y = -0.345;
    legGroup.add(legMesh);

    const ferrule = new THREE.Mesh(ferruleGeo, mBrass);
    ferrule.position.y = -0.684;
    legGroup.add(ferrule);

    desk.add(legGroup);
  });

  // Slim side oak stretchers mortised cleanly between front & rear tapered legs (zero overhang!)
  // At y = 0.24 (dy = -0.445 below pivot y = 0.685): leg center x = ±(0.61 + sin(0.052)*0.445) = ±0.633, z = ±(0.255 + sin(0.042)*0.445) = ±0.2737
  const stretcherGeo = trackGeo(new THREE.CylinderGeometry(0.0105, 0.0105, 0.542, 8));
  stretcherGeo.rotateX(Math.PI / 2);
  [-0.633, 0.633].forEach((sx) => {
    const st = castRec(new THREE.Mesh(stretcherGeo, mOakDark));
    st.position.set(sx, 0.24, 0);
    desk.add(st);
  });

  // =========================================================================
  // 2. STITCHED CHARCOAL-TAUPE WOOL FELT DESK BLOTTER MAT (local x = -0.15, z = 0.06)
  // =========================================================================
  const deskMat = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.55, 0.005, 0.34, 2, 0.002)), mFelt), false, true);
  deskMat.position.set(-0.15, TOP_Y + 0.0025, 0.06);
  desk.add(deskMat);

  // =========================================================================
  // 3. REFINED STUDIO MONITOR + SCULPTED STAND + LOW-PROFILE KEYBOARD
  //    Room (1.54, 0.78, 0.19) -> Local (-0.15, TOP_Y, -0.21)
  // =========================================================================
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(-0.15, TOP_Y, -0.21);

  // Weighted chamfered brushed-aluminum foot plate
  const standBase = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.21, 0.011, 0.145, 2, 0.004)), mAnodizedAluminum));
  standBase.position.set(0, 0.0055, 0.01);
  monitorGroup.add(standBase);

  // Sculpted angled aluminum neck column + top hinge bracket
  const standNeck = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.064, 0.22, 0.015, 2, 0.004)), mAnodizedAluminum));
  standNeck.position.set(0, 0.115, -0.028);
  standNeck.rotation.x = -0.14;
  monitorGroup.add(standNeck);

  const standVesa = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.088, 0.068, 0.022, 2, 0.005)), mAnodizedBody);
  standVesa.position.set(0, 0.245, -0.032);
  monitorGroup.add(standVesa);

  // Slim-bezel studio display panel tilted back slightly for ergonomic writing comfort
  const displayTilt = new THREE.Group();
  displayTilt.position.set(0, 0.315, -0.012);
  displayTilt.rotation.x = -0.06;

  const bezel = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.585, 0.355, 0.022, 3, 0.008)), mAnodizedBody));
  displayTilt.add(bezel);

  // Subtle metallic chin bar along lower bezel edge
  const chinTrim = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.578, 0.018, 0.023, 2, 0.003)), mAnodizedAluminum);
  chinTrim.position.set(0, -0.168, 0.001);
  displayTilt.add(chinTrim);

  // Warm illuminated personal desktop canvas screen facing +Z
  const screenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.556, 0.314)), mMonitorScreen);
  screenMesh.position.set(0, 0.008, 0.012);
  displayTilt.add(screenMesh);

  // Tiny warm standby/active LED pinpoint on lower right corner
  const led = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.0032, 6, 6)),
    trackMat(new THREE.MeshBasicMaterial({ color: '#E8BC74' }))
  );
  led.position.set(0.258, -0.168, 0.013);
  displayTilt.add(led);

  monitorGroup.add(displayTilt);
  desk.add(monitorGroup);

  // Compact tactile minimalist keyboard resting neatly on the wool felt mat
  const kbGroup = new THREE.Group();
  kbGroup.position.set(-0.15, TOP_Y + 0.005, 0.055);
  kbGroup.rotation.y = 0.025;

  const kbCase = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.305, 0.013, 0.106, 2, 0.004)), mAnodizedAluminum));
  kbCase.position.y = 0.0065;
  kbCase.rotation.x = 0.055;
  kbGroup.add(kbCase);

  // Sculpted low-profile keycap cluster (4 rows of crisp tactile keys + warm terracotta Esc accent!)
  const keyGeo = trackGeo(new RoundedBoxGeometry(0.018, 0.007, 0.017, 1, 0.002));
  for (let row = 0; row < 4; row++) {
    const kz = -0.032 + row * 0.021;
    const cols = row === 3 ? 8 : 12;
    for (let col = 0; col < cols; col++) {
      if (row === 3 && col >= 2 && col <= 5) continue; // spacebar slot
      const kx = -0.125 + col * 0.0226 + (row === 3 && col > 5 ? 0.09 : 0);
      const isEsc = row === 0 && col === 0;
      const key = new THREE.Mesh(keyGeo, isEsc ? mKeyAccent : mKeycap);
      key.position.set(kx, 0.0155 - row * 0.001, kz);
      kbGroup.add(key);
    }
  }
  const spacebar = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.11, 0.007, 0.017, 1, 0.002)), mKeycap);
  spacebar.position.set(-0.012, 0.0125, 0.031);
  kbGroup.add(spacebar);
  desk.add(kbGroup);

  // =========================================================================
  // 4. TEXTURED OPEN INDIGO-LINEN DIARY + STACKED PAGE EDGES + SILK RIBBON + BRASS PEN
  //    Room (2.06, 0.78, 0.53) -> Local (0.37, TOP_Y, 0.13)
  // =========================================================================
  const diaryGroup = new THREE.Group();
  diaryGroup.position.set(0.37, TOP_Y, 0.13);
  diaryGroup.rotation.y = -0.17;

  // Textured bookcloth indigo hardcover boards (slight overhang around the cream page block)
  const coverBoard = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.355, 0.012, 0.255, 2, 0.004)), mDiaryCover));
  coverBoard.position.y = 0.006;
  diaryGroup.add(coverBoard);

  // Subtle raised spine hinge down the center of the hardcover
  const spineRidge = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.024, 0.014, 0.256, 2, 0.004)), mDiaryCover);
  spineRidge.position.y = 0.007;
  diaryGroup.add(spineRidge);

  // Visible stacked cream paper block edges beneath the arched open spread (left & right page blocks!)
  const pageBlockL = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.155, 0.016, 0.226, 2, 0.002)), mPageEdges));
  pageBlockL.position.set(-0.08, 0.018, 0);
  const pageBlockR = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.155, 0.016, 0.226, 2, 0.002)), mPageEdges));
  pageBlockR.position.set(0.08, 0.018, 0);
  diaryGroup.add(pageBlockL, pageBlockR);

  // Gracefully arched open pages with Persian + German/English ink handwriting
  const openPages = castRec(new THREE.Mesh(trackGeo(buildArchedOpenPagesGeometry(0.318, 0.225, 0.026)), mDiarySpread), false, true);
  diaryGroup.add(openPages);

  // Flowing terracotta-silk ribbon bookmark emerging from center binding crease & draping past front bottom edge (+Z)
  const ribbonGeo = trackGeo(new THREE.PlaneGeometry(0.02, 0.19, 2, 24));
  ribbonGeo.rotateX(-Math.PI / 2);
  // PlaneGeometry after rotateX(-PI/2) has z in [-0.095, +0.095]; shift so z runs cleanly 0 -> +0.19 toward front edge!
  const rPos = ribbonGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const rawX = rPos.getX(i);
    const rz = rPos.getZ(i) + 0.095; // 0 (spine center) -> +0.19 (front trailing tail on desk!)
    const t = rz / 0.19;
    // Slight organic silk S-curve & smooth waterfall drape off the bottom page edge (rz ~ 0.112) onto desk (y = 0.0025)
    const rxCurve = Math.sin(t * Math.PI * 1.45) * 0.008 + t * 0.014;
    let ry = 0.0275;
    if (rz > 0.105) {
      const drop = Math.min(1, (rz - 0.105) / 0.04);
      // Smoothstep drop from page height (0.0275) down onto solid oak desk (0.0025)
      const s = drop * drop * (3 - 2 * drop);
      ry = THREE.MathUtils.lerp(0.0275, 0.0025, s);
    }
    // Classic fishtail V-notch at the trailing silk tip (center column tucked slightly shorter at t === 1)
    const isCenterTip = Math.abs(rawX) < 0.002 && t > 0.96;
    const finalZ = isCenterTip ? rz - 0.014 : rz;
    rPos.setXYZ(i, rawX + rxCurve, ry, finalZ);
  }
  ribbonGeo.computeVertexNormals();
  const ribbonMesh = new THREE.Mesh(ribbonGeo, mRibbon);
  ribbonMesh.position.set(0.002, 0.001, 0.004);
  diaryGroup.add(ribbonMesh);

  // Brushed-brass fountain pen resting naturally beside the open diary
  const penGroup = new THREE.Group();
  penGroup.position.set(0.205, 0.007, 0.018);
  penGroup.rotation.y = 0.24;
  const penBarrel = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0052, 0.0058, 0.118, 10)), mBrass));
  penBarrel.rotation.x = Math.PI / 2;
  const penGrip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0046, 0.0032, 0.024, 10)), mAnodizedBody);
  penGrip.rotation.x = Math.PI / 2;
  penGrip.position.z = 0.068;
  const penNib = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.0028, 0.014, 6)), mBrass);
  penNib.rotation.x = Math.PI / 2;
  penNib.position.z = 0.086;
  penGroup.add(penBarrel, penGrip, penNib);
  diaryGroup.add(penGroup);

  desk.add(diaryGroup);

  // =========================================================================
  // 5. HANDCRAFTED STONEWARE COFFEE MUG + CORK COASTER + HANDLE + GENTLE STEAM
  //    Room (1.91, 0.78, 0.29) -> Local (0.22, TOP_Y, -0.11)
  // =========================================================================
  const mugGroup = new THREE.Group();
  mugGroup.position.set(0.22, TOP_Y, -0.11);

  // Woven cork coaster protecting the oak tabletop
  const coaster = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.057, 0.006, 20)), mCork), false, true);
  coaster.position.y = 0.003;
  mugGroup.add(coaster);

  // Hollow speckled stoneware mug with realistic wall thickness & raw terracotta clay foot
  const mugBody = castRec(new THREE.Mesh(trackGeo(buildHollowMugGeometry(0.041, 0.088)), mMug));
  mugBody.position.y = 0.006;
  mugGroup.add(mugBody);

  // Sculpted D-shaped stoneware handle angled clearly toward the viewer (+X, +Z)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.036, 0.074, 0),
    new THREE.Vector3(0.064, 0.072, 0),
    new THREE.Vector3(0.068, 0.046, 0),
    new THREE.Vector3(0.059, 0.024, 0),
    new THREE.Vector3(0.036, 0.024, 0),
  ]);
  const mugHandle = castRec(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(handleCurve, 14, 0.0064, 8, false)), mMugHandle));
  mugHandle.rotation.y = -0.32;
  mugGroup.add(mugHandle);

  // Rich glossy coffee/chai liquid surface nestled inside the hollow mug
  const coffeeDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.0345, 20)), mCoffee);
  coffeeDisc.rotation.x = -Math.PI / 2;
  coffeeDisc.position.y = 0.078;
  mugGroup.add(coffeeDisc);

  // Subtle animated rising steam wisps (3 crossed ultra-soft ribbons drifting organically upward!)
  const steamGeo = trackGeo(new THREE.PlaneGeometry(0.048, 0.112));
  const steamWisps: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number; baseX: number; baseZ: number }> = [];
  [
    { x: -0.009, z: 0.003, rotY: 0.45, phase: 0.0 },
    { x: 0.009, z: -0.004, rotY: 1.5, phase: 0.33 },
    { x: 0.0, z: 0.006, rotY: 2.55, phase: 0.67 },
  ].forEach((s) => {
    const mat = trackMat(mSteam.clone());
    const wisp = new THREE.Mesh(steamGeo, mat);
    wisp.position.set(s.x, 0.132, s.z);
    wisp.rotation.y = s.rotY;
    mugGroup.add(wisp);
    steamWisps.push({ mesh: wisp, mat, phase: s.phase, baseX: s.x, baseZ: s.z });
  });

  desk.add(mugGroup);

  // =========================================================================
  // 6. INTIMATE PERSONAL LEFT-SIDE DETAILS (NO CLUTTER, BALANCED COMPOSITION)
  // =========================================================================

  // 6a. Wheel-thrown Terracotta Ceramic Pen Cup + Wooden Pencil & Fineliners
  //     Room (1.13, 0.78, 0.22) -> Local (-0.56, TOP_Y, -0.18)
  const penCupGroup = new THREE.Group();
  penCupGroup.position.set(-0.56, TOP_Y, -0.18);

  const cupMesh = castRec(new THREE.Mesh(trackGeo(buildTerracottaCupGeometry(0.04, 0.098)), mTerracottaCup));
  penCupGroup.add(cupMesh);

  // 3 resting stationery tools leaning naturally inside the cup
  const mCedar = trackMat(new THREE.MeshStandardMaterial({ color: '#D6A44B', roughness: 0.72 }));
  const mEraser = trackMat(new THREE.MeshStandardMaterial({ color: '#D78F82', roughness: 0.88 }));
  const mSagePen = trackMat(new THREE.MeshStandardMaterial({ color: '#395543', roughness: 0.56 }));

  const pencil = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.145, 6)), mCedar));
  pencil.position.set(-0.009, 0.088, 0.006);
  pencil.rotation.set(0.16, 0.2, 0.18);
  const eraser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0042, 0.0042, 0.012, 8)), mEraser);
  eraser.position.y = 0.076;
  pencil.add(eraser);
  penCupGroup.add(pencil);

  const fineliner = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0042, 0.004, 0.135, 8)), mSagePen));
  fineliner.position.set(0.011, 0.082, -0.007);
  fineliner.rotation.set(-0.14, 0, -0.17);
  penCupGroup.add(fineliner);

  const brassPencil = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.128, 8)), mAnodizedBody));
  brassPencil.position.set(0.004, 0.078, 0.011);
  brassPencil.rotation.set(0.18, 0.4, -0.08);
  penCupGroup.add(brassPencil);

  desk.add(penCupGroup);

  // 6b. Small Stack of Two Well-Loved Pocket Poetry Books
  //     Room (1.15, 0.78, 0.50) -> Local (-0.54, TOP_Y, 0.10)
  const bookStack = new THREE.Group();
  bookStack.position.set(-0.54, TOP_Y, 0.1);

  const buildPocketBook = (w: number, h: number, d: number, coverMat: THREE.Material) => {
    const b = new THREE.Group();
    const cover = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(w, h, d, 2, 0.003)), coverMat));
    cover.position.y = h / 2;
    const pages = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.012, h - 0.006, d - 0.008)), mPageEdges);
    pages.position.set(0.007, h / 2, 0);
    b.add(cover, pages);
    return b;
  };

  const bookBot = buildPocketBook(0.145, 0.026, 0.2, mBookGreen);
  bookBot.rotation.y = 0.16;
  bookStack.add(bookBot);

  const bookTop = buildPocketBook(0.132, 0.022, 0.184, mBookOchre);
  bookTop.position.set(0.004, 0.026, -0.006);
  bookTop.rotation.y = -0.08;
  bookStack.add(bookTop);

  desk.add(bookStack);

  // 6c. Nostalgic Mainufer Sunset Polaroid Print resting unobstructed between pen cup & monitor
  //     Room (1.23, 0.78, 0.22) -> Local (-0.46, TOP_Y, -0.18)
  const polaroid = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.086, 0.104, 0.003, 1, 0.001)), mPolaroid));
  polaroid.position.set(-0.46, TOP_Y + 0.05, -0.18);
  polaroid.rotation.set(-0.22, 0.34, 0.04);
  desk.add(polaroid);

  // Subtle brass mini stand clip holding the Polaroid upright at its base
  const clipFoot = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.028, 0.01, 0.018, 2, 0.003)), mBrass);
  clipFoot.position.set(-0.46, TOP_Y + 0.005, -0.168);
  clipFoot.rotation.y = 0.34;
  desk.add(clipFoot);

  // =========================================================================
  // ANIMATION UPDATE & CLEANUP
  // =========================================================================
  function update(t: number, lampGlow: number) {
    // Gentle warm screen luminance shift (subtle in sunlit day, cozy ambient reading glow at midnight!)
    mMonitorScreen.emissiveIntensity = 0.16 + lampGlow * 0.42;

    // Slow rising & dissolving organic coffee steam wisps
    steamWisps.forEach((s) => {
      const cycle = ((t * 0.15 + s.phase) % 1 + 1) % 1; // 0 -> 1 loop
      s.mesh.position.y = 0.098 + cycle * 0.072;
      s.mesh.position.x = s.baseX + Math.sin(t * 0.75 + s.phase * 6.28) * 0.005;
      s.mesh.position.z = s.baseZ + Math.cos(t * 0.6 + s.phase * 6.28) * 0.0035;
      const scale = 0.72 + cycle * 0.48;
      s.mesh.scale.set(scale, 0.8 + cycle * 0.4, 1);
      // Smooth fade-in and dissolve at peak
      s.mat.opacity = (0.5 - lampGlow * 0.08) * Math.sin(cycle * Math.PI);
    });
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((tx) => tx.dispose());
  }

  return {
    desk,
    update,
    dispose,
  };
}
