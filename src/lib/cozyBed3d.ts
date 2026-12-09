import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Handcrafted 3D Cozy Altbau Bed & Sculpted Textiles
 *
 * Local coordinate space matches the existing bed footprint centered at (rx(4.78), 0, rz(1.26)):
 *   x in [-0.80 .. +0.80]  (1.60 m wide -> room x 3.98 .. 5.58)
 *   y in [ 0.00 ..  1.03]  (floor = 0, top surface at Lili's spot (0, z=+0.66) ~ 0.652)
 *   z in [-1.14 .. +1.14]  (headboard at z ~ -1.12 -> room z 0.14; foot at z ~ +1.12 -> room z 2.38)
 */

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ============================================================================
// PROCEDURAL TEXTILE & WOOD TEXTURES (COLOR + BUMP)
// ============================================================================
function createWarmOakTextures() {
  const w = 512;
  const h = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d')!;

  // Warm honey-oak base
  ctx.fillStyle = '#B8895A';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  const rng = makeRng(4201);

  // Subtle plank tonal bands
  for (let band = 0; band < 6; band++) {
    const by = (band / 6) * h;
    const bh = h / 6;
    const shade = (rng() - 0.5) * 14;
    ctx.fillStyle = `rgb(${Math.round(184 + shade)}, ${Math.round(137 + shade * 0.75)}, ${Math.round(90 + shade * 0.55)})`;
    ctx.fillRect(0, by, w, bh);
  }

  // Flowing oak wood grain fibers + subtle cathedral grain arches
  for (let i = 0; i < 95; i++) {
    const y0 = rng() * h;
    const amp = 2 + rng() * 6;
    const freq = 1 + rng() * 1.5;
    const dark = rng() > 0.32;
    ctx.strokeStyle = dark
      ? `rgba(92, 58, 30, ${0.07 + rng() * 0.14})`
      : `rgba(226, 188, 140, ${0.05 + rng() * 0.09})`;
    ctx.lineWidth = 0.7 + rng() * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += 32) {
      const yy = y0 + Math.sin((x / w) * Math.PI * 2 * freq + i) * amp;
      ctx.lineTo(x, yy);
    }
    ctx.stroke();

    bctx.strokeStyle = dark ? 'rgba(40,40,40,0.16)' : 'rgba(215,215,215,0.12)';
    bctx.lineWidth = ctx.lineWidth;
    bctx.beginPath();
    bctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += 32) {
      const yy = y0 + Math.sin((x / w) * Math.PI * 2 * freq + i) * amp;
      bctx.lineTo(x, yy);
    }
    bctx.stroke();
  }

  // Fine oak pores & gentle medullary fleck
  for (let i = 0; i < 420; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const len = 4 + rng() * 14;
    ctx.fillStyle = `rgba(74, 46, 22, ${0.06 + rng() * 0.1})`;
    ctx.fillRect(px, py, len, 1);
    bctx.fillStyle = 'rgba(55,55,55,0.2)';
    bctx.fillRect(px, py, len, 1);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createWovenLinenTextures(
  baseRgb: [number, number, number],
  slubRgb: [number, number, number],
  seed: number,
  repeat = 5
) {
  const s = 128;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cCanvas.height = s;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = bCanvas.height = s;
  const bctx = bCanvas.getContext('2d')!;

  const cData = ctx.createImageData(s, s);
  const bData = bctx.createImageData(s, s);
  const rng = makeRng(seed);

  // Per-thread irregular thickness (authentic slub linen!)
  const warpTone = Array.from({ length: s }, () => (rng() - 0.5) * 10);
  const weftTone = Array.from({ length: s }, () => (rng() - 0.5) * 10);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const weave = ((x >> 1) + (y >> 1)) % 2 === 0 ? 1 : -1;
      const micro = (rng() - 0.5) * 6;
      const slub = (warpTone[x] + weftTone[y]) * 0.55;
      const t = THREE.MathUtils.clamp(0.5 + weave * 0.14 + slub * 0.025 + micro * 0.015, 0, 1);

      const r = THREE.MathUtils.clamp(Math.round(baseRgb[0] * (1 - 0.09 * (1 - t)) + slubRgb[0] * 0.09 * (1 - t) + micro), 0, 255);
      const g = THREE.MathUtils.clamp(Math.round(baseRgb[1] * (1 - 0.09 * (1 - t)) + slubRgb[1] * 0.09 * (1 - t) + micro), 0, 255);
      const b = THREE.MathUtils.clamp(Math.round(baseRgb[2] * (1 - 0.09 * (1 - t)) + slubRgb[2] * 0.09 * (1 - t) + micro), 0, 255);

      const idx = (y * s + x) * 4;
      cData.data[idx] = r;
      cData.data[idx + 1] = g;
      cData.data[idx + 2] = b;
      cData.data[idx + 3] = 255;

      const bv = THREE.MathUtils.clamp(Math.round(128 + weave * 34 + slub * 2.2 + micro * 2), 0, 255);
      bData.data[idx] = bv;
      bData.data[idx + 1] = bv;
      bData.data[idx + 2] = bv;
      bData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(cData, 0, 0);
  bctx.putImageData(bData, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createTerracottaThrowTextures() {
  const s = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cCanvas.height = s;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = bCanvas.height = s;
  const bctx = bCanvas.getContext('2d')!;

  const cData = ctx.createImageData(s, s);
  const bData = bctx.createImageData(s, s);
  const rng = makeRng(8842);

  // Tactile woven waffle / herringbone terracotta wool-linen blend with warm flecks
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      // Soft woven waffle cell (8x8 px) + herringbone twill modulation
      const wx = (x % 8) / 8;
      const wy = (y % 8) / 8;
      const cell = Math.sin(wx * Math.PI) * Math.sin(wy * Math.PI);
      const twill = ((x + (Math.floor(x / 8) % 2 === 0 ? y : -y)) & 3) < 2 ? 1 : -1;
      const fleck = rng() > 0.965 ? 18 : (rng() - 0.5) * 9;

      // Subtle decorative cream-oatmeal woven stripe bands along the blanket
      const stripe =
        (y > 26 && y < 33) || (y > 37 && y < 40) || (y > 216 && y < 222)
          ? 0.42
          : 0;

      const shade = cell * 22 + twill * 7 + fleck;
      const baseR = 166 + shade;
      const baseG = 86 + shade * 0.62;
      const baseB = 64 + shade * 0.48;

      const r = THREE.MathUtils.clamp(Math.round(baseR * (1 - stripe) + 230 * stripe), 0, 255);
      const g = THREE.MathUtils.clamp(Math.round(baseG * (1 - stripe) + 210 * stripe), 0, 255);
      const b = THREE.MathUtils.clamp(Math.round(baseB * (1 - stripe) + 184 * stripe), 0, 255);

      const idx = (y * s + x) * 4;
      cData.data[idx] = r;
      cData.data[idx + 1] = g;
      cData.data[idx + 2] = b;
      cData.data[idx + 3] = 255;

      const bv = THREE.MathUtils.clamp(Math.round(92 + cell * 115 + twill * 22 + fleck * 1.6), 0, 255);
      bData.data[idx] = bv;
      bData.data[idx + 1] = bv;
      bData.data[idx + 2] = bv;
      bData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(cData, 0, 0);
  bctx.putImageData(bData, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.2, 2.4);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3.2, 2.4);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createFloorContactShadowTexture() {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.18, s / 2, s / 2, s * 0.5);
  g.addColorStop(0, 'rgba(30, 18, 10, 0.36)');
  g.addColorStop(0.62, 'rgba(30, 18, 10, 0.22)');
  g.addColorStop(1, 'rgba(30, 18, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SHARED SURFACE PROFILE FOR DUVET & DRAPED TERRACOTTA BLANKET
// Ensures the thin blanket rests organically on the duvet with zero z-fighting!
// ============================================================================
function duvetTopSurfaceHeight(lx: number, lz: number): number {
  // lx in [-0.79 .. +0.79], lz in [-0.50 .. +1.12]
  const nx = lx / 0.78;
  const nz = (lz - 0.31) / 0.81;

  // Softly crowned mattress + puffy down duvet loft
  const edgeRollX = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(nx)), 5.2)), 0.42);
  const edgeRollZ = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(nz)), 5.5)), 0.42);
  const baseLoft = 0.455 + 0.165 * edgeRollX * edgeRollZ;

  // Organic diagonal rumpled duvet folds (subtle & cozy, never noisy!)
  const fold1 = 0.014 * Math.sin(lx * 4.4 + lz * 2.9 + 0.6);
  const fold2 = 0.01 * Math.cos(lx * 7.2 - lz * 4.1 - 0.3);
  const fold3 = 0.008 * Math.sin(lz * 6.8 + lx * 1.8);
  const softCenterPuff = 0.022 * Math.exp(-((lx + 0.08) * (lx + 0.08) * 1.4 + (lz - 0.28) * (lz - 0.28) * 1.6));

  // Gentle cozy nest impression right where Lili curls up (lx = 0, lz = +0.66)
  const liliNest = -0.011 * Math.exp(-((lx * lx) / 0.09 + ((lz - 0.66) * (lz - 0.66)) / 0.09));

  return baseLoft + (fold1 + fold2 + fold3) * edgeRollX * edgeRollZ + softCenterPuff + liliNest;
}

// ============================================================================
// 1. SCULPTED ORGANIC CREAM LINEN DUVET + TURNED-BACK TOP CUFF
// ============================================================================
function buildDuvetGeometry(): THREE.BufferGeometry {
  // Parametric draped sheet covering top AND tucking softly over left, right, and foot sides!
  // s in [-1..1] spans: left skirt (-1..-0.74), top (-0.74..0.74), right skirt (0.74..1)
  // t in [0..1] spans: top fold edge (0) to foot skirt hem (1)
  const segU = 54;
  const segV = 58;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= segV; j++) {
    const v = j / segV; // 0 = upper duvet edge (near pillows), 1 = foot skirt bottom
    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const s = u * 2 - 1; // -1..+1

      // Asymmetric organic top edge curve (pulled back slightly looser on the room-facing left side!)
      const topZ = -0.49 + 0.055 * Math.sin(s * 2.1 + 0.4) - 0.032 * s;
      // Foot skirt wraps smoothly over z = +1.08 and hangs gently down to y ~ 0.28
      const footFrac = THREE.MathUtils.smoothstep(v, 0.86, 1.0);
      const sideMag = Math.abs(s);
      const sideFrac = THREE.MathUtils.smoothstep(sideMag, 0.77, 1.0);

      // Compute x across bed top and hanging over left/right edges
      const topX = (s / 0.77) * 0.785;
      let x: number;
      if (sideMag <= 0.77) {
        x = topX;
      } else {
        const dropT = (sideMag - 0.77) / 0.23; // 0 at mattress corner -> 1 at skirt hem
        const sign = Math.sign(s);
        // Subtle wavy cloth drape flare on the hanging duvet skirt (stays cleanly inside outer throw drape)
        const ripple = 0.009 * Math.sin(v * 18 + sign * 1.2) * dropT;
        x = sign * (0.78 + 0.022 * Math.sin(dropT * Math.PI * 0.62) + ripple);
      }

      // Compute z across bed top and wrapping softly over foot edge
      let z: number;
      if (v <= 0.86) {
        const tv = v / 0.86;
        z = THREE.MathUtils.lerp(topZ, 1.09, tv);
      } else {
        const dropZ = (v - 0.86) / 0.14;
        const footWave = 0.012 * Math.sin(s * 9.5 + 0.5) * dropZ;
        z = 1.09 + 0.038 * Math.sin(dropZ * Math.PI * 0.65) + footWave;
      }

      // Compute y: lofted duvet surface on top, cascading gently down the side & foot drapes
      const clampedX = THREE.MathUtils.clamp(x, -0.78, 0.78);
      const clampedZ = THREE.MathUtils.clamp(z, -0.49, 1.09);
      let y = duvetTopSurfaceHeight(clampedX, clampedZ);

      // Taper front/top duvet edge gently onto mattress so there is no abrupt cliff
      const topLip = THREE.MathUtils.smoothstep(v, 0.0, 0.055);
      y = THREE.MathUtils.lerp(0.47, y, 0.42 + 0.58 * topLip);

      // Drop down smoothly along side & foot drapes (organic wavy hem around y ~ 0.27..0.33)
      const drapeAmt = Math.max(sideFrac, footFrac);
      if (drapeAmt > 0) {
        const hemWave = 0.022 * Math.sin(z * 6.5 + x * 4.2);
        const hemY = 0.285 + hemWave;
        y = THREE.MathUtils.lerp(y, hemY, Math.pow(drapeAmt, 0.82));
      }

      positions.push(x, y, z);
      uvs.push(u * 2.2, v * 2.5);

      // ---- Baked Contact Shadows & Fold Crevice Ambient Occlusion ----
      let ao = 1.0;
      // 1. Subtle darkening in duvet fold valleys
      const foldVal = Math.sin(clampedX * 4.4 + clampedZ * 2.9 + 0.6);
      ao -= Math.max(0, -foldVal) * 0.045;
      // 2. Soft contact shadow right behind turned-back top cuff (v ~ 0.08..0.24)
      ao -= 0.14 * Math.exp(-Math.pow((v - 0.16) / 0.065, 2));
      // 3. Soft contact shadow underneath the terracotta blanket (z ~ 0.26..1.05)!
      const blanketTopZ = 0.29 + 0.075 * clampedX + 0.03 * Math.sin(clampedX * 3.2);
      if (z > blanketTopZ - 0.07 && z < 1.08) {
        const underBlanket = THREE.MathUtils.smoothstep(z, blanketTopZ - 0.07, blanketTopZ + 0.04);
        ao -= 0.18 * underBlanket;
      }
      // 4. Soft shadow under ochre accent pillow resting on the upper duvet edge
      const distOchre = Math.hypot((x - 0.06) / 0.28, (z - (-0.44)) / 0.24);
      ao -= 0.16 * Math.exp(-distOchre * distOchre * 1.4);
      // 5. Lower hem shading where drape tucks toward the oak bed rail
      ao -= 0.13 * drapeAmt;

      ao = THREE.MathUtils.clamp(ao, 0.62, 1.0);
      // Slight warm taupe tint in shadows (never cold dirty grey!)
      colors.push(ao, ao * (0.985 + 0.015 * ao), ao * (0.96 + 0.04 * ao));

      if (j < segV && i < segU) {
        const a = j * (segU + 1) + i;
        const b = a + (segU + 1);
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Softly rolled turned-back cream linen cuff folding back across the top of the duvet */
function buildTurnedBackCuffGeometry(): THREE.BufferGeometry {
  const segU = 46;
  const segV = 18;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= segV; j++) {
    const v = j / segV; // 0 = front rolled crest near pillows -> 1 = tucked lower edge resting on duvet
    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const s = u * 2 - 1;

      const x = s * 0.79;
      const topZ = -0.49 + 0.055 * Math.sin(s * 2.1 + 0.4) - 0.032 * s;
      const cuffDepth = 0.27 + 0.035 * Math.cos(s * 2.6 - 0.5) - 0.025 * s;
      const z = topZ + v * cuffDepth;

      const base = duvetTopSurfaceHeight(THREE.MathUtils.clamp(x, -0.78, 0.78), z);
      // Arch smoothly over the rolled top fold and settle onto the duvet with soft ripple
      const rollArch = Math.sin(v * Math.PI) * 0.036;
      const sideDrop = Math.pow(Math.max(0, Math.abs(s) - 0.84) / 0.16, 1.5) * 0.085;
      const ripple = 0.009 * Math.sin(s * 5.2 + v * 2.4) * Math.sin(v * Math.PI);
      const y = base + 0.012 + rollArch + ripple - sideDrop;

      positions.push(x, y, z);
      uvs.push(u * 2.0, v * 0.6);

      // Bright crisp sunlit crest, softly shaded tucked edge & shadow under ochre pillow
      let ao = 1.0 - 0.08 * Math.pow(v, 2.2) - 0.06 * Math.pow(1 - v, 3);
      const distOchre = Math.hypot((x - 0.08) / 0.25, (z - (-0.46)) / 0.2);
      ao -= 0.18 * Math.exp(-distOchre * distOchre * 1.5);
      ao = THREE.MathUtils.clamp(ao, 0.72, 1.0);
      colors.push(ao, ao * (0.985 + 0.015 * ao), ao * (0.96 + 0.04 * ao));

      if (j < segV && i < segU) {
        const a = j * (segU + 1) + i;
        const b = a + (segU + 1);
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 2. NATURALLY SCULPTED PILLOWS (PINCHED CORNERS, COMPRESSION & STITCHED SEAM)
// ============================================================================
function buildPillowGeometry(opts: {
  width: number;
  depth: number;
  thickness: number;
  dimpleDepth: number;
  dimpleOffsetX: number;
  dimpleOffsetZ: number;
  flangeSize: number;
  seed: number;
}): THREE.BufferGeometry {
  const { width, depth, thickness, dimpleDepth, dimpleOffsetX, dimpleOffsetZ, flangeSize, seed } = opts;
  const rings = 28;
  const slices = 56;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const signedPow = (n: number, p: number) => Math.sign(n) * Math.pow(Math.abs(n), p);

  for (let j = 0; j <= rings; j++) {
    const v = j / rings;
    const lat = (v - 0.5) * Math.PI; // -pi/2 (bottom center) .. 0 (seam equator) .. +pi/2 (top center)
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);

    for (let i = 0; i <= slices; i++) {
      const u = i / slices;
      const theta = u * Math.PI * 2;
      const ct = Math.cos(theta);
      const st = Math.sin(theta);

      // Superellipse contour with subtly pinched pillow "ears" at the 4 diagonal corners!
      const sx = signedPow(ct, 0.58);
      const sz = signedPow(st, 0.58);
      const diag = Math.pow(Math.abs(Math.sin(2 * theta)), 2.2); // peaks at 45°, 135°, 225°, 315°
      const earPull = 1.0 + 0.085 * diag * Math.pow(Math.max(0, cosLat), 1.4);

      // Subtle Oxford stitched flange lip right along the equatorial fabric seam (lat ~ 0)
      const seamBand = Math.exp(-Math.pow(lat / 0.14, 2));
      const flangeOut = 1.0 + (flangeSize / (width * 0.5)) * seamBand;

      const radial = Math.pow(Math.max(0, cosLat), 0.72) * earPull * flangeOut;
      const px = sx * (width * 0.5) * radial;
      const pz = sz * (depth * 0.5) * radial;

      // Natural loft profile: pinched thin right at seam/corners, full & soft in middle
      const cornerPinch = 1.0 - 0.34 * diag * Math.pow(Math.max(0, cosLat), 0.8);
      let py = signedPow(sinLat, 0.78) * (thickness * 0.5) * cornerPinch;

      // Subtle stitched pinch groove right inside the flange seam
      py *= 1.0 - 0.24 * Math.exp(-Math.pow((Math.abs(lat) - 0.18) / 0.09, 2));

      // Natural center compression dent on the top face (as if rested on or plumped by hand!)
      if (sinLat > 0) {
        const dx = (px - dimpleOffsetX) / (width * 0.34);
        const dz = (pz - dimpleOffsetZ) / (depth * 0.36);
        const dimple = Math.exp(-(dx * dx + dz * dz));
        py -= dimpleDepth * dimple * Math.pow(sinLat, 0.8);

        // Delicate radiating fabric creases from the corners toward the center dent
        const crease = 0.0055 * Math.sin(theta * 4 + seed) * Math.sin(v * Math.PI) * (1 - dimple * 0.5);
        py += crease;
      }

      // Slight organic asymmetry so pillows feel hand-fluffed, never factory CAD clones
      py += 0.004 * Math.sin(px * 9 + seed * 1.7) * Math.cos(pz * 8 - seed);

      positions.push(px, py, pz);
      uvs.push(px * 2.2 + 0.5, pz * 2.2 + 0.5);

      // Vertex-color AO: gentle shading in seam crease, center compression dimple, and underside!
      let ao = 1.0;
      ao -= 0.14 * Math.exp(-Math.pow((Math.abs(lat) - 0.14) / 0.11, 2)); // fabric seam shadow!
      if (sinLat > 0) {
        const dx = (px - dimpleOffsetX) / (width * 0.34);
        const dz = (pz - dimpleOffsetZ) / (depth * 0.36);
        ao -= 0.115 * Math.exp(-(dx * dx + dz * dz)); // soft compression dent shade
      } else {
        ao -= 0.2 * Math.pow(-sinLat, 0.7); // soft underside contact shadow
      }
      ao = THREE.MathUtils.clamp(ao, 0.72, 1.0);
      colors.push(ao, ao * (0.985 + 0.015 * ao), ao * (0.96 + 0.04 * ao));

      if (j < rings && i < slices) {
        const a = j * (slices + 1) + i;
        const b = a + (slices + 1);
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 3. NATURALLY DRAPED TERRACOTTA BLANKET (TRUE THIN CLOTH WITH GRAVITY FOLDS!)
// ============================================================================
function buildTerracottaThrowGeometry(): THREE.BufferGeometry {
  // Real thin woven cloth shell (~1.4 cm thick — NOT a mattress block!)
  // Top face + underside face + stitched perimeter edge wall so it looks crisp from EVERY angle.
  const segU = 64; // across bed width + hanging left & right drapes!
  const segV = 36; // across blanket depth (upper tossed edge -> lower foot edge)
  const clothThick = 0.014;

  // Helper returning exact 3D cloth surface point & vertex AO for (u, v) in [0..1] x [0..1]
  // u in [0..0.21]: hanging left drape (visible from Cinema orbit)
  // u in [0.21..0.79]: draped casually across top of duvet
  // u in [0.79..1.00]: hanging right drape (hero visible side in Sanctuary view — flowing pleated fabric!)
  const evalCloth = (u: number, v: number) => {
    const uBed = THREE.MathUtils.clamp((u - 0.21) / 0.58, 0, 1);
    const xTopRaw = (uBed * 2 - 1) * 0.818;

    // Upper & lower blanket edge curves in Z (slightly angled, naturally organic)
    const zUpper = 0.28 + 0.08 * xTopRaw + 0.03 * Math.sin(xTopRaw * 3.4 + 0.5);
    const zLower = 0.99 + 0.052 * xTopRaw + 0.026 * Math.cos(xTopRaw * 4.1 - 0.6);
    const zBase = THREE.MathUtils.lerp(zUpper, zLower, v);

    let x: number;
    let y: number;
    let z = zBase;
    let ao = 1.0;

    if (u < 0.21) {
      // ---- LEFT SIDE HANGING CLOTH DRAPE ----
      const drop = (0.21 - u) / 0.21;
      const shoulderY = duvetTopSurfaceHeight(-0.75, THREE.MathUtils.clamp(zBase, -0.45, 1.08)) + 0.024;

      // Non-negative outward pleat ripples so cloth ALWAYS clears the cream duvet skirt cleanly!
      const rawWave = Math.sin(v * Math.PI * 5.2 + 0.4) * 0.72 + Math.sin(v * Math.PI * 9.4 - 0.7) * 0.28;
      const outwardPleat = (0.5 + 0.5 * rawWave) * 0.038 * (0.25 + 0.75 * drop);
      const flareOut = 0.052 * Math.sin(drop * Math.PI * 0.56) + 0.024 * drop;
      x = -0.818 - flareOut - outwardPleat;

      const hemY = 0.19 + 0.05 * (1 - v) + 0.016 * Math.sin(v * Math.PI * 4.4 + 0.5);
      // Pow 1.55 bows the cloth gracefully OVER the puffy duvet shoulder before falling straight down!
      y = THREE.MathUtils.lerp(shoulderY, hemY, Math.pow(drop, 1.55));
      z = zBase + 0.014 * Math.cos(v * Math.PI * 5.2 + 0.4) * drop;
      ao = 0.94 - (1 - (0.5 + 0.5 * rawWave)) * 0.26 - drop * 0.1;
    } else if (u > 0.79) {
      // ---- RIGHT SIDE HANGING CLOTH DRAPE (HERO VISIBLE SIDE IN SANCTUARY 3D!) ----
      const drop = (u - 0.79) / 0.21;
      const shoulderY = duvetTopSurfaceHeight(0.75, THREE.MathUtils.clamp(zBase, -0.45, 1.08)) + 0.024;

      // Flowing outward gravity pleats — strictly outside the cream duvet skirt (ZERO clipping!)
      const rawWave = Math.sin(v * Math.PI * 5.4 - 0.35) * 0.74 + Math.sin(v * Math.PI * 9.8 + 0.9) * 0.26;
      const outwardPleat = (0.5 + 0.5 * rawWave) * 0.04 * (0.25 + 0.75 * drop);
      const flareOut = 0.054 * Math.sin(drop * Math.PI * 0.56) + 0.026 * drop;
      x = 0.818 + flareOut + outwardPleat;

      // Naturally uneven lower cloth hem cascading gracefully over the oak side rail
      const hemY = 0.195 + 0.048 * (1 - v) + 0.018 * Math.sin(v * Math.PI * 4.6 - 0.4);
      y = THREE.MathUtils.lerp(shoulderY, hemY, Math.pow(drop, 1.55));
      z = zBase + 0.015 * Math.cos(v * Math.PI * 5.4 - 0.35) * drop;

      // Sculptural dark fold shading inside each vertical pleat valley!
      ao = 0.95 - (1 - (0.5 + 0.5 * rawWave)) * 0.28 - drop * 0.1;
    } else {
      // ---- TOP SURFACE DRAPED ORGANICALLY ACROSS THE CREAM DUVET ----
      x = xTopRaw;
      const baseDuvetY = duvetTopSurfaceHeight(
        THREE.MathUtils.clamp(x, -0.75, 0.75),
        THREE.MathUtils.clamp(zBase, -0.45, 1.08)
      );

      // Soft organic cloth folds & a gentle casual rumpled ridge across the throw
      const ridge1 = 0.016 * Math.exp(-Math.pow((v - 0.32 - 0.12 * Math.sin(x * 2.2)) / 0.14, 2));
      const ripple =
        0.008 * Math.sin(x * 5.8 + v * 6.2) +
        0.005 * Math.cos(x * 9.2 - v * 4.8);
      // Smoothly flatten any big ridge right where Lili curls up (x ~ 0, z ~ 0.66)
      const liliMask = 1 - 0.75 * Math.exp(-((x * x) / 0.08 + ((zBase - 0.66) * (zBase - 0.66)) / 0.08));

      // Slight shoulder lift near left/right edges so transition into gravity drapes is 100% seamless
      const shoulderLift = Math.pow(Math.max(0, Math.abs(x) - 0.66) / 0.158, 1.5) * 0.014;
      const edgeTuck = Math.sin(THREE.MathUtils.clamp(v, 0, 1) * Math.PI);
      y = baseDuvetY + 0.011 + shoulderLift + (ridge1 + ripple * edgeTuck) * liliMask;

      // Subtle shadow in fold troughs + soft contact shadow right under Lili!
      ao = 1.0 - Math.max(0, -ripple / 0.012) * 0.09;
      ao -= 0.12 * Math.exp(-((x * x) / 0.045 + ((zBase - 0.66) * (zBase - 0.66)) / 0.045));
      // Slight darkening along extreme upper edge tuck
      ao -= 0.08 * Math.pow(1 - Math.min(1, v * 5), 2);
    }

    return {
      pos: new THREE.Vector3(x, y, z),
      ao: THREE.MathUtils.clamp(ao, 0.56, 1.0),
    };
  };

  // Evaluate grid once so we can offset top & bottom faces smoothly along surface normals
  const gridW = segU + 1;
  const gridH = segV + 1;
  const topPts: THREE.Vector3[] = new Array(gridW * gridH);
  const topAos: number[] = new Array(gridW * gridH);

  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const res = evalCloth(u, v);
      topPts[j * gridW + i] = res.pos;
      topAos[j * gridW + i] = res.ao;
    }
  }

  // Approximate smooth surface normal per grid vertex to extrude realistic 1.4cm cloth thickness
  const normals: THREE.Vector3[] = new Array(gridW * gridH);
  const du = new THREE.Vector3();
  const dv = new THREE.Vector3();
  for (let j = 0; j <= segV; j++) {
    for (let i = 0; i <= segU; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(segU, i + 1);
      const j0 = Math.max(0, j - 1);
      const j1 = Math.min(segV, j + 1);
      du.subVectors(topPts[j * gridW + i1], topPts[j * gridW + i0]);
      dv.subVectors(topPts[j1 * gridW + i], topPts[j0 * gridW + i]);
      // Cross dv x du points outward (+Y on top, -X on left drape, +X on right drape)
      const n = new THREE.Vector3().crossVectors(dv, du).normalize();
      normals[j * gridW + i] = n;
    }
  }

  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Pass 1: Top outer face vertices (0 .. gridW*gridH - 1)
  for (let j = 0; j <= segV; j++) {
    for (let i = 0; i <= segU; i++) {
      const k = j * gridW + i;
      const p = topPts[k];
      const ao = topAos[k];
      positions.push(p.x, p.y, p.z);
      colors.push(ao, ao * (0.96 + 0.04 * ao), ao * (0.94 + 0.06 * ao));
      uvs.push(i / segU, j / segV);
    }
  }

  // Pass 2: Underside inner face vertices (offset inward by clothThick along -normal)
  const backOffset = gridW * gridH;
  for (let j = 0; j <= segV; j++) {
    for (let i = 0; i <= segU; i++) {
      const k = j * gridW + i;
      const p = topPts[k];
      const n = normals[k];
      const ao = topAos[k] * 0.72;
      positions.push(p.x - n.x * clothThick, p.y - n.y * clothThick, p.z - n.z * clothThick);
      colors.push(ao, ao * 0.94, ao * 0.92);
      uvs.push(i / segU, j / segV);
    }
  }

  // Top face triangles
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * gridW + i;
      const b = a + gridW;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  // Underside face triangles (reversed winding)
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = backOffset + j * gridW + i;
      const b = a + gridW;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  // Stitch the 4 perimeter cloth edges so the thin 1.4cm woven hem is watertight!
  const stitchEdge = (a0: number, a1: number) => {
    const b0 = backOffset + a0;
    const b1 = backOffset + a1;
    indices.push(a0, a1, b0, a1, b1, b0);
  };
  for (let i = 0; i < segU; i++) {
    stitchEdge(i, i + 1); // upper edge (v = 0)
    stitchEdge(segV * gridW + i + 1, segV * gridW + i); // foot edge (v = 1)
  }
  for (let j = 0; j < segV; j++) {
    stitchEdge((j + 1) * gridW, j * gridW); // left hanging hem (u = 0)
    stitchEdge(j * gridW + segU, (j + 1) * gridW + segU); // right hanging hem (u = 1)
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 4. RECESSED MATTRESS WITH FITTED CREAM SHEET & PERIMETER PIPING
// ============================================================================
function buildMattressGeometry(): THREE.BufferGeometry {
  const geo = new RoundedBoxGeometry(1.52, 0.22, 2.12, 4, 0.06);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Gentle soft crown on mattress top + slight organic sag near corners
    if (y > 0.04) {
      const crown = 0.012 * Math.cos((x / 0.76) * Math.PI * 0.5) * Math.cos((z / 1.06) * Math.PI * 0.5);
      pos.setY(i, y + crown);
    }
    // Baked soft contact shadows on mattress: under pillows (z < -0.45), under oak frame rails (y < -0.02)
    let ao = 1.0;
    if (y < 0.0) ao -= 0.16 * Math.min(1, -y / 0.11);
    if (z < -0.42 && y > 0.02) {
      // Soft shadows under left & right sleeping pillows
      const dL = Math.hypot((x + 0.38) / 0.34, (z + 0.78) / 0.26);
      const dR = Math.hypot((x - 0.37) / 0.34, (z + 0.77) / 0.26);
      ao -= 0.24 * Math.exp(-dL * dL * 1.4);
      ao -= 0.24 * Math.exp(-dR * dR * 1.4);
    }
    // Slight shadow near headboard wall
    if (z < -0.92) ao -= 0.16 * Math.min(1, (-0.92 - z) / 0.15);
    ao = THREE.MathUtils.clamp(ao, 0.65, 1.0);
    colors[i * 3] = ao;
    colors[i * 3 + 1] = ao * (0.985 + 0.015 * ao);
    colors[i * 3 + 2] = ao * (0.96 + 0.04 * ao);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// PUBLIC FACTORY: ASSEMBLES COMPLETE 3D COZY BED + CLEAN DISPOSE()
// ============================================================================
export function createCozyBed3d() {
  const group = new THREE.Group();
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

  // --- Textures ---
  const oak = createWarmOakTextures();
  const oakDarkTex = createWarmOakTextures();
  oakDarkTex.map.repeat.set(1.3, 1.0);
  const creamSheet = createWovenLinenTextures([242, 234, 218], [218, 206, 186], 1011, 5);
  const creamDuvet = createWovenLinenTextures([245, 238, 224], [222, 210, 190], 2022, 6);
  const creamPillow = createWovenLinenTextures([248, 242, 230], [226, 215, 196], 3033, 4);
  const ochrePillow = createWovenLinenTextures([204, 146, 70], [166, 110, 44], 4044, 5);
  const terracotta = createTerracottaThrowTextures();
  const floorShadowTex = createFloorContactShadowTexture();

  textures.push(
    oak.map, oak.bumpMap, oakDarkTex.map, oakDarkTex.bumpMap,
    creamSheet.map, creamSheet.bumpMap,
    creamDuvet.map, creamDuvet.bumpMap,
    creamPillow.map, creamPillow.bumpMap,
    ochrePillow.map, ochrePillow.bumpMap,
    terracotta.map, terracotta.bumpMap,
    floorShadowTex
  );

  // --- Materials ---
  const mOak = trackMat(
    new THREE.MeshStandardMaterial({
      map: oak.map,
      bumpMap: oak.bumpMap,
      bumpScale: 0.004,
      roughness: 0.62,
      metalness: 0.02,
    })
  );
  const mOakGroove = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6E4B2E',
      roughness: 0.78,
    })
  );
  const mOakCap = trackMat(
    new THREE.MeshStandardMaterial({
      map: oakDarkTex.map,
      bumpMap: oakDarkTex.bumpMap,
      bumpScale: 0.0035,
      color: '#F3DFC6',
      roughness: 0.56,
    })
  );
  const mSheet = trackMat(
    new THREE.MeshStandardMaterial({
      map: creamSheet.map,
      bumpMap: creamSheet.bumpMap,
      bumpScale: 0.003,
      vertexColors: true,
      roughness: 0.94,
    })
  );
  const mDuvet = trackMat(
    new THREE.MeshStandardMaterial({
      map: creamDuvet.map,
      bumpMap: creamDuvet.bumpMap,
      bumpScale: 0.0035,
      vertexColors: true,
      roughness: 0.96,
      side: THREE.DoubleSide,
    })
  );
  const mPillow = trackMat(
    new THREE.MeshStandardMaterial({
      map: creamPillow.map,
      bumpMap: creamPillow.bumpMap,
      bumpScale: 0.003,
      vertexColors: true,
      roughness: 0.95,
    })
  );
  const mOchre = trackMat(
    new THREE.MeshStandardMaterial({
      map: ochrePillow.map,
      bumpMap: ochrePillow.bumpMap,
      bumpScale: 0.004,
      vertexColors: true,
      roughness: 0.95,
    })
  );
  const mTerracotta = trackMat(
    new THREE.MeshStandardMaterial({
      map: terracotta.map,
      bumpMap: terracotta.bumpMap,
      bumpScale: 0.006,
      vertexColors: true,
      roughness: 0.97,
    })
  );
  const mFloorShadow = trackMat(
    new THREE.MeshBasicMaterial({
      map: floorShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  const addMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, cast = true, receive = true) => {
    const mesh = new THREE.Mesh(trackGeo(geo), mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    group.add(mesh);
    return mesh;
  };

  // --- A. SOFT FLOOR CONTACT SHADOW UNDER RAISED WOOD FRAME ---
  const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.92, 2.52)), mFloorShadow);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.009, 0.01);
  group.add(shadowPlane);

  // --- B. BELIEVABLE SOLID-OAK BED FRAME (LEGS, MITERED RAILS & PANELED HEADBOARD) ---
  // 4 gently tapered solid oak corner legs lifting the frame cleanly off the oak floor
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.021, 0.16, 10));
  [
    [-0.75, -1.07],
    [0.75, -1.07],
    [-0.75, 1.07],
    [0.75, 1.07],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mOak);
    leg.position.set(lx, 0.08, lz);
    leg.castShadow = leg.receiveShadow = true;
    group.add(leg);
  });

  // Left & right solid oak side rails (y: 0.14..0.305)
  const sideRailGeo = trackGeo(new RoundedBoxGeometry(0.048, 0.165, 2.22, 2, 0.01));
  const leftRail = new THREE.Mesh(sideRailGeo, mOak);
  leftRail.position.set(-0.776, 0.222, 0.01);
  leftRail.castShadow = leftRail.receiveShadow = true;
  const rightRail = new THREE.Mesh(sideRailGeo, mOak);
  rightRail.position.set(0.776, 0.222, 0.01);
  rightRail.castShadow = rightRail.receiveShadow = true;
  group.add(leftRail, rightRail);

  // Mitered foot rail + inner recessed bed-slat support base
  const footRail = addMesh(new RoundedBoxGeometry(1.6, 0.165, 0.052, 2, 0.01), mOak);
  footRail.position.set(0, 0.222, 1.1);

  // Subtle decorative oak corner post caps at foot corners
  const footPostGeo = trackGeo(new RoundedBoxGeometry(0.06, 0.185, 0.06, 2, 0.012));
  [-0.77, 0.77].forEach((fx) => {
    const fp = new THREE.Mesh(footPostGeo, mOakCap);
    fp.position.set(fx, 0.226, 1.095);
    fp.castShadow = fp.receiveShadow = true;
    group.add(fp);
  });

  // Recessed inner box deck supporting the mattress
  const innerDeck = addMesh(new THREE.BoxGeometry(1.52, 0.09, 2.14), mOakGroove, false, true);
  innerDeck.position.set(0, 0.22, 0.0);

  // Handcrafted Paneled Altbau Headboard (z ~ -1.12, y: 0.14..1.03)
  // Vertical corner posts
  const hbPostGeo = trackGeo(new RoundedBoxGeometry(0.068, 0.88, 0.075, 2, 0.014));
  [-0.77, 0.77].forEach((hx) => {
    const post = new THREE.Mesh(hbPostGeo, mOakCap);
    post.position.set(hx, 0.56, -1.12);
    post.castShadow = post.receiveShadow = true;
    group.add(post);
  });

  // Chamfered overhanging solid oak top cap molding
  const hbTopCap = addMesh(new RoundedBoxGeometry(1.64, 0.048, 0.098, 3, 0.014), mOakCap);
  hbTopCap.position.set(0, 1.005, -1.118);

  // Dark backing panel creating real shadow grooves between the 3 horizontal oak headboard planks
  const hbBack = addMesh(new THREE.BoxGeometry(1.48, 0.76, 0.03), mOakGroove, true, true);
  hbBack.position.set(0, 0.6, -1.135);

  // 3 beveled horizontal oak tongue-and-groove planks across headboard face
  [0.42, 0.64, 0.86].forEach((py) => {
    const plank = addMesh(new RoundedBoxGeometry(1.48, 0.205, 0.042, 2, 0.01), mOak);
    plank.position.set(0, py, -1.112);
  });

  // --- C. RECESSED CREAM MATTRESS WITH FITTED LINEN SHEET ---
  const mattress = addMesh(buildMattressGeometry(), mSheet);
  mattress.position.set(0, 0.36, 0.01);

  // --- D. SCULPTED ORGANIC CREAM LINEN DUVET + TURNED-BACK TOP CUFF ---
  addMesh(buildDuvetGeometry(), mDuvet);
  addMesh(buildTurnedBackCuffGeometry(), mDuvet);

  // --- E. 3 NATURALLY SCULPTED PILLOWS (PINCHED CORNERS, COMPRESSION, SEAMS) ---
  // Left cream linen sleeping pillow (slightly softer center dip, casual tilt)
  const pilL = addMesh(
    buildPillowGeometry({
      width: 0.68,
      depth: 0.46,
      thickness: 0.19,
      dimpleDepth: 0.036,
      dimpleOffsetX: 0.03,
      dimpleOffsetZ: 0.02,
      flangeSize: 0.022,
      seed: 1.4,
    }),
    mPillow
  );
  pilL.position.set(-0.37, 0.61, -0.82);
  pilL.rotation.set(0.34, 0.07, -0.03);

  // Right cream linen sleeping pillow (distinct asymmetry & compression)
  const pilR = addMesh(
    buildPillowGeometry({
      width: 0.68,
      depth: 0.46,
      thickness: 0.2,
      dimpleDepth: 0.028,
      dimpleOffsetX: -0.04,
      dimpleOffsetZ: 0.01,
      flangeSize: 0.022,
      seed: 4.1,
    }),
    mPillow
  );
  pilR.position.set(0.36, 0.615, -0.8);
  pilR.rotation.set(0.3, -0.09, 0.025);

  // Signature warm ochre-caramel accent cushion nestled casually in front
  const pilOchre = addMesh(
    buildPillowGeometry({
      width: 0.46,
      depth: 0.36,
      thickness: 0.165,
      dimpleDepth: 0.026,
      dimpleOffsetX: -0.01,
      dimpleOffsetZ: -0.01,
      flangeSize: 0.016,
      seed: 7.3,
    }),
    mOchre
  );
  pilOchre.position.set(0.06, 0.675, -0.6);
  pilOchre.rotation.set(0.46, -0.14, 0.04);

  // --- F. NATURALLY DRAPED TERRACOTTA WOVEN THROW BLANKET ---
  addMesh(buildTerracottaThrowGeometry(), mTerracotta);

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return { bed: group, dispose };
}
