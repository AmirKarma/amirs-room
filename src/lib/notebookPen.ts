import * as THREE from 'three';

/**
 * Handcrafted Photorealistic 3D Fountain Pen for Amir's Writing Desk
 *
 * Designed to rest beside the open "Pages & Fragments" notebook and respond
 * with a tactile, physically grounded poise-flourish & damped rolling settle
 * when clicked in book view:
 *  - Posted classic heritage fountain pen silhouette (~17.6 cm total length)
 *  - Deep mirror-gloss midnight-obsidian precious resin with clearcoat
 *  - Custom equirectangular studio reflection envMap (warm desk lamp + cool
 *    Frankfurt window + warm oak bounce) so polished lacquer and 14k gold
 *    gleam realistically without altering scene-wide lighting
 *  - Sculpted arched beveled gold pocket clip with collar ring, teardrop tip,
 *    and micro-shadow strip on the cap lacquer
 *  - Triple stepped brushed & engraved 14k gold cap bands + inlaid crown crest
 *  - Translucent smoked-amber ink-view window flanked by hairline gold rings
 *  - Machined cap-thread micro-ridges & satin-ebonite concave grip section
 *  - Finned matte-ebonite ink feed nestled cleanly beneath the nib
 *  - High-resolution curved 3D 14k two-tone engraved nib (gold wings + rhodium
 *    shield, baroque scrollwork, 14K/585 hallmarks, breather hole, ink slit,
 *    rhodium iridium tipping pellet, and wet blue-black ink sheen)
 *  - Dedicated layered contact shadow that dynamically softens and tracks the
 *    pen during its lift, double-nod flourish, descent, and no-slip barrel roll
 */

export const PEN_TAIL_Z = -0.080;
export const PEN_TIP_Z = 0.097;
export const PEN_REST_Y = 0.0067;
export const PEN_REST_PITCH = -0.0135;
const PEN_BARREL_RADIUS = 0.0068;
export const PEN_ANIM_DURATION_MS = 1380;

export interface PenPose {
  x: number;
  y: number;
  z: number;
  pitch: number;
  yaw: number;
  roll: number;
  lift: number;
}

/**
 * Pure, smooth C1-continuous physical animation curve for the pen click flourish.
 *  - u in [0, 0.30]: Weighted tactile lift off the oak desk into writing poise
 *  - u in [0.30, 0.62]: Delicate double-nod / poet's nib flourish catching lamp glint
 *  - u in [0.62, 0.78]: Soft gravity-weighted descent back onto the desk
 *  - u in [0.78, 1.00]: Physically coupled damped barrel micro-roll (dx = -r * roll)
 */
export function evaluatePenAnimation(rawU: number): PenPose {
  const u = Math.max(0, Math.min(1, rawU));
  if (u <= 0 || u >= 1) {
    return { x: 0, y: PEN_REST_Y, z: 0, pitch: PEN_REST_PITCH, yaw: 0, roll: 0, lift: 0 };
  }

  const smooth = (t: number) => t * t * (3 - 2 * t);
  const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

  let lift = 0;
  let dx = 0;
  let dz = 0;
  let pitch = PEN_REST_PITCH;
  let yaw = 0;
  let roll = 0;

  if (u < 0.78) {
    // Smooth envelope for the airborne poise & flourish (0 -> 1 -> 0)
    const rise = u < 0.30 ? smoother(u / 0.30) : 1;
    const fall = u > 0.62 ? 1 - smoother((u - 0.62) / 0.16) : 1;
    const air = rise * fall;

    // Gentle poet's air-flourish (subtle cursive poise nod & sway while hovering, u in 0.26..0.64)
    const fT = Math.max(0, Math.min(1, (u - 0.26) / 0.38));
    const fEnv = Math.sin(fT * Math.PI);
    const fEnvSmooth = fEnv * fEnv;
    const nod = Math.sin(fT * Math.PI * 2);
    const sway = Math.sin(fT * Math.PI * 4);

    lift = 0.021 * air - 0.0032 * fEnvSmooth * Math.max(0, nod);
    dx = -0.0052 * air + 0.0022 * fEnvSmooth * Math.sin(fT * Math.PI * 2);
    dz = -0.0020 * air + 0.0014 * fEnvSmooth * Math.cos(fT * Math.PI * 2);
    pitch = PEN_REST_PITCH + 0.175 * air + 0.085 * fEnvSmooth * nod;
    yaw = -0.145 * air + 0.058 * fEnvSmooth * Math.sin(fT * Math.PI * 2 + 0.5);

    // Roll sweeps smoothly into light-catching angle, then hands off cleanly to landing momentum
    const handoffRoll = u > 0.62 ? smooth((u - 0.62) / 0.16) * 0.24 : 0;
    roll = 0.38 * air + 0.072 * fEnvSmooth * sway + handoffRoll;
  } else {
    // Damped pendulum micro-roll on the oak desk with true no-slip rolling translation!
    const s = (u - 0.78) / 0.22; // 0..1
    const fadeOut = 1 - smooth(Math.max(0, (s - 0.72) / 0.28));
    const damped = Math.exp(-4.0 * s) * Math.cos(s * Math.PI * 2.5) * fadeOut;
    roll = 0.24 * damped;
    dx = -PEN_BARREL_RADIUS * roll;
    // Tiny cushioned contact bounce that settles instantaneously
    lift = s < 0.24 ? Math.sin((s / 0.24) * Math.PI) * 0.0006 : 0;
    pitch = PEN_REST_PITCH;
    yaw = 0;
  }

  return {
    x: dx,
    y: PEN_REST_Y + lift,
    z: dz,
    pitch,
    yaw,
    roll,
    lift,
  };
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Lightweight procedural equirectangular reflection dome tailored to Amir's desk:
 *  - Warm incandescent desk-lamp softbox overhead-left
 *  - Cool-neutral Frankfurt window soft strip overhead-right
 *  - Overhead studio specular streak for liquid-gloss cylindrical highlights
 *  - Warm honey-oak bounce in lower hemisphere so metal undersides glow richly
 */
function createPenEnvMap(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Vertical studio interior gradient (dark warm room ceiling -> warm horizon -> oak desk bounce)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#2a2622');
  bg.addColorStop(0.28, '#201d1c');
  bg.addColorStop(0.48, '#3d3024');
  bg.addColorStop(0.56, '#7a593a');
  bg.addColorStop(0.78, '#5f4228');
  bg.addColorStop(1.0, '#362417');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Overhead warm specular strip (creates that crisp glossy highlight line down the pen barrel)
  const topStrip = ctx.createLinearGradient(0, 0, 0, h * 0.24);
  topStrip.addColorStop(0.0, 'rgba(255, 246, 228, 0.92)');
  topStrip.addColorStop(0.55, 'rgba(255, 232, 196, 0.32)');
  topStrip.addColorStop(1.0, 'rgba(255, 224, 180, 0)');
  ctx.fillStyle = topStrip;
  ctx.fillRect(0, 0, w, h * 0.24);

  // Warm incandescent desk lamp softbox (upper-left)
  const lamp = ctx.createRadialGradient(w * 0.28, h * 0.28, 4, w * 0.28, h * 0.28, 56);
  lamp.addColorStop(0.0, 'rgba(255, 250, 234, 1.0)');
  lamp.addColorStop(0.32, 'rgba(255, 228, 174, 0.88)');
  lamp.addColorStop(0.68, 'rgba(220, 168, 102, 0.34)');
  lamp.addColorStop(1.0, 'rgba(180, 128, 72, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, w, h);

  // Secondary warm specular catchlight (opposite azimuth for cylindrical rim gleam)
  const lamp2 = ctx.createRadialGradient(w * 0.82, h * 0.24, 3, w * 0.82, h * 0.24, 42);
  lamp2.addColorStop(0.0, 'rgba(255, 248, 236, 0.95)');
  lamp2.addColorStop(0.42, 'rgba(232, 238, 248, 0.48)');
  lamp2.addColorStop(1.0, 'rgba(200, 214, 232, 0)');
  ctx.fillStyle = lamp2;
  ctx.fillRect(0, 0, w, h);

  // Cool-neutral Frankfurt window softbox reflection strip
  const win = ctx.createRadialGradient(w * 0.62, h * 0.34, 4, w * 0.62, h * 0.34, 46);
  win.addColorStop(0.0, 'rgba(236, 244, 255, 0.82)');
  win.addColorStop(0.45, 'rgba(186, 206, 228, 0.38)');
  win.addColorStop(1.0, 'rgba(140, 165, 195, 0)');
  ctx.fillStyle = win;
  ctx.fillRect(0, 0, w, h);

  // Subtle dark room framing bands for crisp metallic high-contrast reflections
  ctx.fillStyle = 'rgba(14, 12, 14, 0.45)';
  ctx.fillRect(w * 0.44, h * 0.18, w * 0.10, h * 0.28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-resolution 512x512 procedural PBR texture set for the 14k two-tone engraved nib:
 *  - Rich warm 14k gold wings & scrollwork borders
 *  - Polished champagne-rhodium central shield inlay
 *  - Deeply engraved baroque filigree curves & "14K / 585" hallmark
 *  - Crisp dark keyhole breather hole & fine blue-black ink slit
 */
function createNibTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
} {
  const S = 512;
  const col = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const bmp = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const rgh = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const met = Object.assign(document.createElement('canvas'), { width: S, height: S });

  const cCtx = col.getContext('2d')!;
  const bCtx = bmp.getContext('2d')!;
  const rCtx = rgh.getContext('2d')!;
  const mCtx = met.getContext('2d')!;

  // Helper: map nib-normalized coordinates u in [0..1] (left..right), v in [0..1] (base..tip)
  // CanvasTexture flipY = true => v = 0 is bottom (y = S), v = 1 is top (y = 0)
  const px = (u: number) => u * S;
  const py = (v: number) => (1 - v) * S;

  // 1. Base 14k warm yellow gold gradient
  const goldGrad = cCtx.createLinearGradient(0, 0, S, 0);
  goldGrad.addColorStop(0.0, '#d3a854');
  goldGrad.addColorStop(0.24, '#ebd08a');
  goldGrad.addColorStop(0.5, '#f2d996');
  goldGrad.addColorStop(0.76, '#ebd08a');
  goldGrad.addColorStop(1.0, '#d3a854');
  cCtx.fillStyle = goldGrad;
  cCtx.fillRect(0, 0, S, S);

  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, S, S);

  // Polished 14k gold base roughness (~0.17 -> rgb ~43) and high metalness (~0.95 -> rgb ~242)
  rCtx.fillStyle = '#2d2d2d';
  rCtx.fillRect(0, 0, S, S);

  mCtx.fillStyle = '#f4f4f4';
  mCtx.fillRect(0, 0, S, S);

  // Subtle fine longitudinal brushed polish streaks
  const rng = makeRng(4919);
  for (let i = 0; i < 380; i++) {
    const x = rng() * S;
    const len = 35 + rng() * 190;
    const y = rng() * S;
    cCtx.fillStyle = rng() > 0.5 ? 'rgba(255, 248, 224, 0.05)' : 'rgba(130, 96, 36, 0.045)';
    cCtx.fillRect(x, y, 1.2, len);
    rCtx.fillStyle = rng() > 0.5 ? 'rgba(62, 62, 62, 0.25)' : 'rgba(26, 26, 26, 0.25)';
    rCtx.fillRect(x, y, 1.2, len);
  }

  // 2. Two-tone rhodium/platinum central shield inlay (sleek pointed teardrop leaving generous warm 14k gold wings!)
  const traceShield = (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(px(0.50), py(0.75));
    ctx.bezierCurveTo(px(0.62), py(0.58), px(0.72), py(0.44), px(0.68), py(0.26));
    ctx.bezierCurveTo(px(0.65), py(0.15), px(0.58), py(0.09), px(0.50), py(0.08));
    ctx.bezierCurveTo(px(0.42), py(0.09), px(0.35), py(0.15), px(0.32), py(0.26));
    ctx.bezierCurveTo(px(0.28), py(0.44), px(0.38), py(0.58), px(0.50), py(0.75));
    ctx.closePath();
  };

  const rhodiumGrad = cCtx.createLinearGradient(px(0.28), 0, px(0.72), 0);
  rhodiumGrad.addColorStop(0.0, '#ccc8be');
  rhodiumGrad.addColorStop(0.35, '#e2dfd7');
  rhodiumGrad.addColorStop(0.5, '#eae8e1');
  rhodiumGrad.addColorStop(0.65, '#e2dfd7');
  rhodiumGrad.addColorStop(1.0, '#ccc8be');
  traceShield(cCtx);
  cCtx.fillStyle = rhodiumGrad;
  cCtx.fill();

  traceShield(rCtx);
  rCtx.fillStyle = '#262626';
  rCtx.fill();

  // Subtle recessed border around the two-tone rhodium shield
  const strokeEngraved = (draw: (ctx: CanvasRenderingContext2D) => void, lineWidth: number, depth = 1.0) => {
    cCtx.save();
    cCtx.strokeStyle = `rgba(82, 56, 18, ${0.88 * depth})`;
    cCtx.lineWidth = lineWidth;
    cCtx.lineCap = 'round';
    cCtx.lineJoin = 'round';
    draw(cCtx);
    cCtx.stroke();
    cCtx.restore();

    bCtx.save();
    bCtx.strokeStyle = `rgb(${Math.round(144 - 128 * depth)}, ${Math.round(144 - 128 * depth)}, ${Math.round(144 - 128 * depth)})`;
    bCtx.lineWidth = lineWidth + 1.2;
    bCtx.lineCap = 'round';
    bCtx.lineJoin = 'round';
    draw(bCtx);
    bCtx.stroke();
    bCtx.restore();

    rCtx.save();
    rCtx.strokeStyle = `rgba(192, 192, 192, ${0.88 * depth})`;
    rCtx.lineWidth = lineWidth + 1.2;
    rCtx.lineCap = 'round';
    rCtx.lineJoin = 'round';
    draw(rCtx);
    rCtx.stroke();
    rCtx.restore();
  };

  // Shield border outline
  strokeEngraved(traceShield, 5.2, 1.0);

  // 3. Symmetrical baroque scrollwork filigree along both gold wings
  for (const side of [-1, 1]) {
    const sx = (off: number) => px(0.5 + side * off);

    // Outer double border following nib shoulder contour
    strokeEngraved((ctx) => {
      ctx.beginPath();
      ctx.moveTo(sx(0.35), py(0.08));
      ctx.bezierCurveTo(sx(0.42), py(0.24), sx(0.45), py(0.40), sx(0.39), py(0.54));
      ctx.bezierCurveTo(sx(0.34), py(0.65), sx(0.23), py(0.75), sx(0.13), py(0.86));
    }, 4.6, 0.96);

    strokeEngraved((ctx) => {
      ctx.beginPath();
      ctx.moveTo(sx(0.29), py(0.10));
      ctx.bezierCurveTo(sx(0.36), py(0.26), sx(0.38), py(0.40), sx(0.33), py(0.52));
      ctx.bezierCurveTo(sx(0.28), py(0.62), sx(0.19), py(0.72), sx(0.10), py(0.82));
    }, 2.8, 0.84);

    // Graceful shoulder scroll flourish curl
    strokeEngraved((ctx) => {
      ctx.beginPath();
      ctx.moveTo(sx(0.34), py(0.47));
      ctx.bezierCurveTo(sx(0.41), py(0.45), sx(0.40), py(0.36), sx(0.34), py(0.37));
      ctx.bezierCurveTo(sx(0.30), py(0.38), sx(0.31), py(0.42), sx(0.34), py(0.415));
    }, 3.0, 0.9);

    // Lower scroll accent
    strokeEngraved((ctx) => {
      ctx.beginPath();
      ctx.moveTo(sx(0.27), py(0.25));
      ctx.bezierCurveTo(sx(0.34), py(0.22), sx(0.35), py(0.15), sx(0.29), py(0.16));
    }, 2.5, 0.8);
  }

  // 4. Delicate diamond/star crest below breather hole + "14K" / "585" hallmark stamping
  strokeEngraved((ctx) => {
    const cx = px(0.5);
    const cy = py(0.375);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 17);
    ctx.lineTo(cx + 11, cy);
    ctx.lineTo(cx, cy + 17);
    ctx.lineTo(cx - 11, cy);
    ctx.closePath();
  }, 3.0, 0.92);

  const stampText = (text: string, v: number, font: string) => {
    const x = px(0.5);
    const y = py(v);
    for (const [ctx, style] of [
      [cCtx, 'rgba(66, 46, 16, 0.90)'],
      [bCtx, '#161616'],
      [rCtx, '#c8c8c8'],
    ] as const) {
      ctx.save();
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = style;
      ctx.fillText(text, x, y);
      ctx.restore();
    }
  };

  stampText('14K', 0.255, '700 35px Georgia, serif');
  stampText('585', 0.165, '600 24px Georgia, serif');

  // 5. Crisp dark breather hole (heart/keyhole circular opening at v = 0.515)
  const bx = px(0.5);
  const by = py(0.515);
  const bRad = 16.5;

  // Bright chamfered metallic ring catching light around the breather hole
  cCtx.beginPath();
  cCtx.arc(bx, by, bRad + 3.8, 0, Math.PI * 2);
  cCtx.strokeStyle = 'rgba(255, 246, 214, 0.78)';
  cCtx.lineWidth = 3.6;
  cCtx.stroke();

  bCtx.beginPath();
  bCtx.arc(bx, by, bRad + 3.4, 0, Math.PI * 2);
  bCtx.strokeStyle = '#e4e4e4';
  bCtx.lineWidth = 3.4;
  bCtx.stroke();

  // Deep dark breather cavity (non-metallic so glare never washes it out!)
  for (const [ctx, fill] of [
    [cCtx, '#060810'],
    [bCtx, '#030303'],
    [rCtx, '#f0f0f0'],
    [mCtx, '#040404'],
  ] as const) {
    ctx.beginPath();
    ctx.arc(bx, by, bRad, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // 6. Razor-sharp ink slit running from breather hole to tip (with subtle blue-black ink sheen!)
  const slitTopY = py(1.0);
  const slitBotY = by - bRad + 3;

  // Tiny wet midnight-indigo ink meniscus halo right along the slit walls
  const inkHalo = cCtx.createLinearGradient(bx - 12, 0, bx + 12, 0);
  inkHalo.addColorStop(0.0, 'rgba(14, 22, 46, 0)');
  inkHalo.addColorStop(0.32, 'rgba(14, 22, 46, 0.34)');
  inkHalo.addColorStop(0.5, 'rgba(6, 10, 22, 0.98)');
  inkHalo.addColorStop(0.68, 'rgba(14, 22, 46, 0.34)');
  inkHalo.addColorStop(1.0, 'rgba(14, 22, 46, 0)');
  cCtx.fillStyle = inkHalo;
  cCtx.fillRect(bx - 12, slitTopY, 24, slitBotY - slitTopY);

  // Core narrow ink slit tapering cleanly toward the tines' tip
  for (const [ctx, fill, halfW] of [
    [cCtx, '#050812', 3.4],
    [bCtx, '#040404', 4.4],
    [rCtx, '#d8d8d8', 3.4],
    [mCtx, '#060606', 3.4],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(bx - halfW, slitBotY);
    ctx.lineTo(bx + halfW, slitBotY);
    ctx.lineTo(bx + halfW * 0.62, slitTopY);
    ctx.lineTo(bx - halfW * 0.62, slitTopY);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };

  return {
    map: makeTex(col, true),
    bumpMap: makeTex(bmp, false),
    roughnessMap: makeTex(rgh, false),
    metalnessMap: makeTex(met, false),
  };
}

/**
 * Fine radial turned-gold texture for the central engraved cap band & trim rings.
 */
function createGoldBandTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 256;
  const h = 128;
  const col = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const bmp = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const rgh = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const cCtx = col.getContext('2d')!;
  const bCtx = bmp.getContext('2d')!;
  const rCtx = rgh.getContext('2d')!;

  cCtx.fillStyle = '#e5be70';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#323232';
  rCtx.fillRect(0, 0, w, h);

  // Fine lathe-turned micro-brushing lines
  const rng = makeRng(6133);
  for (let y = 0; y < h; y += 2) {
    const v = rng();
    cCtx.fillStyle = v > 0.5 ? 'rgba(255, 245, 214, 0.08)' : 'rgba(138, 98, 36, 0.08)';
    cCtx.fillRect(0, y, w, 1);
    bCtx.fillStyle = v > 0.5 ? 'rgba(155, 155, 155, 0.3)' : 'rgba(115, 115, 115, 0.3)';
    bCtx.fillRect(0, y, w, 1);
  }

  // Twin recessed circumferential decorative band grooves near top & bottom edges
  for (const gy of [18, h - 22]) {
    cCtx.fillStyle = 'rgba(104, 72, 24, 0.62)';
    cCtx.fillRect(0, gy, w, 4);
    bCtx.fillStyle = '#282828';
    bCtx.fillRect(0, gy, w, 4);
    rCtx.fillStyle = '#909090';
    rCtx.fillRect(0, gy, w, 4);
  }

  // Subtle decorative milled dashes along center of wide band
  for (let x = 8; x < w; x += 24) {
    cCtx.fillStyle = 'rgba(110, 78, 28, 0.32)';
    cCtx.fillRect(x, h * 0.5 - 3, 10, 6);
    bCtx.fillStyle = '#484848';
    bCtx.fillRect(x, h * 0.5 - 3, 10, 6);
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };

  return {
    map: wrap(col, true),
    bumpMap: wrap(bmp, false),
    roughnessMap: wrap(rgh, false),
  };
}

/**
 * Subtle hand-polished precious-resin lacquer roughness map (organic micro-sheen variation).
 */
function createLacquerRoughnessMap(): THREE.CanvasTexture {
  const s = 128;
  const c = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b1b1b';
  ctx.fillRect(0, 0, s, s);
  const rng = makeRng(9029);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(42, 42, 42, 0.22)' : 'rgba(12, 12, 12, 0.22)';
    ctx.fillRect(rng() * s, rng() * s, 2 + rng() * 14, 1 + rng() * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Translucent striated cognac-amber ink-view window texture with realistic
 * internal midnight-blue ink level & glistening meniscus.
 */
function createInkWindowTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d')!;

  // Warm honey-cognac amber glass upper half -> deep midnight-indigo ink lower/rear half
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#8f5920');
  grad.addColorStop(0.38, '#a66a28');
  grad.addColorStop(0.47, '#5a3918'); // ink meniscus band
  grad.addColorStop(0.54, '#181924'); // dark fountain-pen ink reservoir
  grad.addColorStop(1.0, '#0e111a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Classic Pelikan-style subtle vertical translucent glass ribs around circumference
  for (let x = 0; x < w; x += 8) {
    ctx.fillStyle = 'rgba(255, 226, 166, 0.14)';
    ctx.fillRect(x, 0, 2, h);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.24)';
    ctx.fillRect(x + 4, 0, 2, h);
  }

  // Subtle glistening horizontal ink meniscus catchlight
  ctx.fillStyle = 'rgba(246, 198, 126, 0.34)';
  ctx.fillRect(0, Math.round(h * 0.45), w, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Soft blurred shadow strip painted directly beneath the arched gold pocket clip.
 */
function createClipShadowTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 256;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d')!;
  ctx.filter = 'blur(5px)';
  ctx.fillStyle = 'rgba(4, 5, 10, 0.72)';
  ctx.beginPath();
  ctx.roundRect(w * 0.28, h * 0.06, w * 0.44, h * 0.88, 12);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dedicated multi-layered contact shadow texture matching the exact silhouette of
 * the posted fountain pen (tight dark core under cap & barrel + warm soft penumbra +
 * tapering elevated nib shadow).
 */
function createPenContactShadowTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 512;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d')!;

  // Soft outer ambient penumbra shifted gently toward right/forward (away from lamp)
  ctx.save();
  ctx.filter = 'blur(12px)';
  ctx.fillStyle = 'rgba(30, 18, 9, 0.44)';
  ctx.beginPath();
  ctx.moveTo(w * 0.54, h * 0.05);
  ctx.bezierCurveTo(w * 0.82, h * 0.07, w * 0.84, h * 0.44, w * 0.76, h * 0.74);
  ctx.bezierCurveTo(w * 0.70, h * 0.88, w * 0.60, h * 0.95, w * 0.54, h * 0.97);
  ctx.bezierCurveTo(w * 0.46, h * 0.95, w * 0.40, h * 0.86, w * 0.35, h * 0.72);
  ctx.bezierCurveTo(w * 0.30, h * 0.44, w * 0.31, h * 0.08, w * 0.54, h * 0.05);
  ctx.fill();
  ctx.restore();

  // Mid soft grounded shadow directly under the pen body
  ctx.save();
  ctx.filter = 'blur(5px)';
  ctx.fillStyle = 'rgba(22, 13, 6, 0.56)';
  ctx.beginPath();
  ctx.moveTo(w * 0.50, h * 0.07);
  ctx.bezierCurveTo(w * 0.68, h * 0.08, w * 0.69, h * 0.42, w * 0.63, h * 0.72);
  ctx.bezierCurveTo(w * 0.59, h * 0.85, w * 0.54, h * 0.93, w * 0.50, h * 0.95);
  ctx.bezierCurveTo(w * 0.46, h * 0.93, w * 0.42, h * 0.84, w * 0.39, h * 0.71);
  ctx.bezierCurveTo(w * 0.35, h * 0.42, w * 0.36, h * 0.08, w * 0.50, h * 0.07);
  ctx.fill();
  ctx.restore();

  // Tight crisp ambient-occlusion core directly along the cap & barrel desk contact line
  ctx.save();
  ctx.filter = 'blur(2.5px)';
  ctx.fillStyle = 'rgba(14, 8, 4, 0.80)';
  ctx.beginPath();
  ctx.ellipse(w * 0.49, h * 0.42, w * 0.105, h * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a high-resolution, solid thin-walled curved 3D fountain pen nib mesh
 * with smooth arched wings, beveled metal edges, and accurate (u, v) mapping.
 */
function createCurvedNibGeometry(): THREE.BufferGeometry {
  const segV = 22; // along length (base -> tip)
  const segU = 14; // across curved width (left -> right)

  // Smooth profile table: [t, z, halfWidth, archRadiusY, crownY, arcRad, thickness]
  const stations: [number, number, number, number, number, number][] = [
    [0.00, 0.0705, 0.00315, 0.00338, 1.98, 0.00034],
    [0.14, 0.0742, 0.00355, 0.00342, 1.80, 0.00034],
    [0.28, 0.0778, 0.00408, 0.00342, 1.56, 0.00033],
    [0.41, 0.0813, 0.00438, 0.00335, 1.32, 0.00032], // classic winged shoulders
    [0.54, 0.0847, 0.00362, 0.00312, 1.04, 0.00030],
    [0.68, 0.0884, 0.00255, 0.00268, 0.78, 0.00027],
    [0.82, 0.0921, 0.00148, 0.00202, 0.54, 0.00024],
    [0.93, 0.0950, 0.00072, 0.00138, 0.36, 0.00022],
    [1.00, 0.0968, 0.00036, 0.00094, 0.24, 0.00020],
  ];

  const sampleStation = (t: number) => {
    let i = 0;
    while (i < stations.length - 2 && t > stations[i + 1][0]) i++;
    const a = stations[i];
    const b = stations[i + 1];
    const f = Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-6, b[0] - a[0])));
    // Smooth hermite interpolation for fluid shoulder silhouette
    const s = f * f * (3 - 2 * f);
    return {
      z: THREE.MathUtils.lerp(a[1], b[1], f),
      halfW: THREE.MathUtils.lerp(a[2], b[2], s),
      crownY: THREE.MathUtils.lerp(a[3], b[3], s),
      arc: THREE.MathUtils.lerp(a[4], b[4], s),
      thick: THREE.MathUtils.lerp(a[5], b[5], f),
    };
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = segU + 1;
  const rows = segV + 1;

  // Build top surface (0 .. rows*cols - 1) and bottom surface (rows*cols .. 2*rows*cols - 1)
  for (const layer of [0, 1]) {
    for (let r = 0; r <= segV; r++) {
      const t = r / segV;
      const st = sampleStation(t);
      const halfArc = st.arc * 0.5;
      const chordRadius = st.halfW / Math.max(0.05, Math.sin(halfArc));
      const offset = layer === 0 ? 0 : -st.thick;

      for (let c = 0; c <= segU; c++) {
        const u = c / segU;
        const angle = (u - 0.5) * st.arc;
        const nx = Math.sin(angle);
        const ny = Math.cos(angle);
        const x = nx * (chordRadius + offset);
        const y = st.crownY - chordRadius * (1 - ny) + ny * offset;
        positions.push(x, y, st.z);
        uvs.push(u, t);
      }
    }
  }

  const baseBottom = rows * cols;
  // Top face triangles (outward +Y)
  for (let r = 0; r < segV; r++) {
    for (let c = 0; c < segU; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }
  // Bottom face triangles (outward -Y)
  for (let r = 0; r < segV; r++) {
    for (let c = 0; c < segU; c++) {
      const a = baseBottom + r * cols + c;
      const b = a + 1;
      const d = baseBottom + (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }
  // Left & right beveled side walls so nib has real solid gold edge thickness
  for (let r = 0; r < segV; r++) {
    const tl0 = r * cols;
    const tl1 = (r + 1) * cols;
    const bl0 = baseBottom + tl0;
    const bl1 = baseBottom + tl1;
    indices.push(tl0, bl0, tl1, tl1, bl0, bl1);

    const tr0 = r * cols + segU;
    const tr1 = (r + 1) * cols + segU;
    const br0 = baseBottom + tr0;
    const br1 = baseBottom + tr1;
    indices.push(tr0, tr1, br0, tr1, br1, br0);
  }
  // Tip cap edge
  for (let c = 0; c < segU; c++) {
    const t0 = segV * cols + c;
    const t1 = t0 + 1;
    const b0 = baseBottom + t0;
    const b1 = baseBottom + t1;
    indices.push(t0, b0, t1, t1, b0, b1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sculpted, chamfered 3D arched gold pocket clip with a ridged spine,
 * tapering waist, and classic spring-loaded teardrop terminal.
 */
function createPocketClipGeometry(): THREE.BufferGeometry {
  // Stations from clip mounting collar (-0.0688) toward cap band (-0.0285)
  // [z, topY, bottomY, halfWidth, ridgeHeight]
  const stations: [number, number, number, number, number][] = [
    [-0.0692, 0.00630, 0.00575, 0.00125, 0.00018], // collar root
    [-0.0672, 0.00795, 0.00695, 0.00130, 0.00032], // stepped shoulder rise
    [-0.0635, 0.00855, 0.00768, 0.00118, 0.00036], // upper arch crown
    [-0.0550, 0.00875, 0.00798, 0.00102, 0.00034], // mid sleek beam
    [-0.0450, 0.00868, 0.00796, 0.00088, 0.00030], // slim waist
    [-0.0365, 0.00848, 0.00772, 0.00080, 0.00028], // pre-terminal neck
    [-0.0318, 0.00836, 0.00712, 0.00118, 0.00038], // classic teardrop flare dipping toward cap
    [-0.0290, 0.00790, 0.00695, 0.00090, 0.00024], // rounded nose touching cap
    [-0.0278, 0.00738, 0.00712, 0.00030, 0.00006], // smooth rounded tip
  ];

  // 6-point beveled hexagonal cross-section per station (catches crisp top-ridge specular line!)
  const ringPts = 6;
  const positions: number[] = [];
  const indices: number[] = [];

  for (const [z, topY, botY, hw, ridge] of stations) {
    const midY = (topY + botY) * 0.5;
    // Ordered counter-clockwise around the cross-section looking from +Z
    const ring: [number, number][] = [
      [0, topY + ridge],       // 0: center crest ridge
      [-hw * 0.85, topY],      // 1: upper-left chamfer
      [-hw, midY],             // 2: left flank
      [0, botY],               // 3: underside belly
      [hw, midY],              // 4: right flank
      [hw * 0.85, topY],       // 5: upper-right chamfer
    ];
    for (const [x, y] of ring) {
      positions.push(x, y, z);
    }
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

  // Cap front & back ends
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
 * Builds the ribbed matte-ebonite ink feed nestled underneath the curved gold nib.
 */
function createEboniteFeedGeometry(): THREE.BufferGeometry {
  const segV = 16;
  const segU = 12;
  // [z, halfWidth, bottomY, topY] — tucked cleanly inside the curved nib shoulders!
  const stations: [number, number, number, number][] = [
    [0.0708, 0.00255, -0.00305, 0.00140],
    [0.0755, 0.00265, -0.00300, 0.00160],
    [0.0810, 0.00258, -0.00270, 0.00160],
    [0.0855, 0.00195, -0.00198, 0.00135],
    [0.0892, 0.00118, -0.00100, 0.00100],
    [0.0920, 0.00048, -0.00008, 0.00070],
  ];

  const sample = (t: number) => {
    let i = 0;
    while (i < stations.length - 2 && t > (i + 1) / (stations.length - 1)) i++;
    const step = 1 / (stations.length - 1);
    const f = Math.max(0, Math.min(1, (t - i * step) / step));
    const a = stations[i];
    const b = stations[i + 1];
    return {
      z: THREE.MathUtils.lerp(a[0], b[0], f),
      hw: THREE.MathUtils.lerp(a[1], b[1], f),
      botY: THREE.MathUtils.lerp(a[2], b[2], f),
      topY: THREE.MathUtils.lerp(a[3], b[3], f),
    };
  };

  const positions: number[] = [];
  const indices: number[] = [];
  const ringPts = segU + 1;

  for (let r = 0; r <= segV; r++) {
    const t = r / segV;
    const st = sample(t);
    // Subtle ribbed collector fin modulation along lower feed (z in 0.073..0.085)
    const inFinZone = st.z >= 0.0732 && st.z <= 0.0852;
    const finWave = inFinZone ? 0.5 + 0.5 * Math.sin((st.z - 0.0732) / 0.00135 * Math.PI * 2) : 1;
    const finScale = inFinZone ? 0.84 + 0.16 * finWave : 1;

    for (let c = 0; c <= segU; c++) {
      const a = (c / segU) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const scale = sinA < 0 ? finScale : 1;
      const x = cosA * st.hw * scale;
      const y = sinA >= 0
        ? THREE.MathUtils.lerp((st.botY + st.topY) * 0.5, st.topY, sinA)
        : THREE.MathUtils.lerp((st.botY + st.topY) * 0.5, st.botY * scale, -sinA);
      positions.push(x, y, st.z);
    }
  }

  for (let r = 0; r < segV; r++) {
    for (let c = 0; c < segU; c++) {
      const a = r * ringPts + c;
      const b = a + 1;
      const d = (r + 1) * ringPts + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface NotebookPenHandle {
  group: THREE.Group;
  triggerClick: () => void;
  update: (now: number) => void;
  isAnimating: () => boolean;
  getWorldEndpoints: (tailOut: THREE.Vector3, tipOut: THREE.Vector3) => void;
  dispose: () => void;
}

export function createNotebookPen(): NotebookPenHandle {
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

  // --- PROCEDURAL REFLECTION ENVIRONMENT & PBR TEXTURES ---
  const envMap = trackTex(createPenEnvMap());
  const lacquerRoughTex = trackTex(createLacquerRoughnessMap());
  const goldBandTex = createGoldBandTextures();
  trackTex(goldBandTex.map);
  trackTex(goldBandTex.bumpMap);
  trackTex(goldBandTex.roughnessMap);

  const nibTex = createNibTextures();
  trackTex(nibTex.map);
  trackTex(nibTex.bumpMap);
  trackTex(nibTex.roughnessMap);
  trackTex(nibTex.metalnessMap);

  const inkWindowTex = trackTex(createInkWindowTexture());
  const clipShadowTex = trackTex(createClipShadowTexture());
  const penShadowTex = trackTex(createPenContactShadowTexture());

  // --- MATERIALS ---
  // Deep mirror-gloss midnight-obsidian precious resin (echoes the navy cloth journal!)
  const mLacquer = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#0f1622',
    roughness: 0.14,
    roughnessMap: lacquerRoughTex,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.045,
    reflectivity: 0.92,
    envMap,
    envMapIntensity: 1.35,
  }));

  // Tactile satin-ebonite grip section & machined cap threads
  const mGrip = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#181c24',
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
    envMap,
    envMapIntensity: 1.05,
  }));

  // Rich polished 14k yellow gold for clip, collar rings & trim accents
  const mGoldPolished = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#e5bc6a',
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 0.35,
    clearcoatRoughness: 0.1,
    envMap,
    envMapIntensity: 1.45,
  }));

  // Engraved turned-gold central cap band
  const mGoldBand = trackMat(new THREE.MeshStandardMaterial({
    map: goldBandTex.map,
    bumpMap: goldBandTex.bumpMap,
    bumpScale: 0.00028,
    roughnessMap: goldBandTex.roughnessMap,
    roughness: 0.34,
    metalness: 0.92,
    envMap,
    envMapIntensity: 1.38,
  }));

  // Smoked translucent cognac-amber ink window with internal ink level & striated facets
  const mInkWindow = trackMat(new THREE.MeshPhysicalMaterial({
    map: inkWindowTex,
    roughness: 0.07,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.88,
    envMap,
    envMapIntensity: 1.35,
  }));

  // Dark internal ink chamber glimpsed behind the ink window
  const mInkCore = trackMat(new THREE.MeshStandardMaterial({
    color: '#0a0f1c',
    roughness: 0.18,
    metalness: 0.12,
    envMap,
    envMapIntensity: 0.6,
  }));

  // Matte-satin charcoal ebonite feed underneath the nib
  const mFeed = trackMat(new THREE.MeshStandardMaterial({
    color: '#1b1a1d',
    roughness: 0.62,
    metalness: 0.06,
    envMap,
    envMapIntensity: 0.55,
  }));

  // Photorealistic 14k two-tone engraved gold & rhodium nib
  const mNib = trackMat(new THREE.MeshStandardMaterial({
    map: nibTex.map,
    bumpMap: nibTex.bumpMap,
    bumpScale: 0.00026,
    roughnessMap: nibTex.roughnessMap,
    roughness: 0.32,
    metalnessMap: nibTex.metalnessMap,
    metalness: 0.96,
    envMap,
    envMapIntensity: 1.52,
  }));

  // Bright polished rhodium-iridium tipping ball
  const mTipping = trackMat(new THREE.MeshStandardMaterial({
    color: '#ecebe6',
    roughness: 0.08,
    metalness: 0.98,
    envMap,
    envMapIntensity: 1.6,
  }));

  // Warm ivory-champagne inlaid crown crest at cap finial
  const mCrest = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#ede3cc',
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMap,
    envMapIntensity: 0.85,
  }));

  // Subtle blurred micro-shadow ribbon hugged right beneath the pocket clip on the cap
  const mClipMicroShadow = trackMat(new THREE.MeshBasicMaterial({
    map: clipShadowTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  }));

  // Dynamic desk contact shadow
  const mShadow = trackMat(new THREE.MeshBasicMaterial({
    map: penShadowTex,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  }));

  // --- SCENE HIERARCHY ---
  // Outer group anchored on desk at y = 0; inner penBody lifts, tilts & rolls independently of shadow!
  const group = new THREE.Group();
  group.name = 'FountainPen';

  const penBody = new THREE.Group();
  penBody.name = 'FountainPenBody';
  penBody.position.set(0, PEN_REST_Y, 0);
  penBody.rotation.set(PEN_REST_PITCH, 0, 0);
  group.add(penBody);

  const RADIAL_SEGS = 40;
  const addLathe = (profile: [number, number][], material: THREE.Material, cast = true) => {
    const geometry = trackGeo(
      new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), RADIAL_SEGS)
    );
    geometry.rotateX(Math.PI / 2);
    const mesh = castRec(new THREE.Mesh(geometry, material), cast, true);
    penBody.add(mesh);
    return mesh;
  };

  // 1. Cap Finial Dome & Upper Cap Barrel (z = -0.080 .. -0.0232)
  addLathe([
    [0.0000, -0.0802],
    [0.0019, -0.0799],
    [0.0036, -0.0789],
    [0.0049, -0.0770],
    [0.00565, -0.0742],
    [0.00595, -0.0715],
    [0.00615, -0.0680],
    [0.00655, -0.0590],
    [0.00690, -0.0440],
    [0.00695, -0.0300],
    [0.00686, -0.0234],
  ], mLacquer);

  // Subtle inlaid ivory finial medallion at crown apex
  const crest = castRec(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.00205, 20, 12)), mCrest), false, true);
  crest.scale.set(1, 1, 0.32);
  crest.position.set(0, 0, -0.0798);
  penBody.add(crest);

  // Delicate precision-chamfered gold finial collar & clip mounting ring
  addLathe([
    [0.00592, -0.0706],
    [0.00614, -0.0703],
    [0.00626, -0.0694],
    [0.00626, -0.0680],
    [0.00610, -0.0676],
  ], mGoldPolished);

  // 2. Sculpted Arched Gold Pocket Clip + Blurred Micro-Shadow Strip (rolled toward open book & lamp!)
  const clipGroup = new THREE.Group();
  clipGroup.rotation.z = 0.44;
  const clipMesh = castRec(new THREE.Mesh(trackGeo(createPocketClipGeometry()), mGoldPolished));
  clipGroup.add(clipMesh);

  // Soft blurred micro-shadow strip resting right on the cap surface offset slightly away from lamp
  const clipShadowGeo = trackGeo(new THREE.PlaneGeometry(0.0038, 0.042));
  clipShadowGeo.rotateX(-Math.PI / 2);
  const clipShadow = new THREE.Mesh(clipShadowGeo, mClipMicroShadow);
  clipShadow.position.set(0.00105, 0.00702, -0.0485);
  clipShadow.rotation.z = -0.14;
  clipGroup.add(clipShadow);
  penBody.add(clipGroup);

  // 3. Triple Stepped Gold Cap Bands (narrow -> lacquer reveal -> wide engraved band -> reveal -> lower lip ring)
  addLathe([
    [0.00684, -0.0235],
    [0.00700, -0.0232],
    [0.00700, -0.0222],
    [0.00682, -0.0219],
  ], mGoldPolished);
  addLathe([
    [0.00680, -0.0220],
    [0.00680, -0.0211],
  ], mLacquer);
  addLathe([
    [0.00682, -0.0212],
    [0.00712, -0.0208],
    [0.00712, -0.0174],
    [0.00682, -0.0170],
  ], mGoldBand);
  addLathe([
    [0.00678, -0.0171],
    [0.00678, -0.0161],
  ], mLacquer);
  addLathe([
    [0.00676, -0.0162],
    [0.00696, -0.0159],
    [0.00696, -0.0149],
    [0.00668, -0.0145],
  ], mGoldPolished);

  // Clean beveled cap-lip transition down onto the exposed barrel
  addLathe([
    [0.00668, -0.0145],
    [0.00588, -0.0141],
    [0.00588, -0.0135],
  ], mGrip);

  // 4. Exposed Glossy Lacquer Barrel (z = -0.0138 .. +0.0352)
  addLathe([
    [0.00588, -0.0138],
    [0.00584, 0.0020],
    [0.00568, 0.0200],
    [0.00548, 0.0352],
  ], mLacquer);

  // 5. Translucent Smoked-Amber Ink Window + Inner Ink Chamber + Hairline Flanking Gold Rings
  addLathe([
    [0.00546, 0.0350],
    [0.00558, 0.0353],
    [0.00558, 0.0360],
    [0.00540, 0.0362],
  ], mGoldPolished);
  // Dark inner ink core visible slightly through amber window
  addLathe([
    [0.00465, 0.0360],
    [0.00465, 0.0410],
  ], mInkCore, false);
  // Smoked translucent amber window sleeve
  addLathe([
    [0.00538, 0.0360],
    [0.00534, 0.0410],
  ], mInkWindow, false);
  // Lower clutch gold collar ring
  addLathe([
    [0.00534, 0.0408],
    [0.00554, 0.0412],
    [0.00554, 0.0436],
    [0.00525, 0.0442],
    [0.00496, 0.0446],
  ], mGoldPolished);

  // 6. Machined Micro Cap-Threads (5 crisp physical thread ridges!)
  const threadProfile: [number, number][] = [[0.00494, 0.0446]];
  const threadStart = 0.0452;
  const threadPitch = 0.00125;
  for (let i = 0; i < 5; i++) {
    const z0 = threadStart + i * threadPitch;
    threadProfile.push(
      [0.00494, z0],
      [0.00522, z0 + threadPitch * 0.42],
      [0.00522, z0 + threadPitch * 0.58],
      [0.00494, z0 + threadPitch * 0.96],
    );
  }
  threadProfile.push([0.00486, threadStart + 5 * threadPitch + 0.0005]);
  addLathe(threadProfile, mGrip);

  // 7. Ergonomic Concave Satin-Ebonite Grip Section & Gold Nib Collar Ring
  addLathe([
    [0.00486, 0.0519],
    [0.00456, 0.0555],
    [0.00422, 0.0600],
    [0.00406, 0.0645], // gentle ergonomic waist
    [0.00414, 0.0682],
    [0.00438, 0.0710], // subtle finger-stop flare
    [0.00432, 0.0718],
  ], mGrip);

  // Front gold nib-collar ring & recessed socket bezel
  addLathe([
    [0.00434, 0.0715],
    [0.00446, 0.0719],
    [0.00446, 0.0732],
    [0.00422, 0.0736],
    [0.00348, 0.0734],
    [0.00335, 0.0712],
  ], mGoldPolished);

  // 8. Ribbed Matte-Ebonite Ink Feed nestled beneath the nib
  const feedMesh = castRec(new THREE.Mesh(trackGeo(createEboniteFeedGeometry()), mFeed));
  penBody.add(feedMesh);

  // 9. Photorealistic Curved 3D 14k Two-Tone Engraved Gold Nib
  const nibMesh = castRec(new THREE.Mesh(trackGeo(createCurvedNibGeometry()), mNib));
  penBody.add(nibMesh);

  // 10. Polished Rhodium-Iridium Tipping Pellet at the precision point
  const tipping = castRec(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.00050, 14, 10)), mTipping), false, true);
  tipping.scale.set(0.95, 0.78, 1.32);
  tipping.position.set(0, 0.00084, 0.0968);
  penBody.add(tipping);

  // --- DYNAMIC LAYERED CONTACT SHADOW ON THE OAK DESK ---
  const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.038, 0.214)), mShadow);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0.0026, 0.00045, 0.010);
  group.add(shadowPlane);

  // --- ANIMATION CONTROLLER (Smooth C1 flourish + blendable re-trigger!) ---
  let animStart = -Infinity;
  let animating = false;
  let currentPose: PenPose = { x: 0, y: PEN_REST_Y, z: 0, pitch: PEN_REST_PITCH, yaw: 0, roll: 0, lift: 0 };
  let blendFrom: PenPose | null = null;

  function applyPose(pose: PenPose) {
    currentPose = pose;
    penBody.position.set(pose.x, pose.y, pose.z);
    penBody.rotation.set(pose.pitch, pose.yaw, pose.roll);

    // Shadow softens, spreads slightly, and shifts away gently as pen lifts above the oak desk!
    const liftNorm = THREE.MathUtils.clamp(pose.lift / 0.021, 0, 1);
    shadowPlane.position.set(
      0.0026 + pose.x + liftNorm * 0.0068,
      0.00045,
      0.010 + pose.z + liftNorm * 0.0052,
    );
    shadowPlane.rotation.y = pose.yaw * 0.85;
    shadowPlane.scale.set(1 + liftNorm * 0.42, 1 + liftNorm * 0.09, 1);
    mShadow.opacity = THREE.MathUtils.lerp(0.76, 0.28, liftNorm);
  }

  function triggerClick() {
    const now = performance.now();
    // If re-clicked mid-animation, smoothly blend from current pose with zero pop!
    blendFrom = animating ? { ...currentPose } : null;
    animStart = now;
    animating = true;
  }

  function update(now: number) {
    if (!animating) return;
    const elapsed = now - animStart;
    if (elapsed >= PEN_ANIM_DURATION_MS) {
      animating = false;
      blendFrom = null;
      applyPose(evaluatePenAnimation(1));
      return;
    }

    const u = Math.max(0, elapsed / PEN_ANIM_DURATION_MS);
    const target = evaluatePenAnimation(u);

    if (blendFrom && elapsed < 140) {
      const b = THREE.MathUtils.smoothstep(elapsed / 140, 0, 1);
      applyPose({
        x: THREE.MathUtils.lerp(blendFrom.x, target.x, b),
        y: THREE.MathUtils.lerp(blendFrom.y, target.y, b),
        z: THREE.MathUtils.lerp(blendFrom.z, target.z, b),
        pitch: THREE.MathUtils.lerp(blendFrom.pitch, target.pitch, b),
        yaw: THREE.MathUtils.lerp(blendFrom.yaw, target.yaw, b),
        roll: THREE.MathUtils.lerp(blendFrom.roll, target.roll, b),
        lift: THREE.MathUtils.lerp(blendFrom.lift, target.lift, b),
      });
    } else {
      blendFrom = null;
      applyPose(target);
    }
  }

  function getWorldEndpoints(tailOut: THREE.Vector3, tipOut: THREE.Vector3) {
    group.updateWorldMatrix(true, false);
    tailOut.set(0, PEN_REST_Y, PEN_TAIL_Z).applyMatrix4(group.matrixWorld);
    tipOut.set(0, PEN_REST_Y, PEN_TIP_Z).applyMatrix4(group.matrixWorld);
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return {
    group,
    triggerClick,
    update,
    isAnimating: () => animating,
    getWorldEndpoints,
    dispose,
  };
}
