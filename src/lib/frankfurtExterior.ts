import type { TimePhase } from './frankfurtTime';

/**
 * Handcrafted, multi-layered Frankfurt am Main Altbau exterior painter.
 * Produces 4 depth-separated painterly layers (Sky, Far Skyline & Atmospheric
 * Rooftops, Midground Gründerzeit Altbau streetscape, and Foreground Courtyard
 * Linden Branches) shared by both the 3D Stencil-Portal Parallax Window and
 * the 2D Isometric Window.
 */

interface ExteriorPalette {
  skyStops: [number, string][];
  horizonGlow: string;
  sunOrMoonColor: string;
  cloudLightRgba: [number, number, number];
  cloudShadowRgba: [number, number, number];
  cloudAlpha: number;
  starsAlpha: number;
  birdsAlpha: number;
  // Layer 1: Far horizon, Kaiserdom, Mainhattan & secondary distant European roofs
  farTowersFill: string;
  farTowersHighlight: string;
  farMidRoofsFill: string;
  farMidFacadeFill: string;
  farRoofsFill: string;
  farMistTop: string;
  farMistBottom: string;
  farLightPinpricks: number;
  beaconAlpha: number;
  // Layer 2: Midground Altbau facades
  facades: {
    ochre: [string, string];
    sandstone: [string, string];
    cream: [string, string];
    taupe: [string, string];
    sagePlaster: [string, string];
    warmTerracotta: [string, string];
  };
  stoneTrim: string;
  stoneTrimShadow: string;
  slateRoof: [string, string];
  clayRoof: [string, string];
  copperRoof: [string, string];
  shutterDark: string;
  shutterOlive: string;
  shutterSlate: string;
  ironColor: string;
  castShadow: string;
  rimHighlight: string;
  glassUnlitTop: string;
  glassUnlitBottom: string;
  glassSheen: string;
  mullionColor: string;
  streetGlow: string;
  midHazeOverlay: string;
  // Layer 3: Foreground courtyard tree & close eave
  barkColor: string;
  leafDeep: string;
  leafMid: string;
  leafHighlight: string;
  foreRoof: string;
}

const PALETTES: Record<TimePhase, ExteriorPalette> = {
  morning: {
    skyStops: [
      [0.0, '#82ABD0'],
      [0.32, '#B6CFE0'],
      [0.64, '#E8DEC6'],
      [0.88, '#F6D39E'],
      [1.0, '#F8DBAE'],
    ],
    horizonGlow: 'rgba(255, 224, 156, 0.62)',
    sunOrMoonColor: '#FFF4D4',
    cloudLightRgba: [255, 248, 232],
    cloudShadowRgba: [198, 186, 200],
    cloudAlpha: 0.72,
    starsAlpha: 0,
    birdsAlpha: 0.68,
    farTowersFill: '#B9AEBA',
    farTowersHighlight: '#E3CBB4',
    farMidRoofsFill: '#A799A1',
    farMidFacadeFill: '#CBB8AC',
    farRoofsFill: '#9B8F9A',
    farMistTop: 'rgba(248, 225, 188, 0.08)',
    farMistBottom: 'rgba(250, 224, 182, 0.56)',
    farLightPinpricks: 0,
    beaconAlpha: 0,
    facades: {
      ochre: ['#E0B57A', '#BE925D'],
      sandstone: ['#CB8C79', '#A56C5C'],
      cream: ['#EDE1CA', '#CCC0AA'],
      taupe: ['#CCC0AC', '#ABA08F'],
      sagePlaster: ['#C5C2AC', '#A3A18F'],
      warmTerracotta: ['#D49573', '#AE7355'],
    },
    stoneTrim: '#F6EDDD',
    stoneTrimShadow: '#B9AA98',
    slateRoof: ['#5B6878', '#8F9BA9'],
    clayRoof: ['#BC6B4F', '#DF9573'],
    copperRoof: ['#6E978A', '#9BC1B3'],
    shutterDark: '#4D5C50',
    shutterOlive: '#64765C',
    shutterSlate: '#596A78',
    ironColor: '#363230',
    castShadow: 'rgba(84, 78, 102, 0.24)',
    rimHighlight: 'rgba(255, 242, 204, 0.56)',
    glassUnlitTop: '#7F9AB0',
    glassUnlitBottom: '#4D6072',
    glassSheen: 'rgba(255, 245, 218, 0.38)',
    mullionColor: '#F3EBDC',
    streetGlow: 'rgba(255, 218, 156, 0.18)',
    midHazeOverlay: 'rgba(248, 226, 192, 0.11)',
    barkColor: '#4B3E35',
    leafDeep: '#556C48',
    leafMid: '#76905D',
    leafHighlight: '#DCC67C',
    foreRoof: '#525D6B',
  },

  afternoon: {
    skyStops: [
      [0.0, '#6698C7'],
      [0.36, '#96BDDB'],
      [0.72, '#CCE0EA'],
      [1.0, '#E8EFF2'],
    ],
    horizonGlow: 'rgba(244, 250, 253, 0.48)',
    sunOrMoonColor: '#FFFCF2',
    cloudLightRgba: [253, 254, 253],
    cloudShadowRgba: [179, 200, 218],
    cloudAlpha: 0.78,
    starsAlpha: 0,
    birdsAlpha: 0.5,
    farTowersFill: '#9CB2C5',
    farTowersHighlight: '#C5D5E2',
    farMidRoofsFill: '#8BA0B1',
    farMidFacadeFill: '#BCC8D0',
    farRoofsFill: '#859AA9',
    farMistTop: 'rgba(222, 236, 245, 0.06)',
    farMistBottom: 'rgba(226, 238, 246, 0.54)',
    farLightPinpricks: 0,
    beaconAlpha: 0,
    facades: {
      ochre: ['#D6AE75', '#B58F5C'],
      sandstone: ['#C18473', '#9F695B'],
      cream: ['#E7DBC6', '#C8BCAA'],
      taupe: ['#C6BAAA', '#A59A8B'],
      sagePlaster: ['#BEC0AC', '#9FA290'],
      warmTerracotta: ['#CC8E6F', '#A86F54'],
    },
    stoneTrim: '#F2ECE0',
    stoneTrimShadow: '#AFA69A',
    slateRoof: ['#525F6E', '#7B8A9A'],
    clayRoof: ['#AE614B', '#CC7F66'],
    copperRoof: ['#618B7F', '#86AEA2'],
    shutterDark: '#44574A',
    shutterOlive: '#5B6F56',
    shutterSlate: '#4E6274',
    ironColor: '#2F3033',
    castShadow: 'rgba(54, 68, 86, 0.22)',
    rimHighlight: 'rgba(255, 252, 242, 0.36)',
    glassUnlitTop: '#6C8AA4',
    glassUnlitBottom: '#3E5163',
    glassSheen: 'rgba(236, 246, 255, 0.34)',
    mullionColor: '#F3EFE6',
    streetGlow: 'rgba(255, 255, 255, 0.0)',
    midHazeOverlay: 'rgba(216, 232, 244, 0.08)',
    barkColor: '#433831',
    leafDeep: '#48633F',
    leafMid: '#648352',
    leafHighlight: '#92AC76',
    foreRoof: '#495564',
  },

  twilight: {
    skyStops: [
      [0.0, '#223359'],
      [0.28, '#46517A'],
      [0.56, '#966A82'],
      [0.78, '#CC8B8B'],
      [1.0, '#E6AE90'],
    ],
    horizonGlow: 'rgba(238, 166, 142, 0.48)',
    sunOrMoonColor: '#F6CBB0',
    cloudLightRgba: [228, 164, 158],
    cloudShadowRgba: [80, 76, 114],
    cloudAlpha: 0.64,
    starsAlpha: 0.52,
    birdsAlpha: 0.25,
    farTowersFill: '#494E70',
    farTowersHighlight: '#9B758A',
    farMidRoofsFill: '#3F4462',
    farMidFacadeFill: '#615974',
    farRoofsFill: '#373C58',
    farMistTop: 'rgba(188, 130, 144, 0.05)',
    farMistBottom: 'rgba(214, 146, 144, 0.46)',
    farLightPinpricks: 0.55,
    beaconAlpha: 0.85,
    facades: {
      ochre: ['#826A6A', '#604E56'],
      sandstone: ['#765965', '#584350'],
      cream: ['#8E818B', '#6C6270'],
      taupe: ['#6E6878', '#524E60'],
      sagePlaster: ['#686D7B', '#4D5363'],
      warmTerracotta: ['#7C5E64', '#5C4650'],
    },
    stoneTrim: '#A698A3',
    stoneTrimShadow: '#494456',
    slateRoof: ['#2D364D', '#67607E'],
    clayRoof: ['#5F4550', '#94676D'],
    copperRoof: ['#3E5A63', '#6A8289'],
    shutterDark: '#2E3645',
    shutterOlive: '#38414C',
    shutterSlate: '#303D52',
    ironColor: '#1E202B',
    castShadow: 'rgba(28, 28, 48, 0.34)',
    rimHighlight: 'rgba(242, 178, 164, 0.36)',
    glassUnlitTop: '#3E4D70',
    glassUnlitBottom: '#222A40',
    glassSheen: 'rgba(226, 160, 162, 0.22)',
    mullionColor: '#9A919C',
    streetGlow: 'rgba(244, 176, 98, 0.24)',
    midHazeOverlay: 'rgba(136, 96, 118, 0.09)',
    barkColor: '#221E2B',
    leafDeep: '#22263A',
    leafMid: '#31364E',
    leafHighlight: '#725E76',
    foreRoof: '#252B3D',
  },

  midnight: {
    skyStops: [
      [0.0, '#060D1E'],
      [0.34, '#0D1A36'],
      [0.7, '#16294E'],
      [1.0, '#233C68'],
    ],
    horizonGlow: 'rgba(56, 86, 136, 0.36)',
    sunOrMoonColor: '#F6F0DF',
    cloudLightRgba: [46, 70, 108],
    cloudShadowRgba: [12, 22, 44],
    cloudAlpha: 0.36,
    starsAlpha: 0.96,
    birdsAlpha: 0,
    farTowersFill: '#121E38',
    farTowersHighlight: '#324B74',
    farMidRoofsFill: '#0F1930',
    farMidFacadeFill: '#1A2948',
    farRoofsFill: '#0D162B',
    farMistTop: 'rgba(26, 46, 82, 0.04)',
    farMistBottom: 'rgba(36, 62, 106, 0.46)',
    farLightPinpricks: 0.94,
    beaconAlpha: 1.0,
    facades: {
      ochre: ['#252E44', '#182032'],
      sandstone: ['#24293F', '#181C2E'],
      cream: ['#2B354D', '#1D2538'],
      taupe: ['#212B40', '#161E2F'],
      sagePlaster: ['#1F2B3E', '#151E2E'],
      warmTerracotta: ['#262B40', '#191D2E'],
    },
    stoneTrim: '#3E4E6D',
    stoneTrimShadow: '#121827',
    slateRoof: ['#11192C', '#3C5278'],
    clayRoof: ['#1E2235', '#3E4663'],
    copperRoof: ['#182C3C', '#385970'],
    shutterDark: '#121928',
    shutterOlive: '#151E2C',
    shutterSlate: '#141E30',
    ironColor: '#0A0F1A',
    castShadow: 'rgba(6, 10, 20, 0.45)',
    rimHighlight: 'rgba(158, 190, 236, 0.26)',
    glassUnlitTop: '#16243D',
    glassUnlitBottom: '#0B1222',
    glassSheen: 'rgba(150, 186, 234, 0.16)',
    mullionColor: '#4A5D7E',
    streetGlow: 'rgba(232, 166, 86, 0.18)',
    midHazeOverlay: 'rgba(18, 32, 58, 0.11)',
    barkColor: '#0A101D',
    leafDeep: '#0B1222',
    leafMid: '#131F36',
    leafHighlight: '#2F466B',
    foreRoof: '#101829',
  },
};

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function paintSubtleWashGrain(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, alpha: number) {
  const rng = makeRng(seed);
  ctx.save();
  for (let i = 0; i < 650; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 1 + rng() * 2.2;
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,250,240,${alpha})` : `rgba(28,24,34,${alpha * 0.72})`;
    ctx.fillRect(x, y, r, r);
  }
  ctx.restore();
}

/** Soft feathered watercolor cloud — radial-gradient puffs with zero hard sticker edges! */
function drawSoftCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scaleX: number,
  scaleY: number,
  lightRgb: [number, number, number],
  shadowRgb: [number, number, number],
  alpha: number,
  seed: number
) {
  const rng = makeRng(seed);
  ctx.save();

  const drawFeatherPuff = (px: number, py: number, rx: number, ry: number, rgb: [number, number, number], a: number) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, ry / Math.max(1, rx));
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`);
    g.addColorStop(0.55, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a * 0.55})`);
    g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const puffs = 8;
  for (let i = 0; i < puffs; i++) {
    const t = i / (puffs - 1) - 0.5;
    const env = Math.max(0.25, 1 - Math.abs(t) * 1.45);
    const px = cx + t * scaleX * 1.65 + (rng() - 0.5) * scaleX * 0.16;
    const py = cy + scaleY * 0.18 + Math.abs(t) * scaleY * 0.16;
    const rx = scaleX * (0.28 + env * 0.24);
    const ry = scaleY * (0.32 + env * 0.24);
    drawFeatherPuff(px, py, rx, ry, shadowRgb, alpha * 0.62);
  }
  for (let i = 0; i < puffs; i++) {
    const t = i / (puffs - 1) - 0.5;
    const env = Math.max(0.25, 1 - Math.abs(t) * 1.5);
    const px = cx + t * scaleX * 1.5 + (rng() - 0.5) * scaleX * 0.14;
    const py = cy - env * scaleY * 0.22;
    const rx = scaleX * (0.25 + env * 0.24);
    const ry = scaleY * (0.28 + env * 0.26);
    drawFeatherPuff(px, py, rx, ry, lightRgb, alpha * 0.85);
  }

  ctx.restore();
}

/** Clean offscreen crescent moon with zero dark shadow circle overlapping the lunar halo! */
function drawCleanCrescentMoon(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  mr: number,
  color: string
) {
  // Soft layered lunar atmospheric halo
  const aura = ctx.createRadialGradient(mx, my, mr * 0.45, mx, my, mr * 5.8);
  aura.addColorStop(0, 'rgba(235, 240, 252, 0.34)');
  aura.addColorStop(0.38, 'rgba(136, 170, 224, 0.15)');
  aura.addColorStop(1, 'rgba(20, 36, 70, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Render crisp crescent on a tiny scratch canvas using destination-out so transparency is 100% pure!
  const size = Math.ceil(mr * 3);
  const mc = document.createElement('canvas');
  mc.width = size;
  mc.height = size;
  const mctx = mc.getContext('2d');
  if (!mctx) return;
  const c = size / 2;
  mctx.fillStyle = color;
  mctx.beginPath();
  mctx.arc(c, c, mr, 0, Math.PI * 2);
  mctx.fill();
  mctx.globalCompositeOperation = 'destination-out';
  mctx.beginPath();
  mctx.arc(c + mr * 0.44, c - mr * 0.16, mr * 0.88, 0, Math.PI * 2);
  mctx.fill();

  ctx.drawImage(mc, mx - c, my - c);
}

// ============================================================================
// LAYER 0: PAINTERLY SKY, SOFT FEATHERED CLOUDS, STARS, MOON / MORNING SUN
// ============================================================================
export function renderSkyLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  phase: TimePhase
) {
  const pal = PALETTES[phase];
  ctx.clearRect(0, 0, w, h);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.86);
  for (const [stop, col] of pal.skyStops) {
    skyGrad.addColorStop(stop, col);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft directional horizon glow
  const glowX = phase === 'morning' ? w * 0.44 : phase === 'twilight' ? w * 0.36 : w * 0.38;
  const glowY = h * 0.66;
  const radGlow = ctx.createRadialGradient(glowX, glowY, w * 0.02, glowX, glowY, w * 0.44);
  radGlow.addColorStop(0, pal.horizonGlow);
  radGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = radGlow;
  ctx.fillRect(0, 0, w, h);

  // Soft golden morning sunlight radiance (dreamy low golden sun)
  if (phase === 'morning') {
    const sx = w * 0.44;
    const sy = h * 0.42;
    const sunHalo = ctx.createRadialGradient(sx, sy, 2, sx, sy, w * 0.15);
    sunHalo.addColorStop(0, 'rgba(255, 248, 220, 0.86)');
    sunHalo.addColorStop(0.28, 'rgba(255, 226, 166, 0.44)');
    sunHalo.addColorStop(1, 'rgba(255, 218, 152, 0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(0, 0, w, h);
  }

  // Stars for twilight & midnight
  if (pal.starsAlpha > 0) {
    const rng = makeRng(9041);
    ctx.save();
    for (let i = 0; i < 185; i++) {
      const sx = rng() * w;
      const sy = rng() * h * 0.58;
      const fadeByHeight = Math.max(0, 1 - sy / (h * 0.6));
      const mag = 0.45 + rng() * 1.4;
      const tint = rng();
      ctx.fillStyle = tint > 0.78 ? '#D8E7FF' : tint > 0.45 ? '#FFF9EA' : '#FBE4C2';
      ctx.globalAlpha = pal.starsAlpha * fadeByHeight * (0.38 + rng() * 0.62);
      ctx.beginPath();
      ctx.arc(sx, sy, mag, 0, Math.PI * 2);
      ctx.fill();
      if (mag > 1.5 && phase === 'midnight') {
        ctx.globalAlpha *= 0.42;
        ctx.beginPath();
        ctx.arc(sx, sy, mag * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Clean pearlescent crescent moon in open upper-right transom sky (clear of tree & spires!)
  if (phase === 'midnight') {
    drawCleanCrescentMoon(ctx, w * 0.395, h * 0.315, Math.min(w, h) * 0.032, pal.sunOrMoonColor);
  }

  // Soft watercolor clouds — wispy stratocumulus ribbons at twilight, airy cumulus in daytime
  const cloudSpecs: [number, number, number, number, number][] = [
    [0.14, 0.36, 0.09, 0.042, 11],
    [0.27, 0.37, 0.095, 0.044, 22],
    [0.41, 0.33, 0.105, 0.046, 33],
    [0.54, 0.41, 0.09, 0.038, 44],
    [0.69, 0.35, 0.1, 0.044, 55],
    [0.84, 0.39, 0.09, 0.04, 66],
    [0.33, 0.47, 0.085, 0.028, 77],
  ];
  for (const [cx, cy, sx, sy, seed] of cloudSpecs) {
    drawSoftCloud(
      ctx,
      w * cx,
      h * cy,
      w * sx,
      h * (phase === 'twilight' ? sy * 0.56 : sy),
      pal.cloudLightRgba,
      pal.cloudShadowRgba,
      pal.cloudAlpha,
      seed
    );
  }

  // Delicate distant swifts gliding across the Frankfurt sky
  if (pal.birdsAlpha > 0) {
    ctx.save();
    ctx.strokeStyle = phase === 'twilight' ? '#3B3958' : '#586A7D';
    ctx.lineWidth = Math.max(1.1, w * 0.0013);
    ctx.lineCap = 'round';
    ctx.globalAlpha = pal.birdsAlpha;
    const birds: [number, number, number][] = [
      [0.315, 0.355, 6.8],
      [0.338, 0.338, 5.2],
      [0.355, 0.366, 4.4],
      [0.465, 0.375, 5.8],
      [0.486, 0.362, 4.5],
    ];
    for (const [bx, by, bs] of birds) {
      const x = w * bx;
      const y = h * by;
      ctx.beginPath();
      ctx.moveTo(x - bs, y + bs * 0.15);
      ctx.quadraticCurveTo(x - bs * 0.4, y - bs * 0.42, x, y);
      ctx.quadraticCurveTo(x + bs * 0.4, y - bs * 0.42, x + bs, y + bs * 0.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  paintSubtleWashGrain(ctx, w, h, 101, 0.022);
}

// ============================================================================
// LAYER 1: FAR FRANKFURT SKYLINE (KAISERDOM + MAINHATTAN) + SECONDARY ROOF ROW
// ============================================================================
export function renderFarSkylineLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  phase: TimePhase
) {
  const pal = PALETTES[phase];
  ctx.clearRect(0, 0, w, h);

  const horizonY = h * 0.51;

  // 1A. Hazy distant Mainhattan skyline silhouettes rising cleanly above the roofs
  ctx.save();
  ctx.fillStyle = pal.farTowersFill;

  const drawMesseturm = (cx: number, baseY: number, bw: number, bh: number) => {
    ctx.beginPath();
    ctx.moveTo(cx - bw * 0.5, baseY);
    ctx.lineTo(cx - bw * 0.5, baseY - bh * 0.72);
    ctx.lineTo(cx - bw * 0.38, baseY - bh * 0.74);
    ctx.lineTo(cx - bw * 0.36, baseY - bh * 0.84);
    ctx.lineTo(cx, baseY - bh);
    ctx.lineTo(cx + bw * 0.36, baseY - bh * 0.84);
    ctx.lineTo(cx + bw * 0.38, baseY - bh * 0.74);
    ctx.lineTo(cx + bw * 0.5, baseY - bh * 0.72);
    ctx.lineTo(cx + bw * 0.5, baseY);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit / moonlit right edge highlight
    ctx.fillStyle = pal.farTowersHighlight;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - bh);
    ctx.lineTo(cx + bw * 0.36, baseY - bh * 0.84);
    ctx.lineTo(cx + bw * 0.5, baseY - bh * 0.72);
    ctx.lineTo(cx + bw * 0.5, baseY);
    ctx.lineTo(cx + bw * 0.14, baseY);
    ctx.lineTo(cx + bw * 0.14, baseY - bh * 0.76);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.farTowersFill;
  };

  const drawCommerzbank = (cx: number, baseY: number, bw: number, bh: number) => {
    ctx.beginPath();
    ctx.moveTo(cx - bw * 0.5, baseY);
    ctx.lineTo(cx - bw * 0.5, baseY - bh * 0.78);
    ctx.lineTo(cx - bw * 0.16, baseY - bh * 0.9);
    ctx.lineTo(cx - bw * 0.04, baseY - bh * 0.9);
    ctx.lineTo(cx, baseY - bh);
    ctx.lineTo(cx + bw * 0.04, baseY - bh * 0.9);
    ctx.lineTo(cx + bw * 0.5, baseY - bh * 0.74);
    ctx.lineTo(cx + bw * 0.5, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.farTowersHighlight;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(cx + bw * 0.12, baseY - bh * 0.82, bw * 0.36, bh * 0.82);
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.farTowersFill;
  };

  const drawMainTower = (cx: number, baseY: number, bw: number, bh: number) => {
    ctx.fillRect(cx - bw * 0.5, baseY - bh * 0.86, bw, bh * 0.86);
    ctx.fillRect(cx - bw * 0.25, baseY - bh * 0.92, bw * 0.5, bh * 0.07);
    ctx.fillRect(cx - bw * 0.04, baseY - bh, bw * 0.08, bh * 0.1);
  };

  const drawEuropaturm = (cx: number, baseY: number, bh: number) => {
    ctx.fillRect(cx - 2.2, baseY - bh * 0.84, 4.4, bh * 0.84);
    ctx.beginPath();
    ctx.ellipse(cx, baseY - bh * 0.68, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, baseY - bh * 0.62, 7.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 1, baseY - bh, 2, bh * 0.18);
  };

  // Distant Frankfurt skyline silhouette rising clearly above the midground roofs!
  drawEuropaturm(w * 0.14, horizonY + h * 0.02, h * 0.27);
  drawMainTower(w * 0.405, horizonY + h * 0.03, w * 0.021, h * 0.23);
  drawCommerzbank(w * 0.438, horizonY + h * 0.03, w * 0.027, h * 0.31);
  drawMesseturm(w * 0.474, horizonY + h * 0.03, w * 0.025, h * 0.29);
  drawMainTower(w * 0.506, horizonY + h * 0.03, w * 0.02, h * 0.21);
  drawMainTower(w * 0.534, horizonY + h * 0.03, w * 0.018, h * 0.17);
  // Secondary distant clusters for wide 3D orbit
  drawMainTower(w * 0.72, horizonY + h * 0.03, w * 0.02, h * 0.19);
  drawMesseturm(w * 0.755, horizonY + h * 0.03, w * 0.022, h * 0.23);

  // Faint distant tower office lights & red aviation beacons at twilight / midnight
  if (pal.farLightPinpricks > 0) {
    const rng = makeRng(4412);
    ctx.fillStyle = phase === 'midnight' ? 'rgba(245, 224, 182, 0.48)' : 'rgba(255, 218, 165, 0.38)';
    const towerBands: [number, number, number, number][] = [
      [w * 0.398, horizonY - h * 0.16, w * 0.015, h * 0.17],
      [w * 0.428, horizonY - h * 0.22, w * 0.019, h * 0.22],
      [w * 0.464, horizonY - h * 0.2, w * 0.017, h * 0.2],
      [w * 0.498, horizonY - h * 0.14, w * 0.014, h * 0.15],
    ];
    for (const [tx, ty, tw, th] of towerBands) {
      for (let i = 0; i < 18; i++) {
        if (rng() < pal.farLightPinpricks * 0.62) {
          ctx.fillRect(tx + rng() * tw, ty + rng() * th, 1.6, 1.5);
        }
      }
    }
  }
  if (pal.beaconAlpha > 0) {
    ctx.fillStyle = `rgba(232, 92, 86, ${pal.beaconAlpha * 0.85})`;
    for (const [bx, by] of [
      [w * 0.438, horizonY + h * 0.03 - h * 0.31],
      [w * 0.474, horizonY + h * 0.03 - h * 0.29],
      [w * 0.14, horizonY + h * 0.02 - h * 0.27],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 1B. Iconic Frankfurt Kaiserdom (St. Bartholomäus) Gothic cathedral spire!
  ctx.fillStyle = pal.farTowersFill;
  const drawKaiserdom = (cx: number, baseY: number, scale: number) => {
    ctx.beginPath();
    ctx.moveTo(cx - 22 * scale, baseY);
    ctx.lineTo(cx - 22 * scale, baseY - 62 * scale);
    ctx.lineTo(cx - 17 * scale, baseY - 66 * scale);
    ctx.lineTo(cx - 16 * scale, baseY - 108 * scale);
    ctx.lineTo(cx - 20 * scale, baseY - 112 * scale);
    ctx.lineTo(cx - 13 * scale, baseY - 136 * scale);
    ctx.quadraticCurveTo(cx - 11 * scale, baseY - 158 * scale, cx, baseY - 176 * scale);
    ctx.quadraticCurveTo(cx + 11 * scale, baseY - 158 * scale, cx + 13 * scale, baseY - 136 * scale);
    ctx.lineTo(cx + 20 * scale, baseY - 112 * scale);
    ctx.lineTo(cx + 16 * scale, baseY - 108 * scale);
    ctx.lineTo(cx + 17 * scale, baseY - 66 * scale);
    ctx.lineTo(cx + 22 * scale, baseY - 62 * scale);
    ctx.lineTo(cx + 22 * scale, baseY);
    ctx.closePath();
    ctx.fill();
    // Gothic pinnacle & finial cross
    ctx.fillRect(cx - 1.1 * scale, baseY - 190 * scale, 2.2 * scale, 16 * scale);
    ctx.fillRect(cx - 5 * scale, baseY - 185 * scale, 10 * scale, 2.0 * scale);
    // Warm sunlit / moonlit edge catch on spire crown
    ctx.fillStyle = pal.farTowersHighlight;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 176 * scale);
    ctx.quadraticCurveTo(cx + 11 * scale, baseY - 158 * scale, cx + 13 * scale, baseY - 136 * scale);
    ctx.lineTo(cx + 16 * scale, baseY - 108 * scale);
    ctx.lineTo(cx + 16 * scale, baseY - 66 * scale);
    ctx.lineTo(cx + 3 * scale, baseY - 66 * scale);
    ctx.lineTo(cx + 3 * scale, baseY - 140 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.farTowersFill;
  };
  drawKaiserdom(w * 0.285, horizonY + h * 0.06, (h / 640) * 1.02);

  // Secondary slender Nordend parish church spire to the right (~u = 0.62)
  const spX = w * 0.625;
  const spY = horizonY + h * 0.05;
  ctx.beginPath();
  ctx.moveTo(spX - 11, spY);
  ctx.lineTo(spX - 9, spY - h * 0.12);
  ctx.lineTo(spX, spY - h * 0.235);
  ctx.lineTo(spX + 9, spY - h * 0.12);
  ctx.lineTo(spX + 11, spY);
  ctx.closePath();
  ctx.fill();

  // 1C. Intermediate-distance European rooftop terrace (layered behind our hero Altbau row!)
  const midBackRoofs: [number, number, number, number, 'mansard' | 'gable'][] = [
    [0.02, 0.14, 0.49, 0.41, 'mansard'],
    [0.13, 0.26, 0.47, 0.39, 'gable'],
    [0.24, 0.38, 0.48, 0.4, 'mansard'],
    [0.36, 0.49, 0.46, 0.385, 'gable'],
    [0.48, 0.61, 0.485, 0.4, 'mansard'],
    [0.6, 0.74, 0.47, 0.395, 'gable'],
    [0.73, 0.87, 0.485, 0.405, 'mansard'],
    [0.86, 1.0, 0.475, 0.395, 'gable'],
  ];

  for (const [rx0, rx1, ey, py, kind] of midBackRoofs) {
    const x0 = w * rx0;
    const x1 = w * rx1;
    const eave = h * ey;
    const peak = h * py;
    // Hazy back facade
    ctx.fillStyle = pal.farMidFacadeFill;
    ctx.fillRect(x0, eave, x1 - x0, h - eave);
    // Hazy back roof
    ctx.fillStyle = pal.farMidRoofsFill;
    ctx.beginPath();
    if (kind === 'mansard') {
      ctx.moveTo(x0 + (x1 - x0) * 0.12, peak);
      ctx.lineTo(x1 - (x1 - x0) * 0.12, peak);
      ctx.lineTo(x1, eave);
      ctx.lineTo(x0, eave);
    } else {
      ctx.moveTo((x0 + x1) * 0.5, peak);
      ctx.lineTo(x1, eave);
      ctx.lineTo(x0, eave);
    }
    ctx.closePath();
    ctx.fill();
    // Tiny distant chimney
    ctx.fillRect(x0 + (x1 - x0) * 0.24, peak - h * 0.025, 7, h * 0.032);
  }

  // Rolling deep horizon ridge anchoring the base
  ctx.fillStyle = pal.farRoofsFill;
  ctx.fillRect(0, horizonY + h * 0.08, w, h);

  // Subtle far window pinpricks in distant rooftops at twilight / midnight
  if (pal.farLightPinpricks > 0) {
    const rng = makeRng(7721);
    for (let i = 0; i < 48; i++) {
      const lx = rng() * w;
      const ly = horizonY - h * 0.01 + rng() * h * 0.16;
      if (rng() < pal.farLightPinpricks * 0.65) {
        ctx.fillStyle = rng() > 0.25 ? 'rgba(246, 198, 122, 0.65)' : 'rgba(186, 214, 245, 0.48)';
        ctx.fillRect(lx, ly, 2.4, 3.0);
      }
    }
  }

  // 1D. Atmospheric Perspective Mist Veil
  ctx.globalCompositeOperation = 'source-atop';
  const mist = ctx.createLinearGradient(0, horizonY - h * 0.32, 0, horizonY + h * 0.22);
  mist.addColorStop(0, pal.farMistTop);
  mist.addColorStop(0.68, pal.farMistBottom);
  mist.addColorStop(1, pal.farMistBottom);
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// ============================================================================
// LAYER 2: MIDGROUND FRANKFURT GRÜNDERZEIT ALTBAU STREETSCAPE
// ============================================================================
type WindowLightStyle =
  | 'dark'
  | 'warm-amber'
  | 'warm-peach'
  | 'curtained-amber'
  | 'cool-study'
  | 'candle-dim';

function pickWindowLight(
  phase: TimePhase,
  morningOn: boolean,
  twilightStyle: WindowLightStyle,
  midnightStyle: WindowLightStyle
): WindowLightStyle {
  if (phase === 'afternoon') return 'dark';
  if (phase === 'morning') return morningOn ? 'candle-dim' : 'dark';
  if (phase === 'twilight') return twilightStyle;
  return midnightStyle;
}

function drawAltbauWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ww: number,
  wh: number,
  pal: ExteriorPalette,
  phase: TimePhase,
  opts: {
    arched?: boolean;
    pediment?: 'flat' | 'triangle' | 'arch';
    shutters?: string | null;
    halfShuttered?: boolean;
    lightStyle: WindowLightStyle;
    hasFlowerbox?: boolean;
    seed?: number;
  }
) {
  const {
    arched = false,
    pediment = 'flat',
    shutters = null,
    halfShuttered = false,
    lightStyle,
    hasFlowerbox = false,
    seed = 1,
  } = opts;
  const isLit = lightStyle !== 'dark';

  ctx.save();

  if (isLit && (phase === 'twilight' || phase === 'midnight')) {
    const spillCol =
      lightStyle === 'cool-study'
        ? 'rgba(176, 206, 240, 0.22)'
        : lightStyle === 'candle-dim'
          ? 'rgba(244, 178, 96, 0.18)'
          : 'rgba(248, 192, 108, 0.28)';
    const g = ctx.createRadialGradient(
      x + ww * 0.5,
      y + wh * 0.55,
      ww * 0.2,
      x + ww * 0.5,
      y + wh * 0.55,
      Math.max(ww, wh) * 1.15
    );
    g.addColorStop(0, spillCol);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - ww, y - wh * 0.5, ww * 3, wh * 2.1);
  }

  const pad = Math.max(2.5, ww * 0.11);
  ctx.fillStyle = pal.stoneTrim;
  if (arched) {
    ctx.beginPath();
    ctx.moveTo(x - pad, y + wh + pad * 0.6);
    ctx.lineTo(x - pad, y + ww * 0.45);
    ctx.arc(x + ww * 0.5, y + ww * 0.45, ww * 0.5 + pad, Math.PI, 0);
    ctx.lineTo(x + ww + pad, y + wh + pad * 0.6);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(x - pad, y - pad, ww + pad * 2, wh + pad * 1.5);
  }

  ctx.fillStyle = pal.stoneTrim;
  if (pediment === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(x - pad * 1.9, y - pad * 0.6);
    ctx.lineTo(x + ww * 0.5, y - pad * 4.0);
    ctx.lineTo(x + ww + pad * 1.9, y - pad * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.castShadow;
    ctx.fillRect(x - pad * 1.6, y - pad * 0.6, ww + pad * 3.2, pad * 0.7);
  } else if (pediment === 'arch' && !arched) {
    ctx.beginPath();
    ctx.arc(x + ww * 0.5, y - pad * 0.4, ww * 0.58, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(x - pad * 1.6, y - pad * 2.1, ww + pad * 3.2, pad * 1.35);
    ctx.fillStyle = pal.castShadow;
    ctx.fillRect(x - pad * 1.4, y - pad * 0.75, ww + pad * 2.8, pad * 0.7);
  }

  if (shutters) {
    const sw = ww * 0.34;
    const drawShutter = (sx: number, width: number) => {
      ctx.fillStyle = shutters;
      ctx.fillRect(sx, y, width, wh);
      ctx.strokeStyle = 'rgba(20, 18, 22, 0.28)';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(sx, y, width, wh);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      for (let sy = y + 4; sy < y + wh - 4; sy += 4.5) {
        ctx.fillRect(sx + 2, sy, Math.max(1, width - 4), 1.4);
      }
    };
    drawShutter(x - pad - sw, sw);
    if (halfShuttered) {
      drawShutter(x + ww * 0.66, ww * 0.34);
    } else {
      drawShutter(x + ww + pad, sw);
    }
  }

  ctx.save();
  ctx.beginPath();
  if (arched) {
    ctx.moveTo(x, y + wh);
    ctx.lineTo(x, y + ww * 0.45);
    ctx.arc(x + ww * 0.5, y + ww * 0.45, ww * 0.5, Math.PI, 0);
    ctx.lineTo(x + ww, y + wh);
    ctx.closePath();
  } else {
    ctx.rect(x, y, ww, wh);
  }
  ctx.clip();

  if (isLit) {
    const ig = ctx.createRadialGradient(
      x + ww * (0.45 + ((seed % 3) - 1) * 0.12),
      y + wh * 0.58,
      ww * 0.08,
      x + ww * 0.5,
      y + wh * 0.5,
      wh * 0.88
    );
    if (lightStyle === 'warm-amber' || lightStyle === 'curtained-amber') {
      ig.addColorStop(0, '#FFE4A8');
      ig.addColorStop(0.55, '#E9AC5A');
      ig.addColorStop(1, '#9E5E31');
    } else if (lightStyle === 'warm-peach') {
      ig.addColorStop(0, '#FFDDB8');
      ig.addColorStop(0.6, '#DB8D62');
      ig.addColorStop(1, '#85463A');
    } else if (lightStyle === 'cool-study') {
      ig.addColorStop(0, '#E8F2FC');
      ig.addColorStop(0.55, '#A9C4DD');
      ig.addColorStop(1, '#58718E');
    } else {
      ig.addColorStop(0, '#F5CE86');
      ig.addColorStop(0.6, '#BE8244');
      ig.addColorStop(1, '#6B432A');
    }
    ctx.fillStyle = ig;
    ctx.fillRect(x, y, ww, wh);

    if (lightStyle === 'curtained-amber' || lightStyle === 'warm-peach') {
      ctx.fillStyle = 'rgba(54, 32, 26, 0.42)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ww * 0.34, y);
      ctx.quadraticCurveTo(x + ww * 0.18, y + wh * 0.55, x + ww * 0.26, y + wh);
      ctx.lineTo(x, y + wh);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + ww, y);
      ctx.lineTo(x + ww * 0.66, y);
      ctx.quadraticCurveTo(x + ww * 0.82, y + wh * 0.55, x + ww * 0.74, y + wh);
      ctx.lineTo(x + ww, y + wh);
      ctx.closePath();
      ctx.fill();
    } else if (lightStyle === 'warm-amber' && seed % 2 === 0) {
      ctx.fillStyle = 'rgba(65, 38, 22, 0.36)';
      ctx.fillRect(x + ww * 0.48, y, ww * 0.04, wh * 0.24);
      ctx.beginPath();
      ctx.moveTo(x + ww * 0.34, y + wh * 0.34);
      ctx.lineTo(x + ww * 0.42, y + wh * 0.22);
      ctx.lineTo(x + ww * 0.58, y + wh * 0.22);
      ctx.lineTo(x + ww * 0.66, y + wh * 0.34);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const gg = ctx.createLinearGradient(x, y, x, y + wh);
    gg.addColorStop(0, pal.glassUnlitTop);
    gg.addColorStop(1, pal.glassUnlitBottom);
    ctx.fillStyle = gg;
    ctx.fillRect(x, y, ww, wh);

    if ((phase === 'morning' || phase === 'afternoon') && seed % 3 === 0) {
      ctx.fillStyle = 'rgba(246, 240, 228, 0.24)';
      ctx.fillRect(x, y, ww * 0.26, wh);
      ctx.fillRect(x + ww * 0.74, y, ww * 0.26, wh);
    }

    ctx.fillStyle = pal.glassSheen;
    ctx.beginPath();
    ctx.moveTo(x + ww * 0.12, y);
    ctx.lineTo(x + ww * 0.46, y);
    ctx.lineTo(x, y + wh * 0.55);
    ctx.lineTo(x, y + wh * 0.28);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(18, 16, 24, 0.28)';
  ctx.fillRect(x, y, ww, Math.max(2, wh * 0.06));
  ctx.fillRect(x, y, Math.max(2, ww * 0.07), wh);

  ctx.strokeStyle = pal.mullionColor;
  ctx.lineWidth = Math.max(1.4, ww * 0.055);
  ctx.strokeRect(x + 0.8, y + 0.8, ww - 1.6, wh - 1.6);
  ctx.beginPath();
  ctx.moveTo(x + ww * 0.5, y);
  ctx.lineTo(x + ww * 0.5, y + wh);
  ctx.moveTo(x, y + wh * 0.3);
  ctx.lineTo(x + ww, y + wh * 0.3);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.9, ww * 0.032);
  ctx.beginPath();
  ctx.moveTo(x, y + wh * 0.66);
  ctx.lineTo(x + ww, y + wh * 0.66);
  ctx.stroke();

  ctx.restore();

  ctx.fillStyle = isLit && phase === 'midnight' ? '#6D655E' : pal.stoneTrim;
  ctx.fillRect(x - pad * 1.4, y + wh + pad * 0.15, ww + pad * 2.8, pad * 1.15);
  ctx.fillStyle = pal.castShadow;
  ctx.fillRect(x - pad * 1.2, y + wh + pad * 1.3, ww + pad * 2.4, pad * 0.9);

  if (hasFlowerbox) {
    const fx = x + ww * 0.08;
    const fy = y + wh - pad * 0.9;
    const fw = ww * 0.84;
    const fh = pad * 2.1;
    ctx.fillStyle = phase === 'midnight' ? '#2B2430' : phase === 'twilight' ? '#5E3D3E' : '#A95C42';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = phase === 'midnight' ? '#17282A' : phase === 'twilight' ? '#2F4640' : '#4E7548';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(fx + (i + 0.5) * (fw / 6), fy - 1, Math.max(2.5, ww * 0.11), 0, Math.PI * 2);
      ctx.fill();
    }
    if (phase === 'morning' || phase === 'afternoon') {
      ctx.fillStyle = '#D46B5A';
      ctx.beginPath();
      ctx.arc(fx + fw * 0.25, fy - 2, 2.2, 0, Math.PI * 2);
      ctx.arc(fx + fw * 0.65, fy - 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawWroughtIronBalcony(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bw: number,
  bh: number,
  pal: ExteriorPalette,
  phase: TimePhase
) {
  ctx.save();
  ctx.fillStyle = pal.castShadow;
  ctx.fillRect(x + 2, y + bh + 4, bw, 9);

  ctx.fillStyle = pal.stoneTrim;
  ctx.fillRect(x - 3, y + bh, bw + 6, 5.5);
  ctx.fillStyle = pal.stoneTrimShadow;
  ctx.fillRect(x + 4, y + bh + 5.5, 6, 6);
  ctx.fillRect(x + bw - 10, y + bh + 5.5, 6, 6);

  ctx.strokeStyle = pal.ironColor;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + bw, y);
  ctx.moveTo(x, y + bh);
  ctx.lineTo(x + bw, y + bh);
  ctx.stroke();

  ctx.lineWidth = 1.25;
  const count = Math.max(6, Math.round(bw / 8.5));
  for (let i = 0; i <= count; i++) {
    const bx = x + (i / count) * bw;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.lineTo(bx, y + bh);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x + bw * 0.5, y + bh * 0.5, Math.min(11, bw * 0.14), bh * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = pal.rimHighlight;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y - 0.5);
  ctx.lineTo(x + bw, y - 0.5);
  ctx.stroke();

  ctx.fillStyle = phase === 'midnight' ? '#132028' : phase === 'twilight' ? '#2A3A3D' : '#4E7246';
  for (const frac of [0.18, 0.28, 0.74, 0.83]) {
    ctx.beginPath();
    ctx.arc(x + bw * frac, y + bh * 0.22, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDormer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  dw: number,
  dh: number,
  pal: ExteriorPalette,
  phase: TimePhase,
  lightStyle: WindowLightStyle,
  style: 'arched' | 'gabled',
  isDecember: boolean
) {
  ctx.save();
  ctx.fillStyle = pal.slateRoof[0];
  ctx.fillRect(cx - dw * 0.56, baseY - dh * 0.82, dw * 1.12, dh * 0.82);

  ctx.fillStyle = pal.slateRoof[1];
  if (style === 'arched') {
    ctx.beginPath();
    ctx.arc(cx, baseY - dh * 0.78, dw * 0.62, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - dw * 0.68, baseY - dh * 0.76);
    ctx.lineTo(cx, baseY - dh * 1.16);
    ctx.lineTo(cx + dw * 0.68, baseY - dh * 0.76);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = isDecember ? 'rgba(242, 246, 252, 0.85)' : pal.rimHighlight;
  ctx.lineWidth = isDecember ? 2.6 : 1.3;
  ctx.beginPath();
  if (style === 'arched') {
    ctx.arc(cx, baseY - dh * 0.78, dw * 0.62, Math.PI, 0);
  } else {
    ctx.moveTo(cx - dw * 0.68, baseY - dh * 0.76);
    ctx.lineTo(cx, baseY - dh * 1.16);
    ctx.lineTo(cx + dw * 0.68, baseY - dh * 0.76);
  }
  ctx.stroke();

  drawAltbauWindow(ctx, cx - dw * 0.36, baseY - dh * 0.72, dw * 0.72, dh * 0.66, pal, phase, {
    arched: style === 'arched',
    pediment: 'flat',
    lightStyle,
    seed: Math.round(cx),
  });
  ctx.restore();
}

function drawChimney(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cw: number,
  ch: number,
  pal: ExteriorPalette,
  phase: TimePhase,
  withSmoke: boolean,
  isDecember: boolean
) {
  ctx.save();
  ctx.fillStyle = pal.facades.warmTerracotta[1];
  ctx.fillRect(x, y - ch, cw, ch);
  ctx.fillStyle = pal.castShadow;
  ctx.fillRect(x, y - ch, cw * 0.32, ch);
  ctx.fillStyle = pal.stoneTrimShadow;
  ctx.fillRect(x - 2.5, y - ch - 4, cw + 5, 4.5);
  if (isDecember) {
    ctx.fillStyle = 'rgba(240, 246, 252, 0.82)';
    ctx.fillRect(x - 2.5, y - ch - 6, cw + 5, 2.5);
  }
  ctx.fillStyle = phase === 'midnight' ? '#2A2634' : '#8D523E';
  ctx.fillRect(x + cw * 0.16, y - ch - 10, cw * 0.24, 6.5);
  ctx.fillRect(x + cw * 0.58, y - ch - 10, cw * 0.24, 6.5);

  if (withSmoke && (phase === 'morning' || phase === 'twilight' || isDecember)) {
    ctx.strokeStyle =
      phase === 'midnight' ? 'rgba(170, 195, 228, 0.12)' : 'rgba(246, 238, 226, 0.24)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + cw * 0.3, y - ch - 12);
    ctx.bezierCurveTo(x + cw * 0.1, y - ch - 26, x + cw * 1.3, y - ch - 38, x + cw * 1.0, y - ch - 56);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSlateShingles(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rows: number,
  alpha: number
) {
  ctx.save();
  ctx.strokeStyle = `rgba(18, 22, 34, ${alpha})`;
  ctx.lineWidth = 0.9;
  for (let r = 1; r < rows; r++) {
    const ry = y0 + ((y1 - y0) * r) / rows;
    ctx.beginPath();
    ctx.moveTo(x0, ry);
    ctx.lineTo(x1, ry);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderMidgroundAltbauLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  phase: TimePhase,
  isDecember: boolean
) {
  const pal = PALETTES[phase];
  ctx.clearRect(0, 0, w, h);

  // 7 continuous Frankfurt Gründerzeit Altbau townhouses (lowered ~5.5% so the hazy
  // Kaiserdom spire, Mainhattan skyline & secondary European roof tier shine above them!)
  const houses = [
    {
      x0: 0.0,
      x1: 0.175,
      eaveY: 0.54,
      roofPeakY: 0.4,
      facade: pal.facades.sagePlaster,
      roofType: 'mansard-slate' as const,
      shutter: pal.shutterDark,
      hasGable: false,
      hasErker: false,
      balconyFloor: 1,
    },
    {
      x0: 0.175,
      x1: 0.325,
      eaveY: 0.525,
      roofPeakY: 0.385,
      facade: pal.facades.ochre,
      roofType: 'mansard-slate' as const,
      shutter: pal.shutterOlive,
      hasGable: true,
      hasErker: false,
      balconyFloor: 0,
    },
    {
      x0: 0.325,
      x1: 0.455,
      eaveY: 0.56,
      roofPeakY: 0.425,
      facade: pal.facades.sandstone,
      roofType: 'pitched-clay' as const,
      shutter: pal.shutterSlate,
      hasGable: false,
      hasErker: true,
      balconyFloor: -1,
    },
    {
      x0: 0.455,
      x1: 0.615,
      eaveY: 0.51,
      roofPeakY: 0.37,
      facade: pal.facades.cream,
      roofType: 'mansard-slate' as const,
      shutter: pal.shutterDark,
      hasGable: true,
      hasErker: false,
      balconyFloor: 1,
    },
    {
      x0: 0.615,
      x1: 0.745,
      eaveY: 0.55,
      roofPeakY: 0.415,
      facade: pal.facades.taupe,
      roofType: 'pitched-clay' as const,
      shutter: pal.shutterOlive,
      hasGable: false,
      hasErker: false,
      balconyFloor: 0,
    },
    {
      x0: 0.745,
      x1: 0.88,
      eaveY: 0.52,
      roofPeakY: 0.385,
      facade: pal.facades.warmTerracotta,
      roofType: 'mansard-slate' as const,
      shutter: pal.shutterSlate,
      hasGable: true,
      hasErker: false,
      balconyFloor: 1,
    },
    {
      x0: 0.88,
      x1: 1.0,
      eaveY: 0.555,
      roofPeakY: 0.425,
      facade: pal.facades.ochre,
      roofType: 'pitched-clay' as const,
      shutter: pal.shutterDark,
      hasGable: false,
      hasErker: false,
      balconyFloor: 0,
    },
  ];

  const twilightStories: WindowLightStyle[][] = [
    ['dark', 'warm-amber', 'dark', 'warm-peach', 'dark', 'dark'],
    ['warm-amber', 'dark', 'curtained-amber', 'dark', 'warm-peach', 'dark'],
    ['dark', 'warm-amber', 'warm-amber', 'dark', 'cool-study', 'dark'],
    ['curtained-amber', 'dark', 'dark', 'warm-amber', 'warm-peach', 'dark'],
    ['dark', 'warm-peach', 'dark', 'dark', 'warm-amber', 'dark'],
    ['warm-amber', 'dark', 'cool-study', 'dark', 'dark', 'warm-peach'],
    ['dark', 'warm-amber', 'dark', 'dark', 'warm-amber', 'dark'],
  ];
  const midnightStories: WindowLightStyle[][] = [
    ['dark', 'dark', 'candle-dim', 'dark', 'dark', 'dark'],
    ['dark', 'dark', 'curtained-amber', 'dark', 'dark', 'dark'],
    ['dark', 'warm-amber', 'dark', 'dark', 'cool-study', 'dark'],
    ['dark', 'dark', 'dark', 'warm-peach', 'dark', 'candle-dim'],
    ['dark', 'dark', 'dark', 'dark', 'warm-amber', 'dark'],
    ['dark', 'dark', 'cool-study', 'dark', 'dark', 'dark'],
    ['dark', 'candle-dim', 'dark', 'dark', 'dark', 'dark'],
  ];
  const dormerMidnight: WindowLightStyle[] = [
    'dark',
    'warm-amber',
    'dark',
    'candle-dim',
    'dark',
    'dark',
    'dark',
  ];
  const dormerTwilight: WindowLightStyle[] = [
    'dark',
    'warm-amber',
    'warm-peach',
    'dark',
    'warm-amber',
    'dark',
    'dark',
  ];

  houses.forEach((hb, hi) => {
    const x0 = Math.floor(hb.x0 * w);
    const x1 = Math.ceil(hb.x1 * w);
    const hw = x1 - x0;
    const eaveY = hb.eaveY * h;
    const peakY = hb.roofPeakY * h;

    drawChimney(
      ctx,
      x0 + hw * (hi % 2 === 0 ? 0.18 : 0.74),
      peakY + h * 0.025,
      hw * 0.09,
      h * 0.068,
      pal,
      phase,
      hi === 1 || hi === 3 || hi === 5,
      isDecember
    );

    ctx.save();
    if (hb.roofType === 'mansard-slate') {
      ctx.fillStyle = pal.slateRoof[1];
      ctx.beginPath();
      ctx.moveTo(x0 + hw * 0.1, peakY);
      ctx.lineTo(x1 - hw * 0.1, peakY);
      ctx.lineTo(x1 - hw * 0.03, peakY + (eaveY - peakY) * 0.28);
      ctx.lineTo(x0 + hw * 0.03, peakY + (eaveY - peakY) * 0.28);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.slateRoof[0];
      ctx.beginPath();
      ctx.moveTo(x0 + hw * 0.03, peakY + (eaveY - peakY) * 0.28);
      ctx.lineTo(x1 - hw * 0.03, peakY + (eaveY - peakY) * 0.28);
      ctx.lineTo(x1, eaveY);
      ctx.lineTo(x0, eaveY);
      ctx.closePath();
      ctx.fill();

      drawSlateShingles(ctx, x0 + 4, peakY + (eaveY - peakY) * 0.3, x1 - 4, eaveY - 2, 7, 0.22);

      if (hi === 3) {
        ctx.strokeStyle = pal.ironColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x0 + hw * 0.12, peakY);
        ctx.lineTo(x1 - hw * 0.12, peakY);
        ctx.moveTo(x0 + hw * 0.12, peakY - 7);
        ctx.lineTo(x1 - hw * 0.12, peakY - 7);
        for (let rx = x0 + hw * 0.14; rx <= x1 - hw * 0.14; rx += 9) {
          ctx.moveTo(rx, peakY);
          ctx.lineTo(rx, peakY - 9);
        }
        ctx.stroke();
      }
    } else {
      const rg = ctx.createLinearGradient(x0, peakY, x0, eaveY);
      rg.addColorStop(0, pal.clayRoof[1]);
      rg.addColorStop(1, pal.clayRoof[0]);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(x0 + hw * 0.07, peakY);
      ctx.lineTo(x1 - hw * 0.07, peakY);
      ctx.lineTo(x1, eaveY);
      ctx.lineTo(x0, eaveY);
      ctx.closePath();
      ctx.fill();

      drawSlateShingles(ctx, x0 + 4, peakY + 4, x1 - 4, eaveY - 2, 9, 0.18);
    }

    ctx.strokeStyle = isDecember ? 'rgba(244, 248, 253, 0.88)' : pal.rimHighlight;
    ctx.lineWidth = isDecember ? 3.5 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x0 + hw * 0.08, peakY);
    ctx.lineTo(x1 - hw * 0.08, peakY);
    ctx.stroke();
    ctx.restore();

    const fg = ctx.createLinearGradient(x0, eaveY, x1, eaveY);
    fg.addColorStop(0, hb.facade[1]);
    fg.addColorStop(0.22, hb.facade[0]);
    fg.addColorStop(1, hb.facade[0]);
    ctx.fillStyle = fg;
    ctx.fillRect(x0, eaveY, hw, h - eaveY);

    ctx.fillStyle = pal.castShadow;
    ctx.fillRect(x0, eaveY, 3.5, h - eaveY);

    if (hi === 1 || hi === 2 || hi === 5) {
      ctx.fillStyle = pal.stoneTrim;
      ctx.globalAlpha = 0.45;
      for (let qy = eaveY + 18; qy < h - 20; qy += 22) {
        const qw = Math.floor(qy / 22) % 2 === 0 ? 11 : 7;
        ctx.fillRect(x0 + 2, qy, qw, 12);
        ctx.fillRect(x1 - qw - 2, qy, qw, 12);
      }
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = pal.stoneTrim;
    ctx.fillRect(x0 - 2, eaveY - 4, hw + 4, 8.5);
    if (isDecember) {
      ctx.fillStyle = 'rgba(244, 248, 253, 0.85)';
      ctx.fillRect(x0 - 2, eaveY - 6.5, hw + 4, 3);
    }
    ctx.fillStyle = pal.castShadow;
    ctx.fillRect(x0, eaveY + 4.5, hw, 10);

    const floor1Y = eaveY + h * 0.165;
    const floor2Y = eaveY + h * 0.325;
    for (const bandY of [floor1Y, floor2Y]) {
      ctx.fillStyle = pal.stoneTrim;
      ctx.fillRect(x0, bandY, hw, 4.5);
      ctx.fillStyle = pal.castShadow;
      ctx.fillRect(x0, bandY + 4.5, hw, 4.5);
    }

    if (hb.hasGable) {
      const gx = x0 + hw * 0.5;
      const gw = hw * 0.44;
      const gTop = peakY - h * 0.045;
      ctx.save();
      ctx.fillStyle = hb.facade[0];
      ctx.beginPath();
      ctx.moveTo(gx - gw * 0.5, eaveY + 2);
      ctx.lineTo(gx - gw * 0.48, peakY + (eaveY - peakY) * 0.4);
      ctx.quadraticCurveTo(gx - gw * 0.36, peakY + (eaveY - peakY) * 0.14, gx - gw * 0.24, gTop + 14);
      ctx.lineTo(gx, gTop);
      ctx.lineTo(gx + gw * 0.24, gTop + 14);
      ctx.quadraticCurveTo(gx + gw * 0.36, peakY + (eaveY - peakY) * 0.14, gx + gw * 0.48, peakY + (eaveY - peakY) * 0.4);
      ctx.lineTo(gx + gw * 0.5, eaveY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = isDecember ? 'rgba(244, 248, 253, 0.88)' : pal.stoneTrim;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      const atticLight = pickWindowLight(phase, hi === 1, dormerTwilight[hi], dormerMidnight[hi]);
      if (hi === 3) {
        const or = Math.min(gw * 0.16, 13);
        const oy = gTop + (eaveY - gTop) * 0.44;
        ctx.fillStyle = pal.stoneTrim;
        ctx.beginPath();
        ctx.arc(gx, oy, or + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = atticLight !== 'dark' ? '#F3BF6E' : pal.glassUnlitTop;
        ctx.beginPath();
        ctx.arc(gx, oy, or, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.mullionColor;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gx - or, oy);
        ctx.lineTo(gx + or, oy);
        ctx.moveTo(gx, oy - or);
        ctx.lineTo(gx, oy + or);
        ctx.stroke();
      } else {
        drawAltbauWindow(
          ctx,
          gx - gw * 0.22,
          gTop + (eaveY - gTop) * 0.34,
          gw * 0.44,
          (eaveY - gTop) * 0.5,
          pal,
          phase,
          {
            arched: true,
            pediment: 'arch',
            lightStyle: atticLight,
            seed: hi * 13 + 7,
          }
        );
      }

      drawDormer(
        ctx,
        x0 + hw * 0.15,
        eaveY - 4,
        hw * 0.16,
        (eaveY - peakY) * 0.55,
        pal,
        phase,
        'dark',
        'arched',
        isDecember
      );
      drawDormer(
        ctx,
        x0 + hw * 0.85,
        eaveY - 4,
        hw * 0.16,
        (eaveY - peakY) * 0.55,
        pal,
        phase,
        hi === 3 && phase === 'twilight' ? 'warm-amber' : 'dark',
        'arched',
        isDecember
      );
      ctx.restore();
    } else {
      drawDormer(
        ctx,
        x0 + hw * 0.3,
        eaveY - 5,
        hw * 0.2,
        (eaveY - peakY) * 0.62,
        pal,
        phase,
        pickWindowLight(phase, false, dormerTwilight[hi], dormerMidnight[hi]),
        hi % 2 === 0 ? 'gabled' : 'arched',
        isDecember
      );
      drawDormer(
        ctx,
        x0 + hw * 0.72,
        eaveY - 5,
        hw * 0.2,
        (eaveY - peakY) * 0.62,
        pal,
        phase,
        'dark',
        hi % 2 === 0 ? 'gabled' : 'arched',
        isDecember
      );
    }

    const cols = hi === 3 ? 3 : 2;
    const winW = (hw / (cols + 1.15)) * 0.56;
    const winH = h * 0.106;
    const rowYs = [eaveY + h * 0.03, floor1Y + h * 0.032, floor2Y + h * 0.034];

    rowYs.forEach((ry, rowIdx) => {
      for (let c = 0; c < cols; c++) {
        if (hb.hasErker && rowIdx <= 1 && c === 0 && cols === 2) continue;
        const frac = (c + 1) / (cols + 1);
        const wx = x0 + hw * frac - winW * 0.5;
        const storyIdx = (rowIdx * 2 + c) % 6;
        const lightStyle = pickWindowLight(
          phase,
          (hi === 1 && rowIdx === 0 && c === 1) || (hi === 3 && rowIdx === 1 && c === 0),
          twilightStories[hi][storyIdx],
          midnightStories[hi][storyIdx]
        );
        drawAltbauWindow(ctx, wx, ry, winW, winH, pal, phase, {
          arched: rowIdx === 0 && (hi === 1 || hi === 3),
          pediment: rowIdx === 0 ? 'triangle' : rowIdx === 1 ? 'arch' : 'flat',
          shutters: rowIdx < 2 && !(hb.hasErker && c === 0) ? hb.shutter : null,
          halfShuttered: hi === 4 && rowIdx === 1 && c === 1,
          lightStyle,
          hasFlowerbox: rowIdx === 1 && c === cols - 1,
          seed: hi * 23 + rowIdx * 5 + c,
        });
      }
    });

    if (hb.hasErker) {
      const ex = x0 + hw * 0.1;
      const ew = hw * 0.46;
      const eyTop = eaveY + h * 0.02;
      const eyBot = floor2Y + h * 0.005;

      ctx.save();
      ctx.fillStyle = pal.castShadow;
      ctx.fillRect(ex - 5, eyTop + 10, 6, eyBot - eyTop);
      ctx.beginPath();
      ctx.moveTo(ex, eyBot);
      ctx.lineTo(ex + ew, eyBot);
      ctx.lineTo(ex + ew * 0.72, eyBot + 20);
      ctx.lineTo(ex + ew * 0.28, eyBot + 20);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.stoneTrim;
      ctx.beginPath();
      ctx.moveTo(ex - 2, eyBot);
      ctx.lineTo(ex + ew + 2, eyBot);
      ctx.lineTo(ex + ew * 0.78, eyBot + 14);
      ctx.lineTo(ex + ew * 0.22, eyBot + 14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.facades.sandstone[0];
      ctx.fillRect(ex, eyTop, ew, eyBot - eyTop);
      ctx.strokeStyle = pal.stoneTrim;
      ctx.lineWidth = 2;
      ctx.strokeRect(ex, eyTop, ew, eyBot - eyTop);

      const cg = ctx.createLinearGradient(ex, eyTop - 26, ex, eyTop);
      cg.addColorStop(0, pal.copperRoof[1]);
      cg.addColorStop(1, pal.copperRoof[0]);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(ex - 5, eyTop + 2);
      ctx.quadraticCurveTo(ex + ew * 0.18, eyTop - 16, ex + ew * 0.5, eyTop - 26);
      ctx.quadraticCurveTo(ex + ew * 0.82, eyTop - 16, ex + ew + 5, eyTop + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.copperRoof[1];
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex + ew * 0.5, eyTop - 25);
      ctx.lineTo(ex + ew * 0.5, eyTop - 36);
      ctx.stroke();

      const ewWin = ew * 0.64;
      drawAltbauWindow(
        ctx,
        ex + (ew - ewWin) * 0.5,
        eyTop + 12,
        ewWin,
        (eyBot - eyTop) * 0.38,
        pal,
        phase,
        {
          arched: true,
          pediment: 'flat',
          lightStyle: pickWindowLight(phase, false, 'warm-amber', 'warm-amber'),
          seed: 88,
        }
      );
      drawAltbauWindow(
        ctx,
        ex + (ew - ewWin) * 0.5,
        eyTop + (eyBot - eyTop) * 0.54,
        ewWin,
        (eyBot - eyTop) * 0.38,
        pal,
        phase,
        {
          arched: false,
          pediment: 'flat',
          lightStyle: pickWindowLight(phase, false, 'curtained-amber', 'dark'),
          hasFlowerbox: true,
          seed: 89,
        }
      );
      ctx.restore();
    }

    if (hb.balconyFloor >= 0) {
      const by = (hb.balconyFloor === 0 ? rowYs[0] : rowYs[1]) + winH - 22;
      const bx = x0 + hw * (hi === 3 ? 0.32 : 0.24);
      const bWidth = hw * (hi === 3 ? 0.36 : 0.52);
      drawWroughtIronBalcony(ctx, bx, by, bWidth, 24, pal, phase);
    }
  });

  if (phase === 'twilight' || phase === 'midnight' || phase === 'morning') {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const sg = ctx.createLinearGradient(0, h * 0.74, 0, h);
    sg.addColorStop(0, 'rgba(0,0,0,0)');
    sg.addColorStop(1, pal.streetGlow);
    ctx.fillStyle = sg;
    ctx.fillRect(0, h * 0.74, w, h * 0.26);

    ctx.fillStyle = pal.midHazeOverlay;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  paintSubtleWashGrain(ctx, w, h, 303, 0.02);
}

// ============================================================================
// LAYER 3: DELICATE FOREGROUND COURTYARD LINDEN BOUGHS (FRAMING CORNERS)
// ============================================================================
function drawDelicateBough(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  ctrlX: number,
  ctrlY: number,
  endX: number,
  endY: number,
  pal: ExteriorPalette,
  isDecember: boolean,
  seed: number
) {
  const rng = makeRng(seed);
  ctx.save();

  ctx.strokeStyle = pal.barkColor;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
  ctx.stroke();

  // Slender secondary botanical twigs
  for (let i = 0; i < 4; i++) {
    const t = 0.22 + i * 0.21;
    const bx = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * ctrlX + t * t * endX;
    const by = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * ctrlY + t * t * endY;
    const dir = i % 2 === 0 ? -1 : 1;
    const tx = bx + (endX - startX) * 0.2 + dir * 14;
    const ty = by + dir * 18 + 8;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo((bx + tx) * 0.5, by + dir * 6, tx, ty);
    ctx.stroke();

    if (isDecember) {
      ctx.strokeStyle = 'rgba(235, 242, 250, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx, by - 1.2);
      ctx.quadraticCurveTo((bx + tx) * 0.5, by + dir * 6 - 1.2, tx, ty - 1.2);
      ctx.stroke();
      ctx.strokeStyle = pal.barkColor;
    }
  }

  // Delicate, fine-scaled tapered linden leaf strokes (never bulky blobs!)
  const leafCount = isDecember ? 14 : 52;
  for (let i = 0; i < leafCount; i++) {
    const t = 0.08 + rng() * 0.92;
    const bx = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * ctrlX + t * t * endX;
    const by = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * ctrlY + t * t * endY;
    const ox = (rng() - 0.5) * 44;
    const oy = (rng() - 0.5) * 32;
    const rx = (isDecember ? 3.5 : 5.5) + rng() * (isDecember ? 4.0 : 6.8);
    const ry = rx * (0.48 + rng() * 0.28);
    const rot = (rng() - 0.5) * 1.4;

    ctx.fillStyle =
      i % 3 === 0 ? pal.leafDeep : i % 3 === 1 ? pal.leafMid : pal.leafHighlight;
    ctx.globalAlpha = isDecember ? 0.5 : 0.84;
    ctx.beginPath();
    ctx.ellipse(bx + ox, by + oy, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderForegroundFoliageLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  phase: TimePhase,
  isDecember: boolean
) {
  const pal = PALETTES[phase];
  ctx.clearRect(0, 0, w, h);

  // Gracefully tucked upper-left & upper-right courtyard linden branches
  // (keeps sky, crescent moon, Kaiserdom & Mainhattan cleanly unobstructed!)
  drawDelicateBough(ctx, w * 0.02, h * 0.14, w * 0.14, h * 0.16, w * 0.255, h * 0.24, pal, isDecember, 501);
  drawDelicateBough(ctx, w * 0.08, h * 0.02, w * 0.16, h * 0.09, w * 0.23, h * 0.15, pal, isDecember, 502);

  drawDelicateBough(ctx, w * 0.98, h * 0.18, w * 0.86, h * 0.2, w * 0.745, h * 0.27, pal, isDecember, 503);
  drawDelicateBough(ctx, w * 0.92, h * 0.04, w * 0.85, h * 0.12, w * 0.78, h * 0.18, pal, isDecember, 504);

  // Subtle close slate roof corner at extreme edges for extra 3D parallax anchor
  ctx.save();
  ctx.fillStyle = pal.foreRoof;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.86);
  ctx.lineTo(w * 0.18, h * 0.94);
  ctx.lineTo(w * 0.2, h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = isDecember ? 'rgba(242, 246, 252, 0.82)' : pal.rimHighlight;
  ctx.lineWidth = isDecember ? 3.0 : 1.5;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.86);
  ctx.lineTo(w * 0.18, h * 0.94);
  ctx.stroke();

  ctx.fillStyle = pal.foreRoof;
  ctx.beginPath();
  ctx.moveTo(w, h);
  ctx.lineTo(w, h * 0.87);
  ctx.lineTo(w * 0.82, h * 0.94);
  ctx.lineTo(w * 0.8, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// 2D COMPOSITE GENERATOR (EXACT SAME 4 LAYERS FRAMED FOR THE 2D ALTBAU WINDOW!)
// ============================================================================
const compositeCache = new Map<string, string>();

export function get2DFrankfurtWindowDataUrl(phase: TimePhase, isDecember: boolean): string {
  const key = `${phase}:${isDecember ? 'dec' : 'reg'}`;
  const cached = compositeCache.get(key);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';

  const outW = 768;
  const outH = 684;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return '';

  const scratch = document.createElement('canvas');
  const sCtx = scratch.getContext('2d');
  if (!sCtx) return '';

  // 1. Sky crop (u: 0.18..0.52, v: 0.22..0.86)
  scratch.width = 1024;
  scratch.height = 512;
  renderSkyLayer(sCtx, 1024, 512, phase);
  outCtx.drawImage(scratch, 1024 * 0.18, 512 * 0.22, 1024 * 0.34, 512 * 0.64, 0, 0, outW, outH);

  // 2. Far Frankfurt Skyline, Kaiserdom & Back-Row Rooftops (u: 0.19..0.54, v: 0.16..0.88)
  scratch.width = 1280;
  scratch.height = 640;
  renderFarSkylineLayer(sCtx, 1280, 640, phase);
  outCtx.drawImage(scratch, 1280 * 0.19, 640 * 0.16, 1280 * 0.35, 640 * 0.72, 0, 0, outW, outH);

  // 3. Midground Gründerzeit Altbau streetscape (u: 0.17..0.61, v: 0.14..0.89)
  scratch.width = 1536;
  scratch.height = 768;
  renderMidgroundAltbauLayer(sCtx, 1536, 768, phase, isDecember);
  outCtx.drawImage(scratch, 1536 * 0.17, 768 * 0.14, 1536 * 0.44, 768 * 0.75, 0, 0, outW, outH);

  // 4. Delicate Foreground Courtyard Linden Boughs (u: 0.14..0.86, v: 0.08..0.95)
  scratch.width = 1024;
  scratch.height = 640;
  renderForegroundFoliageLayer(sCtx, 1024, 640, phase, isDecember);
  outCtx.drawImage(scratch, 1024 * 0.14, 640 * 0.08, 1024 * 0.72, 640 * 0.87, 0, 0, outW, outH);

  // Ultra-subtle glass reflection sheen
  const sheen = outCtx.createLinearGradient(0, 0, outW, outH);
  sheen.addColorStop(0, phase === 'midnight' ? 'rgba(160,192,238,0.05)' : 'rgba(255,252,245,0.07)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(24,20,30,0.05)');
  outCtx.fillStyle = sheen;
  outCtx.fillRect(0, 0, outW, outH);

  const dataUrl = outCanvas.toDataURL('image/png');
  compositeCache.set(key, dataUrl);
  return dataUrl;
}
