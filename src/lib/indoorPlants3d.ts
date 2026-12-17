import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Handcrafted, Lightweight 3D Indoor Plants for Amir's Room
 *
 * Replaces spherical/ellipsoid placeholder foliage with:
 *  1. Hero Floor Plant (Ficus elastica / broad-leaf specimen) in weathered terracotta pot with rim & soil
 *  2. Trailing Shelf Pothos (Epipremnum aureum) with 3 organic cascading vines & heart-shaped leaves
 *  3. Window Sill Terracotta Bud Vase with delicate curving eucalyptus / olive sprigs
 *
 * Every leaf is a thin, curved, individually oriented botanical mesh with painted midribs & veins.
 */

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ============================================================================
// PROCEDURAL BOTANICAL TEXTURES (TERRACOTTA, SOIL, BROAD LEAF, POTHOS LEAF)
// ============================================================================
function createTerracottaTextures() {
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  const bctx = b.getContext('2d')!;

  // Warm matte handmade terracotta gradient (slightly deeper near base moisture, brighter near rim)
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#BC6D50');
  g.addColorStop(0.35, '#AE5F43');
  g.addColorStop(0.8, '#9C5138');
  g.addColorStop(1, '#84422D');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  const rng = makeRng(5123);

  // Subtle horizontal potter's wheel throwing grooves
  for (let y = 0; y < h; y += 3) {
    const a = 0.04 + rng() * 0.06;
    ctx.fillStyle = rng() > 0.5 ? `rgba(235, 195, 165, ${a})` : `rgba(82, 38, 24, ${a})`;
    ctx.fillRect(0, y, w, 1.5);
    bctx.fillStyle = rng() > 0.5 ? 'rgba(180,180,180,0.16)' : 'rgba(70,70,70,0.16)';
    bctx.fillRect(0, y, w, 1.5);
  }

  // Subtle porous clay mineral grain & delicate pale chalky mineral patina (efflorescence)
  for (let i = 0; i < 600; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const r = 0.8 + rng() * 2.2;
    const patina = rng() > 0.86;
    ctx.fillStyle = patina
      ? `rgba(232, 214, 194, ${0.08 + rng() * 0.1})`
      : rng() > 0.5
        ? 'rgba(72, 34, 20, 0.08)'
        : 'rgba(218, 146, 114, 0.07)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = rng() > 0.5 ? 'rgba(40,40,40,0.22)' : 'rgba(210,210,210,0.18)';
    bctx.fillRect(px, py, r, r);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createSoilTexture() {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#3C2D23';
  ctx.fillRect(0, 0, s, s);
  const rng = makeRng(7712);

  for (let i = 0; i < 650; i++) {
    const x = rng() * s;
    const y = rng() * s;
    const r = 1 + rng() * 3.2;
    const pick = rng();
    ctx.fillStyle =
      pick > 0.94
        ? '#BFB2A0' // tiny natural perlite grain
        : pick > 0.6
          ? '#4D3A2D'
          : pick > 0.3
            ? '#2F221A'
            : '#5B4534';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/**
 * Generates a delicate botanical leaf texture + bump map (UV u: width 0..1, v: base 0 -> tip 1).
 * Works cleanly on our thin curved parametric leaf blades!
 */
function createBotanicalLeafTextures(kind: 'broad' | 'pothos') {
  const w = 128;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  const bctx = b.getContext('2d')!;

  // Base neutral-white tinted chlorophyll variation so MeshStandardMaterial.color tints each shade cleanly!
  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, '#BCC4B0'); // slightly deeper near petiole base
  grad.addColorStop(0.45, '#E4ECDA');
  grad.addColorStop(0.85, '#F2F7E8'); // slightly brighter toward sunlit tip
  grad.addColorStop(1, '#DCE5CE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // Subtle organic mottling / pothos golden-sage variegation streaks
  const rng = makeRng(kind === 'broad' ? 912 : 1344);
  for (let i = 0; i < (kind === 'pothos' ? 24 : 36); i++) {
    const px = rng() * w;
    const py = rng() * h;
    const rx = 8 + rng() * 18;
    const ry = 16 + rng() * 34;
    ctx.fillStyle =
      kind === 'pothos' && i % 4 === 0
        ? 'rgba(242, 248, 206, 0.24)'
        : i % 2 === 0
          ? 'rgba(255, 255, 240, 0.08)'
          : 'rgba(65, 88, 56, 0.08)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, (rng() - 0.5) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate pinnate lateral leaf veins curving gracefully from the central midrib to margins
  const veinCount = kind === 'broad' ? 9 : 6;
  for (let i = 1; i <= veinCount; i++) {
    const t = i / (veinCount + 1);
    const y0 = h * (1 - t * 0.88 - 0.04);
    const rise = h * (kind === 'broad' ? 0.085 : 0.11);

    for (const dir of [-1, 1]) {
      ctx.strokeStyle = kind === 'broad' ? 'rgba(244, 248, 224, 0.52)' : 'rgba(240, 248, 218, 0.45)';
      ctx.lineWidth = 1.6 - t * 0.7;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, y0);
      ctx.quadraticCurveTo(w * (0.5 + dir * 0.26), y0 - rise * 0.35, w * (0.5 + dir * 0.48), y0 - rise);
      ctx.stroke();

      // Subtle shaded furrow directly beside each vein
      ctx.strokeStyle = 'rgba(42, 62, 38, 0.14)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, y0 + 1.5);
      ctx.quadraticCurveTo(w * (0.5 + dir * 0.26), y0 - rise * 0.35 + 1.5, w * (0.5 + dir * 0.48), y0 - rise + 1.5);
      ctx.stroke();

      bctx.strokeStyle = 'rgba(225, 225, 225, 0.55)';
      bctx.lineWidth = 2.0 - t * 0.7;
      bctx.beginPath();
      bctx.moveTo(w * 0.5, y0);
      bctx.quadraticCurveTo(w * (0.5 + dir * 0.26), y0 - rise * 0.35, w * (0.5 + dir * 0.48), y0 - rise);
      bctx.stroke();
    }
  }

  // Prominent pale cream-sage central midrib tapering toward the pointed leaf tip
  ctx.strokeStyle = 'rgba(250, 250, 230, 0.72)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h);
  ctx.lineTo(w * 0.5, h * 0.04);
  ctx.stroke();

  bctx.strokeStyle = 'rgba(245, 245, 245, 0.8)';
  bctx.lineWidth = 3.8;
  bctx.beginPath();
  bctx.moveTo(w * 0.5, h);
  bctx.lineTo(w * 0.5, h * 0.04);
  bctx.stroke();

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createSoftShadowTex() {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.14, s / 2, s / 2, s * 0.5);
  g.addColorStop(0, 'rgba(32, 20, 12, 0.36)');
  g.addColorStop(0.6, 'rgba(32, 20, 12, 0.18)');
  g.addColorStop(1, 'rgba(32, 20, 12, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// PARAMETRIC THIN CURVED BOTANICAL LEAF GEOMETRIES (ZERO SPHERES/ELLIPSOIDS!)
// ============================================================================
function buildCurvedLeafGeometry(opts: {
  length: number;
  width: number;
  arch: number;
  tipDroop: number;
  cup: number;
  twist: number;
  shape: 'ficus' | 'heart' | 'eucalyptus';
  segLen?: number;
  segWid?: number;
}): THREE.BufferGeometry {
  const { length, width, arch, tipDroop, cup, twist, shape, segLen = 8, segWid = 4 } = opts;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= segLen; j++) {
    const v = j / segLen; // 0 = petiole base, 1 = pointed leaf tip

    // Botanical silhouette half-width profile w(v)
    let halfProfile: number;
    let zShift = 0;
    if (shape === 'ficus') {
      // Classic Ficus elastica: rounded-tapered base -> lush broad mid-blade -> graceful pointed drip tip!
      halfProfile = Math.sin(Math.pow(v, 0.78) * Math.PI);
      halfProfile = Math.pow(Math.max(0, halfProfile), 0.72);
    } else if (shape === 'heart') {
      // Iconic heart-shaped Pothos (cordate lobes right at base -> smooth taper to pointed drip tip!)
      const baseLobe = Math.pow(Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.5), 0.42);
      const tipTaper = Math.pow(Math.max(0, 1 - v), 0.78);
      halfProfile = Math.min(1, baseLobe * tipTaper * 2.15);
      // Slight backward cordate lobe bulge near base edges
      zShift = -0.14 * length * Math.exp(-Math.pow((v - 0.14) / 0.14, 2));
    } else {
      // Delicate slender eucalyptus / olive leaf
      halfProfile = Math.sin(v * Math.PI);
    }

    // Longitudinal organic arch + tip droop (leaf grows outward along +Z)
    const archY = Math.sin(v * Math.PI) * arch - Math.pow(v, 2.35) * tipDroop;
    const zCenter = v * length;

    for (let i = 0; i <= segWid; i++) {
      const u = i / segWid; // 0 .. 1 across width
      const s = u * 2 - 1; // -1 .. +1
      const absS = Math.abs(s);

      // Transverse V-cupping along the central midrib + soft margin roll
      const localX = s * (width * 0.5) * halfProfile;
      const cupY = (Math.pow(absS, 1.35) * cup - Math.pow(absS, 3) * cup * 0.25) * halfProfile;
      // Subtle undulating organic margin wave on larger ficus leaves
      const marginWave = shape === 'ficus' ? 0.005 * Math.sin(v * Math.PI * 3 + s) * absS * halfProfile : 0;

      // Natural slight torsional twist along the leaf length
      const ang = twist * v;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const rx = localX * cosA - cupY * sinA;
      const ry = localX * sinA + cupY * cosA;

      const pz = zCenter + zShift * absS * absS;
      positions.push(rx, archY + ry + marginWave, pz);
      uvs.push(u, 1 - v);

      // Subtle baked botanical AO: slightly deeper green in base & midrib trough, sunlit outer margins
      const ao = THREE.MathUtils.clamp(0.84 + 0.14 * Math.pow(v, 0.55) + 0.06 * absS - 0.05 * (1 - absS), 0.74, 1.0);
      colors.push(ao, ao, ao);

      if (j < segLen && i < segWid) {
        const a = j * (segWid + 1) + i;
        const b = a + (segWid + 1);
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

/** Lathe-turned handmade terracotta planter with visible rolled collar rim & clay thickness */
function buildTerracottaPotGeometry(
  bottomR: number,
  topR: number,
  height: number,
  withSaucer: boolean
): THREE.BufferGeometry {
  const rimH = height * 0.16;
  const rimOut = topR * 0.11;
  const wallT = topR * 0.095;
  const pts: THREE.Vector2[] = [];

  if (withSaucer) {
    // Low terracotta drainage saucer grounding the floor pot
    pts.push(new THREE.Vector2(0.001, 0));
    pts.push(new THREE.Vector2(bottomR * 1.12, 0));
    pts.push(new THREE.Vector2(bottomR * 1.24, height * 0.095));
    pts.push(new THREE.Vector2(bottomR * 1.18, height * 0.105));
    pts.push(new THREE.Vector2(bottomR * 1.02, height * 0.035));
  } else {
    pts.push(new THREE.Vector2(0.001, 0));
    pts.push(new THREE.Vector2(bottomR, 0));
  }

  // Tapered handmade body flaring gently to the collar lip
  pts.push(new THREE.Vector2(bottomR, height * 0.04));
  pts.push(new THREE.Vector2(THREE.MathUtils.lerp(bottomR, topR, 0.55), height * 0.52));
  pts.push(new THREE.Vector2(topR * 0.99, height - rimH));
  // Distinct turned collar rim overhanging slightly outward
  pts.push(new THREE.Vector2(topR + rimOut, height - rimH * 0.88));
  pts.push(new THREE.Vector2(topR + rimOut * 1.04, height - rimH * 0.12));
  pts.push(new THREE.Vector2(topR + rimOut * 0.55, height));
  // Inner rim lip dipping down cleanly to soil surface
  pts.push(new THREE.Vector2(topR - wallT, height));
  pts.push(new THREE.Vector2(topR - wallT * 1.15, height - rimH * 1.05));

  return new THREE.LatheGeometry(pts, 24);
}

/** Gently rounded handmade terracotta bud vase for the window sill */
function buildBudVaseGeometry(height = 0.165): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.042, 0),
    new THREE.Vector2(0.062, height * 0.34),
    new THREE.Vector2(0.056, height * 0.64),
    new THREE.Vector2(0.033, height * 0.85),
    new THREE.Vector2(0.04, height * 0.96),
    new THREE.Vector2(0.036, height),
    new THREE.Vector2(0.028, height * 0.97),
    new THREE.Vector2(0.024, height * 0.78),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

// ============================================================================
// PUBLIC FACTORY: BUILDS ALL 3 HANDCRAFTED 3D PLANTS + CLEAN DISPOSE()
// ============================================================================
export function createIndoorPlants3d() {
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
  const clay = createTerracottaTextures();
  const soilMap = createSoilTexture();
  const broadLeafTex = createBotanicalLeafTextures('broad');
  const pothosLeafTex = createBotanicalLeafTextures('pothos');
  const shadowTex = createSoftShadowTex();

  textures.push(
    clay.map,
    clay.bumpMap,
    soilMap,
    broadLeafTex.map,
    broadLeafTex.bumpMap,
    pothosLeafTex.map,
    pothosLeafTex.bumpMap,
    shadowTex
  );

  // --- Shared Materials (subtle green shade & sheen variations!) ---
  const mPot = trackMat(
    new THREE.MeshStandardMaterial({
      map: clay.map,
      bumpMap: clay.bumpMap,
      bumpScale: 0.004,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const mSoil = trackMat(
    new THREE.MeshStandardMaterial({
      map: soilMap,
      roughness: 0.98,
    })
  );
  const mStemWood = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5B4B3B',
      roughness: 0.88,
    })
  );
  const mStemGreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4C6B42',
      roughness: 0.78,
    })
  );
  const mShadow = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  // 4 distinct natural shades of green for the hero broad-leaf floor plant
  const broadMats = [
    { color: '#395936', roughness: 0.56 }, // mature deep forest-olive
    { color: '#4B7042', roughness: 0.52 }, // rich botanical sage-green
    { color: '#5F844E', roughness: 0.48 }, // warm sunlit moss-green
    { color: '#789B5B', roughness: 0.44 }, // tender young crown leaf
  ].map((spec) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.color,
        map: broadLeafTex.map,
        bumpMap: broadLeafTex.bumpMap,
        bumpScale: 0.0035,
        vertexColors: true,
        roughness: spec.roughness,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
    )
  );

  // 3 natural shades of green for the trailing shelf pothos
  const pothosMats = ['#486D41', '#5D854F', '#729A5E'].map((col, idx) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: col,
        map: pothosLeafTex.map,
        bumpMap: pothosLeafTex.bumpMap,
        bumpScale: 0.003,
        vertexColors: true,
        roughness: 0.5 + idx * 0.04,
        side: THREE.DoubleSide,
      })
    )
  );

  // Silvery-sage eucalyptus leaf material for window sill bud vase
  const mEucalyptus = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6C846E',
      map: broadLeafTex.map,
      vertexColors: true,
      roughness: 0.72,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 1. HERO POTTED FLOOR PLANT (FICUS ELASTICA / RUBBER PLANT)
  // Positioned at room (4.56, 0, 2.90) — height ~0.92m, organic asymmetric crown
  // =========================================================================
  const floorPlant = new THREE.Group();

  // Soft radial floor contact shadow under terracotta saucer
  const floorPotShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.62)), mShadow);
  floorPotShadow.rotation.x = -Math.PI / 2;
  floorPotShadow.position.y = 0.009;
  floorPlant.add(floorPotShadow);

  // Turned terracotta pot with collar rim & saucer
  const floorPot = new THREE.Mesh(trackGeo(buildTerracottaPotGeometry(0.135, 0.185, 0.31, true)), mPot);
  floorPot.castShadow = floorPot.receiveShadow = true;
  floorPlant.add(floorPot);

  // Recessed organic potting soil mound visible inside pot rim
  const floorSoil = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.168, 20)), mSoil);
  floorSoil.rotation.x = -Math.PI / 2;
  floorSoil.position.y = 0.275;
  floorSoil.receiveShadow = true;
  floorPlant.add(floorSoil);

  // Animated organic foliage cluster (preserves gentle breeze sway!)
  const floorFoliage = new THREE.Group();
  floorFoliage.position.y = 0.27;
  floorPlant.add(floorFoliage);

  // 3 naturally curving woody-to-green stems branching organically from the soil
  const branches = [
    // Main tall curving stem
    [
      new THREE.Vector3(-0.01, 0, 0.01),
      new THREE.Vector3(-0.03, 0.19, 0.02),
      new THREE.Vector3(-0.01, 0.39, -0.02),
      new THREE.Vector3(0.03, 0.56, -0.01),
    ],
    // Left arching lateral branch
    [
      new THREE.Vector3(-0.02, 0.08, 0.02),
      new THREE.Vector3(-0.09, 0.21, 0.05),
      new THREE.Vector3(-0.16, 0.33, 0.08),
    ],
    // Right-front leaning branch
    [
      new THREE.Vector3(0.01, 0.1, -0.01),
      new THREE.Vector3(0.1, 0.24, 0.06),
      new THREE.Vector3(0.17, 0.38, 0.09),
    ],
    // Back-left low branch
    [
      new THREE.Vector3(-0.01, 0.11, -0.02),
      new THREE.Vector3(-0.08, 0.22, -0.1),
      new THREE.Vector3(-0.13, 0.31, -0.15),
    ],
  ];

  const branchCurves = branches.map((pts, bIdx) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 12, bIdx === 0 ? 0.013 : 0.0085, 7, false)),
      bIdx === 0 ? mStemWood : mStemGreen
    );
    tube.castShadow = tube.receiveShadow = true;
    floorFoliage.add(tube);
    return curve;
  });

  // 16 individually sized, curved, and naturally oriented broad botanical leaves!
  const ficusLeaves: Array<{
    branchIdx: number;
    t: number;
    yaw: number;
    pitch: number;
    roll: number;
    len: number;
    wid: number;
    arch: number;
    droop: number;
    cup: number;
    twist: number;
    matIdx: number;
  }> = [
    // Lower lush mature leaves arching outward over the terracotta rim
    { branchIdx: 1, t: 0.58, yaw: -2.15, pitch: -0.22, roll: 0.12, len: 0.27, wid: 0.155, arch: 0.045, droop: 0.08, cup: 0.024, twist: 0.12, matIdx: 0 },
    { branchIdx: 1, t: 0.96, yaw: -1.55, pitch: -0.1, roll: -0.1, len: 0.29, wid: 0.165, arch: 0.055, droop: 0.095, cup: 0.026, twist: -0.14, matIdx: 1 },
    { branchIdx: 1, t: 0.82, yaw: -2.85, pitch: -0.18, roll: 0.08, len: 0.24, wid: 0.138, arch: 0.04, droop: 0.075, cup: 0.022, twist: 0.1, matIdx: 0 },
    { branchIdx: 2, t: 0.52, yaw: 0.45, pitch: -0.25, roll: -0.12, len: 0.26, wid: 0.15, arch: 0.042, droop: 0.085, cup: 0.025, twist: -0.1, matIdx: 0 },
    { branchIdx: 2, t: 0.88, yaw: 1.15, pitch: -0.06, roll: 0.14, len: 0.29, wid: 0.162, arch: 0.055, droop: 0.09, cup: 0.026, twist: 0.15, matIdx: 1 },
    { branchIdx: 2, t: 0.99, yaw: 0.18, pitch: 0.05, roll: -0.08, len: 0.24, wid: 0.14, arch: 0.045, droop: 0.068, cup: 0.022, twist: -0.08, matIdx: 2 },
    { branchIdx: 3, t: 0.65, yaw: 2.8, pitch: -0.2, roll: 0.1, len: 0.25, wid: 0.145, arch: 0.044, droop: 0.082, cup: 0.024, twist: 0.12, matIdx: 0 },
    { branchIdx: 3, t: 0.98, yaw: -2.45, pitch: -0.04, roll: -0.12, len: 0.26, wid: 0.15, arch: 0.05, droop: 0.08, cup: 0.024, twist: -0.1, matIdx: 1 },
    // Mid-height full architectural canopy leaves
    { branchIdx: 0, t: 0.36, yaw: 1.95, pitch: -0.16, roll: -0.08, len: 0.28, wid: 0.16, arch: 0.05, droop: 0.088, cup: 0.025, twist: 0.11, matIdx: 1 },
    { branchIdx: 0, t: 0.5, yaw: -0.72, pitch: -0.12, roll: 0.1, len: 0.28, wid: 0.162, arch: 0.052, droop: 0.085, cup: 0.026, twist: -0.12, matIdx: 1 },
    { branchIdx: 0, t: 0.63, yaw: 2.65, pitch: 0.02, roll: 0.08, len: 0.26, wid: 0.148, arch: 0.048, droop: 0.072, cup: 0.024, twist: 0.09, matIdx: 2 },
    { branchIdx: 0, t: 0.75, yaw: -1.85, pitch: 0.14, roll: -0.08, len: 0.25, wid: 0.142, arch: 0.045, droop: 0.062, cup: 0.022, twist: -0.1, matIdx: 2 },
    { branchIdx: 0, t: 0.84, yaw: 0.78, pitch: 0.22, roll: 0.08, len: 0.23, wid: 0.132, arch: 0.042, droop: 0.052, cup: 0.021, twist: 0.1, matIdx: 2 },
    // Upper sunlit crown & tender new shoot unfurling at the apex!
    { branchIdx: 0, t: 0.92, yaw: -0.25, pitch: 0.42, roll: -0.06, len: 0.2, wid: 0.115, arch: 0.036, droop: 0.038, cup: 0.02, twist: -0.08, matIdx: 2 },
    { branchIdx: 0, t: 0.97, yaw: 2.1, pitch: 0.58, roll: 0.06, len: 0.17, wid: 0.098, arch: 0.028, droop: 0.025, cup: 0.018, twist: 0.07, matIdx: 3 },
    { branchIdx: 0, t: 1.0, yaw: -1.1, pitch: 0.92, roll: 0.02, len: 0.135, wid: 0.062, arch: 0.015, droop: 0.012, cup: 0.016, twist: 0.04, matIdx: 3 },
  ];

  const petGeos: THREE.BufferGeometry[] = [];
  const bladeBuckets: THREE.BufferGeometry[][] = broadMats.map(() => []);
  const leafDummy = new THREE.Object3D();
  const childDummy = new THREE.Object3D();
  ficusLeaves.forEach((spec) => {
    const anchor = branchCurves[spec.branchIdx].getPoint(spec.t);
    leafDummy.position.copy(anchor);
    leafDummy.rotation.set(0, spec.yaw, 0);
    leafDummy.updateMatrix();

    // Slender curving petiole connecting branch node to leaf blade base
    const petLen = 0.048 + spec.len * 0.12;
    const petCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, petLen * 0.32, petLen * 0.55),
      new THREE.Vector3(0, petLen * 0.22, petLen),
    ]);
    const petGeo = new THREE.TubeGeometry(petCurve, 4, 0.0042, 5, false);
    petGeo.applyMatrix4(leafDummy.matrix);
    petGeos.push(petGeo);

    const bladeGeo = buildCurvedLeafGeometry({
      length: spec.len,
      width: spec.wid,
      arch: spec.arch,
      tipDroop: spec.droop,
      cup: spec.cup,
      twist: spec.twist,
      shape: 'ficus',
      segLen: 8,
      segWid: 4,
    });
    childDummy.position.set(0, petLen * 0.22, petLen);
    childDummy.rotation.set(-spec.pitch, 0, spec.roll);
    childDummy.updateMatrix();
    bladeGeo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(leafDummy.matrix, childDummy.matrix));
    bladeBuckets[spec.matIdx].push(bladeGeo);
  });
  if (petGeos.length) {
    const mergedPet = trackGeo(mergeGeometries(petGeos, false));
    petGeos.forEach((g) => g.dispose());
    const petMesh = new THREE.Mesh(mergedPet, mStemGreen);
    petMesh.castShadow = true;
    floorFoliage.add(petMesh);
  }
  const floorLeafTiers: THREE.Mesh[] = [];
  bladeBuckets.forEach((geos, matIdx) => {
    if (!geos.length) return;
    const mergedBlades = trackGeo(mergeGeometries(geos, false));
    geos.forEach((g) => g.dispose());
    const mesh = new THREE.Mesh(mergedBlades, broadMats[matIdx]);
    mesh.castShadow = mesh.receiveShadow = true;
    floorFoliage.add(mesh);
    floorLeafTiers.push(mesh);
  });

  // Invisible ergonomic raycast volume so clicking between curved leaves still selects Oskar
  const mHit = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
  const floorHit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.92, 10)), mHit);
  floorHit.position.set(0, 0.46, 0);
  floorPlant.add(floorHit);

  // =========================================================================
  // 2. TRAILING SHELF POTHOS (ON FLOATING SHELF ABOVE TV)
  // Positioned at room (2.24, 2.09, 6.04) — local origin = bottom center of pot!
  // Note: TV wall is at z = 6.20, room interior faces -Z (so vines trail toward -Z!)
  // =========================================================================
  const shelfPlant = new THREE.Group();

  // Soft contact shadow right on the floating oak shelf
  const shelfPotShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.24, 0.24)), mShadow);
  shelfPotShadow.rotation.x = -Math.PI / 2;
  shelfPotShadow.position.y = 0.004;
  shelfPlant.add(shelfPotShadow);

  // Small handmade terracotta pot with visible rim & recessed soil
  const shelfPot = new THREE.Mesh(trackGeo(buildTerracottaPotGeometry(0.056, 0.076, 0.135, false)), mPot);
  shelfPot.castShadow = shelfPot.receiveShadow = true;
  shelfPlant.add(shelfPot);

  const shelfSoil = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.068, 16)), mSoil);
  shelfSoil.rotation.x = -Math.PI / 2;
  shelfSoil.position.y = 0.118;
  shelfPlant.add(shelfSoil);

  const shelfVinesGroup = new THREE.Group();
  shelfPlant.add(shelfVinesGroup);

  // 3 graceful trailing pothos vines cascading organically over the front (-Z) edge of the shelf!
  const pothosVines = [
    // Longest left-leaning cascade
    [
      new THREE.Vector3(-0.015, 0.118, -0.01),
      new THREE.Vector3(-0.045, 0.135, -0.075),
      new THREE.Vector3(-0.075, 0.02, -0.115),
      new THREE.Vector3(-0.095, -0.14, -0.12),
      new THREE.Vector3(-0.075, -0.31, -0.11),
      new THREE.Vector3(-0.09, -0.43, -0.115),
    ],
    // Medium center-right cascade
    [
      new THREE.Vector3(0.018, 0.118, -0.015),
      new THREE.Vector3(0.052, 0.132, -0.08),
      new THREE.Vector3(0.072, 0.01, -0.118),
      new THREE.Vector3(0.055, -0.15, -0.12),
      new THREE.Vector3(0.075, -0.29, -0.115),
    ],
    // Short playful front-center cascade
    [
      new THREE.Vector3(0.0, 0.118, -0.02),
      new THREE.Vector3(-0.008, 0.128, -0.088),
      new THREE.Vector3(0.012, -0.02, -0.125),
      new THREE.Vector3(-0.005, -0.16, -0.122),
    ],
  ];

  // Shared lightweight heart-leaf geometries (3 organic sizes)
  const heartGeos = [
    trackGeo(buildCurvedLeafGeometry({ length: 0.088, width: 0.07, arch: 0.014, tipDroop: 0.024, cup: 0.01, twist: 0.09, shape: 'heart', segLen: 6, segWid: 4 })),
    trackGeo(buildCurvedLeafGeometry({ length: 0.074, width: 0.058, arch: 0.012, tipDroop: 0.02, cup: 0.009, twist: -0.08, shape: 'heart', segLen: 6, segWid: 4 })),
    trackGeo(buildCurvedLeafGeometry({ length: 0.058, width: 0.046, arch: 0.01, tipDroop: 0.016, cup: 0.008, twist: 0.06, shape: 'heart', segLen: 6, segWid: 4 })),
  ];

  const pothosBuckets: THREE.BufferGeometry[][] = pothosMats.map(() => []);
  const vineGeos: THREE.BufferGeometry[] = [];
  const pDummy = new THREE.Object3D();
  pothosVines.forEach((pts, vIdx) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    vineGeos.push(new THREE.TubeGeometry(curve, 16, 0.0034, 5, false));

    const leafStops = vIdx === 0 ? [0.22, 0.42, 0.62, 0.8, 0.98] : vIdx === 1 ? [0.26, 0.5, 0.74, 0.98] : [0.35, 0.72, 0.98];
    leafStops.forEach((t, li) => {
      const pt = curve.getPoint(t);
      const sideSign = li % 2 === 0 ? 1 : -1;
      pDummy.position.copy(pt);
      pDummy.rotation.set(0.45 + t * 0.42, Math.PI + sideSign * (0.48 + (li % 3) * 0.14), sideSign * 0.22);
      pDummy.updateMatrix();
      const geo = heartGeos[li === leafStops.length - 1 ? 2 : (li + vIdx) % 2].clone().applyMatrix4(pDummy.matrix);
      pothosBuckets[(li + vIdx) % pothosMats.length].push(geo);
    });
  });

  // 4 upright heart leaves crowning the terracotta pot rim
  [
    { pos: [-0.032, 0.125, 0.01], rot: [-0.55, 2.35, 0.15], g: 1, m: 1 },
    { pos: [0.034, 0.128, 0.015], rot: [-0.62, -2.4, -0.12], g: 0, m: 0 },
    { pos: [0.005, 0.132, 0.025], rot: [-0.75, Math.PI + 0.15, 0.08], g: 1, m: 2 },
    { pos: [-0.02, 0.126, -0.028], rot: [-0.32, Math.PI - 0.5, -0.1], g: 2, m: 2 },
  ].forEach((cLeaf) => {
    pDummy.position.set(cLeaf.pos[0], cLeaf.pos[1], cLeaf.pos[2]);
    pDummy.rotation.set(cLeaf.rot[0], cLeaf.rot[1], cLeaf.rot[2]);
    pDummy.updateMatrix();
    pothosBuckets[cLeaf.m].push(heartGeos[cLeaf.g].clone().applyMatrix4(pDummy.matrix));
  });

  if (vineGeos.length) {
    const mergedVines = trackGeo(mergeGeometries(vineGeos, false));
    vineGeos.forEach((g) => g.dispose());
    const vineMesh = new THREE.Mesh(mergedVines, mStemGreen);
    vineMesh.castShadow = true;
    shelfVinesGroup.add(vineMesh);
  }
  const shelfLeafTiers: THREE.Mesh[] = [];
  pothosBuckets.forEach((geos, matIdx) => {
    if (!geos.length) return;
    const mergedLeaves = trackGeo(mergeGeometries(geos, false));
    geos.forEach((g) => g.dispose());
    const mesh = new THREE.Mesh(mergedLeaves, pothosMats[matIdx]);
    mesh.castShadow = mesh.receiveShadow = true;
    shelfVinesGroup.add(mesh);
    shelfLeafTiers.push(mesh);
  });

  // Invisible raycast volume spanning the terracotta pot & cascading vines (stays clear of Spider-Man)
  const shelfHit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.58, 0.24)), mHit);
  shelfHit.position.set(0, -0.09, -0.06);
  shelfPlant.add(shelfHit);

  // =========================================================================
  // 3. WINDOW SILL TERRACOTTA BUD VASE WITH EUCALYPTUS / OLIVE SPRIGS
  // Positioned on window sill at room (2.70, 0.97, -0.02) — local y = 0 on sill!
  // =========================================================================
  const sillVase = new THREE.Group();

  const vaseMesh = new THREE.Mesh(trackGeo(buildBudVaseGeometry(0.165)), mPot);
  vaseMesh.castShadow = vaseMesh.receiveShadow = true;
  sillVase.add(vaseMesh);

  const eucGeo = trackGeo(
    buildCurvedLeafGeometry({
      length: 0.048,
      width: 0.022,
      arch: 0.006,
      tipDroop: 0.008,
      cup: 0.004,
      twist: 0.05,
      shape: 'eucalyptus',
      segLen: 4,
      segWid: 2,
    })
  );

  // Pivot eucalyptus sprigs right at the terracotta vase mouth so the vase stays planted on the sill
  const sillSprigsGroup = new THREE.Group();
  sillSprigsGroup.position.set(0, 0.13, 0);
  sillVase.add(sillSprigsGroup);

  const sillSprigs = [
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.028, 0.09, 0.01),
      new THREE.Vector3(-0.072, 0.165, 0.02),
    ],
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.025, 0.1, -0.008),
      new THREE.Vector3(0.068, 0.18, -0.015),
    ],
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.006, 0.11, 0.012),
      new THREE.Vector3(0.018, 0.21, 0.024),
    ],
  ];

  const eucTransforms: THREE.Matrix4[] = [];
  const eucDummy = new THREE.Object3D();
  sillSprigs.forEach((pts, sIdx) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const stem = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 8, 0.0028, 5, false)), mStemGreen);
    sillSprigsGroup.add(stem);

    [0.45, 0.72, 0.96].forEach((t, li) => {
      const pt = curve.getPoint(t);
      for (const side of [-1, 1]) {
        if (li === 2 && side === -1) continue; // single terminal leaf at tip!
        eucDummy.position.copy(pt);
        eucDummy.rotation.set(0.2 - li * 0.15, side * 1.15 + sIdx * 0.5, side * 0.35);
        eucDummy.updateMatrix();
        eucTransforms.push(eucDummy.matrix.clone());
      }
    });
  });
  const eucInstanced = new THREE.InstancedMesh(eucGeo, mEucalyptus, eucTransforms.length);
  eucTransforms.forEach((m, i) => eucInstanced.setMatrixAt(i, m));
  eucInstanced.instanceMatrix.needsUpdate = true;
  sillSprigsGroup.add(eucInstanced);

  const sillHit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.085, 0.38, 10)), mHit);
  sillHit.position.set(0, 0.19, 0);
  sillVase.add(sillHit);

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return {
    floorPlant,
    floorFoliage,
    floorLeafTiers,
    shelfPlant,
    shelfVinesGroup,
    shelfLeafTiers,
    sillVase,
    sillSprigsGroup,
    dispose,
  };
}
