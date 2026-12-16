import * as THREE from 'three';
import { mergeStaticGroup3d } from './mergeStaticGroup3d';

/**
 * Handcrafted Interior-Design Lighting Fixtures for Amir's Room (3D)
 *
 * Replaces bare glowing spheres, cones, and cylinders with tactile, detailed design pieces:
 *  1. Japanese Akari-inspired Rice Paper Pendant Lantern (scalloped bamboo ribs, washi fiber texture, subsurface translucency)
 *  2. Elegant Floor Lamp (stepped walnut & brushed-brass base, walnut stem sleeve, pull-chain, curved oatmeal-linen drum-empire shade)
 *  3. Refined Desk Lamp (turned ceramic & brass base, articulated brass neck with knuckle, tilted pleated linen shade)
 *  4. Chimney Wall Sconce (flush brass wall backplate, gooseneck brass arm, mini pleated fabric shade)
 *  5. Bookcase Accent Lamp (turned walnut & brass pedestal, fluted opal glass dome shade & finial)
 *  6. Three Windowsill Beeswax Pillar Candles (coasters, organic melted crater rims, sculpted wax drips, curved wicks, animated layered teardrop flames)
 */

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ============================================================================
// 1. PROCEDURAL TEXTURES: WASHI RICE PAPER, LINEN FABRIC SHADES, OPAL GLASS, BEESWAX
// ============================================================================
function createWashiLanternTextures() {
  const w = 512;
  const h = 256;

  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = w;
  emCanvas.height = h;
  const ectx = emCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d')!;

  // Warm handmade mulberry kozo rice-paper base
  const paperGrad = ctx.createLinearGradient(0, 0, 0, h);
  paperGrad.addColorStop(0, '#EBE0CA');
  paperGrad.addColorStop(0.25, '#F6EFE0');
  paperGrad.addColorStop(0.55, '#FAF4E6');
  paperGrad.addColorStop(0.85, '#F1E7D2');
  paperGrad.addColorStop(1, '#E4D6BC');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, w, h);

  // Subsurface translucency emissive profile: warm glowing amber-gold heart fading softly toward top/bottom collars!
  const emGrad = ectx.createLinearGradient(0, 0, 0, h);
  emGrad.addColorStop(0, '#5B3A1D');
  emGrad.addColorStop(0.18, '#B87C3B');
  emGrad.addColorStop(0.42, '#FFD284');
  emGrad.addColorStop(0.54, '#FFE2A6');
  emGrad.addColorStop(0.76, '#D9984D');
  emGrad.addColorStop(0.92, '#8F5A2B');
  emGrad.addColorStop(1, '#4C2E16');
  ectx.fillStyle = emGrad;
  ectx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // Organic kozo mulberry paper fibers & subtle mottling
  const rng = makeRng(2417);
  for (let i = 0; i < 480; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 8 + rng() * 24;
    const ang = (rng() - 0.5) * Math.PI;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;

    ctx.strokeStyle = rng() > 0.45 ? 'rgba(255, 252, 244, 0.24)' : 'rgba(182, 160, 128, 0.14)';
    ctx.lineWidth = 0.6 + rng() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx * 0.5, y + dy * 0.5 + (rng() - 0.5) * 4, x + dx, y + dy);
    ctx.stroke();

    ectx.strokeStyle = rng() > 0.5 ? 'rgba(255, 232, 178, 0.1)' : 'rgba(145, 92, 42, 0.08)';
    ectx.lineWidth = ctx.lineWidth;
    ectx.beginPath();
    ectx.moveTo(x, y);
    ectx.lineTo(x + dx, y + dy);
    ectx.stroke();

    bctx.strokeStyle = rng() > 0.5 ? 'rgba(190,190,190,0.18)' : 'rgba(70,70,70,0.16)';
    bctx.lineWidth = 0.8;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + dx, y + dy);
    bctx.stroke();
  }

  // 10 delicate horizontal bamboo ribs aligned exactly with the 11 geometric paper scallop intervals!
  const ribIntervals = 11;
  for (let r = 1; r < ribIntervals; r++) {
    const ry = (r / ribIntervals) * h;
    ctx.strokeStyle = 'rgba(132, 108, 78, 0.56)';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(w, ry);
    ctx.stroke();

    // Rib casts a thin dark-amber silhouette line inside the glowing emissive map!
    ectx.strokeStyle = 'rgba(68, 38, 16, 0.78)';
    ectx.lineWidth = 2.3;
    ectx.beginPath();
    ectx.moveTo(0, ry);
    ectx.lineTo(w, ry);
    ectx.stroke();

    // Raised rib ridge in bump map
    bctx.strokeStyle = 'rgba(238, 238, 238, 0.68)';
    bctx.lineWidth = 2.6;
    bctx.beginPath();
    bctx.moveTo(0, ry);
    bctx.lineTo(w, ry);
    bctx.stroke();
  }

  // Two subtle vertical paper-panel overlap seams (authentic Akari construction!)
  for (const sx of [w * 0.25, w * 0.75]) {
    ctx.fillStyle = 'rgba(176, 154, 122, 0.14)';
    ctx.fillRect(sx - 1.5, 0, 3, h);
    ectx.fillStyle = 'rgba(110, 68, 30, 0.2)';
    ectx.fillRect(sx - 1.5, 0, 3, h);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, emissiveMap, bumpMap };
}

function createFabricShadeTextures(pleated: boolean) {
  const w = 512;
  const h = 256;

  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = w;
  emCanvas.height = h;
  const ectx = emCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d')!;

  // Warm natural oatmeal-linen base
  ctx.fillStyle = '#F0E6D2';
  ctx.fillRect(0, 0, w, h);

  // Realistic internal bulb glow falloff across the shade height (warmest in middle-lower bulb zone!)
  const emGrad = ectx.createLinearGradient(0, 0, 0, h);
  emGrad.addColorStop(0, '#59371A');
  emGrad.addColorStop(0.14, '#B57838');
  emGrad.addColorStop(0.45, '#FFD384');
  emGrad.addColorStop(0.68, '#F6BE6A');
  emGrad.addColorStop(0.88, '#B67736');
  emGrad.addColorStop(1, '#583519');
  ectx.fillStyle = emGrad;
  ectx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // Fine woven linen cross-hatch warp & weft + subtle slub threads
  const rng = makeRng(pleated ? 773 : 551);
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(176, 154, 124, 0.1)' : 'rgba(255, 250, 240, 0.14)';
    ctx.fillRect(0, y, w, 1.3);
  }
  for (let x = 0; x < w; x += 3) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(166, 144, 114, 0.09)' : 'rgba(255, 252, 244, 0.11)';
    ctx.fillRect(x, 0, 1.3, h);
  }

  if (pleated) {
    // Crisp knife pleats for the desk lamp & wall sconce shades!
    const pleats = 32;
    const pw = w / pleats;
    for (let i = 0; i < pleats; i++) {
      const x = i * pw;
      const g = ctx.createLinearGradient(x, 0, x + pw, 0);
      g.addColorStop(0, 'rgba(104, 80, 56, 0.34)');
      g.addColorStop(0.38, 'rgba(255, 252, 242, 0.16)');
      g.addColorStop(0.72, 'rgba(168, 142, 108, 0.12)');
      g.addColorStop(1, 'rgba(104, 80, 56, 0.34)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, pw, h);

      const eg = ectx.createLinearGradient(x, 0, x + pw, 0);
      eg.addColorStop(0, 'rgba(64, 34, 12, 0.52)');
      eg.addColorStop(0.5, 'rgba(255, 224, 158, 0.08)');
      eg.addColorStop(1, 'rgba(64, 34, 12, 0.52)');
      ectx.fillStyle = eg;
      ectx.fillRect(x, 0, pw, h);

      const bg = bctx.createLinearGradient(x, 0, x + pw, 0);
      bg.addColorStop(0, '#2C2C2C');
      bg.addColorStop(0.5, '#DCDCDC');
      bg.addColorStop(1, '#2C2C2C');
      bctx.fillStyle = bg;
      bctx.fillRect(x, 0, pw, h);
    }
  } else {
    // Smooth tailored oatmeal-linen drum-empire shade (floor lamp) with subtle panel seams
    for (const sx of [w * 0.2, w * 0.7]) {
      ctx.fillStyle = 'rgba(148, 124, 96, 0.16)';
      ctx.fillRect(sx - 1, 0, 2, h);
      ectx.fillStyle = 'rgba(92, 56, 24, 0.24)';
      ectx.fillRect(sx - 1, 0, 2, h);
    }
  }

  // Tailored rolled linen trim binding along top & bottom edges (opaque/darker silhouette when backlit!)
  const trimH = 12;
  ctx.fillStyle = '#DED0B8';
  ctx.fillRect(0, 0, w, trimH);
  ctx.fillRect(0, h - trimH, w, trimH);
  ctx.fillStyle = 'rgba(116, 92, 68, 0.36)';
  ctx.fillRect(0, trimH, w, 2);
  ctx.fillRect(0, h - trimH - 2, w, 2);

  ectx.fillStyle = 'rgba(64, 38, 18, 0.75)';
  ectx.fillRect(0, 0, w, trimH);
  ectx.fillRect(0, h - trimH, w, trimH);

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, emissiveMap, bumpMap };
}

function createOpalFlutedGlassTextures() {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const e = document.createElement('canvas');
  e.width = w;
  e.height = h;
  const ectx = e.getContext('2d')!;

  ctx.fillStyle = '#F7F0E2';
  ctx.fillRect(0, 0, w, h);

  const eg = ectx.createLinearGradient(0, 0, 0, h);
  eg.addColorStop(0, '#B57B3E');
  eg.addColorStop(0.45, '#FFE0A2');
  eg.addColorStop(0.85, '#E4A456');
  eg.addColorStop(1, '#7D4D22');
  ectx.fillStyle = eg;
  ectx.fillRect(0, 0, w, h);

  // Subtle vertical milk-glass fluting
  const flutes = 24;
  const fw = w / flutes;
  for (let i = 0; i < flutes; i++) {
    const x = i * fw;
    const g = ctx.createLinearGradient(x, 0, x + fw, 0);
    g.addColorStop(0, 'rgba(175, 160, 140, 0.18)');
    g.addColorStop(0.5, 'rgba(255, 255, 250, 0.14)');
    g.addColorStop(1, 'rgba(175, 160, 140, 0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, fw, h);

    ectx.fillStyle = 'rgba(120, 74, 34, 0.16)';
    ectx.fillRect(x, 0, 1.5, h);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  const emissiveMap = new THREE.CanvasTexture(e);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  return { map, emissiveMap };
}

function createBeeswaxEmissiveTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  // Subsurface wax glow concentrated cleanly in the top 30% around the candle flame!
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#FFB852');
  g.addColorStop(0.18, '#E08632');
  g.addColorStop(0.42, '#5E3010');
  g.addColorStop(0.7, '#120802');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 2. CUSTOM LATHE GEOMETRIES (AKARI LANTERN, FABRIC SHADES, CANDLES, FLAMES)
// ============================================================================
function buildAkariLanternGeometry(radiusX = 0.295, radiusY = 0.255): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 44;
  const ribCount = 11;
  // Sweep from bottom wooden collar opening (theta = -0.37*PI) to top collar opening (+0.37*PI)
  const startA = -Math.PI * 0.39;
  const endA = Math.PI * 0.39;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = THREE.MathUtils.lerp(startA, endA, t);
    // Subtle Akari scalloped paper pillowing between each bamboo rib!
    const ribPhase = Math.abs(Math.sin(t * Math.PI * ribCount));
    const scallop = 1.0 + 0.015 * Math.pow(ribPhase, 0.7);
    const r = Math.cos(a) * radiusX * scallop;
    const y = Math.sin(a) * radiusY;
    pts.push(new THREE.Vector2(Math.max(0.055, r), y));
  }
  return new THREE.LatheGeometry(pts, 36);
}

function buildFabricShadeGeometry(
  topR: number,
  botR: number,
  height: number,
  bellyCurve = 0.014
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = bottom edge -> 1 = top edge
    // Natural softly contoured empire/drum silhouette (never a harsh straight cone!)
    const r = THREE.MathUtils.lerp(botR, topR, t) + Math.sin(t * Math.PI) * bellyCurve;
    const y = (t - 0.5) * height;
    pts.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(pts, 32);
}

/** Sculpted pillar beeswax candle with slightly concave melted top crater & lip */
function buildWaxCandleGeometry(radius: number, height: number): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius * 1.01, height * 0.45),
    new THREE.Vector2(radius * 0.99, height * 0.93),
    new THREE.Vector2(radius * 0.92, height), // rounded outer melted rim
    new THREE.Vector2(radius * 0.72, height * 0.95), // cupped crater slope
    new THREE.Vector2(0.001, height * 0.91), // recessed melted wax pool center!
  ];
  return new THREE.LatheGeometry(pts, 18);
}

/** Smooth teardrop candle flame geometry (origin = base at wick!) */
function buildTeardropFlameGeometry(radius: number, height: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    // Full teardrop belly near bottom third, tapering gracefully to fine flame tip
    const r = Math.sin(Math.pow(t, 0.55) * Math.PI) * radius * (1 - 0.35 * t);
    pts.push(new THREE.Vector2(Math.max(0.0004, r), t * height));
  }
  return new THREE.LatheGeometry(pts, 12);
}

// ============================================================================
// PUBLIC FACTORY: BUILDS ALL 6 CURATED 3D LIGHTING FIXTURES + UPDATE + DISPOSE
// ============================================================================
export function createLightingFixtures3d() {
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

  // --- Shared Textures ---
  const washi = createWashiLanternTextures();
  const smoothLinen = createFabricShadeTextures(false);
  const pleatedLinen = createFabricShadeTextures(true);
  const opalGlass = createOpalFlutedGlassTextures();
  const waxEmissive = createBeeswaxEmissiveTexture();

  textures.push(
    washi.map,
    washi.emissiveMap,
    washi.bumpMap,
    smoothLinen.map,
    smoothLinen.emissiveMap,
    smoothLinen.bumpMap,
    pleatedLinen.map,
    pleatedLinen.emissiveMap,
    pleatedLinen.bumpMap,
    opalGlass.map,
    opalGlass.emissiveMap,
    waxEmissive
  );

  // --- Shared Crafted Hardware Materials ---
  const mBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#CCA058',
      roughness: 0.3,
      metalness: 0.74,
    })
  );
  const mBrassDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8E6A36',
      roughness: 0.42,
      metalness: 0.62,
    })
  );
  const mWalnut = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5C3C26',
      roughness: 0.54,
      metalness: 0.04,
    })
  );
  const mOakCollar = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#A6784B',
      roughness: 0.62,
    })
  );
  const mCeramic = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D5C3AA',
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  const mCord = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2E2925',
      roughness: 0.92,
    })
  );
  const mBulb = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF6DE',
      emissive: '#FFD07B',
      emissiveIntensity: 0.9,
      roughness: 0.35,
    })
  );

  // --- Dynamic Glow Shade Materials (smoothly modulated across all 4 time phases!) ---
  const mWashi = trackMat(
    new THREE.MeshStandardMaterial({
      map: washi.map,
      emissive: new THREE.Color('#FFCA74'),
      emissiveMap: washi.emissiveMap,
      emissiveIntensity: 0.55,
      bumpMap: washi.bumpMap,
      bumpScale: 0.004,
      roughness: 0.94,
      side: THREE.DoubleSide,
    })
  );
  const mSmoothShade = trackMat(
    new THREE.MeshStandardMaterial({
      map: smoothLinen.map,
      emissive: new THREE.Color('#FFC66E'),
      emissiveMap: smoothLinen.emissiveMap,
      emissiveIntensity: 0.45,
      bumpMap: smoothLinen.bumpMap,
      bumpScale: 0.0025,
      roughness: 0.92,
      side: THREE.DoubleSide,
    })
  );
  const mPleatedShade = trackMat(
    new THREE.MeshStandardMaterial({
      map: pleatedLinen.map,
      emissive: new THREE.Color('#FFC56A'),
      emissiveMap: pleatedLinen.emissiveMap,
      emissiveIntensity: 0.48,
      bumpMap: pleatedLinen.bumpMap,
      bumpScale: 0.0045,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const mOpalShade = trackMat(
    new THREE.MeshStandardMaterial({
      map: opalGlass.map,
      emissive: new THREE.Color('#FFCC76'),
      emissiveMap: opalGlass.emissiveMap,
      emissiveIntensity: 0.52,
      roughness: 0.32,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const mBeeswax = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F5EAD2',
      emissive: new THREE.Color('#FF9F38'),
      emissiveMap: waxEmissive,
      emissiveIntensity: 0.65,
      roughness: 0.55,
    })
  );
  const mWick = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#241E1A',
      roughness: 0.95,
    })
  );
  const mFlameOuter = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FF9E2C',
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    })
  );
  const mFlameCore = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FFF7D0',
      toneMapped: false,
    })
  );
  const mFlameAura = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FFB44C',
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );

  // =========================================================================
  // 1. JAPANESE AKARI RICE PAPER PENDANT LAMP (center at room (2.96, 2.68, 3.05))
  // =========================================================================
  const lanternGroup = new THREE.Group();

  // Braided linen suspension cord + brass strain-relief nut
  const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.68, 8)), mCord);
  cord.position.y = 0.56;
  lanternGroup.add(cord);

  const cordNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.019, 0.032, 12)), mBrass);
  cordNut.position.y = 0.262;
  lanternGroup.add(cordNut);

  // Turned warm-oak top & bottom collar rings framing the lantern apertures
  const topCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.095, 0.014, 10, 24)), mOakCollar);
  topCollar.rotation.x = Math.PI / 2;
  topCollar.position.y = 0.238;
  lanternGroup.add(topCollar);

  const botCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.094, 0.013, 10, 24)), mOakCollar);
  botCollar.rotation.x = Math.PI / 2;
  botCollar.position.y = -0.238;
  lanternGroup.add(botCollar);

  // Delicate brass internal wire spider & softly glowing warm frosted bulb inside the lantern
  const innerBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 14, 12)), mBulb);
  innerBulb.position.y = 0.02;
  lanternGroup.add(innerBulb);

  // Scalloped bamboo-ribbed Akari rice paper body
  const akariShade = new THREE.Mesh(trackGeo(buildAkariLanternGeometry(0.295, 0.255)), mWashi);
  lanternGroup.add(akariShade);

  // =========================================================================
  // 2. ELEGANT FLOOR LAMP (origin on floor at room (4.46, 0, 5.18))
  // =========================================================================
  const floorLamp = new THREE.Group();

  // Weighted stepped dark-walnut & brushed-brass circular plinth base
  const flBasePts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.175, 0),
    new THREE.Vector2(0.172, 0.018),
    new THREE.Vector2(0.155, 0.034),
    new THREE.Vector2(0.115, 0.04),
    new THREE.Vector2(0.042, 0.048),
    new THREE.Vector2(0.026, 0.072),
  ];
  const flBase = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(flBasePts, 24)), mWalnut);
  flBase.castShadow = flBase.receiveShadow = true;
  floorLamp.add(flBase);

  const flBrassFootRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.168, 0.006, 8, 24)), mBrass);
  flBrassFootRing.rotation.x = Math.PI / 2;
  flBrassFootRing.position.y = 0.022;
  floorLamp.add(flBrassFootRing);

  // Slender brushed-brass column + turned walnut mid-column sleeve + upper brass neck
  const flStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.017, 1.46, 12)), mBrass);
  flStem.position.y = 0.78;
  flStem.castShadow = true;
  floorLamp.add(flStem);

  const flSleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.26, 14)), mWalnut);
  flSleeve.position.y = 1.02;
  flSleeve.castShadow = true;
  floorLamp.add(flSleeve);

  // Brass socket & warm bulb + subtle hanging brass pull-chain with tiny acorn pull
  const flSocket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.02, 0.065, 12)), mBrassDark);
  flSocket.position.y = 1.51;
  floorLamp.add(flSocket);

  const flBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.034, 12, 10)), mBulb);
  flBulb.position.y = 1.565;
  floorLamp.add(flBulb);

  const pullChain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0025, 0.0025, 0.14, 6)), mBrass);
  pullChain.position.set(0.045, 1.42, 0.02);
  floorLamp.add(pullChain);
  const pullAcorn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.009, 8, 8)), mBrass);
  pullAcorn.scale.set(0.85, 1.35, 0.85);
  pullAcorn.position.set(0.045, 1.345, 0.02);
  floorLamp.add(pullAcorn);

  // Naturally shaped oatmeal-linen empire-drum shade + architectural 3-spoke brass spider harp & finial
  const flShade = new THREE.Mesh(trackGeo(buildFabricShadeGeometry(0.155, 0.232, 0.31, 0.014)), mSmoothShade);
  flShade.position.y = 1.62;
  flShade.castShadow = true;
  floorLamp.add(flShade);

  // Subtle top & bottom brass wire shade rings + 3 radial spider fitter spokes (so top view looks crafted, never floating!)
  const flTopWire = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.154, 0.0038, 6, 28)), mBrassDark);
  flTopWire.rotation.x = Math.PI / 2;
  flTopWire.position.y = 1.773;
  floorLamp.add(flTopWire);

  const flCenterWasher = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.016, 0.004, 6, 14)), mBrass);
  flCenterWasher.rotation.x = Math.PI / 2;
  flCenterWasher.position.y = 1.768;
  floorLamp.add(flCenterWasher);

  for (let s = 0; s < 3; s++) {
    const ang = (s * Math.PI * 2) / 3 + 0.35;
    const spoke = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0026, 0.0026, 0.142, 6)), mBrassDark);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = ang;
    spoke.position.set(Math.cos(ang) * 0.083, 1.77, -Math.sin(ang) * 0.083);
    floorLamp.add(spoke);
  }

  // Slender brass harp arch connecting the socket collar up to the spider finial!
  const harpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.024, 1.5, 0),
    new THREE.Vector3(-0.068, 1.62, 0),
    new THREE.Vector3(-0.042, 1.74, 0),
    new THREE.Vector3(0, 1.77, 0),
    new THREE.Vector3(0.042, 1.74, 0),
    new THREE.Vector3(0.068, 1.62, 0),
    new THREE.Vector3(0.024, 1.5, 0),
  ]);
  const flHarp = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(harpCurve, 18, 0.0032, 6, false)), mBrassDark);
  floorLamp.add(flHarp);

  const flFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.015, 10, 10)), mBrass);
  flFinial.scale.set(0.95, 1.25, 0.95);
  flFinial.position.y = 1.786;
  floorLamp.add(flFinial);

  // =========================================================================
  // 3. REFINED DESK LAMP (origin on desk top at room (2.22, 0.77, 0.18))
  // =========================================================================
  const deskLamp = new THREE.Group();

  // Weighted brushed-brass foot ring + turned warm travertine-ceramic pedestal base
  const dlBasePts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.082, 0),
    new THREE.Vector2(0.084, 0.014),
    new THREE.Vector2(0.072, 0.028),
    new THREE.Vector2(0.068, 0.072),
    new THREE.Vector2(0.048, 0.125),
    new THREE.Vector2(0.024, 0.148),
  ];
  const dlBase = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(dlBasePts, 20)), mCeramic);
  dlBase.castShadow = dlBase.receiveShadow = true;
  deskLamp.add(dlBase);

  const dlBrassFoot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.088, 0.014, 20)), mBrass);
  dlBrassFoot.position.y = 0.007;
  deskLamp.add(dlBrassFoot);

  const dlCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.022, 14)), mBrass);
  dlCollar.position.y = 0.155;
  deskLamp.add(dlCollar);

  // Articulated brushed-brass neck with subtle knuckle joint leaning gently over the open diary
  const dlNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.16, 0),
    new THREE.Vector3(-0.008, 0.29, 0.008),
    new THREE.Vector3(-0.032, 0.39, 0.042),
    new THREE.Vector3(-0.042, 0.42, 0.064),
  ]);
  const dlNeck = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(dlNeckCurve, 12, 0.009, 8, false)), mBrass);
  dlNeck.castShadow = true;
  deskLamp.add(dlNeck);

  const dlKnuckle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.015, 10, 10)), mBrassDark);
  dlKnuckle.position.set(-0.032, 0.39, 0.042);
  deskLamp.add(dlKnuckle);

  // Tilted pleated warm-linen empire fabric shade + inner frosted bulb + brass finial
  const dlHeadGroup = new THREE.Group();
  dlHeadGroup.position.set(-0.044, 0.405, 0.068);
  dlHeadGroup.rotation.set(0.26, -0.18, 0.08);
  const dlShade = new THREE.Mesh(trackGeo(buildFabricShadeGeometry(0.068, 0.132, 0.155, 0.008)), mPleatedShade);
  dlShade.castShadow = true;
  dlHeadGroup.add(dlShade);
  const dlBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 10, 10)), mBulb);
  dlBulb.position.y = -0.02;
  dlHeadGroup.add(dlBulb);
  const dlCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.024, 0.024, 12)), mBrass);
  dlCap.position.y = 0.082;
  dlHeadGroup.add(dlCap);
  deskLamp.add(dlHeadGroup);

  // =========================================================================
  // 4. WALL SCONCE ABOVE BOOK SHELVES (mounted flush on chimney wall at x = CW)
  // Positioned at room (CW, 2.52, 3.50) — local x = 0 is the plaster wall surface!
  // =========================================================================
  const wallSconce = new THREE.Group();

  // Turned brushed-brass wall backplate flush against the plaster wall (+X faces into room)
  const scPlate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.056, 0.018, 18)), mBrass);
  scPlate.rotation.z = -Math.PI / 2;
  scPlate.position.set(0.009, -0.05, 0);
  scPlate.castShadow = true;
  wallSconce.add(scPlate);

  // Gracefully curved gooseneck brass arm extending into the room
  const scArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.016, -0.05, 0),
    new THREE.Vector3(0.11, -0.04, 0),
    new THREE.Vector3(0.185, 0.045, 0),
    new THREE.Vector3(0.195, 0.02, 0),
  ]);
  const scArm = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(scArmCurve, 12, 0.008, 8, false)), mBrass);
  scArm.castShadow = true;
  wallSconce.add(scArm);

  // Brass socket cup + mini flared pleated linen shade + glowing inner bulb
  const scSocket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.02, 0.036, 12)), mBrassDark);
  scSocket.position.set(0.195, 0.015, 0);
  wallSconce.add(scSocket);

  const scShade = new THREE.Mesh(trackGeo(buildFabricShadeGeometry(0.052, 0.115, 0.145, 0.007)), mPleatedShade);
  scShade.position.set(0.195, -0.04, 0);
  scShade.castShadow = true;
  wallSconce.add(scShade);

  const scBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 10, 10)), mBulb);
  scBulb.position.set(0.195, -0.045, 0);
  wallSconce.add(scBulb);

  // =========================================================================
  // 5. BOOKCASE ACCENT LAMP (atop tall oak bookcase at room (1.20, 2.12, 5.98))
  // =========================================================================
  const bookcaseLamp = new THREE.Group();

  // Turned dark walnut & brushed-brass pedestal base
  const blBasePts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.068, 0),
    new THREE.Vector2(0.064, 0.018),
    new THREE.Vector2(0.036, 0.032),
    new THREE.Vector2(0.028, 0.072),
    new THREE.Vector2(0.04, 0.088),
  ];
  const blBase = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(blBasePts, 18)), mWalnut);
  blBase.castShadow = blBase.receiveShadow = true;
  bookcaseLamp.add(blBase);

  const blCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.04, 0.006, 8, 18)), mBrass);
  blCollar.rotation.x = Math.PI / 2;
  blCollar.position.y = 0.088;
  bookcaseLamp.add(blCollar);

  // Fluted opal milk-glass dome shade (Mid-century Scandinavian accent piece!)
  const blDomePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const a = -0.22 * Math.PI + t * 0.72 * Math.PI;
    const r = Math.cos(a) * 0.112;
    const y = 0.135 + Math.sin(a) * 0.095;
    blDomePts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  const blShade = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(blDomePts, 24)), mOpalShade);
  blShade.castShadow = true;
  bookcaseLamp.add(blShade);

  const blFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.011, 10, 8)), mBrass);
  blFinial.position.y = 0.235;
  bookcaseLamp.add(blFinial);

  // =========================================================================
  // 6. THREE WINDOWSILL BEESWAX PILLAR CANDLES (origin at windowsill y = 0.97)
  // =========================================================================
  const candleSpecs = [
    { x: 3.4, h: 0.145, r: 0.03, z: -0.04, phase: 0.2 },
    { x: 3.54, h: 0.105, r: 0.028, z: 0.02, phase: 2.3 },
    { x: 3.68, h: 0.175, r: 0.031, z: -0.03, phase: 4.5 },
  ];

  const coasterGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.038, 0),
        new THREE.Vector2(0.044, 0.009),
        new THREE.Vector2(0.04, 0.011),
        new THREE.Vector2(0.033, 0.004),
      ],
      16
    )
  );
  const flameOuterGeo = trackGeo(buildTeardropFlameGeometry(0.0155, 0.054));
  const flameCoreGeo = trackGeo(buildTeardropFlameGeometry(0.008, 0.032));
  const flameAuraGeo = trackGeo(new THREE.SphereGeometry(0.044, 10, 10));
  const dripGeo = trackGeo(new THREE.CapsuleGeometry(0.0042, 0.024, 4, 6));

  interface AnimatedFlame {
    group: THREE.Group;
    outer: THREE.Mesh;
    core: THREE.Mesh;
    phase: number;
  }
  const animatedFlames: AnimatedFlame[] = [];

  // Build each candle positioned in local sill coordinates (caller positions group at (rx(0), 0.97, rz(0)))
  const buildCandlesForSill = (rxFn: (x: number) => number, rzFn: (z: number) => number) => {
    const group = new THREE.Group();
    candleSpecs.forEach((spec, idx) => {
      const cGroup = new THREE.Group();
      cGroup.position.set(rxFn(spec.x), 0.97, rzFn(spec.z));

      // Tiny dark-brass coaster saucer
      const coaster = new THREE.Mesh(coasterGeo, mBrassDark);
      coaster.castShadow = coaster.receiveShadow = true;
      cGroup.add(coaster);

      // Sculpted beeswax pillar with cupped melted top crater
      const wax = new THREE.Mesh(trackGeo(buildWaxCandleGeometry(spec.r, spec.h)), mBeeswax);
      wax.position.y = 0.004;
      wax.castShadow = wax.receiveShadow = true;
      cGroup.add(wax);

      // 2 organic vertical wax drip beads clinging down the rim
      for (let d = 0; d < 2; d++) {
        const ang = idx * 1.9 + d * 2.3 + 0.5;
        const drip = new THREE.Mesh(dripGeo, mBeeswax);
        drip.scale.set(0.9, 0.75 + d * 0.45, 0.9);
        drip.position.set(
          Math.cos(ang) * (spec.r * 0.96),
          spec.h - 0.015 - d * 0.012,
          Math.sin(ang) * (spec.r * 0.96)
        );
        cGroup.add(drip);
      }

      // Visible slightly curved dark cotton wick rising from melted wax pool
      const wickCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, spec.h * 0.92, 0),
        new THREE.Vector3(0.002, spec.h * 0.98, 0.001),
        new THREE.Vector3(0.004, spec.h + 0.011, 0.002),
      ]);
      const wick = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(wickCurve, 5, 0.0022, 5, false)), mWick);
      cGroup.add(wick);

      // Layered teardrop animated flame (outer warm amber + inner hot ivory core + soft ambient aura)
      const flGroup = new THREE.Group();
      flGroup.position.set(0.003, spec.h + 0.009, 0.001);
      const outer = new THREE.Mesh(flameOuterGeo, mFlameOuter);
      const core = new THREE.Mesh(flameCoreGeo, mFlameCore);
      core.position.y = 0.004;
      const aura = new THREE.Mesh(flameAuraGeo, mFlameAura);
      aura.position.y = 0.024;
      flGroup.add(outer, core, aura);
      cGroup.add(flGroup);

      animatedFlames.push({ group: flGroup, outer, core, phase: spec.phase });
      group.add(cGroup);
    });
    return group;
  };

  /** Updates lamp material translucency & organic candle flame flicker per frame */
  function update(t: number, lampGlow: number) {
    // Daylight: crisp unlit/tactile rice paper & woven oatmeal linen (zero blown-out yellow!)
    // Twilight & Midnight: rich warm interior translucency glowing through paper/linen with dark bamboo ribs & trim!
    mWashi.emissiveIntensity = 0.03 + lampGlow * 1.08;
    mSmoothShade.emissiveIntensity = 0.02 + lampGlow * 0.82;
    mPleatedShade.emissiveIntensity = 0.02 + lampGlow * 0.68;
    mOpalShade.emissiveIntensity = 0.04 + lampGlow * 1.02;
    mBulb.emissiveIntensity = 0.08 + lampGlow * 1.35;
    mBeeswax.emissiveIntensity = 0.1 + lampGlow * 0.92;
    mFlameAura.opacity = 0.12 + lampGlow * 0.26;

    // Calm, slow organic candle flame dance (independent multi-frequency harmonic sway & stretch)
    animatedFlames.forEach((f) => {
      const p = f.phase;
      const flicker = Math.sin(t * 3.8 + p) * 0.55 + Math.sin(t * 7.1 + p * 1.7) * 0.3 + Math.cos(t * 2.3 + p) * 0.15;
      const sway = Math.sin(t * 2.7 + p * 1.3) * 0.085 + Math.sin(t * 5.8 + p) * 0.03;
      f.group.scale.set(0.96 + flicker * 0.045, 0.95 + flicker * 0.1, 0.96 + flicker * 0.045);
      f.group.rotation.z = sway;
      f.group.rotation.x = Math.cos(t * 2.5 + p) * 0.045;
    });
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((tx) => tx.dispose());
  }

  // Batch static meshes per lighting fixture by shared material to cut ~30+ WebGL draw calls!
  for (const fixture of [lanternGroup, floorLamp, deskLamp, wallSconce, bookcaseLamp]) {
    mergeStaticGroup3d(fixture, { onGeometry: trackGeo });
  }

  return {
    lanternGroup,
    floorLamp,
    deskLamp,
    wallSconce,
    bookcaseLamp,
    buildCandlesForSill,
    update,
    dispose,
  };
}
