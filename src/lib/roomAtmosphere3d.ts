import * as THREE from 'three';
import type { TimePhase } from './frankfurtTime';

/**
 * Step 8 — Cohesive 3D Global Lighting, Baked Contact Shadows & Lightweight Corner AO
 *
 * Engineered for warm, nostalgic, cinematic architectural quality with zero yellow/orange wash,
 * fast cold-start WebGL shader compilation, and smooth 60 FPS mobile performance:
 *  - Lean shader light budget (1 DirectionalLight + 1 HemisphereLight + 4 sculpted PointLights),
 *    with the 4th accent PointLight dynamically switching between the chimney wall sconce and
 *    the bookcase opal lamp depending on which cutaway wall is visible — cutting GPU shader
 *    compile time dramatically while keeping every single lamp pool intact!
 *  - Zero-cost additive warm glow decals beneath the 3 windowsill beeswax candles (flickering
 *    organically in sync with the candle flames).
 *  - Calibrated ACES Filmic exposure & native soft PCFShadowMap (1024 mobile / 2048 desktop).
 *  - Lightweight baked radial/rectangular floor contact shadows & per-wall corner AO strips.
 */

interface PhaseRig {
  exposure: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  lanternColor: string;
  lanternIntensity: number;
  deskColor: string;
  deskIntensity: number;
  floorColor: string;
  floorIntensity: number;
  accentColor: string;
  accentIntensity: number;
  candleGlowOpacity: number;
  aoOpacity: number;
}

const PHASE_RIGS: Record<TimePhase, PhaseRig> = {
  // Morning: soft champagne-gold slant sunlight paired with crisp neutral morning sky ambient
  morning: {
    exposure: 1.02,
    hemiSky: '#DCEAF8',
    hemiGround: '#A59E94',
    hemiIntensity: 1.18,
    sunColor: '#FFD99E',
    sunIntensity: 1.88,
    sunPos: [4.8, 3.65, -5.0],
    lanternColor: '#FFE1B8',
    lanternIntensity: 0.08,
    deskColor: '#FFDCB0',
    deskIntensity: 0.06,
    floorColor: '#FFDDB2',
    floorIntensity: 0.06,
    accentColor: '#FFE0B5',
    accentIntensity: 0.04,
    candleGlowOpacity: 0.14,
    aoOpacity: 0.92,
  },
  // Afternoon: bright, crisp, balanced natural European daylight (zero orange/yellow cast!)
  afternoon: {
    exposure: 1.06,
    hemiSky: '#F2F8FE',
    hemiGround: '#B6B0A8',
    hemiIntensity: 1.54,
    sunColor: '#FFFCF7',
    sunIntensity: 1.56,
    sunPos: [2.6, 5.8, -4.0],
    lanternColor: '#FFE6C4',
    lanternIntensity: 0.05,
    deskColor: '#FFE2BC',
    deskIntensity: 0.04,
    floorColor: '#FFE2BC',
    floorIntensity: 0.04,
    accentColor: '#FFE4C0',
    accentIntensity: 0.03,
    candleGlowOpacity: 0.08,
    aoOpacity: 1.0,
  },
  // Twilight: authentic Blaue Stunde cool blue-purple exterior light contrasted against warm pools
  twilight: {
    exposure: 0.98,
    hemiSky: '#6378CC',
    hemiGround: '#3E3C54',
    hemiIntensity: 0.72,
    sunColor: '#7A8CE0',
    sunIntensity: 0.76,
    sunPos: [3.0, 3.6, -4.8],
    lanternColor: '#FFD394',
    lanternIntensity: 1.4,
    deskColor: '#FFCC86',
    deskIntensity: 0.98,
    floorColor: '#FFCE8A',
    floorIntensity: 1.24,
    accentColor: '#FFD392',
    accentIntensity: 0.82,
    candleGlowOpacity: 0.78,
    aoOpacity: 0.85,
  },
  // Midnight: deep cool blue exterior, subtle readable ambient & distinct warm tungsten pools
  midnight: {
    exposure: 0.96,
    hemiSky: '#4462A2',
    hemiGround: '#2A2E44',
    hemiIntensity: 0.54,
    sunColor: '#5678BC',
    sunIntensity: 0.42,
    sunPos: [3.4, 4.1, -4.6],
    lanternColor: '#FFCE8A',
    lanternIntensity: 1.85,
    deskColor: '#FFC87E',
    deskIntensity: 1.24,
    floorColor: '#FFCA82',
    floorIntensity: 1.58,
    accentColor: '#FFCE8A',
    accentIntensity: 1.06,
    candleGlowOpacity: 0.95,
    aoOpacity: 0.74,
  },
};

// ============================================================================
// LIGHTWEIGHT PROCEDURAL SHADOW, CANDLE GLOW & AO TEXTURES (TINY 128px)
// ============================================================================
function createRadialContactTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(20, 14, 10, 0.56)');
  g.addColorStop(0.45, 'rgba(24, 16, 12, 0.28)');
  g.addColorStop(0.76, 'rgba(28, 18, 12, 0.08)');
  g.addColorStop(1, 'rgba(28, 18, 12, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

function createRectContactTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);
  ctx.fillStyle = 'rgba(20, 14, 10, 0.44)';
  ctx.filter = 'blur(12px)';
  ctx.fillRect(20, 20, s - 40, s - 40);
  return new THREE.CanvasTexture(c);
}

function createEdgeAoTexture(): THREE.CanvasTexture {
  const w = 32;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, 'rgba(22, 16, 12, 0.34)');
  g.addColorStop(0.32, 'rgba(24, 18, 14, 0.14)');
  g.addColorStop(0.7, 'rgba(26, 20, 16, 0.035)');
  g.addColorStop(1, 'rgba(26, 20, 16, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  return new THREE.CanvasTexture(c);
}

function createWarmGlowTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255, 224, 146, 0.85)');
  g.addColorStop(0.35, 'rgba(245, 168, 72, 0.42)');
  g.addColorStop(0.72, 'rgba(220, 122, 40, 0.10)');
  g.addColorStop(1, 'rgba(220, 122, 40, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface AtmosphereSetupParams {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  roomRoot: THREE.Group;
  wallFarGroup: THREE.Group;
  wallLeftGroup: THREE.Group;
  wallRightGroup: THREE.Group;
  wallNearGroup: THREE.Group;
  rx: (x: number) => number;
  rz: (z: number) => number;
  W: number;
  D: number;
  H: number;
  CW: number;
  CZ_END: number;
  DUCT_X: number;
  DUCT_Z: number;
  initialPhase: TimePhase;
  shadowMapSize?: number;
}

export function createRoomAtmosphere3d(params: AtmosphereSetupParams) {
  const {
    scene,
    renderer,
    roomRoot,
    wallFarGroup,
    wallLeftGroup,
    wallRightGroup,
    wallNearGroup,
    rx,
    rz,
    W,
    D,
    H,
    CW,
    CZ_END,
    DUCT_X,
    DUCT_Z,
    initialPhase,
    shadowMapSize,
  } = params;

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

  // 1. Calibrated Soft Shadows & Lean Core Lighting Rig (1 Hemi + 1 Dir + 4 Sculpted PointLights)
  const isMobileViewport = window.innerWidth < 768;
  const initRig = PHASE_RIGS[initialPhase];

  const hemiLight = new THREE.HemisphereLight(initRig.hemiSky, initRig.hemiGround, initRig.hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(initRig.sunColor, initRig.sunIntensity);
  sunLight.position.set(rx(initRig.sunPos[0]), initRig.sunPos[1], rz(initRig.sunPos[2]));
  sunLight.castShadow = true;
  const shadowRes = shadowMapSize ?? (isMobileViewport ? 1024 : 2048);
  sunLight.shadow.mapSize.set(shadowRes, shadowRes);
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 19;
  sunLight.shadow.camera.left = -5.6;
  sunLight.shadow.camera.right = 5.6;
  sunLight.shadow.camera.top = 5.6;
  sunLight.shadow.camera.bottom = -5.6;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.028;
  sunLight.shadow.radius = 3.2;
  scene.add(sunLight);

  // 4 sculpted local tungsten pools (4th accent pool dynamically tracks Sconce vs Bookcase Lamp!)
  const lanternLight = new THREE.PointLight(initRig.lanternColor, initRig.lanternIntensity, 5.8, 1.85);
  lanternLight.position.set(rx(2.96), 2.52, rz(3.05));
  roomRoot.add(lanternLight);

  const deskLight = new THREE.PointLight(initRig.deskColor, initRig.deskIntensity, 2.65, 1.95);
  deskLight.position.set(rx(2.12), 1.09, rz(0.48));
  roomRoot.add(deskLight);

  const floorLight = new THREE.PointLight(initRig.floorColor, initRig.floorIntensity, 3.7, 1.88);
  floorLight.position.set(rx(4.42), 1.54, rz(5.12));
  roomRoot.add(floorLight);

  const sconcePos = new THREE.Vector3(rx(CW + 0.26), 2.42, rz(3.5));
  const bookcasePos = new THREE.Vector3(rx(1.2), 2.32, rz(5.82));
  const accentLight = new THREE.PointLight(initRig.accentColor, initRig.accentIntensity, 2.45, 1.95);
  accentLight.position.copy(sconcePos);
  roomRoot.add(accentLight);

  // 2. Zero-cost Additive Flickering Warm Glow Pools for the 3 Windowsill Candles
  const warmGlowTex = trackTex(createWarmGlowTexture());
  const unitPlane = trackGeo(new THREE.PlaneGeometry(1, 1));

  const mCandleSillGlow = trackMat(
    new THREE.MeshBasicMaterial({
      map: warmGlowTex,
      transparent: true,
      opacity: initRig.candleGlowOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const candleSillPool = new THREE.Mesh(unitPlane, mCandleSillGlow);
  candleSillPool.rotation.x = -Math.PI / 2;
  candleSillPool.scale.set(0.86, 0.36, 1);
  candleSillPool.position.set(rx(3.54), 0.974, rz(0.01));
  wallFarGroup.add(candleSillPool);

  const mCandleAirGlow = trackMat(
    new THREE.MeshBasicMaterial({
      map: warmGlowTex,
      transparent: true,
      opacity: initRig.candleGlowOpacity * 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const candleAirGlow = new THREE.Mesh(unitPlane, mCandleAirGlow);
  candleAirGlow.scale.set(0.68, 0.48, 1);
  candleAirGlow.position.set(rx(3.54), 1.14, rz(0.04));
  wallFarGroup.add(candleAirGlow);

  // 3. Lightweight Baked Floor Contact Shadows & Architectural Corner AO Strips
  const radialTex = trackTex(createRadialContactTexture());
  const rectTex = trackTex(createRectContactTexture());
  const edgeAoTex = trackTex(createEdgeAoTexture());

  const mFloorContactRadial = trackMat(
    new THREE.MeshBasicMaterial({
      map: radialTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const mFloorContactRect = trackMat(
    new THREE.MeshBasicMaterial({
      map: rectTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const mWallAo = trackMat(
    new THREE.MeshBasicMaterial({
      map: edgeAoTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );

  // Helper to place soft floor/rug contact shadow decals cleanly at y = yElev
  const addFloorShadow = (
    parent: THREE.Group,
    cx: number,
    cz: number,
    sw: number,
    sd: number,
    radial = true,
    yElev = 0.0075
  ) => {
    const m = new THREE.Mesh(unitPlane, radial ? mFloorContactRadial : mFloorContactRect);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(sw, sd, 1);
    m.position.set(rx(cx), yElev, rz(cz));
    parent.add(m);
  };

  // Ground every major furniture piece softly onto the honey-oak floor & woven rug!
  addFloorShadow(roomRoot, 4.78, 1.26, 1.85, 2.48, false); // Solid-oak bed footprint
  addFloorShadow(roomRoot, 1.69, 0.42, 1.62, 0.9, false); // Writing desk footprint
  addFloorShadow(roomRoot, 1.66, 1.24, 0.76, 0.72, true); // Desk chair
  addFloorShadow(roomRoot, 3.16, 1.16, 0.68, 0.68, true); // Brass telescope tripod
  addFloorShadow(roomRoot, 2.15, 4.22, 1.18, 1.16, true, 0.032); // Velvet lounge armchair (on rug!)
  addFloorShadow(roomRoot, 3.56, 3.74, 0.78, 0.74, true, 0.032); // Velvet ottoman pouf (on rug!)
  addFloorShadow(roomRoot, 4.56, 2.9, 0.72, 0.72, true); // Terracotta floor ficus
  addFloorShadow(roomRoot, 4.46, 5.18, 0.58, 0.58, true); // Floor lamp weighted base
  addFloorShadow(roomRoot, 3.62, 5.04, 0.54, 0.54, true); // Oak side table
  addFloorShadow(roomRoot, 2.9, 3.85, 3.14, 2.44, false); // Subtle rug perimeter contact edge
  addFloorShadow(wallNearGroup, 3.12, 5.92, 2.66, 0.62, false); // Wide TV console
  addFloorShadow(wallNearGroup, 0.96, 6.0, 1.06, 0.52, false); // Tall oak bookcase
  addFloorShadow(wallRightGroup, 5.26, 4.3, 0.88, 2.86, false); // Built-in wardrobe

  // Architectural wall-to-floor AO strips (attached to each wall group so they hide cleanly on cutaway orbit!)
  const addWallBaseAo = (
    group: THREE.Group,
    x: number,
    z: number,
    len: number,
    height: number,
    rotY: number
  ) => {
    const strip = new THREE.Mesh(unitPlane, mWallAo);
    strip.scale.set(len, height, 1);
    strip.rotation.y = rotY;
    strip.position.set(rx(x), height / 2, rz(z));
    group.add(strip);
  };

  addWallBaseAo(wallFarGroup, (CW + W) / 2, 0.038, W - CW, 0.36, 0);
  addWallBaseAo(wallLeftGroup, CW + 0.038, CZ_END / 2, CZ_END, 0.36, Math.PI / 2);
  addWallBaseAo(wallNearGroup, DUCT_X / 2, D - 0.038, DUCT_X, 0.36, Math.PI);
  addWallBaseAo(wallRightGroup, W - 0.038, DUCT_Z / 2, DUCT_Z, 0.36, -Math.PI / 2);

  // Subtle vertical inner room-corner crease AO (far-left corner at CW, 0)
  const addVerticalCornerAo = (group: THREE.Group, x: number, z: number, rotY: number, rotZ: number) => {
    const strip = new THREE.Mesh(unitPlane, mWallAo);
    strip.scale.set(H, 0.34, 1);
    strip.rotation.y = rotY;
    strip.rotation.z = rotZ;
    strip.position.set(rx(x), H / 2, rz(z));
    group.add(strip);
  };
  addVerticalCornerAo(wallFarGroup, CW + 0.17, 0.008, 0, -Math.PI / 2);
  addVerticalCornerAo(wallLeftGroup, CW + 0.008, 0.17, Math.PI / 2, Math.PI / 2);

  // Initialize exposure immediately
  renderer.toneMappingExposure = initRig.exposure;

  // Scratch Color & Vector objects (zero per-frame GC allocations!)
  const tmpCol = new THREE.Color();
  const tmpSunPos = new THREE.Vector3();

  function update(t: number, phaseId: TimePhase, immediate = false, reading = false): boolean {
    const rig = PHASE_RIGS[phaseId];
    const k = immediate ? 1 : 0.08;

    // Smooth exposure glide
    renderer.toneMappingExposure += (rig.exposure - renderer.toneMappingExposure) * k;

    // Smooth Hemisphere & Directional Sun glide
    hemiLight.color.lerp(tmpCol.set(rig.hemiSky), k);
    hemiLight.groundColor.lerp(tmpCol.set(rig.hemiGround), k);
    hemiLight.intensity += (rig.hemiIntensity - hemiLight.intensity) * k;

    sunLight.color.lerp(tmpCol.set(rig.sunColor), k);
    sunLight.intensity += (rig.sunIntensity - sunLight.intensity) * k;
    tmpSunPos.set(rx(rig.sunPos[0]), rig.sunPos[1], rz(rig.sunPos[2]));
    const sunMoved = immediate || sunLight.position.distanceToSquared(tmpSunPos) > 0.0004;
    if (sunMoved) {
      sunLight.position.lerp(tmpSunPos, k);
    }

    // 4 localized interior tungsten pools
    lanternLight.color.lerp(tmpCol.set(rig.lanternColor), k);
    lanternLight.intensity += (rig.lanternIntensity - lanternLight.intensity) * k;

    const readingLamp = reading && rig.deskIntensity > .5;
    deskLight.color.lerp(tmpCol.set(readingLamp ? '#f7e5d3' : rig.deskColor), k);
    deskLight.intensity += ((readingLamp ? rig.deskIntensity * .62 : rig.deskIntensity) - deskLight.intensity) * k;

    floorLight.color.lerp(tmpCol.set(rig.floorColor), k);
    floorLight.intensity += (rig.floorIntensity - floorLight.intensity) * k;

    // Smart shared accent light: follows wall sconce when chimney wall is shown, or bookcase lamp in Cinema view
    // Keep accentLight.visible = true permanently (zero intensity when hidden) so Three.js NEVER recompiles PBR shaders mid-rotation!
    const showBookcase = wallNearGroup.visible && !wallLeftGroup.visible;
    const accentActive = wallLeftGroup.visible || wallNearGroup.visible;
    accentLight.position.copy(showBookcase ? bookcasePos : sconcePos);
    accentLight.color.lerp(tmpCol.set(rig.accentColor), k);
    accentLight.intensity += ((accentActive ? rig.accentIntensity : 0) - accentLight.intensity) * k;

    // Calm, slowly flickering windowsill candle glow decals (zero extra point light cost!)
    const candleFlicker = 1 + Math.sin(t * 3.9) * 0.055 + Math.sin(t * 7.2) * 0.03;
    const targetGlow = rig.candleGlowOpacity * candleFlicker;
    mCandleSillGlow.opacity += (targetGlow - mCandleSillGlow.opacity) * 0.1;
    mCandleAirGlow.opacity += (targetGlow * 0.42 - mCandleAirGlow.opacity) * 0.1;

    // Soft AO responsiveness across time phases
    mFloorContactRadial.opacity += (0.72 * rig.aoOpacity - mFloorContactRadial.opacity) * k;
    mFloorContactRect.opacity += (0.68 * rig.aoOpacity - mFloorContactRect.opacity) * k;
    mWallAo.opacity += (0.56 * rig.aoOpacity - mWallAo.opacity) * k;

    return sunMoved;
  }

  function setShadowResolution(resolution: number) {
    if (sunLight.shadow.mapSize.x === resolution) return;
    sunLight.shadow.dispose();
    sunLight.shadow.map = null;
    sunLight.shadow.mapPass = null;
    sunLight.shadow.mapSize.set(resolution, resolution);
    renderer.shadowMap.needsUpdate = true;
  }

  function dispose() {
    sunLight.shadow.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((tx) => tx.dispose());
  }

  return { update, setShadowResolution, dispose };
}
