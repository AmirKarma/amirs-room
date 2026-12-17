import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeStaticGroup3d } from './mergeStaticGroup3d';

/**
 * Handcrafted Photorealistic 3D Black Ergonomic Office Chair for Amir's Writing Desk
 *
 * Inspired by classic architectural task chairs (Herman Miller Aeron / Steelcase Leap):
 *  - 5-star arched die-cast matte-black swivel base with 5 hooded twin-wheel casters
 *    at slightly varied natural swivel headings resting flush on y = 0
 *  - Telescoping 3-stage dust shroud + polished chrome pneumatic gas-lift piston
 *  - Under-seat synchro-tilt housing, front knurled tension knob, and dual paddle levers
 *  - Parametric ergonomic waterfall seat cushion with breathable woven technical fabric
 *    and molded ABS seat under-pan
 *  - T-shaped height-adjustable armrests with brushed-gunmetal stems & soft-touch pads
 *    sized cleanly beneath the 0.78m writing desk apron
 *  - Sweeping rear J-spine & Y-yoke support frame with hex bolt accents
 *  - S-curve contoured outer backrest hoop, tensioned semi-translucent open-weave black
 *    pellicle mesh, and winged height-adjustable lumbar support pad
 *  - Dedicated subtle room-reflection envMap so matte-black polymers, brushed gunmetal,
 *    chrome piston, and woven mesh show realistic tonal depth in daylight and midnight
 */

const BASE_LEG_RADIUS = 0.274;
const CASTER_WHEEL_R = 0.024;

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Lightweight studio-room equirectangular reflection map tailored to Amir's room:
 * gives dark polymers crisp rim highlights and makes the chrome gas-lift gleam realistically.
 */
function createChairEnvMap(): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#46413b');
  bg.addColorStop(0.32, '#282524');
  bg.addColorStop(0.52, '#4a3a2a');
  bg.addColorStop(0.75, '#6a4d32');
  bg.addColorStop(1.0, '#362719');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Bright cool-warm Frankfurt window light panel
  const win = ctx.createRadialGradient(w * 0.68, h * 0.26, 3, w * 0.68, h * 0.26, 28);
  win.addColorStop(0.0, 'rgba(244, 248, 255, 0.95)');
  win.addColorStop(0.45, 'rgba(210, 224, 240, 0.45)');
  win.addColorStop(1.0, 'rgba(180, 198, 220, 0)');
  ctx.fillStyle = win;
  ctx.fillRect(0, 0, w, h);

  // Warm Akari/desk lamp highlight softbox
  const lamp = ctx.createRadialGradient(w * 0.26, h * 0.22, 2, w * 0.26, h * 0.22, 24);
  lamp.addColorStop(0.0, 'rgba(255, 240, 212, 0.92)');
  lamp.addColorStop(0.5, 'rgba(235, 194, 134, 0.36)');
  lamp.addColorStop(1.0, 'rgba(200, 150, 90, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Breathable black technical woven seat fabric texture (micro-twill air-mesh pattern).
 */
function createSeatFabricTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const s = 128;
  const col = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const bmp = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const rgh = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const cCtx = col.getContext('2d')!;
  const bCtx = bmp.getContext('2d')!;
  const rCtx = rgh.getContext('2d')!;

  const cImg = cCtx.createImageData(s, s);
  const bImg = bCtx.createImageData(s, s);
  const rImg = rCtx.createImageData(s, s);
  const rng = makeRng(3109);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const gx = x % 4;
      const gy = y % 4;
      // Offset woven honeycomb / micro-grid technical seat fabric
      const cellX = (x + (Math.floor(y / 4) % 2) * 2) % 4;
      const isPore = (cellX === 1 || cellX === 2) && (gy === 1 || gy === 2);
      const ridge = gx === 0 || gy === 0 ? 1 : 0;
      const noise = (rng() - 0.5) * 6;

      const base = isPore ? 28 : ridge ? 50 : 40;
      const v = Math.max(14, Math.min(82, Math.round(base + noise)));
      const bVal = Math.max(20, Math.min(240, Math.round((isPore ? 52 : ridge ? 204 : 144) + noise * 2)));
      const rVal = Math.max(158, Math.min(244, Math.round((isPore ? 238 : ridge ? 186 : 210) + noise)));

      const o = (y * s + x) * 4;
      cImg.data[o] = v;
      cImg.data[o + 1] = v + 1;
      cImg.data[o + 2] = v + 4;
      cImg.data[o + 3] = 255;

      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bVal;
      bImg.data[o + 3] = 255;

      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rVal;
      rImg.data[o + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 9);
    tex.anisotropy = 4;
    return tex;
  };

  return {
    map: wrap(col, true),
    bumpMap: wrap(bmp, false),
    roughnessMap: wrap(rgh, false),
  };
}

/**
 * Tensioned open-weave black ergonomic pellicle mesh textures for the backrest:
 * crisp woven elastomeric warp/weft fibers with subtle breathable micro-apertures.
 */
function createBackMeshTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
} {
  const s = 128;
  const col = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const bmp = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const alp = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const cCtx = col.getContext('2d')!;
  const bCtx = bmp.getContext('2d')!;
  const aCtx = alp.getContext('2d')!;

  const cImg = cCtx.createImageData(s, s);
  const bImg = bCtx.createImageData(s, s);
  const aImg = aCtx.createImageData(s, s);
  const rng = makeRng(7211);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      // Crisp horizontal elastomer ribs crossed by fine vertical woven strands
      const cy = y % 6;
      const cx = (x + (Math.floor(y / 6) % 2) * 3) % 6;
      const isHorizStrand = cy === 0 || cy === 1 || cy === 5;
      const isVertStrand = cx === 0 || cx === 1;
      const isAperture = !isHorizStrand && !isVertStrand;
      const grain = (rng() - 0.5) * 4;

      const shade = isAperture ? 20 : isHorizStrand && isVertStrand ? 56 : isHorizStrand ? 46 : 40;
      const v = Math.max(10, Math.min(78, Math.round(shade + grain)));
      const bVal = isAperture ? 28 : isHorizStrand && isVertStrand ? 236 : isHorizStrand ? 188 : 158;
      // Subtle real open-weave translucency (~0.64 in pores, solid 1.0 on strands)
      const aVal = isAperture ? 150 : 252;

      const o = (y * s + x) * 4;
      cImg.data[o] = v;
      cImg.data[o + 1] = v + 1;
      cImg.data[o + 2] = v + 4;
      cImg.data[o + 3] = 255;

      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bVal;
      bImg.data[o + 3] = 255;

      aImg.data[o] = aImg.data[o + 1] = aImg.data[o + 2] = aVal;
      aImg.data[o + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  aCtx.putImageData(aImg, 0, 0);

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 12);
    tex.anisotropy = 4;
    return tex;
  };

  return {
    map: wrap(col, true),
    bumpMap: wrap(bmp, false),
    alphaMap: wrap(alp, false),
  };
}

/**
 * Smooth ergonomic S-curve backrest profile:
 * t in [0..1] runs from lower backrest edge (y = 0.525) to upper shoulder arch (y = 1.045).
 */
function sampleBackProfile(t: number): { y: number; z: number; halfW: number; dish: number } {
  const y = THREE.MathUtils.lerp(0.525, 1.045, t);
  // Subtle forward lumbar push peaking around t = 0.28, sweeping back toward upper shoulders
  const lumbarPush = -0.029 * Math.exp(-(((t - 0.27) / 0.24) ** 2));
  const recline = 0.228 + 0.068 * Math.pow(t, 1.15);
  const z = recline + lumbarPush;
  // Slightly waisted around lower lumbar, widening smoothly across upper thoracic, gently tapering at crown
  const shoulder = Math.sin(Math.pow(t, 0.82) * Math.PI);
  const halfW = 0.208 + 0.028 * shoulder - 0.012 * Math.exp(-(((t - 0.22) / 0.18) ** 2));
  // Horizontal wrap cradle (concave toward sitter's back, deeper near shoulders & lumbar)
  const dish = 0.026 + 0.010 * Math.sin(t * Math.PI);
  return { y, z, halfW, dish };
}

/**
 * Builds the ergonomic contoured waterfall seat cushion as a closed parametric mesh.
 */
function createWaterfallSeatGeometry(): THREE.BufferGeometry {
  const rings = 26;
  const slices = 56;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const signedPow = (x: number, p: number) => Math.sign(x) * Math.pow(Math.abs(x), p);

  for (let j = 0; j <= rings; j++) {
    const lat = (j / rings - 0.5) * Math.PI; // -PI/2 (bottom center) -> +PI/2 (top center)
    const cosL = Math.cos(lat);
    const sinL = Math.sin(lat);
    const ring = Math.pow(Math.max(0, cosL), 0.42);
    const isTop = Math.max(0, sinL);

    for (let i = 0; i <= slices; i++) {
      const ang = (i / slices) * Math.PI * 2;
      // Squircle footprint (rounded ergonomic rectangle)
      const ux = signedPow(Math.cos(ang), 0.46) * ring; // -1..+1 (left..right)
      const uz = signedPow(Math.sin(ang), 0.46) * ring; // -1 (front)..+1 (back)

      // Slight ergonomic front taper (wider across thighs, gently rounded rear corners)
      const widthScale = 0.250 - 0.014 * Math.max(0, uz);
      const x = ux * widthScale;
      const z = uz * 0.232 - 0.008;

      // Waterfall front lip droop (uz < -0.52 rolls gracefully downward!)
      const frontT = THREE.MathUtils.smoothstep(-uz, 0.48, 1.0);
      const waterfallDrop = -0.028 * frontT * frontT;

      // Ergonomic sculpted thigh contour & raised side hip bolsters on top surface
      const sideBolster = 0.015 * Math.pow(Math.abs(ux), 2.2) * (1 - frontT * 0.60);
      const sitPocket = -0.011 * Math.exp(-(((ux / 0.56) ** 2) + (((uz - 0.16) / 0.52) ** 2)));
      // Crisp stitched perimeter welt ridge along the cushion side seam
      const rimSeam = 0.0032 * Math.exp(-((lat / 0.14) ** 2));

      // Fuller high-density molded foam cushion thickness with plump rounded sides
      const thickness = 0.045 * signedPow(sinL, 0.54);
      const y = 0.454 + thickness + waterfallDrop + isTop * (sideBolster + sitPocket) + rimSeam * sinL;

      positions.push(x, y, z);
      uvs.push(x * 2.2 + 0.5, z * 2.2 + 0.5);

      if (j < rings && i < slices) {
        const a = j * (slices + 1) + i;
        const b = a + slices + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the sleek continuous S-curve backrest outer perimeter frame hoop.
 */
function createBackrestFrameGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];

  // Trace closed ergonomic rounded-rectangle loop around the backrest perimeter:
  // 1. Right rail rising from lower corner to upper shoulder
  const sideSteps = 14;
  for (let i = 0; i <= sideSteps; i++) {
    const t = THREE.MathUtils.lerp(0.06, 0.90, i / sideSteps);
    const st = sampleBackProfile(t);
    pts.push(new THREE.Vector3(st.halfW, st.y, st.z - st.dish));
  }
  // 2. Smoothly arched upper shoulder & crown bar (right -> center -> left)
  const archSteps = 14;
  for (let i = 1; i < archSteps; i++) {
    const u = Math.cos((i / archSteps) * Math.PI); // +1 -> -1
    const crownLift = Math.sin((i / archSteps) * Math.PI);
    const t = 0.90 + 0.10 * crownLift;
    const st = sampleBackProfile(t);
    const x = u * st.halfW;
    const z = st.z - st.dish * (u * u);
    pts.push(new THREE.Vector3(x, st.y, z));
  }
  // 3. Left rail descending from upper shoulder to lower corner
  for (let i = 0; i <= sideSteps; i++) {
    const t = THREE.MathUtils.lerp(0.90, 0.06, i / sideSteps);
    const st = sampleBackProfile(t);
    pts.push(new THREE.Vector3(-st.halfW, st.y, st.z - st.dish));
  }
  // 4. Lower arched lumbar bottom rail (left -> center -> right)
  for (let i = 1; i < archSteps; i++) {
    const u = -Math.cos((i / archSteps) * Math.PI); // -1 -> +1
    const botDip = Math.sin((i / archSteps) * Math.PI);
    const t = 0.06 - 0.06 * botDip;
    const st = sampleBackProfile(Math.max(0, t));
    const x = u * st.halfW;
    const z = st.z - st.dish * (u * u);
    pts.push(new THREE.Vector3(x, st.y, z));
  }

  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.35);
  return new THREE.TubeGeometry(curve, 84, 0.0155, 14, true);
}

/**
 * Builds the doubly-curved tensioned pellicle mesh surface stretched taut inside the backrest frame.
 */
function createBackrestMeshGeometry(): THREE.BufferGeometry {
  const segU = 22;
  const segV = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= segV; r++) {
    const v = r / segV; // 0 (bottom) .. 1 (top)
    // Round the top and bottom boundary slightly to hug inside the tubular perimeter frame cleanly
    for (let c = 0; c <= segU; c++) {
      const uNorm = (c / segU) * 2 - 1; // -1 .. +1
      const archFactor = Math.sqrt(Math.max(0.02, 1 - uNorm * uNorm * 0.94));
      const tMin = 0.06 - 0.056 * archFactor;
      const tMax = 0.90 + 0.095 * archFactor;
      const t = THREE.MathUtils.lerp(tMin, tMax, v);
      const st = sampleBackProfile(t);

      // Slight inset (-0.002) so mesh tucks cleanly inside the tubular frame groove with zero poke-through
      const x = uNorm * (st.halfW - 0.001);
      // Smooth concave cradle wrapping toward the sitter's back
      const z = st.z - st.dish * (uNorm * uNorm);
      positions.push(x, st.y, z);
      uvs.push(c / segU, v);
    }
  }

  const cols = segU + 1;
  for (let r = 0; r < segV; r++) {
    for (let c = 0; c < segU; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one arched, tapered, top-ridged die-cast leg of the 5-star swivel base.
 */
function createStarLegGeometry(): THREE.BufferGeometry {
  // Loft along radius r from hub (0.030) to caster boss (BASE_LEG_RADIUS)
  // [r, bottomY, topY, halfWidth, ridgeLift]
  const stations: [number, number, number, number, number][] = [
    [0.028, 0.088, 0.130, 0.022, 0.004],
    [0.085, 0.092, 0.123, 0.020, 0.0045],
    [0.165, 0.084, 0.109, 0.017, 0.004],
    [0.235, 0.073, 0.094, 0.0145, 0.003],
    [BASE_LEG_RADIUS, 0.068, 0.087, 0.0135, 0.002],
  ];

  const ringPts = 6;
  const positions: number[] = [];
  const indices: number[] = [];

  for (const [r, botY, topY, hw, ridge] of stations) {
    const midY = (botY + topY) * 0.5;
    // Cross-section in XY plane extruded along +Z (radial arm direction)
    const ring: [number, number][] = [
      [0, topY + ridge],
      [-hw * 0.85, topY],
      [-hw, midY],
      [0, botY],
      [hw, midY],
      [hw * 0.85, topY],
    ];
    for (const [x, y] of ring) positions.push(x, y, r);
  }

  for (let s = 0; s < stations.length - 1; s++) {
    const a0 = s * ringPts;
    const b0 = (s + 1) * ringPts;
    for (let k = 0; k < ringPts; k++) {
      const kNext = (k + 1) % ringPts;
      indices.push(a0 + k, a0 + kNext, b0 + k);
      indices.push(a0 + kNext, b0 + kNext, b0 + k);
    }
  }
  const last = (stations.length - 1) * ringPts;
  for (let k = 1; k < ringPts - 1; k++) {
    indices.push(0, k + 1, k);
    indices.push(last, last + k, last + k + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the winged, slightly contoured height-adjustable lumbar support pad.
 */
function createLumbarPadGeometry(): THREE.BufferGeometry {
  const segU = 18;
  const segV = 8;
  const positions: number[] = [];
  const indices: number[] = [];

  // Build front & back layers for a sleek ~1.4cm thick winged lumbar cushion
  const rows = segV + 1;
  const cols = segU + 1;
  for (const layer of [0, 1]) {
    for (let r = 0; r <= segV; r++) {
      const v = r / segV; // 0..1
      const vCentered = v * 2 - 1;
      for (let c = 0; c <= segU; c++) {
        const u = (c / segU) * 2 - 1; // -1..+1
        // Winged silhouette: wider at outer wings (|u| ~ 0.7), subtly waisted at center
        const wingHeight = 0.044 + 0.011 * Math.sin(Math.min(1, Math.abs(u) * 1.15) * Math.PI);
        const y = 0.672 + vCentered * wingHeight * Math.sqrt(Math.max(0.18, 1 - u * u * 0.62));
        const x = u * 0.168;
        const st = sampleBackProfile((y - 0.525) / (1.045 - 0.525));
        const baseZ = st.z - st.dish * (u * u) + 0.008;
        const bulge = Math.sqrt(Math.max(0, 1 - vCentered * vCentered * 0.85)) * Math.sqrt(Math.max(0.1, 1 - u * u * 0.7));
        const z = layer === 0 ? baseZ : baseZ + 0.016 * bulge + 0.004;
        positions.push(x, y, z);
      }
    }
  }

  const backOff = rows * cols;
  for (let r = 0; r < segV; r++) {
    for (let c = 0; c < segU; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      // Front face (-Z)
      indices.push(a, d, b, b, d, e);
      // Back face (+Z)
      const ba = backOff + a;
      const bb = backOff + b;
      const bd = backOff + d;
      const be = backOff + e;
      indices.push(ba, bb, bd, bb, be, bd);
    }
  }
  // Stitch perimeter walls
  for (let c = 0; c < segU; c++) {
    const t0 = c, t1 = c + 1;
    indices.push(t0, t1, backOff + t0, t1, backOff + t1, backOff + t0);
    const b0 = segV * cols + c, b1 = b0 + 1;
    indices.push(b0, backOff + b0, b1, b1, backOff + b0, backOff + b1);
  }
  for (let r = 0; r < segV; r++) {
    const l0 = r * cols, l1 = (r + 1) * cols;
    indices.push(l0, backOff + l0, l1, l1, backOff + l0, backOff + l1);
    const r0 = r * cols + segU, r1 = (r + 1) * cols + segU;
    indices.push(r0, r1, backOff + r0, r1, backOff + r1, backOff + r0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface OfficeChair3dHandle {
  group: THREE.Group;
  dispose: () => void;
}

export function createOfficeChair3d(): OfficeChair3dHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { geometries.push(g); return g; };
  const trackMat = <T extends THREE.Material>(m: T): T => { materials.push(m); return m; };
  const trackTex = <T extends THREE.Texture>(t: T): T => { textures.push(t); return t; };

  const castRec = (m: THREE.Mesh, cast = true, receive = true) => {
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  };

  // --- TEXTURES & ENVIRONMENT ---
  const envMap = trackTex(createChairEnvMap());
  const seatTex = createSeatFabricTextures();
  trackTex(seatTex.map);
  trackTex(seatTex.bumpMap);
  trackTex(seatTex.roughnessMap);

  const backMeshTex = createBackMeshTextures();
  trackTex(backMeshTex.map);
  trackTex(backMeshTex.bumpMap);
  trackTex(backMeshTex.alphaMap);

  // --- MATERIALS (Authentic layered office-black finishes with crisp light response) ---
  // Glass-filled matte-satin black nylon structural frame (backrest hoop, spine, star base, caster hoods)
  const mFramePolymer = trackMat(new THREE.MeshStandardMaterial({
    color: '#1b1d22',
    roughness: 0.44,
    metalness: 0.14,
    envMap,
    envMapIntensity: 0.85,
  }));

  // Dark anodized aluminum / satin gunmetal structural accents (Y-yoke spine accent, arm brackets, bolts)
  const mGunmetal = trackMat(new THREE.MeshStandardMaterial({
    color: '#2c3038',
    roughness: 0.32,
    metalness: 0.72,
    envMap,
    envMapIntensity: 1.05,
  }));

  // Polished steel/chrome pneumatic gas-lift piston & lever rods
  const mChrome = trackMat(new THREE.MeshStandardMaterial({
    color: '#c9cfd8',
    roughness: 0.16,
    metalness: 0.94,
    envMap,
    envMapIntensity: 1.3,
  }));

  // Soft-touch matte polyurethane arm pads & lumbar cushion
  const mSoftPad = trackMat(new THREE.MeshStandardMaterial({
    color: '#202329',
    roughness: 0.62,
    metalness: 0.06,
    envMap,
    envMapIntensity: 0.62,
  }));

  // Matte charcoal rubber caster wheel treads
  const mRubber = trackMat(new THREE.MeshStandardMaterial({
    color: '#17191d',
    roughness: 0.84,
    metalness: 0.04,
  }));

  // Breathable technical black woven seat fabric
  const mSeatFabric = trackMat(new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: seatTex.map,
    bumpMap: seatTex.bumpMap,
    bumpScale: 0.0014,
    roughnessMap: seatTex.roughnessMap,
    roughness: 0.92,
    metalness: 0.04,
    envMap,
    envMapIntensity: 0.42,
  }));

  // Tensioned breathable semi-translucent open-weave black pellicle mesh backrest
  const mBackMesh = trackMat(new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: backMeshTex.map,
    bumpMap: backMeshTex.bumpMap,
    bumpScale: 0.0016,
    alphaMap: backMeshTex.alphaMap,
    transparent: true,
    opacity: 0.94,
    roughness: 0.72,
    metalness: 0.12,
    side: THREE.DoubleSide,
    envMap,
    envMapIntensity: 0.58,
  }));

  const group = new THREE.Group();
  group.name = 'BlackOfficeChair';

  // =========================================================================
  // 1. 5-STAR SWIVEL BASE + 5 HOODED TWIN-WHEEL ROLLING CASTERS (y = 0..0.138)
  // =========================================================================
  const hubProfile: [number, number][] = [
    [0.026, 0.076],
    [0.044, 0.082],
    [0.045, 0.104],
    [0.040, 0.128],
    [0.036, 0.138],
    [0.027, 0.138],
  ];
  const hubGeo = trackGeo(new THREE.LatheGeometry(hubProfile.map(([r, y]) => new THREE.Vector2(r, y)), 24));
  group.add(castRec(new THREE.Mesh(hubGeo, mFramePolymer)));

  const starLegGeo = trackGeo(createStarLegGeometry());
  const socketBossGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.016, 0.024, 14));
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(CASTER_WHEEL_R, CASTER_WHEEL_R, 0.011, 18));
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelHubGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.0125, 14));
  wheelHubGeo.rotateZ(Math.PI / 2);
  const axleGeo = trackGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.024, 8));
  axleGeo.rotateZ(Math.PI / 2);
  const hoodGeo = trackGeo(new RoundedBoxGeometry(0.036, 0.028, 0.048, 2, 0.010));
  const stemPinGeo = trackGeo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.022, 10));

  // Slightly varied natural caster swivel headings so wheels look genuinely rolled on oak floorboards
  const casterYaws = [0.35, -0.52, 0.18, -0.28, 0.64];
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5 + 0.32;
    const legAnchor = new THREE.Group();
    legAnchor.rotation.y = angle;
    legAnchor.add(castRec(new THREE.Mesh(starLegGeo, mFramePolymer)));

    const boss = castRec(new THREE.Mesh(socketBossGeo, mFramePolymer));
    boss.position.set(0, 0.077, BASE_LEG_RADIUS);
    legAnchor.add(boss);

    // Caster swivel assembly hanging beneath the socket boss
    const caster = new THREE.Group();
    caster.position.set(0, 0, BASE_LEG_RADIUS);
    caster.rotation.y = casterYaws[i];

    const pin = castRec(new THREE.Mesh(stemPinGeo, mChrome), false, true);
    pin.position.set(0, 0.060, 0);
    caster.add(pin);

    // Slight real caster trailing offset behind swivel pin
    const trailZ = 0.008;
    const hood = castRec(new THREE.Mesh(hoodGeo, mFramePolymer));
    hood.position.set(0, 0.041, trailZ);
    caster.add(hood);

    const axle = castRec(new THREE.Mesh(axleGeo, mGunmetal), false, true);
    axle.position.set(0, CASTER_WHEEL_R, trailZ);
    caster.add(axle);

    for (const side of [-1, 1]) {
      const wheel = castRec(new THREE.Mesh(wheelGeo, mRubber));
      wheel.position.set(side * 0.0115, CASTER_WHEEL_R, trailZ);
      caster.add(wheel);

      const hub = castRec(new THREE.Mesh(wheelHubGeo, mGunmetal), false, true);
      hub.position.set(side * 0.0115, CASTER_WHEEL_R, trailZ);
      caster.add(hub);
    }

    legAnchor.add(caster);
    group.add(legAnchor);
  }

  // =========================================================================
  // 2. GAS-LIFT CYLINDER, TELESCOPING DUST SHROUD & CHROME PISTON
  // =========================================================================
  const lowerCylinder = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.145, 20)), mFramePolymer));
  lowerCylinder.position.y = 0.145;
  group.add(lowerCylinder);

  // 3-tier telescoping black dust shroud
  const shroudTiers: [number, number, number][] = [
    [0.0325, 0.155, 0.046],
    [0.0285, 0.195, 0.046],
    [0.0245, 0.232, 0.042],
  ];
  for (const [r, y, h] of shroudTiers) {
    const tier = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r - 0.001, r, h, 20)), mFramePolymer));
    tier.position.y = y;
    group.add(tier);
  }

  // Exposed polished chrome pneumatic piston shaft
  const piston = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.135, 20)), mChrome));
  piston.position.y = 0.308;
  group.add(piston);

  // =========================================================================
  // 3. UNDER-SEAT SYNCHRO-TILT MECHANISM, TENSION KNOB & PADDLE LEVERS
  // =========================================================================
  const tiltHousing = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.172, 0.056, 0.215, 2, 0.012)), mFramePolymer));
  tiltHousing.position.set(0, 0.392, 0.010);
  group.add(tiltHousing);

  // Front tilt-tension adjustment cylinder knob
  const tensionKnob = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.019, 0.052, 18)), mSoftPad));
  tensionKnob.position.set(0, 0.352, -0.072);
  tensionKnob.rotation.x = 0.24;
  group.add(tensionKnob);

  // Right-side height-adjustment lever rod + flat paddle (-X side when facing -Z)
  const leverRodGeo = trackGeo(new THREE.CylinderGeometry(0.0042, 0.0042, 0.145, 8));
  leverRodGeo.rotateZ(Math.PI / 2);
  const paddleGeo = trackGeo(new RoundedBoxGeometry(0.056, 0.010, 0.027, 2, 0.004));

  const rightRod = castRec(new THREE.Mesh(leverRodGeo, mChrome), false, true);
  rightRod.position.set(-0.145, 0.388, -0.018);
  group.add(rightRod);
  const rightPaddle = castRec(new THREE.Mesh(paddleGeo, mFramePolymer));
  rightPaddle.position.set(-0.222, 0.388, -0.018);
  rightPaddle.rotation.y = 0.12;
  group.add(rightPaddle);

  // Left-side tilt-lock lever rod + compact paddle
  const leftRod = castRec(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.125, 8)).rotateZ(Math.PI / 2), mChrome), false, true);
  leftRod.position.set(0.135, 0.388, 0.036);
  group.add(leftRod);
  const leftPaddle = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.044, 0.010, 0.024, 2, 0.004)), mFramePolymer));
  leftPaddle.position.set(0.200, 0.388, 0.036);
  group.add(leftPaddle);

  // =========================================================================
  // 4. CONTOURED WATERFALL SEAT CUSHION & MOLDED ABS UNDER-PAN
  // =========================================================================
  // Sleek recessed ABS seat pan tucked cleanly underneath the sculpted foam cushion
  const seatPan = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.415, 0.024, 0.365, 3, 0.012)), mFramePolymer));
  seatPan.position.set(0, 0.420, 0.004);
  group.add(seatPan);

  const seatCushion = castRec(new THREE.Mesh(trackGeo(createWaterfallSeatGeometry()), mSeatFabric));
  group.add(seatCushion);

  // =========================================================================
  // 5. T-SHAPED HEIGHT-ADJUSTABLE SCULPTED ARMRESTS (top y = 0.653, clears 0.68m desk apron!)
  // =========================================================================
  const armPadGeo = trackGeo(new RoundedBoxGeometry(0.084, 0.024, 0.244, 3, 0.011));
  const armCollarGeo = trackGeo(new RoundedBoxGeometry(0.034, 0.082, 0.044, 2, 0.007));
  const armStemGeo = trackGeo(new RoundedBoxGeometry(0.024, 0.068, 0.032, 2, 0.005));
  const armTriggerGeo = trackGeo(new RoundedBoxGeometry(0.008, 0.024, 0.022, 1, 0.003));

  for (const side of [-1, 1]) {
    // Curved structural bracket sweeping outward from tilt box up to armrest vertical sleeve
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.082, 0.398, 0.015),
      new THREE.Vector3(side * 0.195, 0.400, 0.015),
      new THREE.Vector3(side * 0.262, 0.428, 0.012),
      new THREE.Vector3(side * 0.270, 0.525, 0.008),
    ]);
    const armTube = castRec(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(armCurve, 18, 0.0155, 10, false)), mGunmetal));
    group.add(armTube);

    // Tapered outer telescoping sleeve
    const sleeve = castRec(new THREE.Mesh(armCollarGeo, mFramePolymer));
    sleeve.position.set(side * 0.270, 0.548, 0.006);
    group.add(sleeve);

    // Inner brushed-gunmetal height-adjustable post
    const innerPost = castRec(new THREE.Mesh(armStemGeo, mGunmetal));
    innerPost.position.set(side * 0.270, 0.606, 0.004);
    group.add(innerPost);

    // Subtle height-release trigger button on outer side of armrest neck
    const trigger = castRec(new THREE.Mesh(armTriggerGeo, mGunmetal), false, true);
    trigger.position.set(side * 0.290, 0.622, 0.004);
    group.add(trigger);

    // Soft-touch contoured armrest pad
    const pad = castRec(new THREE.Mesh(armPadGeo, mSoftPad));
    pad.position.set(side * 0.268, 0.641, -0.018);
    group.add(pad);
  }

  // =========================================================================
  // 6. SWEEPING REAR J-SPINE, ARCHITECTURAL Y-YOKE, S-CURVE FRAME, MESH & LUMBAR PAD
  // =========================================================================
  // Central sweeping J-spine connecting under-seat tilt box cleanly into the capped Y-yoke hub
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.395, 0.055),
    new THREE.Vector3(0, 0.405, 0.205),
    new THREE.Vector3(0, 0.468, 0.258),
    new THREE.Vector3(0, 0.565, 0.268),
    new THREE.Vector3(0, 0.650, 0.262),
  ]);
  const spineGeo = trackGeo(new THREE.TubeGeometry(spineCurve, 22, 0.022, 12, false));
  // Flatten spine slightly front-to-back into an engineered structural beam
  spineGeo.scale(1.18, 1.0, 0.72);
  // Recenter Z offset after Z scale so it seats solidly into tilt box & Y-hub
  spineGeo.translate(0, 0, 0.068);
  group.add(castRec(new THREE.Mesh(spineGeo, mFramePolymer)));

  // Sculpted closed-cap Y-junction boss crowning the top of the J-spine (zero open tube ends!)
  const yokeHub = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.088, 0.084, 0.036, 3, 0.014)), mFramePolymer));
  yokeHub.position.set(0, 0.642, 0.256);
  yokeHub.rotation.x = -0.10;
  group.add(yokeHub);

  // Brushed-gunmetal architectural Y-yoke struts branching from spine hub out to backrest side rails
  const boltGeo = trackGeo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.007, 12));
  boltGeo.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    const yokeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.018, 0.635, 0.258),
      new THREE.Vector3(side * 0.095, 0.668, 0.254),
      new THREE.Vector3(side * 0.180, 0.712, 0.232),
      new THREE.Vector3(side * 0.228, 0.738, 0.198),
    ]);
    const yokeArm = castRec(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(yokeCurve, 16, 0.0145, 10, false)), mGunmetal));
    group.add(yokeArm);

    // Lower stabilizing cross-strut into bottom backrest frame rail
    const lowerStrutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.548, 0.258),
      new THREE.Vector3(side * 0.105, 0.545, 0.242),
      new THREE.Vector3(side * 0.208, 0.555, 0.198),
    ]);
    const lowerStrut = castRec(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(lowerStrutCurve, 12, 0.011, 8, false)), mFramePolymer));
    group.add(lowerStrut);

    // Recessed brushed-chrome mounting bolt countersunk cleanly on the sculpted Y-hub
    const bolt = castRec(new THREE.Mesh(boltGeo, mChrome), false, true);
    bolt.position.set(side * 0.024, 0.646, 0.273);
    group.add(bolt);

    // Height-adjustable lumbar side slider clip
    const slider = castRec(new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.022, 0.046, 0.018, 2, 0.004)), mGunmetal));
    slider.position.set(side * 0.168, 0.672, 0.234);
    group.add(slider);
  }

  // S-curve contoured outer perimeter backrest frame
  const backrestFrame = castRec(new THREE.Mesh(trackGeo(createBackrestFrameGeometry()), mFramePolymer));
  group.add(backrestFrame);

  // Tensioned breathable black open-weave pellicle mesh backrest
  const backrestMesh = castRec(new THREE.Mesh(trackGeo(createBackrestMeshGeometry()), mBackMesh), true, true);
  group.add(backrestMesh);

  // Winged height-adjustable lumbar support cushion nestled behind the lumbar curve
  const lumbarPad = castRec(new THREE.Mesh(trackGeo(createLumbarPadGeometry()), mSoftPad));
  group.add(lumbarPad);

  // Subtle top shoulder grab-bar / brushed-gunmetal coat-hanger crest accent on rear top arch
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.115, 1.022, 0.282),
    new THREE.Vector3(0, 1.044, 0.294),
    new THREE.Vector3(0.115, 1.022, 0.282),
  ]);
  const crestBar = castRec(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(crestCurve, 14, 0.0075, 8, false)), mGunmetal), false, true);
  group.add(crestBar);

  // Batch static chair sub-parts by shared material to keep WebGL draw calls minimal (~7 draw calls!)
  mergeStaticGroup3d(group, { onGeometry: trackGeo });

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return { group, dispose };
}
