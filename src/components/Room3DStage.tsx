import { createLoungeSeating } from '../lib/loungeSeating';
import { createCozyBed3d } from '../lib/cozyBed3d';
import { createIndoorPlants3d } from '../lib/indoorPlants3d';
import { createLightingFixtures3d } from '../lib/lightingFixtures3d';
import { createWritingDesk3d } from '../lib/writingDesk3d';
import { createBooksAndGallery3d } from '../lib/booksAndGallery3d';
import { createRoomAtmosphere3d } from '../lib/roomAtmosphere3d';
import { createAdaptiveQualityMonitor, getInitialQualityProfile } from '../lib/adaptiveQuality3d';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TIME_PHASES, type TimePhase } from '../lib/frankfurtTime';
import {
  CHAMFER_Z,
  CHIMNEY_W,
  CHIMNEY_Z,
  DUCT_X,
  DUCT_Z,
  ROOM_D,
  ROOM_H,
  ROOM_W,
  type RoomViewMode,
} from '../lib/iso';
import {
  createKnitTexture,
  createOakFloorTexture,
  createPlasterTexture,
  createRugTexture,
  createWoodTexture,
} from '../lib/textures3d';
import { tvViewingFrame, TV_APPROACH_MS, type ScreenQuad, type TvVisit } from '../lib/tvApproach';
import { renderTvCartoonFrame, tvCartoonClock, type TvChannel } from '../lib/tvCartoonCanvas';
import {
  renderFarSkylineLayer,
  renderForegroundFoliageLayer,
  renderMidgroundAltbauLayer,
  renderSkyLayer,
} from '../lib/frankfurtExterior';
import type { HotspotId, LiliSpot } from './illustrations/SanctuaryView';
import type { LiliAction } from './illustrations/LiliCat';

interface Room3DStageProps {
  isActive: boolean;
  viewMode: RoomViewMode;
  timePhase: TimePhase;
  isDecember: boolean;
  isPlayingMusic: boolean;
  tvChannel: TvChannel;
  tvPowered: boolean;
  onToggleTvPower: () => void;
  tvFramingMonitor: boolean;
  tvVisit: TvVisit;
  tvScreenRef: React.RefObject<(() => ScreenQuad | null) | null>;
  zoomTarget: HotspotId | null;
  hasOverlay: boolean;
  reducedMotion: boolean;
  pageVisible: boolean;
  liliSpot: LiliSpot;
  liliAction: LiliAction;
  spideySwinging: boolean;
  onSelectObject: (id: HotspotId) => void;
}

const CX = ROOM_W / 2; // 2.825
const CZ = ROOM_D / 2; // 3.10

const LABELS: Record<HotspotId, { title: string; sub: string }> = {
  window: { title: 'Frankfurt Window', sub: 'Click to shift sky & time' },
  diary: { title: 'My Thoughts', sub: 'Diary · فارسی / DE / EN' },
  photos: { title: 'My Memories', sub: 'Photo Wall · 6 pinned prints' },
  turntable: { title: 'My Soundtrack', sub: 'Analog turntable & liner notes' },
  tv: { title: 'My Cinema', sub: 'Live TV · Letterboxd & Bingers' },
  telescope: { title: 'My Curiosity', sub: 'Telescope · Look at the sky' },
  lili: { title: 'Lili', sub: 'Roommate · Pet, feed or play' },
  spiderman: { title: '???', sub: 'Wait… who is on the TV shelf?' },
  door: { title: 'Room Door', sub: 'Guestbook & About Amir' },
};

const ALL_HOTSPOTS: HotspotId[] = [
  'window',
  'diary',
  'photos',
  'telescope',
  'lili',
  'turntable',
  'tv',
  'spiderman',
  'door',
];

// Snug wide framing of the spacious 5.65m x 6.20m Altbau room
const VIEW_CAMERAS: Record<RoomViewMode, { pos: [number, number, number]; target: [number, number, number] }> = {
  sanctuary: { pos: [6.05, 4.95, 6.15], target: [-0.08, 1.05, -0.25] },
  cinema: { pos: [5.85, 4.75, -5.85], target: [-0.05, 1.05, 0.5] },
};

const OBJECT_CAMERAS: Partial<Record<HotspotId, { pos: [number, number, number]; target: [number, number, number] }>> = {
  diary: { pos: [-0.55, 1.92, -0.82], target: [-0.95, 0.85, -2.65] },
  photos: { pos: [0.65, 1.98, -0.78], target: [-1.95, 1.82, -1.05] },
  telescope: { pos: [0.55, 1.82, 0.55], target: [0.34, 1.05, -1.94] },
  window: { pos: [0.65, 2.25, 0.75], target: [0.16, 1.72, -3.05] },
  turntable: { pos: [-0.35, 1.78, 0.95], target: [-0.56, 0.76, 2.76] },
  tv: { pos: [0.6, 1.7, 0.65], target: [0.44, 1.18, 2.9] },
  spiderman: { pos: [0.25, 2.35, 0.85], target: [-0.18, 2.22, 2.94] },
  door: { pos: [-0.35, 1.9, 1.35], target: [-2.78, 1.25, 2.55] },
};

function getLiliCamera(spot: LiliSpot): { pos: [number, number, number]; target: [number, number, number] } {
  if (spot === 'bed') {
    return { pos: [3.2, 2.35, 1.75], target: [rx(4.78), 0.78, rz(1.92)] };
  }
  if (spot === 'armchair') {
    return { pos: [1.55, 2.25, 3.15], target: [rx(2.15), 0.75, rz(4.22)] };
  }
  return { pos: [1.55, 2.35, -0.45], target: [rx(2.98), 1.15, rz(0.02)] };
}

function getHotspotWorldPos(id: HotspotId, liliSpot: LiliSpot): THREE.Vector3 {
  switch (id) {
    case 'window':
      return new THREE.Vector3(rx(2.98), 1.82, rz(0));
    case 'diary':
      return new THREE.Vector3(rx(1.88), 0.96, rz(0.45));
    case 'photos':
      return new THREE.Vector3(rx(CHIMNEY_W + 0.08), 2.02, rz(1.95));
    case 'telescope':
      return new THREE.Vector3(rx(3.16), 1.18, rz(1.16));
    case 'turntable':
      return new THREE.Vector3(rx(2.26), 0.84, rz(5.88));
    case 'tv':
      return new THREE.Vector3(rx(3.26), 1.24, rz(6.0));
    case 'spiderman':
      return new THREE.Vector3(rx(2.64), 2.26, rz(6.04));
    case 'door':
      return new THREE.Vector3(rx(0.08), 1.35, rz(5.65));
    case 'lili':
      if (liliSpot === 'bed') return new THREE.Vector3(rx(4.78), 0.88, rz(1.92));
      if (liliSpot === 'armchair') return new THREE.Vector3(rx(2.15), 0.82, rz(4.22));
      return new THREE.Vector3(rx(2.98), 1.18, rz(0.02));
  }
}

function easeOutCubic(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - u, 3);
}

function rx(x: number) {
  return x - CX;
}
function rz(z: number) {
  return z - CZ;
}

function getResponsivePreset(
  preset: { pos: [number, number, number]; target: [number, number, number] },
  width: number,
  height: number
) {
  const aspect = width / Math.max(1, height);
  const target = new THREE.Vector3(...preset.target);
  const pos = new THREE.Vector3(...preset.pos);
  if (aspect < 0.95) {
    // Portrait phone & narrow tablet framing: pull smoothly back so the entire room fits with clean side margins!
    const distScale = Math.min(2.45, Math.max(1.04, 1.22 / Math.pow(aspect, 0.8)));
    pos.sub(target).multiplyScalar(distScale).add(target);
  } else if (aspect > 1.85 || height < 480) {
    // Mobile landscape / short wide viewports: gentle pull-back so bed & front floor tip never clip vertically!
    const wideScale = 1.0 + Math.min(0.34, Math.max(0.2, (aspect - 1.55) * 0.28));
    pos.sub(target).multiplyScalar(wideScale).add(target);
  }
  return { pos, target };
}

export const Room3DStage: React.FC<Room3DStageProps> = ({
  isActive,
  viewMode,
  timePhase,
  isDecember,
  isPlayingMusic,
  tvChannel, tvPowered, onToggleTvPower, tvFramingMonitor, tvVisit, tvScreenRef,
  zoomTarget,
  hasOverlay,
  reducedMotion,
  pageVisible,
  liliSpot,
  liliAction,
  spideySwinging,
  onSelectObject,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{ id: HotspotId; x: number; y: number } | null>(null);
  const [focusedId, setFocusedId] = useState<HotspotId | null>(null);
  const [isReady, setIsReady] = useState(false);

  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;
  const pageVisibleRef = useRef(pageVisible);
  pageVisibleRef.current = pageVisible;
  const hoveredIdRef = useRef<HotspotId | null>(null);
  const loopControlRef = useRef<{
    start: () => void;
    stop: () => void;
    transitionTo: (pos: THREE.Vector3, target: THREE.Vector3, durationMs: number, television?: boolean) => void;
    focusTv: (durationMs: number) => void;
    projectTv: () => ScreenQuad | null;
    getCameraSnapshot: () => { pos: THREE.Vector3; target: THREE.Vector3 };
    projectHotspot: (id: HotspotId) => { x: number; y: number } | null;
  } | null>(null);

  const stateRef = useRef({
    viewMode,
    timePhase,
    isDecember,
    isPlayingMusic,
    tvChannel,
    tvPowered,
    tvFramingMonitor,
    tvVisit,
    zoomTarget,
    hasOverlay,
    reducedMotion,
    pageVisible,
    liliSpot,
    liliAction,
    spideySwinging,
  });
  stateRef.current = {
    viewMode,
    timePhase,
    isDecember,
    isPlayingMusic,
    tvChannel,
    tvPowered,
    tvFramingMonitor,
    tvVisit,
    zoomTarget,
    hasOverlay,
    reducedMotion,
    pageVisible,
    liliSpot,
    liliAction,
    spideySwinging,
  };

  const onSelectRef = useRef(onSelectObject);
  onSelectRef.current = onSelectObject;

  useEffect(() => {
    if (!isActive) return;
    const project = () => loopControlRef.current?.projectTv() ?? null;
    tvScreenRef.current = project;
    return () => { if (tvScreenRef.current === project) tvScreenRef.current = null; };
  }, [isActive, tvScreenRef]);

  // Saved exact user camera position/target before focusing an object (restored cleanly on close!)
  const savedCamRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const prevZoomRef = useRef<HotspotId | null>(zoomTarget);
  const prevViewRef = useRef<RoomViewMode>(viewMode);

  // Smoothly glide camera on object select / close (restoring user's exact prior orbit!) / 180° room flip
  useEffect(() => {
    const ctrl = loopControlRef.current;
    if (!ctrl) return;
    const container = mountRef.current;
    const w = container?.clientWidth || window.innerWidth;
    const h = container?.clientHeight || window.innerHeight;
    const durScale = reducedMotion ? 0 : 1;

    const viewChanged = prevViewRef.current !== viewMode;
    const prevZoom = prevZoomRef.current;
    prevViewRef.current = viewMode;
    prevZoomRef.current = zoomTarget;

    if (viewChanged) {
      // Explicit room turn clears any prior saved orbit
      savedCamRef.current = null;
    }

    if (zoomTarget) {
      if (!prevZoom && !viewChanged) {
        savedCamRef.current = ctrl.getCameraSnapshot();
      }
      if (zoomTarget === 'tv') {
        ctrl.focusTv(TV_APPROACH_MS * durScale);
        return;
      }
      const preset = zoomTarget === 'lili' ? getLiliCamera(liliSpot) : OBJECT_CAMERAS[zoomTarget] || VIEW_CAMERAS[viewMode];
      const fit = getResponsivePreset(preset, w, h);
      ctrl.transitionTo(fit.pos, fit.target, 620 * durScale);
    } else if (prevZoom && savedCamRef.current && !viewChanged) {
      // Restore the exact camera angle & zoom the visitor had before opening this object!
      const restored = savedCamRef.current;
      savedCamRef.current = null;
      ctrl.transitionTo(restored.pos, restored.target, (prevZoom === 'tv' ? TV_APPROACH_MS : 620) * durScale, prevZoom === 'tv');
    } else {
      const fit = getResponsivePreset(VIEW_CAMERAS[viewMode], w, h);
      ctrl.transitionTo(fit.pos, fit.target, 780 * durScale);
    }
  }, [viewMode, zoomTarget, liliSpot, reducedMotion]);

  // Clear hover tag when overlay opens
  useEffect(() => {
    if (hasOverlay) {
      hoveredIdRef.current = null;
      setHoveredInfo(null);
      setFocusedId(null);
    }
  }, [hasOverlay]);

  // Pause RAF cleanly at 0% CPU/GPU when viewing 2D OR when browser tab is hidden!
  useEffect(() => {
    if (!isActive || !pageVisible) {
      hoveredIdRef.current = null;
      setHoveredInfo(null);
      loopControlRef.current?.stop();
    } else {
      loopControlRef.current?.start();
    }
  }, [isActive, pageVisible]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const initAspect = width / Math.max(1, height);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(initAspect < 0.85 ? 42 : 35, initAspect, 0.1, 80);
    const initFit = getResponsivePreset(VIEW_CAMERAS[stateRef.current.viewMode], width, height);
    camera.position.copy(initFit.pos);

    const initQuality = getInitialQualityProfile(width);
    const renderer = new THREE.WebGLRenderer({
      antialias: initQuality.tier !== 'low',
      alpha: true,
      stencil: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(initQuality.pixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // Smart on-demand shadow map updates (re-renders shadow pass only when sun moves, cutaway walls flip, or Lili moves!)
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    const qualityMonitor = createAdaptiveQualityMonitor(renderer, initQuality);
    container.dataset.qualityTier = initQuality.tier;
    container.dataset.shadowSize = String(initQuality.shadowMapSize);
    container.dataset.dpr = String(initQuality.pixelRatio);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.048;
    controls.enablePan = false;
    controls.rotateSpeed = width < 768 ? 0.72 : 0.85;
    controls.zoomSpeed = 0.82;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    controls.minDistance = 4.8;
    controls.maxDistance = initAspect < 0.95 ? 24 : 15.5;
    controls.minPolarAngle = 0.48;
    controls.maxPolarAngle = Math.PI / 2 - 0.12;
    controls.target.copy(initFit.target);

    const camAnim = {
      active: false,
      fromPos: initFit.pos.clone(),
      toPos: initFit.pos.clone(),
      fromTarget: initFit.target.clone(),
      toTarget: initFit.target.clone(),
      startMs: 0,
      durationMs: 380,
      tvArc: 0,
      television: false,
    };

    const stopGlide = () => {
      camAnim.active = false;
    };
    controls.addEventListener('start', stopGlide);

    // ================= TEXTURES & COZY MATTE MATERIALS =================
    const oakFloorTex = createOakFloorTexture();
    const plasterTex = createPlasterTexture('#E6DCC9');
    const oakTex = createWoodTexture('#C29362', '#8C6038');
    const walnutTex = createWoodTexture('#6E4932', '#472D1D');
    const rugTex = createRugTexture();
    const rustKnitTex = createKnitTexture('#9E523D', '#703322');
    const ochreKnitTex = createKnitTexture('#C89043', '#966728');

    // Live Animated Cartoon CanvasTexture for the 3D TV Screen!
    const tvCanvas = document.createElement('canvas');
    tvCanvas.width = 320;
    tvCanvas.height = 180;
    const tvCtx = tvCanvas.getContext('2d')!;
    renderTvCartoonFrame(tvCtx, 320, 180, stateRef.current.tvChannel, tvCartoonClock(performance.now(), stateRef.current.reducedMotion));
    const tvTex = new THREE.CanvasTexture(tvCanvas);
    tvTex.colorSpace = THREE.SRGBColorSpace;

    const mPlaster = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.94, metalness: 0.0 });
    const mTrim = new THREE.MeshStandardMaterial({ color: '#F5EFE3', roughness: 0.82 });
    const mOakFloor = new THREE.MeshStandardMaterial({ map: oakFloorTex, roughness: 0.62, metalness: 0.02 });
    const mOak = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.65 });
    const mWalnut = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.56 });
    const mLinen = new THREE.MeshStandardMaterial({ color: '#F2EADE', roughness: 0.96 });
    const mRust = new THREE.MeshStandardMaterial({ map: rustKnitTex, roughness: 0.96 });
    const mOchre = new THREE.MeshStandardMaterial({ map: ochreKnitTex, roughness: 0.95 });
    const mVelvet = new THREE.MeshStandardMaterial({ color: '#374F3F', roughness: 0.9 });
    const mTerracotta = new THREE.MeshStandardMaterial({ color: '#AF6044', roughness: 0.88 });
    const mBrass = new THREE.MeshStandardMaterial({ color: '#C89B50', roughness: 0.34, metalness: 0.68 });
    const mCharcoal = new THREE.MeshStandardMaterial({ color: '#262321', roughness: 0.52 });

    const interactiveMeshes: THREE.Object3D[] = [];
    const tagHotspot = (obj: THREE.Object3D, id: HotspotId) => {
      obj.userData.hotspot = id;
      obj.traverse((child) => {
        child.userData.hotspot = id;
        if ((child as THREE.Mesh).isMesh) {
          interactiveMeshes.push(child);
        }
      });
    };

    const castRec = (mesh: THREE.Mesh, cast = true, receive = true) => {
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      return mesh;
    };

    const roomRoot = new THREE.Group();
    scene.add(roomRoot);

    const wallFarGroup = new THREE.Group();
    const wallLeftGroup = new THREE.Group();
    const wallRightGroup = new THREE.Group();
    const wallNearGroup = new THREE.Group();
    roomRoot.add(wallFarGroup, wallLeftGroup, wallRightGroup, wallNearGroup);

    const W = ROOM_W;
    const D = ROOM_D;
    const H = ROOM_H;
    const CW = CHIMNEY_W;
    const CZ_END = CHIMNEY_Z;
    const CHZ = CHAMFER_Z;

    // ================= 1. WIDE FLOOR SLAB & HONEY-OAK PLANKS =================
    const floorShape = new THREE.Shape();
    floorShape.moveTo(rx(CW), -rz(0));
    floorShape.lineTo(rx(W), -rz(0));
    floorShape.lineTo(rx(W), -rz(DUCT_Z));
    floorShape.lineTo(rx(DUCT_X), -rz(DUCT_Z));
    floorShape.lineTo(rx(DUCT_X), -rz(D));
    floorShape.lineTo(rx(0), -rz(D));
    floorShape.lineTo(rx(0), -rz(CHZ));
    floorShape.lineTo(rx(CW), -rz(CZ_END));
    floorShape.closePath();

    const slabGeo = new THREE.ExtrudeGeometry(floorShape, {
      depth: 0.19,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    slabGeo.rotateX(-Math.PI / 2);
    const slabMesh = castRec(new THREE.Mesh(slabGeo, mOak), false, true);
    slabMesh.position.y = -0.2;
    roomRoot.add(slabMesh);

    const floorTopGeo = new THREE.ShapeGeometry(floorShape);
    floorTopGeo.rotateX(-Math.PI / 2);
    const uvAttr = floorTopGeo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, (uvAttr.getX(i) + 3.0) / 4.2, (uvAttr.getY(i) + 3.2) / 5.4);
    }
    const floorTop = castRec(new THREE.Mesh(floorTopGeo, mOakFloor), false, true);
    floorTop.position.y = 0.005;
    roomRoot.add(floorTop);

    // ================= 2. FAR WALL (Z = 0) + GRAND WIDE FRANKFURT WINDOW =================
    const wallThick = 0.14;
    const addWallPart = (
      group: THREE.Group,
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
      mat = mPlaster
    ) => {
      const geo = new RoundedBoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 2, 0.015);
      const mesh = castRec(new THREE.Mesh(geo, mat), true, true);
      mesh.position.set(rx((x0 + x1) / 2), (y0 + y1) / 2, rz((z0 + z1) / 2));
      group.add(mesh);
      return mesh;
    };

    // Grand Wide Window cutout: x 2.02..3.94, y 0.95..2.66
    addWallPart(wallFarGroup, CW, 0, -wallThick, W, 0.95, 0);
    addWallPart(wallFarGroup, CW, 2.66, -wallThick, W, H, 0);
    addWallPart(wallFarGroup, CW, 0.95, -wallThick, 2.02, 2.66, 0);
    addWallPart(wallFarGroup, 3.94, 0.95, -wallThick, W, 2.66, 0);
    addWallPart(wallFarGroup, CW, H - 0.1, 0, W, H, 0.06, mTrim);
    addWallPart(wallFarGroup, CW, 0, 0, W, 0.14, 0.03, mTrim);

    const windowGroup = new THREE.Group();
    wallFarGroup.add(windowGroup);

    addWallPart(windowGroup, 2.02, 0.95, -0.1, 2.08, 2.66, -0.02, mTrim);
    addWallPart(windowGroup, 3.88, 0.95, -0.1, 3.94, 2.66, -0.02, mTrim);
    addWallPart(windowGroup, 2.02, 2.6, -0.1, 3.94, 2.66, -0.02, mTrim);
    addWallPart(windowGroup, 2.02, 0.95, -0.1, 3.94, 1.01, -0.02, mTrim);
    addWallPart(windowGroup, 2.95, 0.95, -0.09, 3.01, 2.66, -0.03, mTrim);
    addWallPart(windowGroup, 2.02, 2.18, -0.09, 3.94, 2.24, -0.03, mTrim);
    addWallPart(windowGroup, 1.9, 0.91, -0.22, 4.06, 0.97, 0.16, mOak);

    // ================= MULTI-LAYER PARALLAX FRANKFURT EXTERIOR (STENCIL PORTAL) =================
    // Window opening acts as an optical stencil portal so 4 depth-separated Frankfurt layers
    // deliver true 3D parallax when orbiting while NEVER leaking outside the dollhouse walls.
    const portalMaskGeo = new THREE.PlaneGeometry(1.92, 1.71);
    const portalMaskMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      depthTest: true,
      side: THREE.FrontSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilFail: THREE.KeepStencilOp,
      stencilZFail: THREE.KeepStencilOp,
      stencilZPass: THREE.ReplaceStencilOp,
    });
    const windowPortalMask = new THREE.Mesh(portalMaskGeo, portalMaskMat);
    windowPortalMask.position.set(rx(2.98), 1.805, rz(-0.115));
    windowPortalMask.renderOrder = 1;
    windowGroup.add(windowPortalMask);

    const maxAniso = Math.min(initQuality.maxAnisotropy, renderer.capabilities.getMaxAnisotropy());
    const makeExteriorLayer = (
      cw: number,
      ch: number,
      planeW: number,
      planeH: number,
      yCenter: number,
      zRoom: number,
      order: number,
      transparent: boolean
    ) => {
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d')!;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      const geo = new THREE.PlaneGeometry(planeW, planeH);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent,
        toneMapped: false,
        depthTest: false,
        depthWrite: false,
        side: THREE.FrontSide,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc,
        stencilFail: THREE.KeepStencilOp,
        stencilZFail: THREE.KeepStencilOp,
        stencilZPass: THREE.KeepStencilOp,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(rx(2.98), yCenter, rz(zRoom));
      mesh.renderOrder = order;
      return { canvas, ctx, tex, geo, mat, mesh };
    };

    const exteriorParallaxGroup = new THREE.Group();
    const extSky = makeExteriorLayer(512, 256, 10.4, 4.4, 1.05, -2.15, 2, false);
    const extFar = makeExteriorLayer(768, 384, 9.24, 2.95, 1.36, -1.45, 3, true);
    extFar.tex.wrapS = THREE.RepeatWrapping;
    extFar.tex.repeat.set(1.4, 1);
    extFar.tex.offset.set(-0.2, 0);

    const extMid = makeExteriorLayer(1024, 512, 7.35, 2.5, 1.52, -0.78, 4, true);
    extMid.tex.wrapS = THREE.RepeatWrapping;
    extMid.tex.repeat.set(1.5, 1);
    extMid.tex.offset.set(-0.25, 0);

    // Lower street-level base skirt directly below extMid so extreme top-down oblique angles never see an edge
    const extStreetSkirtGeo = new THREE.PlaneGeometry(7.35, 1.8);
    const extStreetSkirtMat = new THREE.MeshBasicMaterial({
      color: '#453F4E',
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
      side: THREE.FrontSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc,
      stencilFail: THREE.KeepStencilOp,
      stencilZFail: THREE.KeepStencilOp,
      stencilZPass: THREE.KeepStencilOp,
    });
    const extStreetSkirt = new THREE.Mesh(extStreetSkirtGeo, extStreetSkirtMat);
    extStreetSkirt.position.set(rx(2.98), -0.62, rz(-0.78));
    extStreetSkirt.renderOrder = 4;

    const extFore = makeExteriorLayer(640, 384, 3.4, 2.15, 1.68, -0.32, 5, true);
    exteriorParallaxGroup.add(extSky.mesh, extFar.mesh, extStreetSkirt, extMid.mesh, extFore.mesh);
    wallFarGroup.add(exteriorParallaxGroup);

    const streetSkirtColors: Record<TimePhase, string> = {
      morning: '#A49280',
      afternoon: '#978C80',
      twilight: '#494152',
      midnight: '#161E30',
    };

    const paintExteriorLayers = (tp: TimePhase, dec: boolean) => {
      renderSkyLayer(extSky.ctx, extSky.canvas.width, extSky.canvas.height, tp);
      extSky.tex.needsUpdate = true;

      renderFarSkylineLayer(extFar.ctx, extFar.canvas.width, extFar.canvas.height, tp);
      extFar.tex.needsUpdate = true;

      renderMidgroundAltbauLayer(extMid.ctx, extMid.canvas.width, extMid.canvas.height, tp, dec);
      extMid.tex.needsUpdate = true;
      extStreetSkirtMat.color.set(streetSkirtColors[tp]);

      renderForegroundFoliageLayer(extFore.ctx, extFore.canvas.width, extFore.canvas.height, tp, dec);
      extFore.tex.needsUpdate = true;
    };
    let lastExteriorKey = `${stateRef.current.timePhase}:${stateRef.current.isDecember}`;
    paintExteriorLayers(stateRef.current.timePhase, stateRef.current.isDecember);

    const plants = createIndoorPlants3d();
    const lighting = createLightingFixtures3d();

    addWallPart(windowGroup, 2.2, 0.97, -0.1, 2.48, 1.02, 0.08, mVelvet);
    addWallPart(windowGroup, 2.24, 1.02, -0.08, 2.44, 1.06, 0.06, mRust);
    plants.sillVase.position.set(rx(2.7), 0.97, rz(-0.02));
    windowGroup.add(plants.sillVase);

    windowGroup.add(lighting.buildCandlesForSill(rx, rz));

    const decemberGroup = new THREE.Group();
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.145 : 0.062;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const adventsStar = new THREE.Mesh(
      new THREE.ExtrudeGeometry(starShape, { depth: 0.02, bevelEnabled: false }),
      new THREE.MeshStandardMaterial({ color: '#FDE8B4', emissive: '#F5BD65', emissiveIntensity: 0.78, roughness: 0.6 })
    );
    adventsStar.position.set(rx(3.44), 2.38, rz(-0.04));
    decemberGroup.add(adventsStar);

    const snowGeo = new THREE.BufferGeometry();
    const snowCount = 46;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowBaseX = new Float32Array(snowCount);
    const snowSpeed = new Float32Array(snowCount);
    const snowPhase = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      const sx = rx(2.06 + Math.random() * 1.84);
      snowBaseX[i] = sx;
      snowSpeed[i] = 0.11 + Math.random() * 0.07;
      snowPhase[i] = Math.random() * Math.PI * 2;
      snowPositions[i * 3] = sx;
      snowPositions[i * 3 + 1] = 1.0 + Math.random() * 1.6;
      snowPositions[i * 3 + 2] = rz(-0.18 + Math.random() * 0.1);
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowPoints = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.048, transparent: true, opacity: 0.85 })
    );
    snowPoints.renderOrder = 7;
    decemberGroup.add(snowPoints);
    windowGroup.add(decemberGroup);
    tagHotspot(windowGroup, 'window');

    // ================= 3. LEFT CHIMNEY WALL: PHOTO WALL + 3 BOOK SHELVES + DOOR =================
    addWallPart(wallLeftGroup, CW - wallThick, 0, -wallThick, CW, H, CZ_END);
    addWallPart(wallLeftGroup, CW, H - 0.1, 0, CW + 0.06, H, CZ_END, mTrim);
    addWallPart(wallLeftGroup, CW, 0, 0, CW + 0.03, 0.14, CZ_END, mTrim);

    const chamferDx = CW;
    const chamferDz = CHZ - CZ_END;
    const chamferLen = Math.hypot(chamferDx, chamferDz);
    const chamferAngle = Math.atan2(chamferDx, chamferDz);
    const chamferWall = castRec(new THREE.Mesh(new RoundedBoxGeometry(wallThick, H, chamferLen, 2, 0.015), mPlaster));
    chamferWall.position.set(rx(CW / 2), H / 2, rz((CZ_END + CHZ) / 2));
    chamferWall.rotation.y = -chamferAngle;
    wallLeftGroup.add(chamferWall);

    const mirrorFrame = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.04, 1.34, 0.52, 2, 0.01), mWalnut));
    mirrorFrame.position.set(rx(CW / 2 + 0.05), 1.44, rz((CZ_END + CHZ) / 2 + 0.04));
    mirrorFrame.rotation.y = -chamferAngle;
    wallLeftGroup.add(mirrorFrame);
    const mirrorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 1.24),
      new THREE.MeshStandardMaterial({ color: '#C8D6DF', roughness: 0.15, metalness: 0.65 })
    );
    mirrorGlass.position.set(rx(CW / 2 + 0.075), 1.44, rz((CZ_END + CHZ) / 2 + 0.06));
    mirrorGlass.rotation.y = Math.PI / 2 - chamferAngle;
    wallLeftGroup.add(mirrorGlass);

    addWallPart(wallLeftGroup, -wallThick, 0, CHZ, 0, H, 5.18);
    addWallPart(wallLeftGroup, -wallThick, 2.4, 5.18, 0, H, D);
    const doorGroup = new THREE.Group();
    wallLeftGroup.add(doorGroup);
    addWallPart(doorGroup, -0.03, 0, 5.14, 0.05, 2.42, 6.12, mTrim);
    addWallPart(doorGroup, 0.01, 0.02, 5.22, 0.06, 2.32, 6.04, new THREE.MeshStandardMaterial({ color: '#E8DFCE', roughness: 0.8 }));
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), mBrass);
    handle.position.set(rx(0.08), 1.12, rz(5.32));
    doorGroup.add(handle);
    tagHotspot(doorGroup, 'door');

    // Handcrafted Gallery Wall & Curated Bookshelves (chimney wall, tall bookcase & TV floating shelf)
    const booksGallery = createBooksAndGallery3d(rx, rz, CW);
    wallLeftGroup.add(booksGallery.galleryGroup);
    tagHotspot(booksGallery.galleryGroup, 'photos');

    wallLeftGroup.add(booksGallery.chimneyShelvesGroup);
    lighting.wallSconce.position.set(rx(CW), 2.52, rz(3.5));
    wallLeftGroup.add(lighting.wallSconce);

    // ================= 4. RIGHT WALL (X = 5.65) + BUILT-IN WARDROBE =================
    addWallPart(wallRightGroup, W, 0, -wallThick, W + wallThick, H, DUCT_Z);
    addWallPart(wallRightGroup, W - 0.06, H - 0.1, 0, W, H, DUCT_Z, mTrim);
    addWallPart(wallRightGroup, DUCT_X, 0, DUCT_Z, W + wallThick, H, D + wallThick);

    const wardrobeBody = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.64, 3.06, 2.72, 3, 0.025), mPlaster));
    wardrobeBody.position.set(rx(5.32), 1.54, rz(4.3));
    wallRightGroup.add(wardrobeBody);
    addWallPart(wallRightGroup, 4.98, 2.4, 2.96, 5.01, 2.44, 5.64, mTrim);
    const wPull1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 10), mBrass);
    wPull1.position.set(rx(4.98), 1.38, rz(4.22));
    const wPull2 = wPull1.clone();
    wPull2.position.z = rz(4.38);
    wallRightGroup.add(wPull1, wPull2);

    // ================= 5. WIDE NEAR WALL (Z = 6.20): TV CONSOLE, TURNTABLE, SPIDEY, BOOKCASE =================
    addWallPart(wallNearGroup, -wallThick, 0, D, DUCT_X, H, D + wallThick);
    addWallPart(wallNearGroup, 0, H - 0.1, D - 0.06, DUCT_X, H, D, mTrim);
    addWallPart(wallNearGroup, 0, 0, D - 0.03, DUCT_X, 0.14, D, mTrim);

    // Wide Walnut & Oak TV Console (x 1.90..4.35 = 2.45m!)
    addWallPart(wallNearGroup, 1.9, 0.15, 5.7, 4.35, 0.58, 6.14, mOak);
    addWallPart(wallNearGroup, 1.88, 0.58, 5.68, 4.37, 0.63, 6.16, mWalnut);
    [
      [2.0, 5.76], [4.24, 5.76], [2.0, 6.08], [4.24, 6.08],
    ].forEach(([lx, lz]) => {
      const leg = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.16, 10), mWalnut));
      leg.position.set(rx(lx), 0.08, rz(lz));
      wallNearGroup.add(leg);
    });
    [2.52, 3.74].forEach((kx) => {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), mBrass);
      knob.position.set(rx(kx), 0.37, rz(5.68));
      wallNearGroup.add(knob);
    });

    // Dedicated roomy Analog Turntable + Spinning Vinyl + Leaning Sleeves
    const turntableGroup = new THREE.Group();
    wallNearGroup.add(turntableGroup);
    const ttPlinth = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.085, 0.38, 3, 0.015), mCharcoal));
    ttPlinth.position.set(rx(2.26), 0.67, rz(5.88));
    turntableGroup.add(ttPlinth);

    const vinylGroup = new THREE.Group();
    vinylGroup.position.set(rx(2.23), 0.725, rz(5.88));
    const vinylDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.012, 28), new THREE.MeshStandardMaterial({ color: '#171514', roughness: 0.32 }));
    const vinylLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.014, 18), mTerracotta);
    const vinylGrooveMark = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.016, 0.008), new THREE.MeshStandardMaterial({ color: '#3E3833' }));
    vinylGrooveMark.position.x = 0.07;
    vinylGroup.add(vinylDisc, vinylLabel, vinylGrooveMark);
    turntableGroup.add(vinylGroup);

    const tonearmPivot = new THREE.Group();
    tonearmPivot.position.set(rx(2.43), 0.735, rz(5.98));
    const tonearmStick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.21, 8), mBrass);
    tonearmStick.rotation.x = Math.PI / 2;
    tonearmStick.position.z = -0.1;
    tonearmPivot.add(tonearmStick);
    turntableGroup.add(tonearmPivot);

    [
      [4.0, '#9B4F3B'],
      [4.1, '#3B5242'],
      [4.2, '#3B4F6B'],
    ].forEach(([vx, col]) => {
      const sleeve = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.33, 0.33, 2, 0.005), new THREE.MeshStandardMaterial({ color: col as string, roughness: 0.85 })));
      sleeve.position.set(rx(vx as number), 0.8, rz(5.92));
      sleeve.rotation.z = -0.14;
      turntableGroup.add(sleeve);
    });
    tagHotspot(turntableGroup, 'turntable');

    // Interactive Cozy TV
    const tvGroup = new THREE.Group();
    wallNearGroup.add(tvGroup);
    const tvPanel = castRec(new THREE.Mesh(new RoundedBoxGeometry(1.44, 0.85, 0.06, 3, 0.02), mCharcoal));
    tvPanel.position.set(rx(3.26), 1.16, rz(6.04));
    tvGroup.add(tvPanel);
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.76),
      new THREE.MeshStandardMaterial({
        map: tvTex,
        emissive: '#FFFFFF',
        emissiveMap: tvTex,
        emissiveIntensity: 0.78,
        roughness: 0.28,
      })
    );
    tvScreen.position.set(rx(3.26), 1.16, rz(6.006));
    tvScreen.rotation.y = Math.PI;
    tvGroup.add(tvScreen);
    const tvNeck = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.18, 0.08, 2, 0.01), mCharcoal));
    tvNeck.position.set(rx(3.26), 0.71, rz(6.04));
    tvGroup.add(tvNeck);
    tagHotspot(tvGroup, 'tv');
    const tvPowerMaterial = new THREE.MeshBasicMaterial({ color: '#f5cb91' });
    const tvPowerButton = new THREE.Mesh(new THREE.CircleGeometry(.014, 16), tvPowerMaterial);
    tvPowerButton.position.set(rx(3.26), .759, rz(6.004));
    tvPowerButton.rotation.y = Math.PI;
    tvPowerButton.userData.hotspot = 'tv-power';
    tvGroup.add(tvPowerButton);
    interactiveMeshes.push(tvPowerButton);

    const tvAmbilight = new THREE.PointLight('#ffc194', 0, 1, 2);
    tvAmbilight.position.set(rx(3.26), 1.21, rz(6.15));
    tvGroup.add(tvAmbilight);


    // Wide Floating Shelf above TV + Curated Books + Pothos + Spider-Man
    wallNearGroup.add(booksGallery.tvShelfGroup);
    plants.shelfPlant.position.set(rx(2.24), 2.09, rz(6.04));
    wallNearGroup.add(plants.shelfPlant);

    const spideyGroup = new THREE.Group();
    spideyGroup.position.set(rx(2.64), 2.1, rz(6.04));
    const mSpideyRed = new THREE.MeshStandardMaterial({ color: '#C93632', roughness: 0.55 });
    const mSpideyBlue = new THREE.MeshStandardMaterial({ color: '#28456E', roughness: 0.62 });
    const spLegs = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.145, 0.088, 0.115, 2, 0.025), mSpideyBlue));
    spLegs.position.y = 0.044;
    const spTorso = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.12, 0.098, 2, 0.025), mSpideyRed));
    spTorso.position.y = 0.13;
    const spHead = castRec(new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 14), mSpideyRed));
    spHead.position.y = 0.24;
    const mEyeWhite = new THREE.MeshBasicMaterial({ color: '#FFFDF8' });
    const spEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), mEyeWhite);
    spEyeL.scale.set(1.2, 0.85, 0.5);
    spEyeL.position.set(-0.032, 0.25, -0.07);
    const spEyeR = spEyeL.clone();
    spEyeR.position.x = 0.032;
    spideyGroup.add(spLegs, spTorso, spHead, spEyeL, spEyeR);
    wallNearGroup.add(spideyGroup);
    tagHotspot(spideyGroup, 'spiderman');

    // Tall Solid-Oak Bookcase (x 0.52..1.40, z 5.82..6.18) with curated books & opal accent lamp
    wallNearGroup.add(booksGallery.bookcaseGroup);
    lighting.bookcaseLamp.position.set(rx(1.2), 2.12, rz(5.98));
    wallNearGroup.add(lighting.bookcaseLamp);

    // Wide-spaced Floor Lamp & Side Table (zero overlap with TV or Armchair!)
    lighting.floorLamp.position.set(rx(4.46), 0.006, rz(5.18));
    roomRoot.add(lighting.floorLamp);

    const sideTableTop = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.034, 20), mOak));
    sideTableTop.position.set(rx(3.62), 0.51, rz(5.04));
    const sideTableStem = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.065, 0.49, 12), mWalnut));
    sideTableStem.position.set(rx(3.62), 0.25, rz(5.04));
    roomRoot.add(sideTableTop, sideTableStem);

    // ================= 6. HANDCRAFTED SOLID-OAK WRITING DESK + PERSONAL OBJECTS + DESK CHAIR =================
    const deskGroup = new THREE.Group();
    roomRoot.add(deskGroup);
    const writingDesk = createWritingDesk3d();
    writingDesk.desk.position.set(rx(1.69), 0, rz(0.4));
    deskGroup.add(writingDesk.desk);

    lighting.deskLamp.position.set(rx(2.22), 0.78, rz(0.18));
    deskGroup.add(lighting.deskLamp);
    tagHotspot(deskGroup, 'diary');

    const dChair = new THREE.Group();
    dChair.position.set(rx(1.66), 0, rz(1.24));
    dChair.rotation.y = 0.22;
    const dcSeat = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.095, 0.46, 3, 0.04), mVelvet));
    dcSeat.position.y = 0.44;
    const dcBack = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.46, 0.095, 3, 0.04), mVelvet));
    dcBack.position.set(0, 0.73, 0.19);
    const dcThrow = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.25, 0.14, 3, 0.03), mOchre));
    dcThrow.position.set(0.06, 0.85, 0.19);
    [
      [-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17],
    ].forEach(([cx, cz]) => {
      const l = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.015, 0.44, 8), mWalnut));
      l.position.set(cx, 0.22, cz);
      dChair.add(l);
    });
    dChair.add(dcSeat, dcBack, dcThrow);
    roomRoot.add(dChair);

    // ================= 7. BRASS & IVORY TELESCOPE (OWN WIDE SUNLIT SPOTLIGHT) =================
    const telescopeGroup = new THREE.Group();
    telescopeGroup.position.set(rx(3.16), 0, rz(1.16));
    [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].forEach((ang) => {
      const leg = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 1.0, 8), mOak));
      leg.position.set(Math.cos(ang) * 0.15, 0.47, Math.sin(ang) * 0.15);
      leg.rotation.z = Math.cos(ang) * 0.28;
      leg.rotation.x = -Math.sin(ang) * 0.28;
      telescopeGroup.add(leg);
    });
    const teleTube = new THREE.Group();
    teleTube.position.set(0, 0.98, 0);
    teleTube.rotation.y = 0.24;
    teleTube.rotation.x = 0.5;
    const tubeBody = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.78, 18), mLinen));
    tubeBody.rotation.x = Math.PI / 2;
    const brassCap = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.066, 0.16, 18), mBrass));
    brassCap.rotation.x = Math.PI / 2;
    brassCap.position.z = -0.37;
    teleTube.add(tubeBody, brassCap);
    telescopeGroup.add(teleTube);
    roomRoot.add(telescopeGroup);
    tagHotspot(telescopeGroup, 'telescope');

    // ================= 8. HANDCRAFTED SOLID-OAK BED & SCULPTED TEXTILES (FAR RIGHT) =================
    const cozyBed = createCozyBed3d();
    cozyBed.bed.position.set(rx(4.78), 0, rz(1.26));
    roomRoot.add(cozyBed.bed);

    // ================= 9. WIDE OPEN CENTER LOUNGE =================
    const rugMesh = castRec(
      new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.025, 2.22, 2, 0.01), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 })),
      false,
      true
    );
    rugMesh.position.set(rx(2.9), 0.018, rz(3.85));
    roomRoot.add(rugMesh);

    const lounge = createLoungeSeating();
    lounge.chair.position.set(rx(2.15), 0, rz(4.22));
    lounge.chair.rotation.y = 0.48;
    lounge.stool.position.set(rx(3.56), 0, rz(3.74));
    roomRoot.add(lounge.chair, lounge.stool);

    plants.floorPlant.position.set(rx(4.56), 0, rz(2.9));
    roomRoot.add(plants.floorPlant);

    lighting.lanternGroup.position.set(rx(2.96), 2.68, rz(3.05));
    roomRoot.add(lighting.lanternGroup);

    // ================= 10. ADORABLE 3D LILI THE CAT =================
    const liliGroup = new THREE.Group();
    const mCatCream = new THREE.MeshStandardMaterial({ color: '#F7ECE0', roughness: 0.92 });
    const mCatGinger = new THREE.MeshStandardMaterial({ color: '#D6864E', roughness: 0.92 });
    const mCatCocoa = new THREE.MeshStandardMaterial({ color: '#5A4337', roughness: 0.92 });
    const mCatPink = new THREE.MeshStandardMaterial({ color: '#E8A199', roughness: 0.85 });

    const liliBodyGroup = new THREE.Group();
    const lBody = castRec(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), mCatCream));
    lBody.scale.set(1.32, 0.84, 0.96);
    lBody.position.y = 0.12;
    const lPatch1 = new THREE.Mesh(new THREE.SphereGeometry(0.108, 12, 12), mCatGinger);
    lPatch1.position.set(-0.04, 0.155, 0.03);
    const lPatch2 = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 12), mCatCocoa);
    lPatch2.position.set(-0.11, 0.135, -0.05);

    const lHeadGroup = new THREE.Group();
    lHeadGroup.position.set(0.165, 0.225, 0);
    const lHead = castRec(new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), mCatCream));
    const earGeo = new THREE.ConeGeometry(0.046, 0.092, 4);
    const earL = new THREE.Mesh(earGeo, mCatGinger);
    earL.position.set(-0.02, 0.114, 0.068);
    earL.rotation.x = 0.2;
    const earR = new THREE.Mesh(earGeo, mCatCocoa);
    earR.position.set(-0.02, 0.114, -0.068);
    earR.rotation.x = -0.2;
    const lNose = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), mCatPink);
    lNose.position.set(0.108, -0.005, 0);
    const mEyeDark = new THREE.MeshBasicMaterial({ color: '#241B15' });
    const lEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), mEyeDark);
    lEyeL.position.set(0.096, 0.022, 0.048);
    const lEyeR = lEyeL.clone();
    lEyeR.position.z = -0.048;
    const pawL = castRec(new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), mCatCream));
    pawL.scale.set(1.3, 0.65, 0.9);
    pawL.position.set(0.155, 0.034, 0.06);
    const pawR = pawL.clone();
    pawR.position.z = -0.06;
    lHeadGroup.add(lHead, earL, earR, lNose, lEyeL, lEyeR);

    const lTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.2, 6, 10), mCatGinger);
    lTail.position.set(-0.22, 0.145, 0);
    lTail.rotation.z = 0.72;

    const liliBowl = new THREE.Group();
    liliBowl.position.set(0.35, 0.032, 0);
    const bowlCup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.058, 0.052, 14), mTerracotta);
    const bowlFood = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.01, 12), mWalnut);
    bowlFood.position.y = 0.024;
    liliBowl.add(bowlCup, bowlFood);
    liliBowl.visible = false;

    const liliYarn = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), mOchre);
    liliYarn.position.set(0.36, 0.07, 0.05);
    liliYarn.visible = false;

    const liliHeart = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), new THREE.MeshBasicMaterial({ color: '#D46E57' }));
    liliHeart.position.set(0.17, 0.45, 0);
    liliHeart.visible = false;

    liliBodyGroup.add(lBody, lPatch1, lPatch2, pawL, pawR, lHeadGroup, lTail);
    liliGroup.add(liliBodyGroup, liliBowl, liliYarn, liliHeart);
    roomRoot.add(liliGroup);
    tagHotspot(liliGroup, 'lili');

    // ================= 11. COHESIVE 4-PHASE ATMOSPHERE, CONTACT SHADOWS & CORNER AO =================
    const atmosphere = createRoomAtmosphere3d({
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
      initialPhase: stateRef.current.timePhase,
      shadowMapSize: initQuality.shadowMapSize,
    });

    // ================= RAYCASTING & ACCIDENTAL-CLICK GUARD =================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const activePointers = new Set<number>();
    let wasMultiTouch = false;
    let pointerDownInfo: { id: number; x: number; y: number; time: number; button: number } | null = null;
    let lastWheelMs = 0;

    // Discrete sculptural objects receive a barely-perceptible tactile scale breath on hover/focus
    const hoverScaleTargets: Partial<Record<HotspotId, THREE.Object3D>> = {
      telescope: telescopeGroup,
      turntable: turntableGroup,
      spiderman: spideyGroup,
      lili: liliGroup,
    };

    const getHitHotspot = (clientX: number, clientY: number): HotspotId | 'tv-power' | null => {
      if (stateRef.current.hasOverlay) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      for (const hit of hits) {
        let visible = true;
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (!cur.visible) {
            visible = false;
            break;
          }
          cur = cur.parent;
        }
        if (visible && hit.object.userData.hotspot) {
          return hit.object.userData.hotspot as HotspotId | 'tv-power';
        }
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      // Never leave sticky hover labels on touchscreens or while orbiting/dragging
      if (e.pointerType === 'touch' || activePointers.size > 0 || stateRef.current.hasOverlay) {
        if (hoveredIdRef.current) {
          hoveredIdRef.current = null;
          setHoveredInfo(null);
        }
        return;
      }
      const target = getHitHotspot(e.clientX, e.clientY);
      const hit = target === 'tv-power' ? null : target;
      renderer.domElement.style.cursor = target ? 'pointer' : 'grab';
      hoveredIdRef.current = hit;
      if (hit) {
        setHoveredInfo({ id: hit, x: e.clientX, y: e.clientY });
      } else {
        setHoveredInfo(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        wasMultiTouch = true;
        pointerDownInfo = null;
        return;
      }
      if (e.button === 0) {
        pointerDownInfo = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          time: performance.now(),
          button: e.button,
        };
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      const multi = wasMultiTouch;
      if (activePointers.size === 0) {
        wasMultiTouch = false;
      }
      if (multi || !pointerDownInfo || pointerDownInfo.id !== e.pointerId || e.button !== 0) {
        pointerDownInfo = null;
        return;
      }
      const moved = Math.hypot(e.clientX - pointerDownInfo.x, e.clientY - pointerDownInfo.y);
      const heldMs = performance.now() - pointerDownInfo.time;
      const recentlyWheeled = performance.now() - lastWheelMs < 220;
      pointerDownInfo = null;

      // Prevent accidental clicks after dragging, pinching, slow holds, or wheel-zooming
      if (moved > 7 || heldMs > 520 || recentlyWheeled || stateRef.current.hasOverlay) return;

      const hit = getHitHotspot(e.clientX, e.clientY);
      if (hit) {
        hoveredIdRef.current = null;
        setHoveredInfo(null);
        if (hit === 'tv-power') onToggleTvPower();
        else onSelectRef.current(hit);
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) wasMultiTouch = false;
      pointerDownInfo = null;
    };

    const handlePointerLeave = () => {
      hoveredIdRef.current = null;
      setHoveredInfo(null);
    };

    const handleWheel = () => {
      lastWheelMs = performance.now();
      hoveredIdRef.current = null;
      setHoveredInfo(null);
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointercancel', handlePointerCancel);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: true });

    const transitionTo = (pos: THREE.Vector3, target: THREE.Vector3, durationMs: number, television = false) => {
      camAnim.television = television;
      camAnim.tvArc = television && Math.max(camera.position.z, pos.z) > tvScreen.position.z
        ? (camera.position.x + pos.x < 0 ? -1 : 1) * 1.65 : 0;
      if (durationMs <= 16) {
        camera.position.copy(pos);
        controls.target.copy(target);
        camAnim.active = false;
        if (stateRef.current.tvVisit === 'idle') controls.update();
        else camera.lookAt(target);
        return;
      }
      camAnim.fromPos.copy(camera.position);
      camAnim.toPos.copy(pos);
      camAnim.fromTarget.copy(controls.target);
      camAnim.toTarget.copy(target);
      camAnim.startMs = performance.now();
      camAnim.durationMs = durationMs;
      camAnim.active = true;
    };

    function focusTv(durationMs: number) {
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      const frame = tvViewingFrame(w, h, stateRef.current.tvFramingMonitor);
      const distance = .76 * h / (2 * frame.height * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
      const target = tvScreen.position.clone();
      target.x += (frame.x - w / 2) * 1.35 / frame.width;
      target.y += (frame.y - h / 2) * .76 / frame.height;
      transitionTo(new THREE.Vector3(target.x, target.y, target.z - distance), target, durationMs, true);
    }

    const screenCorners = [
      new THREE.Vector3(-.675, .38, 0), new THREE.Vector3(.675, .38, 0),
      new THREE.Vector3(.675, -.38, 0), new THREE.Vector3(-.675, -.38, 0),
    ];
    function projectTv(): ScreenQuad | null {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      tvScreen.updateWorldMatrix(true, false);
      camera.updateMatrixWorld();
      // The mesh is rotated by π to face into the room.
      const project = (point: THREE.Vector3) => {
        const projected = tvScreen.localToWorld(point.clone()).project(camera);
        return new DOMPoint(rect.left + (projected.x / 2 + .5) * rect.width,
          rect.top + (.5 - projected.y / 2) * rect.height);
      };
      return [project(screenCorners[0]), project(screenCorners[1]), project(screenCorners[2]), project(screenCorners[3])];
    }

    const getCameraSnapshot = () => ({
      pos: camera.position.clone(),
      target: controls.target.clone(),
    });

    const projVec = new THREE.Vector3();
    const projectHotspot = (id: HotspotId): { x: number; y: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      projVec.copy(getHotspotWorldPos(id, stateRef.current.liliSpot)).project(camera);
      if (projVec.z > 1) return null;
      return {
        x: Math.max(76, Math.min(rect.width - 76, rect.left + (projVec.x * 0.5 + 0.5) * rect.width)),
        y: Math.max(72, Math.min(rect.height - 90, rect.top + (-projVec.y * 0.5 + 0.5) * rect.height)),
      };
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      const asp = w / Math.max(1, h);
      camera.fov = asp < 0.85 ? 42 : 35;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      controls.rotateSpeed = w < 768 ? 0.72 : 0.85;
      controls.maxDistance = asp < 0.95 ? 24 : asp > 1.85 || h < 480 ? 16.5 : 14.2;
      if (stateRef.current.tvVisit === 'idle' && !savedCamRef.current && !stateRef.current.zoomTarget) {
        const fit = getResponsivePreset(VIEW_CAMERAS[stateRef.current.viewMode], w, h);
        transitionTo(fit.pos, fit.target, 0);
      }
      if (stateRef.current.zoomTarget === 'tv' && !camAnim.active) focusTv(0);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // ================= ANIMATION LOOP (PAUSED AT 0% CPU IN 2D OR INACTIVE TAB!) =================
    let rafId = 0;
    let disposed = false;
    let compiledReady = false;
    let needsImmediateSnap = true;
    let lastTvDraw = -1;
    let lastWallMask = -1;
    let lastTvPowered: boolean | undefined;
    let lastTvChannel: TvChannel | undefined;
    let lastLiliSpot: LiliSpot | null = null;
    let lastPhaseRendered: TimePhase | null = null;
    let lastFrameMs = performance.now();
    const camOffset = new THREE.Vector3();
    const startMs = performance.now();

    const renderSingleFrame = (immediate = false) => {
      const nowMs = performance.now();
      const rawDtMs = nowMs - lastFrameMs;
      if (!immediate) {
        qualityMonitor.recordFrame(rawDtMs);
        const curProfile = qualityMonitor.getProfile();
        if (container.dataset.qualityTier !== curProfile.tier) {
          container.dataset.qualityTier = curProfile.tier;
          container.dataset.dpr = String(curProfile.pixelRatio);
        }
      }
      const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
      lastFrameMs = nowMs;
      const t = (nowMs - startMs) / 1000;
      const st = stateRef.current;
      const phase = TIME_PHASES[st.timePhase];
      const reduced = st.reducedMotion;

      // Smooth cubic ease-out camera transition (natural, consistent across 60Hz & 120Hz!)
      if (camAnim.active) {
        if (immediate || reduced || camAnim.durationMs <= 16) {
          camera.position.copy(camAnim.toPos);
          controls.target.copy(camAnim.toTarget);
          camAnim.active = false;
        } else {
          const raw = (nowMs - camAnim.startMs) / camAnim.durationMs;
          const eased = camAnim.television ? raw * raw * (3 - 2 * raw) : easeOutCubic(raw);
          camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, eased);
          if (camAnim.tvArc) camera.position.x += Math.sin(Math.PI * eased) * camAnim.tvArc;
          controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, eased);
          if (raw >= 1) {
            camAnim.active = false;
          }
        }
      }
      const tvLocked = st.tvVisit !== 'idle';
      if (tvLocked) {
        if (controls.enabled) {
          // Flush pending orbit damping without changing the saved camera.
          const position = camera.position.clone();
          const target = controls.target.clone();
          controls.enableDamping = false;
          controls.update();
          controls.enableDamping = true;
          camera.position.copy(position);
          controls.target.copy(target);
        }
        controls.enabled = false;
        camera.lookAt(controls.target);
      } else {
        controls.enabled = true;
        controls.update();
      }

      camOffset.copy(camera.position).sub(controls.target);
      wallFarGroup.visible = camOffset.z > -0.6;
      wallNearGroup.visible = camOffset.z < 0.6;
      wallLeftGroup.visible = camOffset.x > -0.6;
      wallRightGroup.visible = camOffset.x < 0.6;

      // Live animated cartoon right on the 3D TV screen (adaptive cadence, calm pacing, only when TV wall is visible!)
      const tvInterval = qualityMonitor.getProfile().tvIntervalSec;
      if (st.tvPowered !== lastTvPowered) {
        tvScreen.material.emissiveIntensity = st.tvPowered ? .78 : 0;
        tvAmbilight.intensity = st.tvPowered ? .23 : 0;
        tvPowerMaterial.color.set(st.tvPowered ? '#f5cb91' : '#64605c');
      }
      if (wallNearGroup.visible && (st.tvPowered !== lastTvPowered || st.tvChannel !== lastTvChannel || immediate || (st.tvPowered && st.tvVisit !== 'open' && !reduced && t - lastTvDraw > tvInterval))) {
        if (st.tvPowered) {
          renderTvCartoonFrame(tvCtx, 320, 180, st.tvChannel, tvCartoonClock(nowMs, reduced));
        } else {
          tvCtx.fillStyle = '#101013';
          tvCtx.fillRect(0, 0, 320, 180);
        }
        lastTvPowered = st.tvPowered;
        lastTvChannel = st.tvChannel;
        tvTex.needsUpdate = true;
        lastTvDraw = t;
      }

      const exteriorKey = `${st.timePhase}:${st.isDecember}`;
      if (exteriorKey !== lastExteriorKey) {
        paintExteriorLayers(st.timePhase, st.isDecember);
        lastExteriorKey = exteriorKey;
      }

      // Subtle slow outdoor courtyard branch breeze (paused when window wall hidden or reduced motion)
      if (wallFarGroup.visible && !reduced) {
        extFore.mesh.position.x = rx(2.98) + Math.sin(t * 0.34) * 0.01;
        extFore.mesh.rotation.z = Math.sin(t * 0.26 + 0.6) * 0.0035;
      } else if (reduced) {
        extFore.mesh.position.x = rx(2.98);
        extFore.mesh.rotation.z = 0;
      }

      const phaseChanged = st.timePhase !== lastPhaseRendered;
      const sunMoved = atmosphere.update(reduced ? 0 : t, st.timePhase, immediate || reduced);
      const wallMask =
        (wallFarGroup.visible ? 1 : 0) |
        (wallNearGroup.visible ? 2 : 0) |
        (wallLeftGroup.visible ? 4 : 0) |
        (wallRightGroup.visible ? 8 : 0);
      if (sunMoved || wallMask !== lastWallMask || st.liliSpot !== lastLiliSpot) {
        renderer.shadowMap.needsUpdate = true;
        lastWallMask = wallMask;
        lastLiliSpot = st.liliSpot;
      }

      // Update lamps/candles & desk coffee steam only when visible or when time phase shifts
      if (immediate || phaseChanged || !reduced) {
        lighting.update(reduced ? 0 : t, phase.lampGlow);
        if (wallFarGroup.visible || immediate || phaseChanged) {
          writingDesk.update(reduced ? 0 : t, phase.lampGlow);
        }
        lastPhaseRendered = st.timePhase;
      }

      // Calm slow ambient sway (pauses cleanly when reduced motion or hidden)
      if (!reduced) {
        lighting.lanternGroup.rotation.z = Math.sin(t * 0.42) * 0.018;
        plants.floorFoliage.rotation.z = Math.sin(t * 0.48) * 0.014;
        if (wallNearGroup.visible) {
          plants.shelfVinesGroup.rotation.z = Math.sin(t * 0.42 + 1.1) * 0.011;
        }
      } else {
        lighting.lanternGroup.rotation.z = 0;
        plants.floorFoliage.rotation.z = 0;
        plants.shelfVinesGroup.rotation.z = 0;
      }

      // Seasonal December snow with slow winter breeze drift (delta-time normalized, paused when hidden/reduced!)
      decemberGroup.visible = st.isDecember;
      if (st.isDecember && wallFarGroup.visible && !reduced) {
        const pos = snowGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < snowCount; i++) {
          let sy = pos.getY(i) - snowSpeed[i] * dt;
          if (sy < 0.98) sy = 2.6;
          const sx = snowBaseX[i] + Math.sin(t * 0.45 + snowPhase[i]) * 0.032;
          pos.setXY(i, sx, sy);
        }
        pos.needsUpdate = true;
      }

      // Slowly rotating analog vinyl record during playback (paused when hidden or reduced motion!)
      if (st.isPlayingMusic && wallNearGroup.visible && !reduced) {
        vinylGroup.rotation.y -= dt * 0.85;
      }
      const targetArmAngle = st.isPlayingMusic ? 0.32 : 0.0;
      tonearmPivot.rotation.y += (targetArmAngle - tonearmPivot.rotation.y) * (reduced ? 1 : Math.min(1, dt * 3.5));

      spideyGroup.visible = !st.spideySwinging;

      // Subtle damped hover/focus scale breath on discrete interactive 3D objects
      const activeHover = hoveredIdRef.current;
      (Object.keys(hoverScaleTargets) as HotspotId[]).forEach((hid) => {
        const obj = hoverScaleTargets[hid];
        if (!obj) return;
        const goalScale = activeHover === hid && !reduced ? 1.022 : 1.0;
        const s = obj.scale.x + (goalScale - obj.scale.x) * Math.min(1, dt * 7);
        obj.scale.setScalar(s);
      });

      if (st.liliSpot === 'bed') {
        liliGroup.position.set(rx(4.78), 0.65, rz(1.92));
        liliGroup.rotation.y = -2.35;
      } else if (st.liliSpot === 'armchair') {
        liliGroup.position.set(rx(2.15), 0.58, rz(4.22));
        liliGroup.rotation.y = 0.55;
      } else {
        liliGroup.position.set(rx(2.98), 0.97, rz(0.02));
        liliGroup.rotation.y = 1.65;
      }

      // Lili the Cat — calm breathing, unhurried blinking, subtle ear twitch & soft tail sway!
      const isPet = st.liliAction === 'pet';
      const isFeed = st.liliAction === 'feed';
      const isPlay = st.liliAction === 'play';

      if (!reduced) {
        liliBodyGroup.scale.y = isPet
          ? 1.024 + Math.sin(t * 14) * 0.018
          : 1 + Math.sin(t * 1.25) * 0.022;
        lTail.rotation.x = Math.sin(t * (isPlay ? 5.2 : 1.05)) * (isPlay ? 0.24 : 0.18);
        lTail.rotation.z = 0.72 + Math.cos(t * 0.7) * 0.055;
        // Natural periodic blink (~160ms every 6.2s) + happy warm squint when petted/eating
        const blinkCycle = t % 6.2;
        const isBlinking = blinkCycle > 6.02;
        const eyeScaleY = isPet || isFeed ? 0.26 : isBlinking ? 0.14 : 1.0;
        lEyeL.scale.y = eyeScaleY;
        lEyeR.scale.y = eyeScaleY;
        // Subtle occasional ear twitch every ~8.8s
        const twitchPhase = t % 8.8;
        earL.rotation.z = twitchPhase > 8.52 ? Math.sin((twitchPhase - 8.52) * 20) * 0.12 : 0;
      } else {
        liliBodyGroup.scale.y = 1;
        lTail.rotation.x = 0;
        lTail.rotation.z = 0.72;
        lEyeL.scale.y = isPet || isFeed ? 0.3 : 1;
        lEyeR.scale.y = isPet || isFeed ? 0.3 : 1;
        earL.rotation.z = 0;
      }

      lHeadGroup.rotation.z = isFeed ? -0.35 : isPlay ? 0.16 : 0;
      liliBowl.visible = isFeed;
      liliYarn.visible = isPlay;
      if (isPlay && !reduced) {
        liliYarn.position.y = 0.07 + Math.abs(Math.sin(t * 3.2)) * 0.055;
      } else if (isPlay) {
        liliYarn.position.y = 0.07;
      }
      liliHeart.visible = isPet;
      if (isPet && !reduced) {
        liliHeart.position.y = 0.39 + ((t * 0.22) % 0.22);
      } else if (isPet) {
        liliHeart.position.y = 0.45;
      }

      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || !isActiveRef.current || !pageVisibleRef.current) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const snap = needsImmediateSnap;
      needsImmediateSnap = false;
      renderSingleFrame(snap);
    };

    const startLoop = () => {
      if (disposed || !compiledReady || !pageVisibleRef.current) return;
      handleResize();
      lastFrameMs = performance.now();
      needsImmediateSnap = true;
      if (!rafId) {
        animate();
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    loopControlRef.current = {
      start: startLoop,
      stop: stopLoop,
      transitionTo,
      getCameraSnapshot,
      projectHotspot,
      focusTv,
      projectTv,
    };

    // Set initial cutaway wall visibility BEFORE compileAsync so hidden back-wall shaders don't delay first paint!
    const initOffset = camera.position.clone().sub(controls.target);
    wallFarGroup.visible = initOffset.z > -0.6;
    wallNearGroup.visible = initOffset.z < 0.6;
    wallLeftGroup.visible = initOffset.x > -0.6;
    wallRightGroup.visible = initOffset.x < 0.6;

    // Parallel non-blocking GPU shader compilation (KHR_parallel_shader_compile) so UI never freezes!
    const finishInit = () => {
      if (disposed) return;
      compiledReady = true;
      renderSingleFrame(true);
      setIsReady(true);
      if (isActiveRef.current && pageVisibleRef.current) {
        startLoop();
      }
    };

    if (typeof renderer.compileAsync === 'function') {
      renderer
        .compileAsync(scene, camera)
        .then(finishInit)
        .catch(finishInit);
    } else {
      finishInit();
    }

    return () => {
      disposed = true;
      loopControlRef.current = null;
      stopLoop();
      controls.removeEventListener('start', stopGlide);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointercancel', handlePointerCancel);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', handleResize);
      lounge.dispose();
      cozyBed.dispose();
      plants.dispose();
      lighting.dispose();
      writingDesk.dispose();
      booksGallery.dispose();
      atmosphere.dispose();
      portalMaskGeo.dispose();
      portalMaskMat.dispose();
      extStreetSkirtGeo.dispose();
      extStreetSkirtMat.dispose();
      for (const layer of [extSky, extFar, extMid, extFore]) {
        layer.tex.dispose();
        layer.geo.dispose();
        layer.mat.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onToggleTvPower]);

  const handleKeyboardFocus3D = (id: HotspotId) => {
    setFocusedId(id);
    hoveredIdRef.current = id;
    const pt = loopControlRef.current?.projectHotspot(id);
    if (pt) {
      setHoveredInfo({ id, x: pt.x, y: pt.y });
    }
  };

  const handleKeyboardBlur3D = () => {
    setFocusedId(null);
    hoveredIdRef.current = null;
    setHoveredInfo(null);
  };

  return (
    <div className={`room-3d-wrap ${isActive ? '' : 'is-hidden'}`} aria-hidden={!isActive}>
      <div
        ref={mountRef}
        className={`room-3d-canvas ${isReady ? 'is-ready' : ''}`}
        aria-label="Interactive 3D Cozy Diorama of Amir's Room"
      />

      {/* Keyboard-only accessible focus layer for 3D objects (invisible until Tabbed!) */}
      {isActive && isReady && !hasOverlay && (
        <div className="room-3d-a11y-layer" role="region" aria-label="Interactive objects in 3D room">
          <button type="button" className="room-3d-a11y-btn" onClick={onToggleTvPower}>
            {tvPowered ? 'Power off TV' : 'Power on TV'}
          </button>
          {ALL_HOTSPOTS.map((id) => {
            const pt = focusedId === id ? hoveredInfo : null;
            return (
              <button
                key={id}
                type="button"
                className="room-3d-a11y-btn"
                style={pt ? { left: pt.x, top: pt.y } : undefined}
                aria-label={`${LABELS[id].title} — ${LABELS[id].sub}`}
                onFocus={() => handleKeyboardFocus3D(id)}
                onBlur={handleKeyboardBlur3D}
                onClick={() => onSelectObject(id)}
              >
                {LABELS[id].title}
              </button>
            );
          })}
        </div>
      )}

      {isActive && !isReady && (
        <div className="room-3d-loading mono-stamp" role="status" aria-live="polite">
          Warming up 3D room…
        </div>
      )}

      {isActive && isReady && !hasOverlay && (
        <div className="room-3d-hint mono-stamp" aria-hidden="true">
          <span className="hud-label-full">Drag to orbit 360° · Scroll to zoom · Click any object</span>
          <span className="hud-label-short">Drag to orbit · Pinch to zoom · Tap objects</span>
        </div>
      )}

      {isActive && !hasOverlay && hoveredInfo && (
        <div
          className="hover-3d-tag"
          style={{ left: hoveredInfo.x, top: hoveredInfo.y - 18 }}
          aria-hidden="true"
        >
          <strong>{LABELS[hoveredInfo.id].title}</strong>
          <span>{LABELS[hoveredInfo.id].sub}</span>
        </div>
      )}
    </div>
  );
};
