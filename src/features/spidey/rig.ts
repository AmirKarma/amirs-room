import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const down = v(0, -1, 0);
const slices = 32;
type Ring = [y: number, xRadius: number, zRadius: number, zOffset?: number];
type Part = 'mask' | 'body' | 'arm' | 'leg' | 'red' | 'sole' | 'shooter';

/**
 * Lightweight room reflection dome so Spider-Man's glossy white lenses,
 * matte-black shutter rims, metallic web-shooters, and semi-satin tactical
 * webbing catch realistic highlights in daylight and midnight.
 */
function createSpideyEnvMap(): T.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#443d36');
  bg.addColorStop(0.38, '#262326');
  bg.addColorStop(0.60, '#503d2c');
  bg.addColorStop(1.0, '#2e2219');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const win = ctx.createRadialGradient(w * 0.65, h * 0.25, 2, w * 0.65, h * 0.25, 26);
  win.addColorStop(0, 'rgba(246, 250, 255, 0.96)');
  win.addColorStop(0.45, 'rgba(210, 224, 242, 0.44)');
  win.addColorStop(1, 'rgba(180, 200, 220, 0)');
  ctx.fillStyle = win;
  ctx.fillRect(0, 0, w, h);

  const lamp = ctx.createRadialGradient(w * 0.25, h * 0.24, 2, w * 0.25, h * 0.24, 22);
  lamp.addColorStop(0, 'rgba(255, 242, 214, 0.92)');
  lamp.addColorStop(0.5, 'rgba(232, 188, 128, 0.35)');
  lamp.addColorStop(1, 'rgba(200, 150, 90, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, w, h);

  const tex = new T.CanvasTexture(canvas);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/**
 * 512x512 procedural PBR tactical suit textures (map + bumpMap + roughnessMap):
 *  - Fine honeycomb/hex tactical micro-weave fabric
 *  - Deep crimson red & royal navy-blue panels with dark athletic seam piping
 *  - Radial nose-centered webbing on the mask, embossed curved webbing on red panels
 *  - Crisp iconic black chest spider & bold red back spider emblems
 */
function createSuitTextures(kind: 'mask' | 'body' | 'arm' | 'leg' | 'red') {
  const S = 512;
  const col = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const bmp = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const rgh = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const c = col.getContext('2d', { willReadFrequently: true })!;
  const b = bmp.getContext('2d', { willReadFrequently: true })!;
  const r = rgh.getContext('2d', { willReadFrequently: true })!;

  const crimson = '#c4212a';
  const blue = '#1b3563';

  // 1. Base crimson red & tactical neutral bump/roughness
  c.fillStyle = crimson;
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);
  // Semi-satin technical fabric roughness (~0.62 -> rgb ~158)
  r.fillStyle = '#a0a0a0';
  r.fillRect(0, 0, S, S);

  // 2. Royal blue anatomical panels + dark tactical seam piping
  const drawBluePanel = (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    if (kind === 'body') {
      // Classic Spider-Man tapered blue side panels leaving red chest, shoulders & V-peak belt
      // Note: u = 0.5 (x = 256) is front chest, u = 0/1 (x = 0/512) is center back
      ctx.moveTo(46, 0);
      ctx.lineTo(118, 152);
      ctx.quadraticCurveTo(206, 286, 170, 512);
      ctx.lineTo(342, 512);
      ctx.quadraticCurveTo(306, 286, 394, 152);
      ctx.lineTo(466, 0);
      ctx.lineTo(512, 0);
      ctx.lineTo(512, 512);
      ctx.lineTo(0, 512);
      ctx.lineTo(0, 0);
    } else if (kind === 'arm') {
      // Red deltoid shoulder cap (top 0..84), blue biceps/elbows (84..255), red webbed forearm/gloves (255..512)
      // Plus iconic red outer-arm stripe connecting shoulder to gauntlet!
      ctx.moveTo(0, 82);
      ctx.quadraticCurveTo(256, 114, 512, 82);
      ctx.lineTo(512, 268);
      ctx.quadraticCurveTo(384, 296, 256, 246);
      ctx.quadraticCurveTo(128, 296, 0, 268);
    } else if (kind === 'leg') {
      // Royal blue thighs/knees down to classic V-peaked red webbed boots
      ctx.moveTo(0, 0);
      ctx.lineTo(512, 0);
      ctx.lineTo(512, 316);
      ctx.quadraticCurveTo(384, 344, 256, 292);
      ctx.quadraticCurveTo(128, 344, 0, 316);
    }
    ctx.closePath();
  };

  if (kind === 'body' || kind === 'arm' || kind === 'leg') {
    c.fillStyle = blue;
    drawBluePanel(c);
    c.fill();

    // Slightly more matte textured royal blue (~0.70 roughness)
    r.fillStyle = '#b4b4b4';
    drawBluePanel(r);
    r.fill();
  }

  // Snapshot base color before drawing webbing so we can mask webbing cleanly onto red panels only
  const basePixels = c.getImageData(0, 0, S, S);

  // 3. Draw crisp embossed spider-webbing on red panels
  const strokeWeb = (draw: (ctx: CanvasRenderingContext2D) => void, lw: number) => {
    c.save();
    c.strokeStyle = 'rgba(24, 18, 24, 0.86)';
    c.lineWidth = lw;
    c.lineCap = 'round';
    draw(c);
    c.stroke();
    c.restore();

    // Raised webbing in bumpMap (brighter than 128) & slightly glossier in roughnessMap
    b.save();
    b.strokeStyle = '#d8d8d8';
    b.lineWidth = lw + 0.8;
    b.lineCap = 'round';
    draw(b);
    b.stroke();
    b.restore();

    r.save();
    r.strokeStyle = '#626262';
    r.lineWidth = lw + 0.6;
    r.lineCap = 'round';
    draw(r);
    r.stroke();
    r.restore();
  };

  if (kind === 'mask') {
    // Authentic radial webbing centered right at the nose bridge between the lenses (x = 256, y = 266)!
    const cx = S * 0.5;
    const cy = S * 0.52;
    const spokes = 16;
    for (let i = 0; i < spokes; i++) {
      const ang = (i / spokes) * Math.PI * 2;
      strokeWeb((ctx) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * 420, cy + Math.sin(ang) * 420);
      }, 2.3);
    }
    // Concentric scalloped web rings radiating from nose bridge
    for (let ring = 1; ring <= 9; ring++) {
      const rad = ring * 34;
      strokeWeb((ctx) => {
        ctx.beginPath();
        for (let i = 0; i < spokes; i++) {
          const a0 = (i / spokes) * Math.PI * 2;
          const a1 = ((i + 1) / spokes) * Math.PI * 2;
          const aMid = (a0 + a1) * 0.5;
          const x0 = cx + Math.cos(a0) * rad;
          const y0 = cy + Math.sin(a0) * rad;
          const x1 = cx + Math.cos(a1) * rad;
          const y1 = cy + Math.sin(a1) * rad;
          // Scallop inward slightly toward nose center like a real spider web!
          const xm = cx + Math.cos(aMid) * (rad * 0.88);
          const ym = cy + Math.sin(aMid) * (rad * 0.88);
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(xm, ym, x1, y1);
        }
      }, 2.0);
    }
  } else {
    // Curved athletic grid webbing for chest, gloves, boots & red panels
    const cols = kind === 'red' ? 10 : 12;
    const colW = S / cols;
    for (let colIdx = 0; colIdx < cols; colIdx++) {
      const x = colIdx * colW;
      strokeWeb((ctx) => {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 14, S * 0.25, x - 10, S * 0.65, x, S);
      }, 2.1);
    }
    for (let y = -10; y < S + 20; y += 40) {
      strokeWeb((ctx) => {
        ctx.beginPath();
        for (let colIdx = 0; colIdx < cols; colIdx++) {
          const x = colIdx * colW;
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + colW * 0.5, y + 18, x + colW, y);
        }
      }, 1.9);
    }
  }

  // 4. Mask webbing strictly onto red panels + bake fine tactical honeycomb micro-weave grain!
  const colImg = c.getImageData(0, 0, S, S);
  const bmpImg = b.getImageData(0, 0, S, S);
  const rghImg = r.getImageData(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const idx = (y * S + x) * 4;
      const isBlue = basePixels.data[idx] < basePixels.data[idx + 2];

      // Subtle tactical hex/honeycomb knit pattern
      const hx = (x + (Math.floor(y / 4) % 2) * 2) % 4;
      const hy = y % 4;
      const hexRim = hx === 0 || hy === 0 ? 5 : -4;
      const microNoise = (((idx * 13) ^ (idx >>> 5)) % 7) - 3;

      if (isBlue) {
        // Blue panel: clean tactical honeycomb fabric without web lines
        for (let ch = 0; ch < 3; ch++) {
          colImg.data[idx + ch] = Math.max(0, Math.min(255, basePixels.data[idx + ch] + hexRim + microNoise));
        }
        const bVal = 128 + hexRim * 4;
        bmpImg.data[idx] = bmpImg.data[idx + 1] = bmpImg.data[idx + 2] = bVal;
        rghImg.data[idx] = rghImg.data[idx + 1] = rghImg.data[idx + 2] = 178 - hexRim * 2;
      } else {
        for (let ch = 0; ch < 3; ch++) {
          colImg.data[idx + ch] = Math.max(0, Math.min(255, colImg.data[idx + ch] + hexRim + microNoise));
        }
        bmpImg.data[idx] = bmpImg.data[idx + 1] = bmpImg.data[idx + 2] = Math.max(
          0,
          Math.min(255, bmpImg.data[idx] + hexRim * 3),
        );
      }
    }
  }
  c.putImageData(colImg, 0, 0);
  b.putImageData(bmpImg, 0, 0);
  r.putImageData(rghImg, 0, 0);

  // 5. Add crisp dark tactical piping seams along red/blue boundaries
  if (kind === 'body' || kind === 'arm' || kind === 'leg') {
    for (const [ctx, style, lw] of [
      [c, '#151822', 4.0],
      [b, '#484848', 5.0],
      [r, '#666666', 4.0],
    ] as const) {
      ctx.save();
      ctx.strokeStyle = style;
      ctx.lineWidth = lw;
      drawBluePanel(ctx);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6. Iconic Spider Emblems on torso (sharp black chest spider + bold classic red back spider)
  if (kind === 'body') {
    const drawSpiderEmblem = (cx: number, cy: number, color: string, scaleEmblem: number, isBack: boolean) => {
      for (const [ctx, style, extraW] of [
        [c, color, 0],
        [b, '#e8e8e8', 1.2],
        [r, '#545454', 0.8],
      ] as const) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scaleEmblem, scaleEmblem);
        ctx.fillStyle = style;
        ctx.strokeStyle = style;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Cephalothorax + pointed abdomen
        ctx.beginPath();
        ctx.ellipse(0, -14, 7.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        if (isBack) {
          ctx.ellipse(0, 12, 16, 20, 0, 0, Math.PI * 2);
        } else {
          ctx.moveTo(0, -6);
          ctx.bezierCurveTo(10, 0, 10, 18, 0, 28);
          ctx.bezierCurveTo(-10, 18, -10, 0, 0, -6);
        }
        ctx.fill();

        // 8 sharp athletic spider legs
        ctx.lineWidth = (isBack ? 6.2 : 4.8) + extraW;
        const legSpecs: [number, number, number, number, number, number][] = isBack
          ? [
              [8, -12, 26, -34, 34, -52],
              [10, -4, 34, -14, 46, -24],
              [12, 6, 36, 16, 44, 34],
              [10, 16, 28, 36, 32, 56],
            ]
          : [
              [5, -14, 22, -32, 26, -54],
              [6, -8, 28, -18, 36, -38],
              [6, 0, 28, 12, 34, 34],
              [5, 8, 22, 28, 24, 48],
            ];
        for (const sign of [-1, 1]) {
          for (const [x0, y0, x1, y1, x2, y2] of legSpecs) {
            ctx.beginPath();
            ctx.moveTo(sign * x0, y0);
            ctx.lineTo(sign * x1, y1);
            ctx.lineTo(sign * x2, y2);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    };

    // Front chest spider (crisp obsidian black)
    drawSpiderEmblem(S * 0.5, S * 0.39, '#121318', 0.92, false);
    // Back spider (classic bold crimson red with dark outline, split across seam x = 0 / S)
    drawSpiderEmblem(0, S * 0.38, '#d4272f', 0.96, true);
    drawSpiderEmblem(S, S * 0.38, '#d4272f', 0.96, true);
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new T.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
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
 * Glossy white Spider-Man eye lens texture with subtle inner peripheral depth & micro-hex texture.
 */
function createLensTexture(): T.CanvasTexture {
  const s = 128;
  const c = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(s * 0.48, s * 0.44, 6, s * 0.5, s * 0.5, s * 0.55);
  grad.addColorStop(0.0, '#ffffff');
  grad.addColorStop(0.65, '#f2f5fa');
  grad.addColorStop(1.0, '#ccd4e2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Ultra-subtle mechanical shutter micro-mesh dots inside the lens
  ctx.fillStyle = 'rgba(130, 145, 168, 0.14)';
  for (let y = 2; y < s; y += 6) {
    for (let x = (y % 12 === 2 ? 2 : 5); x < s; x += 6) {
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/** Soft contact shadow resting directly on the oak shelf beneath Spider-Man's boots & planted hand. */
function createShelfShadowTexture(): T.CanvasTexture {
  const s = 128;
  const c = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s * 0.5, s * 0.5, 8, s * 0.5, s * 0.5, s * 0.48);
  g.addColorStop(0, 'rgba(26, 16, 9, 0.52)');
  g.addColorStop(0.55, 'rgba(26, 16, 9, 0.24)');
  g.addColorStop(1, 'rgba(26, 16, 9, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function loft(rings: Ring[], x: number, y: number, z: number) {
  const positions: number[] = [], uv: number[] = [], index: number[] = [];
  rings.forEach(([height, rx, rz, dz = 0], ri) => {
    const vertical = (height - rings.at(-1)![0]) / Math.max(1e-6, rings[0][0] - rings.at(-1)![0]);
    for (let j = 0; j <= slices; j++) {
      const angle = (j / slices) * Math.PI * 2 - Math.PI;
      positions.push(x + Math.sin(angle) * rx, y + height, z + Math.cos(angle) * rz + dz);
      uv.push(j / slices, vertical);
      if (ri && j) {
        const d = ri * (slices + 1) + j, b = d - slices - 1;
        index.push(b - 1, d - 1, b, d - 1, d, b);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Weld normals along the UV seam so muscles shade smoothly all the way around.
  const normals = geo.attributes.normal;
  const n = v();
  for (let i = 0; i < rings.length; i++) {
    const first = i * (slices + 1), last = first + slices;
    n.fromBufferAttribute(normals, first).add(v().fromBufferAttribute(normals, last)).normalize();
    normals.setXYZ(first, n.x, n.y, n.z);
    normals.setXYZ(last, n.x, n.y, n.z);
  }
  return geo;
}

/**
 * Builds one curved Spider-Man eye lens + thick black frame + animated upper/lower shutter eyelids
 * mounted in skull-local coordinates so lenses can squint, widen, and wink live!
 */
function createExpressiveEye(
  sign: -1 | 1,
  skullOriginY: number,
  mLens: T.Material,
  mRim: T.Material,
) {
  const eyeGroup = new T.Group();
  eyeGroup.position.set(0, 0, 0);

  // Iconic angular sweeping Spider-Man lens contour in head-space (x >= 0, y around 0.725)
  const center: [number, number] = [0.050, 0.724];
  const rimPts: [number, number][] = [
    [0.011, 0.708], // inner nose corner
    [0.022, 0.688], // lower-inner cheek curve
    [0.049, 0.678], // lower nadir
    [0.077, 0.692], // lower-outer sweep
    [0.098, 0.726], // outer cheek peak
    [0.106, 0.774], // iconic sharp upper-outer temple wing!
    [0.076, 0.752], // upper outer brow arch
    [0.043, 0.731], // upper inner brow line
  ];

  // Project onto skull front surface (local to `skull` bone whose origin is at y = skullOriginY)
  const mapOnMask = (x: number, y: number, lift: number): [number, number, number] => {
    const z = 0.104 * Math.sqrt(Math.max(0.05, 1 - (x / 0.114) ** 2 - ((y - 0.724) / 0.138) ** 2)) + lift;
    return [x * sign, y - skullOriginY, z];
  };

  const buildFan = (pts: [number, number][], scaleXY: number, lift: number) => {
    const scaled = pts.map(([x, y]): [number, number] => [
      center[0] + (x - center[0]) * scaleXY,
      center[1] + (y - center[1]) * scaleXY,
    ]);
    const pos = [...mapOnMask(center[0], center[1], lift), ...scaled.flatMap(([x, y]) => mapOnMask(x, y, lift))];
    const uvs = [0.5, 0.5, ...scaled.map(([x, y]) => [
      0.5 + (x - center[0]) / 0.10,
      0.5 + (y - center[1]) / 0.10,
    ]).flat()];
    const idx = scaled.flatMap((_, i) =>
      sign > 0 ? [0, i + 1, ((i + 1) % scaled.length) + 1] : [0, ((i + 1) % scaled.length) + 1, i + 1],
    );
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  // Outer thick matte-black shutter frame + glossy pearlescent white inner lens
  const rimGeo = buildFan(rimPts, 1.04, 0.0045);
  const lensGeo = buildFan(rimPts, 0.76, 0.0072);
  const rimMesh = new T.Mesh(rimGeo, mRim);
  const lensMesh = new T.Mesh(lensGeo, mLens);
  eyeGroup.add(rimMesh, lensMesh);

  // Upper & lower curved mechanical shutter lids that close smoothly over the white lens on squint/wink!
  const buildShutter = (isUpper: boolean) => {
    // 4-point curved lid strip matching the outer rim width
    const yOuter = isUpper ? 0.774 : 0.678;
    const yInner = isUpper ? 0.728 : 0.716;
    const strip: [number, number][] = [
      [0.011, isUpper ? 0.735 : 0.692],
      [0.048, yOuter],
      [0.106, isUpper ? 0.778 : 0.715],
      [0.098, yInner],
      [0.050, yInner],
      [0.014, yInner],
    ];
    const g = buildFan(strip, 1.0, 0.0096);
    const pivotY = (isUpper ? 0.768 : 0.684) - skullOriginY;
    const pivot = new T.Group();
    pivot.position.set(center[0] * sign, pivotY, 0.096);
    // Translate geometry into pivot local coords so scale.y closes cleanly from top/bottom rim!
    g.translate(-center[0] * sign, -pivotY, -0.096);
    const mesh = new T.Mesh(g, mRim);
    pivot.add(mesh);
    pivot.scale.y = 0.001;
    pivot.visible = false;
    eyeGroup.add(pivot);
    return { pivot, geo: g };
  };

  const upper = buildShutter(true);
  const lower = buildShutter(false);

  // Set openness in [0..1.25]: 1 = normal heroic, 0.35 = suspicious squint, 0 = closed wink, 1.22 = shocked wide!
  function setOpen(openness: number) {
    const o = T.MathUtils.clamp(openness, 0, 1.28);
    // Subtle vertical eye-scale pop when startled wide open (> 1.0)
    const wideBoost = o > 1 ? 1 + (o - 1) * 0.55 : 1;
    const cy = center[1] - skullOriginY;
    eyeGroup.position.y = cy * (1 - wideBoost);
    eyeGroup.scale.set(1 + Math.max(0, o - 1) * 0.12, wideBoost, 1);

    const closeAmt = T.MathUtils.clamp(1 - o, 0, 1);
    if (closeAmt < 0.02) {
      upper.pivot.visible = false;
      lower.pivot.visible = false;
    } else {
      upper.pivot.visible = true;
      lower.pivot.visible = true;
      upper.pivot.scale.y = closeAmt * 1.06;
      lower.pivot.scale.y = closeAmt * 0.88;
    }
  }

  return {
    group: eyeGroup,
    setOpen,
    dispose() {
      rimGeo.dispose();
      lensGeo.dispose();
      upper.geo.dispose();
      lower.geo.dispose();
    },
  };
}

export type AcrobatPose = {
  head: T.Vector3;
  lean: number;
  twist: number;
  hands: [T.Vector3, T.Vector3];
  feet: [T.Vector3, T.Vector3];
  elbows: [T.Vector3, T.Vector3];
  knees: [T.Vector3, T.Vector3];
  gesture?: number;
  /** Optional expressive eye openness: [leftEye, rightEye], 1 = normal, 0.35 = squint, 0 = wink, 1.22 = shocked wide */
  eyes?: [number, number];
};

export const scale = 0.29;
const thighs = [0.356, 0.360] as const;
const arms = [0.291, 0.277] as const;

export function makeSpideyRig() {
  const root = new T.Group(), stage = new T.Group();
  root.name = 'Shelf collectible';
  root.add(stage);
  stage.scale.setScalar(scale);

  const envMap = createSpideyEnvMap();
  const lensTex = createLensTexture();
  const shadowTex = createShelfShadowTexture();

  const bones: T.Bone[] = [];
  const bone = (name: string, parent: T.Object3D, x: number, y: number, z: number) => {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    bones.push(b);
    return b;
  };

  const hips = bone('Pelvis', stage, 0, 0, 0);
  const spine = bone('Spine', hips, 0, 0.13, 0);
  const chest = bone('Chest', spine, 0, 0.19, 0);
  const neck = bone('Neck', chest, 0, 0.206, 0);
  const skull = bone('Head', neck, 0, 0.061, 0);
  const skullOriginY = 0.13 + 0.19 + 0.206 + 0.061; // 0.587

  const parts = new Map<Part, T.BufferGeometry[]>();
  function skin(g: T.BufferGeometry, primary: T.Bone, kind: Part, weights?: (y: number) => [T.Bone, number]) {
    const ids: number[] = [], ws: number[] = [];
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [secondary, weight] = weights?.(p.getY(i)) ?? [primary, 0];
      ids.push(bones.indexOf(primary), bones.indexOf(secondary), 0, 0);
      ws.push(1 - weight, weight, 0, 0);
    }
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(ws, 4));
    const bucket = parts.get(kind) ?? [];
    bucket.push(g);
    parts.set(kind, bucket);
  }

  const smooth = T.MathUtils.smoothstep;

  // 1. Sculpted Athletic V-Tapered Superhero Torso (smooth traps, pecs, abs, tapered waist, pelvis)
  skin(
    loft([
      [0.576, 0.048, 0.046],           // upper neck junction
      [0.538, 0.092, 0.068],           // sculpted trapezius slope
      [0.496, 0.168, 0.086, 0.004],    // collarbones / upper shoulders
      [0.442, 0.214, 0.102, 0.012],    // broad chest / deltoid bridge
      [0.378, 0.196, 0.108, 0.015],    // defined pectoral ridge
      [0.308, 0.162, 0.094, 0.008],    // lower ribcage taper
      [0.228, 0.140, 0.082, 0.002],    // upper abs / athletic waist
      [0.146, 0.134, 0.078, 0.000],    // slim waist
      [0.068, 0.160, 0.090, -0.006],   // iliac crest / belt line
      [-0.028, 0.172, 0.096, -0.010],  // athletic hips / glutes
      [-0.095, 0.088, 0.064, -0.004],  // lower pelvis
      [-0.118, 0.001, 0.001],          // closed base
    ], 0, 0, 0),
    spine,
    'body',
    (y) => (y > 0.20 ? [chest, smooth(y, 0.20, 0.40)] : [hips, 1 - smooth(y, 0.04, 0.18)]),
  );

  // 2. Anatomical Neck (seamless transition from traps to jaw/cranium)
  skin(
    loft([
      [0.642, 0.042, 0.044, 0.004],
      [0.614, 0.056, 0.055, 0.003],
      [0.576, 0.058, 0.055, 0.000],
      [0.532, 0.066, 0.056, -0.002],
      [0.498, 0.074, 0.060, -0.004],
    ], 0, 0, 0),
    neck,
    'red',
    (y) => [chest, 1 - smooth(y, 0.505, 0.565)],
  );

  // 3. Sculpted Heroic Spider-Man Head & Jawline (crisp radial-webbed mask!)
  skin(
    loft([
      [0.864, 0.001, 0.001, -0.004],
      [0.848, 0.058, 0.064, -0.004],
      [0.816, 0.092, 0.096, -0.003],
      [0.772, 0.106, 0.104, 0.000],   // brow ridge / upper cranium
      [0.722, 0.104, 0.105, 0.003],   // eye/cheekbone plane
      [0.676, 0.092, 0.097, 0.008],   // tapered mid-jaw
      [0.634, 0.070, 0.084, 0.016],   // heroic jaw angle
      [0.602, 0.042, 0.062, 0.022],   // defined chin
      [0.584, 0.012, 0.026, 0.014],   // under-chin closure
    ], 0, 0, 0),
    skull,
    'mask',
  );

  // 4. Expressive Animated Mechanical Eye Lenses (glossy white + matte-black shutter eyelids!)
  const mLens = new T.MeshStandardMaterial({
    map: lensTex,
    color: '#ffffff',
    roughness: 0.14,
    metalness: 0.08,
    envMap,
    envMapIntensity: 1.25,
    side: T.DoubleSide,
  });
  const mLensRim = new T.MeshStandardMaterial({
    color: '#12141a',
    roughness: 0.34,
    metalness: 0.22,
    envMap,
    envMapIntensity: 0.9,
    side: T.DoubleSide,
  });

  const leftEye = createExpressiveEye(-1, skullOriginY, mLens, mLensRim);
  const rightEye = createExpressiveEye(1, skullOriginY, mLens, mLensRim);
  skull.add(leftEye.group, rightEye.group);

  // 5. Seamless Muscular Limbs, Metallic Web-Shooters, Hands & Athletic Boots
  type Chain = { upper: T.Bone; lower: T.Bone; end: T.Bone; length: readonly [number, number] };
  const legs: Chain[] = [], sleeves: Chain[] = [];

  for (const sign of [-1, 1]) {
    // --- ATHLETIC LEG + WEBBED BOOT + DARK RUBBER SOLE ---
    const lx = sign * 0.104;
    const legY = -0.036;
    const thigh = bone('Thigh', hips, lx, legY, 0);
    const shin = bone('Shin', thigh, 0, -thighs[0], 0);
    const ankle = bone('Ankle', shin, 0, -thighs[1], 0);

    skin(
      loft([
        [0.028, 0.072, 0.074],           // seamless spherical hip seat
        [-0.015, 0.086, 0.087, -0.002],  // upper hip/quad
        [-0.092, 0.086, 0.088, 0.004],   // full quadriceps
        [-0.208, 0.072, 0.072, 0.004],   // tapered lower quad
        [-0.318, 0.059, 0.060, 0.004],   // knee cap upper
        [-0.362, 0.056, 0.058, 0.002],   // knee joint center
        [-0.425, 0.061, 0.064, -0.008],  // upper calf flare
        [-0.505, 0.062, 0.067, -0.016],  // sculpted gastrocnemius calf
        [-0.605, 0.046, 0.050, -0.008],  // lower shin taper
        [-0.692, 0.036, 0.040, -0.002],  // athletic ankle
        [-0.736, 0.034, 0.036, 0.000],
      ], lx, legY, 0),
      thigh,
      'leg',
      (y) => [shin, 1 - smooth(y, legY - 0.43, legY - 0.29)],
    );
    // Smooth spherical hip & knee joint caps so deep crouches never crease or tear
    const hipCap = new T.SphereGeometry(0.076, 20, 14);
    hipCap.translate(lx, legY, 0);
    skin(hipCap, thigh, 'leg');
    const kneeCap = new T.SphereGeometry(0.056, 18, 12);
    kneeCap.translate(lx, legY - thighs[0], 0.004);
    skin(kneeCap, shin, 'leg');

    // Sleek contoured Spider-Man boot (exact sole bottom at y = -0.096 relative to ankle!)
    const footY = legY - thighs[0] - thighs[1];
    skin(
      loft([
        [0.026, 0.033, 0.037, 0.000],
        [0.004, 0.038, 0.044, 0.006],
        [-0.030, 0.043, 0.070, 0.028],   // arched instep
        [-0.062, 0.046, 0.094, 0.048],   // athletic toe box
        [-0.084, 0.044, 0.092, 0.050],   // lower boot upper
        [-0.090, 0.038, 0.084, 0.048],
      ], lx, footY, 0),
      ankle,
      'red',
    );
    // Subtle dark rubberized boot sole resting flush at -0.096
    skin(
      loft([
        [-0.088, 0.042, 0.090, 0.049],
        [-0.096, 0.039, 0.086, 0.049],
        [-0.096, 0.001, 0.001, 0.049],
      ], lx, footY, 0),
      ankle,
      'sole',
    );
    legs.push({ upper: thigh, lower: shin, end: ankle, length: thighs });

    // --- SEAMLESS DELTOID, MUSCULAR ARM, METALLIC WEB-SHOOTER & SCULPTED HAND ---
    const sx = sign * 0.192;
    const shoulderY = 0.440;
    const shoulder = bone('Shoulder', chest, sx, shoulderY - 0.32, 0);
    const elbow = bone('Elbow', shoulder, 0, -arms[0], 0);
    const wrist = bone('Wrist', elbow, 0, -arms[1], 0);

    skin(
      loft([
        [0.018, 0.066, 0.066],            // seamless deltoid socket seat
        [-0.028, 0.068, 0.068],           // broad outer deltoid
        [-0.062, 0.063, 0.063],           // deltoid insertion
        [-0.132, 0.057, 0.056, 0.004],    // sculpted bicep/tricep
        [-0.228, 0.048, 0.049],           // lower bicep
        [-0.291, 0.045, 0.046],           // smooth elbow center
        [-0.356, 0.051, 0.050, 0.003],    // muscular upper forearm
        [-0.446, 0.042, 0.041],           // tapered mid-forearm
        [-0.535, 0.031, 0.029],           // wrist neck
        [-0.574, 0.027, 0.025],
      ], sx, shoulderY, 0),
      shoulder,
      'arm',
      (y) => [elbow, 1 - smooth(y, shoulderY - 0.355, shoulderY - 0.225)],
    );
    // Sculpted spherical deltoid & elbow caps centered on pivots -> zero notch/pinch at any pose!
    const deltoidCap = new T.SphereGeometry(0.069, 24, 16);
    deltoidCap.scale(1.02, 1.06, 1.0);
    deltoidCap.translate(sx, shoulderY, 0);
    skin(deltoidCap, shoulder, 'red');
    const elbowCap = new T.SphereGeometry(0.045, 18, 12);
    elbowCap.translate(sx, shoulderY - arms[0], 0);
    skin(elbowCap, elbow, 'arm');

    // Iconic metallic gunmetal wrist web-shooter cuff + inner trigger nozzle!
    const wristY = shoulderY - arms[0] - arms[1];
    skin(
      loft([
        [0.034, 0.032, 0.030],
        [0.026, 0.035, 0.033],
        [0.006, 0.034, 0.032],
        [-0.002, 0.029, 0.027],
      ], sx, wristY, 0),
      wrist,
      'shooter',
    );
    // Tiny web-shooter spinneret nozzle on inner palm side of wrist
    skin(
      loft([
        [0.014, 0.010, 0.010, 0.033],
        [-0.012, 0.008, 0.008, 0.035],
        [-0.016, 0.002, 0.002, 0.035],
      ], sx, wristY, 0),
      wrist,
      'shooter',
    );

    // Sculpted webbed glove palm + expressive natural fingers
    skin(
      loft([
        [0.014, 0.027, 0.025],
        [-0.014, 0.044, 0.023, 0.004],
        [-0.046, 0.045, 0.024, 0.010],
        [-0.072, 0.038, 0.020, 0.018],
        [-0.084, 0.022, 0.013, 0.023],
      ], sx, wristY, 0),
      wrist,
      'red',
    );
    for (let finger = 0; finger < 4; finger++) {
      const offset = (finger - 1.5) * 0.021;
      const length = [0.046, 0.058, 0.055, 0.043][finger];
      skin(
        loft([
          [0.008, 0.010, 0.010],
          [-0.016, 0.0095, 0.010, 0.009],
          [-length, 0.006, 0.0065, 0.026],
          [-length - 0.004, 0.001, 0.001, 0.027],
        ], sx + offset, wristY - 0.064, 0.011),
        wrist,
        'red',
      );
    }
    skin(
      loft([
        [0.010, 0.012, 0.012],
        [-0.015, 0.011, 0.012, 0.019],
        [-0.040, 0.007, 0.008, 0.036],
        [-0.044, 0.001, 0.001, 0.038],
      ], sx + sign * 0.042, wristY - 0.028, 0.004),
      wrist,
      'red',
    );

    sleeves.push({ upper: shoulder, lower: elbow, end: wrist, length: arms });
  }

  stage.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones);
  const trackedTextures: T.Texture[] = [envMap, lensTex, shadowTex];

  const meshes = [...parts].map(([kind, pieces]) => {
    const geometry = mergeGeometries(pieces);
    pieces.forEach((piece) => piece.dispose());

    let material: T.MeshStandardMaterial;
    if (kind === 'shooter') {
      material = new T.MeshStandardMaterial({
        color: '#2c313b',
        roughness: 0.28,
        metalness: 0.82,
        envMap,
        envMapIntensity: 1.15,
      });
    } else if (kind === 'sole') {
      material = new T.MeshStandardMaterial({
        color: '#1a1c22',
        roughness: 0.85,
        metalness: 0.06,
      });
    } else {
      const tex = createSuitTextures(kind);
      trackedTextures.push(tex.map, tex.bumpMap, tex.roughnessMap);
      material = new T.MeshStandardMaterial({
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: 0.0022,
        roughnessMap: tex.roughnessMap,
        roughness: 0.82,
        metalness: 0.08,
        envMap,
        envMapIntensity: 0.65,
      });
    }

    const object = new T.SkinnedMesh(geometry, material);
    object.castShadow = true;
    object.receiveShadow = true;
    object.frustumCulled = false;
    stage.add(object);
    object.bind(skeleton);
    return object;
  });

  // Soft grounded shelf contact shadow (only visible while perched/landing on the oak shelf)
  const shelfShadowGeo = new T.PlaneGeometry(0.24, 0.22);
  shelfShadowGeo.rotateX(-Math.PI / 2);
  const shelfShadowMat = new T.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const shelfShadow = new T.Mesh(shelfShadowGeo, shelfShadowMat);
  shelfShadow.position.set(0, -0.522 * scale, 0.01);
  root.add(shelfShadow);

  // Two-bone IK in rig-local space. Pole vectors steer knees/elbows and keep soles planted on the shelf.
  const start = v(), direction = v(), bend = v(), knee = v(), axis = v(), orient = new T.Quaternion(), parentQ = new T.Quaternion();
  const inverseStage = new T.Matrix4(), inverseRotation = new T.Quaternion(), endRotation = new T.Quaternion();

  function aim(b: T.Bone, line: T.Vector3) {
    orient.setFromUnitVectors(down, line.normalize());
    b.parent!.getWorldQuaternion(parentQ).premultiply(inverseRotation).invert();
    b.quaternion.copy(parentQ.multiply(orient));
    b.updateWorldMatrix(false, true);
  }

  function solve(chain: Chain, target: T.Vector3, pole: T.Vector3, angle: number, wrist: boolean) {
    chain.upper.getWorldPosition(start).applyMatrix4(inverseStage);
    direction.subVectors(target, start);
    const [a, b] = chain.length;
    const distance = T.MathUtils.clamp(direction.length(), Math.abs(a - b) + 0.002, a + b - 0.002);
    direction.normalize();
    bend.copy(pole).addScaledVector(direction, -pole.dot(direction)).normalize();
    const along = (a * a + distance * distance - b * b) / (2 * distance);
    knee.copy(start).addScaledVector(direction, along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
    axis.subVectors(knee, start);
    aim(chain.upper, axis);
    axis.copy(start).addScaledVector(direction, distance).sub(knee);
    aim(chain.lower, axis);
    if (wrist) {
      chain.end.rotation.set(angle, 0, 0);
    } else {
      endRotation.setFromAxisAngle(T.Object3D.DEFAULT_UP, angle);
      chain.lower.getWorldQuaternion(parentQ).premultiply(inverseRotation).invert();
      chain.end.quaternion.copy(parentQ.multiply(endRotation));
    }
  }

  return {
    root,
    stage,
    setShelfShadow(opacity: number) {
      shelfShadow.visible = opacity > 0.02;
      shelfShadowMat.opacity = opacity * 0.62;
    },
    pose(p: AcrobatPose) {
      spine.rotation.set(p.lean, p.twist * 0.4, 0);
      chest.rotation.set(-p.lean * 0.36, p.twist * 0.6, -p.twist * 0.14);
      skull.rotation.set(p.head.x, p.head.y, p.head.z);
      const [lEye, rEye] = p.eyes ?? [1, 1];
      leftEye.setOpen(lEye);
      rightEye.setOpen(rEye);
      root.updateMatrixWorld(true);
      inverseStage.copy(stage.matrixWorld).invert();
      stage.getWorldQuaternion(inverseRotation).invert();
      for (let side = 0; side < 2; side++) {
        solve(legs[side], p.feet[side], p.knees[side], side ? 0.22 : -0.22, false);
        solve(sleeves[side], p.hands[side], p.elbows[side], side ? (p.gesture ?? 0) : 0.15, true);
      }
      root.updateMatrixWorld(true);
    },
    grip(out: T.Vector3, side: 0 | 1 = 0) {
      return sleeves[side].end.localToWorld(out.set(0, -0.015, 0.032));
    },
    headCenterWorld(out: T.Vector3) {
      return skull.localToWorld(out.set(0, 0.14, 0));
    },
    headWorld(out: T.Vector3) {
      skull.localToWorld(out.set(0, 0.14, 0));
      const pelvisY = root.position.y;
      out.y = Math.max(out.y + 0.10, pelvisY + 0.22);
      return out;
    },
    dispose() {
      skeleton.dispose();
      leftEye.dispose();
      rightEye.dispose();
      mLens.dispose();
      mLensRim.dispose();
      shelfShadowGeo.dispose();
      shelfShadowMat.dispose();
      trackedTextures.forEach((t) => t.dispose());
      meshes.forEach(({ geometry, material }) => {
        geometry.dispose();
        material.dispose();
      });
    },
  };
}
