import { TELESCOPE_APPROACH_MS, TELESCOPE_RETURN_MS, type TelescopeOptics } from '../features/telescope/optics';
import { isPortraitNotebook } from '../lib/notebookApproach';
import { SpatialVisit } from '../lib/spatialVisit';
import { usePublicLibrary } from '../features/library/usePublicLibrary';
import '../features/library/library.css';
import { ErrorState, LoadingIndicator, StepBackButton } from './ui/RoomControls';
import { DESKTOP_HEIGHT, DESKTOP_WIDTH, MonitorDesktop, type MonitorVisit } from '../features/desktop/MonitorDesktop';
import { CABINET_CENTER, CABINET_GIFTS_PER_PAGE, CABINET_VIEW, cabinetShelfPoint, createGiftCabinet } from '../features/gifts/cabinet';
import { CabinetShelf, GiftMemoryTag, type ShelfPoint } from '../features/gifts/CabinetShelf';
import { type PublishedGift } from '../features/gifts/catalog';
import { giftSlotScale, roomGiftPosition } from '../features/gifts/placement';
import { disposeGiftModel, loadGiftVisual } from '../features/gifts/giftMedia';
import { useGiftPreview } from '../features/gifts/useGiftPreview';
import { makeGiftMiniature } from '../features/gifts/miniatures';
import { useGiftCabinet } from '../features/gifts/useGiftCabinet';
import '../features/gifts/cabinet.css';
import { createShelfAcrobat } from '../features/spidey/swing';
import { usePublishedGallery } from '../features/memories/usePublishedGallery';
import type { GalleryPrint } from '../features/memories/types';
import { GalleryPlaque } from '../features/memories/GalleryPlaque';
import { fallbackPrints } from '../features/memories/fallback';
import { OPEN_SPATIAL_GALLERY } from '../features/memories/types';
import { createLoungeSeating } from '../lib/loungeSeating';
import { ZuckerwatteLab, type ZuckerwatteLabControls } from './ZuckerwatteLab';
import type { LiliAnimState } from '../lib/liliAnimationStateMachine';
import type { SleepPosture } from '../lib/zuckerwatteSleep';
import { createCozyBed3d } from '../lib/cozyBed3d';
import { createIndoorPlants3d } from '../lib/indoorPlants3d';
import { createRoomDoor3d } from '../lib/roomDoor3d';
import { audioEngine } from '../lib/audioEngine';
import { getRoomPlant, isPlantId, PLANT_IDS, type PlantId } from '../features/plants/catalog';
import { createPlantAnimator } from '../features/plants/plantAnimator';
import { PlantStoryCard } from '../features/plants/PlantStoryCard';
import {
  deriveCatMood,
  getTrickTimedThought,
  pickCatThought,
  type CatMoodSummary,
  type CatThoughtCategory,
  type CatTrickId,
} from '../features/cat/catPersonality';
import { createZuckerwattePropsAndFx } from '../features/cat/catPropsAndFx';
import { createLightingFixtures3d } from '../lib/lightingFixtures3d';
import { createWritingDesk3d } from '../lib/writingDesk3d';
import { createOfficeChair3d } from '../lib/officeChair3d';
import { NB_PAGE_D, NB_PAGE_W, NB_SPREAD_W } from '../lib/notebook3d';
import {
  computePenScreenBounds,
  NOTEBOOK_APPROACH_MS,
  NOTEBOOK_CLOSE_MS,
  NOTEBOOK_OPEN_MS,
  NOTEBOOK_RETURN_MS,
  type NotebookSpreadProjection,
  type NotebookVisit,
  type NotebookTurnFrame,
} from '../lib/notebookApproach';
import { createBooksAndGallery3d } from '../lib/booksAndGallery3d';
import { createLiliGlbCat3d } from '../lib/liliGlbCat3d';
import { LiliBehaviorAgent, type LiliBehaviorSnapshot } from '../lib/liliBehaviorAgent';
import { createLiliPettingInput } from '../lib/liliPettingInput';
import { LiliSpatialAudio } from '../lib/liliSpatialAudio';
import { createNavDebugOverlay } from '../lib/liliNavGraph';
import { createZuckerwatteSurfaces } from '../lib/zuckerwatteSurfaces';
import { createZuckerwatteContactShadow } from '../lib/zuckerwatteContactShadow';
import { createRoomAtmosphere3d } from '../lib/roomAtmosphere3d';
import { getGraphicsPreference, onGraphicsPreferenceChange } from '../lib/graphicsPreference';
import type { QualityProfile } from '../lib/adaptiveQuality3d';
import { createAdaptiveQualityMonitor, getInitialQualityProfile } from '../lib/adaptiveQuality3d';
import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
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
import { coverAffineScreenTransform, isGeckoEngine, measureScreenQuad, screenTransform, tvViewingFrame, TV_APPROACH_MS, type ScreenQuad, type TvScreenProjection, type TvVisit } from '../lib/tvApproach';
import { renderTvCartoonFrame, tvCartoonClock, type TvChannel } from '../lib/tvCartoonCanvas';
import {
  renderFarSkylineLayer,
  renderForegroundFoliageLayer,
  renderMidgroundAltbauLayer,
  renderSkyLayer,
} from '../lib/frankfurtExterior';
import type { HotspotId, LiliSpot } from './illustrations/SanctuaryView';
import type { LiliAction } from './illustrations/LiliCat';

const LibraryVisit = lazy(() => import('../features/library/LibraryVisit'));

interface Room3DStageProps {
  isActive: boolean;
  viewMode: RoomViewMode;
  timePhase: TimePhase;
  isDecember: boolean;
  isPlayingMusic: boolean;
  tvChannel: TvChannel;
  tvPowered: boolean;
  activeTapeTitle?: string | null;
  trailerLiveInRoom?: boolean;
  onToggleTvPower: () => void;
  tvFramingMonitor: boolean;
  tvVisit: TvVisit;
  tvScreenRef: React.RefObject<(() => TvScreenProjection | null) | null>;
  telescopeOptics: React.RefObject<TelescopeOptics | null>;
  notebookVisit: NotebookVisit;
  onNotebookOpened: () => void;
  notebookSpreadRef: React.RefObject<(() => NotebookSpreadProjection | null) | null>;
  notebookTurnRef: React.RefObject<NotebookTurnFrame | null>;
  zoomTarget: HotspotId | null;
  hasOverlay: boolean;
  reducedMotion: boolean;
  pageVisible: boolean;
  liliSpot: LiliSpot;
  liliAction: LiliAction;
  liliTrick?: CatTrickId | null;
  onSelectObject: (id: HotspotId) => void;
  onLiliStatus: (status: string) => void;
  onLiliMood?: (mood: CatMoodSummary) => void;
  onLiliAffection?: () => void;
  onLoadProgress?: (progress: number) => void;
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
  lili: { title: 'Zuckerwatte', sub: 'Roommate · Pet, laser, tricks & boop' },
  spiderman: { title: 'Spider-Man', sub: 'Shelf collectible · Click for a surprise' },
  door: { title: 'Room Door · Guestbook', sub: 'Leave a note under the door & About Amir' },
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
  door: { pos: [-0.35, 1.9, 1.35], target: [-2.78, 1.25, 2.55] },
};

function getHotspotWorldPos(id: HotspotId, liliSpot: LiliSpot, liveLiliPos?: THREE.Vector3): THREE.Vector3 {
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
      return new THREE.Vector3(rx(2.64), 2.32, rz(6.04));
    case 'door':
      return new THREE.Vector3(rx(0.08), 1.35, rz(5.65));
    case 'lili':
      if (liveLiliPos) return new THREE.Vector3(liveLiliPos.x, liveLiliPos.y + 0.22, liveLiliPos.z);
      if (liliSpot === 'bed') return new THREE.Vector3(rx(4.78), 0.88, rz(1.92));
      if (liliSpot === 'armchair') return new THREE.Vector3(rx(2.15), 0.82, rz(4.22));
      if (liliSpot === 'rug') return new THREE.Vector3(rx(2.78), 0.28, rz(2.75));
      return new THREE.Vector3(rx(2.98), 1.18, rz(0.02));
  }
}

function easeInOutQuintic(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * u * (u * (u * 6 - 15) + 10);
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
    // Portrait phone & narrow tablet framing: keep the 15 m² room intimate & lush like desktop
    // while still framing bed, desk, window, armchair, and gallery wall cleanly!
    const distScale = Math.min(1.88, Math.max(1.04, 1.04 / Math.pow(aspect, 0.66)));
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
  tvChannel, tvPowered, activeTapeTitle, trailerLiveInRoom = false, onToggleTvPower, tvFramingMonitor, tvVisit, tvScreenRef,
  telescopeOptics, notebookVisit, onNotebookOpened, notebookSpreadRef, notebookTurnRef,
  zoomTarget,
  hasOverlay,
  reducedMotion,
  pageVisible,
  liliSpot,
  liliAction,
  liliTrick = null,
  onSelectObject,
  onLiliStatus,
  onLiliMood,
  onLiliAffection,
  onLoadProgress,
}) => {
  const onLoadProgressRef = useRef(onLoadProgress);
  onLoadProgressRef.current = onLoadProgress;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{ id: HotspotId | 'bookshelf' | PlantId; x: number; y: number } | null>(null);
  const [focusedId, setFocusedId] = useState<HotspotId | null>(null);
  const [activePlant, setActivePlant] = useState<{ id: PlantId; align: 'left' | 'right'; mobilePlacement: 'top' | 'bottom' } | null>(null);
  const activePlantRef = useRef<PlantId | null>(null);
  activePlantRef.current = activePlant?.id ?? null;
  const [isReady, setIsReady] = useState(false);
  const librarySettings = usePublicLibrary(true);
  const libraryEnabled = useRef(false);
  libraryEnabled.current = librarySettings.visible;
  const [libraryVisit, setLibraryVisit] = useState<'idle' | 'approach' | 'open' | 'return'>('idle');
  const libraryControl = useRef<{ open: () => void; close: () => void; cancel: () => void } | null>(null);
  const [graphicsError, setGraphicsError] = useState<string>();
  const [debugHud, setDebugHud] = useState<LiliBehaviorSnapshot | null>(null);
  const labRef = useRef<ZuckerwatteLabControls | null>(null);
  const closeLabRef = useRef<() => void>(() => {});
  const liveLiliPosRef = useRef<THREE.Vector3>(new THREE.Vector3(rx(4.78), 0.65, rz(1.92)));

  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;
  const pageVisibleRef = useRef(pageVisible);
  pageVisibleRef.current = pageVisible;
  const hoveredIdRef = useRef<HotspotId | 'bookshelf' | PlantId | null>(null);
  const hoverTagRef = useRef<HTMLDivElement | null>(null);
  const spideyBubbleRef = useRef<HTMLDivElement | null>(null);
  const catThoughtRef = useRef<HTMLDivElement | null>(null);
  const onLiliMoodRef = useRef(onLiliMood);
  onLiliMoodRef.current = onLiliMood;
  const onLiliAffectionRef = useRef(onLiliAffection);
  onLiliAffectionRef.current = onLiliAffection;
  const doorCueRef = useRef<HTMLButtonElement | null>(null);
  const [doorVisited, setDoorVisited] = useState(false);
  const doorVisitedRef = useRef(false);
  doorVisitedRef.current = doorVisited;
  const doorCueHoveredRef = useRef(false);
  const [galleryView, setGalleryView] = useState<number | 'wall' | null>(null);
  const [galleryArrived, setGalleryArrived] = useState(false);
  const [monitorVisit, setMonitorVisit] = useState<MonitorVisit>('idle');
  const [monitorPowered, setMonitorPowered] = useState(false);
  const [collectiblePlaying, setCollectiblePlaying] = useState(false);
  const monitorPowerRef = useRef(false);
  const monitorSurfaceRef = useRef<HTMLDivElement>(null);
  const monitorLaunchRef = useRef<HTMLButtonElement>(null);
  const monitorReturnFocus = useRef(false);
  const monitorControl = useRef<{ open: () => void; close: () => void; cancel: () => void; checkPointer: (x: number, y: number) => boolean } | null>(null);
  function setMonitorPower(power: boolean) {
    monitorPowerRef.current = power;
    setMonitorPowered(power);
  }
  useEffect(() => {
    if (monitorVisit === 'idle' && monitorReturnFocus.current) {
      monitorReturnFocus.current = false;
      monitorLaunchRef.current?.focus({ preventScroll: true });
    }
  }, [monitorVisit]);
  const [cabinetVisit, setCabinetVisit] = useState(false);
  const [cabinetReady, setCabinetReady] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const letterOpenRef = useRef(false);
  const highlightEnvelope = useRef(false);
  const waitingForGift = useRef(true);
  const [letterPoint, setLetterPoint] = useState<ShelfPoint>();
  const [cabinetPage, setCabinetPage] = useState(0);
  const [cabinetSelection, setCabinetSelection] = useState<string | null>(null);
  const [cabinetPoints, setCabinetPoints] = useState<ShelfPoint[]>([]);
  const cabinetFeed = useGiftCabinet(isActive);
  const giftPreview = useGiftPreview(isActive);
  useEffect(() => { waitingForGift.current = cabinetFeed.memories.length === 0 && !giftPreview; }, [cabinetFeed.memories, giftPreview]);
  function showCabinetLetter(open: boolean) {
    letterOpenRef.current = open;
    highlightEnvelope.current = false;
    setLetterOpen(open);
  }
  const [placedGift, setPlacedGift] = useState<PublishedGift>();
  const syncPlacedGifts = useRef<((gifts: PublishedGift[], preview: PublishedGift | undefined) => void) | null>(null);
  useEffect(() => { syncPlacedGifts.current?.(cabinetFeed.memories, giftPreview); }, [cabinetFeed.memories, giftPreview, isReady]);
  const cabinetList = useMemo(() => giftPreview?.slot === 'cabinet' ? []
    : cabinetFeed.memories.filter(gift => gift.slot === 'cabinet'), [cabinetFeed.memories, giftPreview]);
  const cabinetPages = Math.max(1, Math.ceil(cabinetList.length / CABINET_GIFTS_PER_PAGE));
  const cabinetCurrentPage = Math.min(cabinetPage, cabinetPages - 1);
  const cabinetItems = useMemo(() => cabinetList.slice(cabinetCurrentPage * CABINET_GIFTS_PER_PAGE, (cabinetCurrentPage + 1) * CABINET_GIFTS_PER_PAGE), [cabinetList, cabinetCurrentPage]);
  const syncCabinetItems = useRef<((items: PublishedGift[]) => void) | null>(null);
  const syncCabinetHighlight = useRef<((id: string | null) => void) | null>(null);
  useEffect(() => { syncCabinetItems.current?.(cabinetItems); }, [cabinetItems, isReady]);
  useEffect(() => { syncCabinetHighlight.current?.(cabinetSelection); }, [cabinetSelection, cabinetItems, isReady]);
  const cabinetControl = useRef<{ open: () => void; close: () => void; cancel: () => void } | null>(null);
  const cabinetBack = useRef<HTMLButtonElement>(null);
  const galleryBack = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (galleryArrived) galleryBack.current?.focus({ preventScroll: true }); }, [galleryArrived]);
  useEffect(() => { if (cabinetVisit) cabinetBack.current?.focus({ preventScroll: true }); }, [cabinetVisit]);
  const publishedPrints = usePublishedGallery(galleryView, isActive);
  const updateGalleryPrints = useRef<((prints: GalleryPrint[], selected: typeof galleryView) => void) | null>(null);
  useEffect(() => { updateGalleryPrints.current?.(publishedPrints, galleryView); }, [publishedPrints, galleryView, isReady]);
  const galleryControl = useRef<{ open: (slot?: number) => void; back: () => void; cancel: () => void } | null>(null);

  const loopControlRef = useRef<{
    start: () => void;
    stop: () => void;
    transitionTo: (pos: THREE.Vector3, target: THREE.Vector3, durationMs: number, television?: boolean, gallery?: boolean) => void;
    focusTv: (durationMs: number) => void;
    focusTelescope: (durationMs: number) => void;
    focusLili: (durationMs: number) => void;
    activateCollectible: () => void;
    activatePlant: (id: PlantId) => void;
    projectTv: () => TvScreenProjection | null;
    focusNotebook: (durationMs: number) => void;
    projectNotebook: () => NotebookSpreadProjection | null;
    setNotebookTurn: NotebookTurnFrame;
    getCameraSnapshot: () => { pos: THREE.Vector3; target: THREE.Vector3 };
    projectHotspot: (id: HotspotId) => { x: number; y: number } | null;
  } | null>(null);

  useEffect(() => {
    if (hasOverlay || cabinetVisit || monitorVisit !== 'idle' || libraryVisit !== 'idle' || galleryView !== null) {
      setActivePlant(null);
    }
  }, [hasOverlay, cabinetVisit, monitorVisit, libraryVisit, galleryView]);

  useEffect(() => {
    setActivePlant(null);
  }, [viewMode]);

  const stateRef = useRef({
    viewMode,
    timePhase,
    isDecember,
    isPlayingMusic,
    tvChannel,
    tvPowered,
    activeTapeTitle,
    trailerLiveInRoom,
    tvFramingMonitor,
    tvVisit,
    notebookVisit,
    onNotebookOpened,
    zoomTarget,
    hasOverlay,
    reducedMotion,
    pageVisible,
    liliSpot,
    liliAction,
    liliTrick,
  });
  stateRef.current = {
    viewMode,
    timePhase,
    isDecember,
    isPlayingMusic,
    tvChannel,
    tvPowered,
    activeTapeTitle,
    trailerLiveInRoom,
    tvFramingMonitor,
    tvVisit,
    notebookVisit,
    onNotebookOpened,
    zoomTarget,
    hasOverlay,
    reducedMotion,
    pageVisible,
    liliSpot,
    liliAction,
    liliTrick,
  };

  const onSelectRef = useRef(onSelectObject);
  onSelectRef.current = onSelectObject;

  useEffect(() => {
    if (!isActive) return;
    const project = () => loopControlRef.current?.projectTv() ?? null;
    tvScreenRef.current = project;
    return () => { if (tvScreenRef.current === project) tvScreenRef.current = null; };
  }, [isActive, tvScreenRef]);

  useEffect(() => {
    if (!isActive) return;
    const projectNb = () => loopControlRef.current?.projectNotebook() ?? null;
    const turnNb: NotebookTurnFrame = (progress, direction, ink, grip, afterDraw) => {
      if (loopControlRef.current) loopControlRef.current.setNotebookTurn(progress, direction, ink, grip, afterDraw);
      else afterDraw?.();
    };
    notebookSpreadRef.current = projectNb;
    notebookTurnRef.current = turnNb;
    return () => {
      if (notebookSpreadRef.current === projectNb) notebookSpreadRef.current = null;
      if (notebookTurnRef.current === turnNb) notebookTurnRef.current = null;
    };
  }, [isActive, notebookSpreadRef, notebookTurnRef]);

  // Saved exact user camera position/target before focusing an object (restored cleanly on close!)
  const savedCamRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const userOrbitedRef = useRef(false);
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

    if (viewChanged || zoomTarget) {
      galleryControl.current?.cancel();
      cabinetControl.current?.cancel();
      monitorControl.current?.cancel();
      libraryControl.current?.cancel();
    }
    if (viewChanged) {
      // Explicit room turn clears any prior saved orbit
      savedCamRef.current = null;
      userOrbitedRef.current = false;
    }

    if (zoomTarget) {
      if (!prevZoom && !viewChanged) {
        savedCamRef.current = ctrl.getCameraSnapshot();
      }
      if (zoomTarget === 'tv') {
        ctrl.focusTv(TV_APPROACH_MS * durScale);
        return;
      }
      if (zoomTarget === 'telescope') {
        ctrl.focusTelescope(TELESCOPE_APPROACH_MS * durScale);
        return;
      }
      if (zoomTarget === 'diary') {
        ctrl.focusNotebook(NOTEBOOK_APPROACH_MS * durScale);
        return;
      }
      if (zoomTarget === 'lili') {
        ctrl.focusLili(620 * durScale);
        return;
      }
      const preset = OBJECT_CAMERAS[zoomTarget] || VIEW_CAMERAS[viewMode];
      const fit = getResponsivePreset(preset, w, h);
      ctrl.transitionTo(fit.pos, fit.target, 620 * durScale);
    } else if (prevZoom && savedCamRef.current && !viewChanged) {
      // Restore the exact camera angle & zoom the visitor had before opening this object!
      const restored = savedCamRef.current;
      savedCamRef.current = null;
      const returnDuration =
        prevZoom === 'tv' ? TV_APPROACH_MS : prevZoom === 'diary' ? NOTEBOOK_RETURN_MS
          : prevZoom === 'telescope' ? TELESCOPE_RETURN_MS : 620;
      ctrl.transitionTo(
        restored.pos,
        restored.target,
        returnDuration * durScale,
        prevZoom === 'tv',
        prevZoom === 'diary' || prevZoom === 'telescope'
      );
    } else if (viewChanged) {
      // Only glide to default room view on an explicit viewMode change (NEVER on ambient Lili spot wandering!)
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
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: initQuality.tier !== 'low',
        alpha: true,
        stencil: true,
        powerPreference: 'high-performance',
      });
    } catch (error) {
      console.warn('Room renderer could not start', error);
      const failureFrame = requestAnimationFrame(() => setGraphicsError('The 3D room could not start. Reload the page to try again.'));
      return () => cancelAnimationFrame(failureFrame);
    }
    const sceneStart = performance.now();
    onLoadProgressRef.current?.(25);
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

    const qualityMonitor = createAdaptiveQualityMonitor(initQuality, width);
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

    const restoreRoomFocus = (previous: HTMLElement | null) => {
      const target = previous?.isConnected && previous !== document.body && !previous.closest('[inert]')
        ? previous : document.querySelector<HTMLElement>('.hud-index-btn');
      target?.focus({ preventScroll: true });
    };

    const getCameraSnapshot = () => ({
      pos: camera.position.clone(),
      target: controls.target.clone(),
    });

    const camAnim = {
      active: false,
      fromPos: initFit.pos.clone(),
      toPos: initFit.pos.clone(),
      fromTarget: initFit.target.clone(),
      toTarget: initFit.target.clone(),
      fromSpherical: new THREE.Spherical(),
      toSpherical: new THREE.Spherical(),
      deltaTheta: 0,
      useSpherical: false,
      startMs: 0,
      durationMs: 380,
      tvArc: 0,
      television: false,
    };
    const camSphericalScratch = new THREE.Spherical();
    const camOffsetScratch = new THREE.Vector3();

    const syncControlsWithoutKick = () => {
      const savedPos = camera.position.clone();
      const savedTarget = controls.target.clone();
      const prevDamp = controls.enableDamping;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = prevDamp;
      camera.position.copy(savedPos);
      controls.target.copy(savedTarget);
    };

    const stopGlide = () => {
      camAnim.active = false;
      userOrbitedRef.current = true;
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
    const tagPlantHotspot = (obj: THREE.Object3D, id: PlantId) => {
      obj.userData.hotspot = id;
      obj.traverse((child) => {
        child.userData.hotspot = id;
        if ((child as THREE.Mesh).isMesh && !interactiveMeshes.includes(child)) {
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
    const wallGeometries = new Map<string, RoundedBoxGeometry>();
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
      const dimensions = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)] as const;
      const key = dimensions.map(value => value.toFixed(5)).join('/');
      let geo = wallGeometries.get(key);
      if (!geo) {
        geo = new RoundedBoxGeometry(...dimensions, 2, .015);
        wallGeometries.set(key, geo);
      }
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
    const sillSurface = addWallPart(windowGroup, 1.9, 0.91, -0.22, 4.06, 0.97, 0.16, mOak);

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

    const exteriorScale = { high: 1, balanced: .75, low: .55 };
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
      canvas.width = Math.round(cw * exteriorScale[initQuality.tier]);
      canvas.height = Math.round(ch * exteriorScale[initQuality.tier]);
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
      return { canvas, ctx, tex, geo, mat, mesh, cw, ch };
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

    const exteriorQueue: Array<() => void> = [];
    const paintExteriorLayers = (tp: TimePhase, dec: boolean, incremental = false) => {
      exteriorQueue.length = 0;
      const steps: Array<() => void> = [
        () => {
          renderSkyLayer(extSky.ctx, extSky.canvas.width, extSky.canvas.height, tp);
          extSky.tex.needsUpdate = true;
          extStreetSkirtMat.color.set(streetSkirtColors[tp]);
        },
        () => {
          renderFarSkylineLayer(extFar.ctx, extFar.canvas.width, extFar.canvas.height, tp);
          extFar.tex.needsUpdate = true;
        },
        () => {
          renderMidgroundAltbauLayer(extMid.ctx, extMid.canvas.width, extMid.canvas.height, tp, dec);
          extMid.tex.needsUpdate = true;
        },
        () => {
          renderForegroundFoliageLayer(extFore.ctx, extFore.canvas.width, extFore.canvas.height, tp, dec);
          extFore.tex.needsUpdate = true;
        },
      ];
      if (incremental) {
        exteriorQueue.push(...steps);
      } else {
        steps.forEach((step) => step());
      }
    };
    paintExteriorLayers(stateRef.current.timePhase, stateRef.current.isDecember, false);

    const plants = createIndoorPlants3d();
    const plantAnimator = createPlantAnimator(plants);
    const lighting = createLightingFixtures3d();

    const sillBooksGroup = new THREE.Group();
    addWallPart(sillBooksGroup, 2.2, 0.97, -0.1, 2.48, 1.02, 0.08, mVelvet);
    addWallPart(sillBooksGroup, 2.24, 1.02, -0.08, 2.44, 1.06, 0.06, mRust);
    wallFarGroup.add(sillBooksGroup);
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
    tagPlantHotspot(plants.sillVase, 'plant-eucalyptus');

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
    // Handcrafted glass mirror with soft diagonal sheen that adapts warmly across all 4 times of day
    const mirrorCanvas = document.createElement('canvas');
    mirrorCanvas.width = 128;
    mirrorCanvas.height = 320;
    const mCtx = mirrorCanvas.getContext('2d')!;
    const mGrad = mCtx.createLinearGradient(0, 0, 128, 320);
    mGrad.addColorStop(0, '#eef3f6');
    mGrad.addColorStop(0.42, '#cfdbe3');
    mGrad.addColorStop(0.75, '#b6c5d1');
    mGrad.addColorStop(1, '#9eb0bf');
    mCtx.fillStyle = mGrad;
    mCtx.fillRect(0, 0, 128, 320);
    // Soft diagonal glass specular reflection bands
    mCtx.save();
    mCtx.translate(64, 160);
    mCtx.rotate(-0.48);
    mCtx.fillStyle = 'rgba(255, 252, 245, 0.34)';
    mCtx.fillRect(-140, -68, 280, 34);
    mCtx.fillStyle = 'rgba(255, 252, 245, 0.18)';
    mCtx.fillRect(-140, -18, 280, 14);
    mCtx.fillStyle = 'rgba(255, 244, 224, 0.14)';
    mCtx.fillRect(-140, 56, 280, 22);
    mCtx.restore();
    const mirrorTex = new THREE.CanvasTexture(mirrorCanvas);
    mirrorTex.colorSpace = THREE.SRGBColorSpace;
    const mirrorMat = new THREE.MeshStandardMaterial({
      map: mirrorTex,
      color: '#dce6ee',
      roughness: 0.16,
      metalness: 0.18,
      emissive: '#384654',
      emissiveIntensity: 0.16,
    });
    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 1.24), mirrorMat);
    mirrorGlass.position.set(rx(CW / 2 + 0.075), 1.44, rz((CZ_END + CHZ) / 2 + 0.06));
    mirrorGlass.rotation.y = Math.PI / 2 - chamferAngle;
    wallLeftGroup.add(mirrorGlass);

    addWallPart(wallLeftGroup, -wallThick, 0, CHZ, 0, H, 5.18);
    addWallPart(wallLeftGroup, -wallThick, 2.4, 5.18, 0, H, D);
    const roomDoor = createRoomDoor3d(rx, rz, mTrim, mBrass);
    const doorGroup = roomDoor.group;
    wallLeftGroup.add(doorGroup);
    tagHotspot(doorGroup, 'door');

    const doorCueWorld = new THREE.Vector3(rx(0.14), 2.18, rz(5.63));
    const doorCueScratch = new THREE.Vector3();
    const syncDoorCue = () => {
      const el = doorCueRef.current;
      if (!el) return;
      const st = stateRef.current;
      const show =
        !doorVisitedRef.current &&
        wallLeftGroup.visible &&
        !st.hasOverlay &&
        st.tvVisit === 'idle' &&
        st.notebookVisit === 'idle' &&
        cabinetPhase === 'closed' &&
        libraryPhase === 'idle' &&
        monitorPhase === 'idle' &&
        !gallery.engaged &&
        !activePlantRef.current &&
        !collectible.active;
      if (!show) {
        el.hidden = true;
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        el.hidden = true;
        return;
      }
      camera.updateMatrixWorld();
      doorCueScratch.copy(doorCueWorld).project(camera);
      if (doorCueScratch.z > 1 || doorCueScratch.z < -1) {
        el.hidden = true;
        return;
      }
      const x = rect.left + (doorCueScratch.x * 0.5 + 0.5) * rect.width;
      const y = rect.top + (-doorCueScratch.y * 0.5 + 0.5) * rect.height;
      const marginX = 76;
      const topBound = 76;
      const bottomBound = window.innerHeight - 110;
      if (x < marginX || x > window.innerWidth - marginX || y < topBound || y > bottomBound) {
        el.hidden = true;
        return;
      }
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.hidden = false;
    };

    // Handcrafted Gallery Wall & Curated Bookshelves (chimney wall, tall bookcase & TV floating shelf)
    const booksGallery = createBooksAndGallery3d(rx, rz, CW);
    wallLeftGroup.add(booksGallery.galleryGroup);
    tagHotspot(booksGallery.galleryGroup, 'photos');
    booksGallery.galleryGroup.children.forEach((frame, slot) => frame.traverse(part => { part.userData.gallerySlot = slot; }));
    updateGalleryPrints.current = (prints, selected) => {
      for (let slot = 0; slot < 6; slot++) {
        const focused = slot === selected;
        const print = prints.find(item => item.slot === slot) ?? (focused ? fallbackPrints[slot] : undefined);
        booksGallery.setPrint(slot, print, focused);
      }
    };
    let hitFrame: number | undefined;
    const gallery = new SpatialVisit<ReturnType<typeof getCameraSnapshot> & {
      fov: number; focus: HTMLElement | null;
    }, number>();

    wallLeftGroup.add(booksGallery.chimneyShelvesGroup);
    lighting.wallSconce.position.set(rx(CW), 2.52, rz(3.5));
    wallLeftGroup.add(lighting.wallSconce);

    // ================= 4. RIGHT WALL (X = 5.65) + BUILT-IN WARDROBE =================
    addWallPart(wallRightGroup, W, 0, -wallThick, W + wallThick, H, DUCT_Z);
    addWallPart(wallRightGroup, W - 0.06, H - 0.1, 0, W, H, DUCT_Z, mTrim);
    addWallPart(wallRightGroup, DUCT_X, 0, DUCT_Z, W + wallThick, H, D + wallThick);

    const giftCabinet = createGiftCabinet();
    giftCabinet.root.position.set(rx(5.32), 0, rz(4.02));
    giftCabinet.root.rotation.y = -Math.PI / 2;
    wallRightGroup.add(giftCabinet.root);
    giftCabinet.root.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.userData.hotspot ??= 'gift-cabinet';
      interactiveMeshes.push(object);
    });
    const miniatures: ReturnType<typeof makeGiftMiniature>[] = [];
    const miniatureHits = new Set<THREE.Object3D>();
    const placedGiftHits = new Set<THREE.Object3D>();
    const placedGiftVisuals: Array<() => void> = [];
    let cabinetGeneration = 0;
    let placedGeneration = 0;
    let lastPreview = '';
    const placedEntries = new Map<string, PublishedGift>();
    const placedRoot = new THREE.Group();
    roomRoot.add(placedRoot);
    const miniaturePositions = new Map<string, THREE.Vector3>();
    const ringGeometry = new THREE.RingGeometry(.117, .123, 32);
    const ringMaterial = new THREE.MeshBasicMaterial({ color: '#f0d195', transparent: true, opacity: .65 });
    const selectionRing = new THREE.Mesh(ringGeometry, ringMaterial);
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.visible = false;
    giftCabinet.root.add(selectionRing);
    function removeGiftHits(hits: Set<THREE.Object3D>) {
      for (let i = interactiveMeshes.length - 1; i >= 0; i--) {
        if (hits.has(interactiveMeshes[i])) interactiveMeshes.splice(i, 1);
      }
      hits.clear();
    }
    function registerGiftModel(group: THREE.Object3D, hits: Set<THREE.Object3D>, kind: 'gift-miniature' | 'gift-placed', id: string) {
      group.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        object.userData.hotspot = kind;
        object.userData.giftId = id;
        hits.add(object);
        interactiveMeshes.push(object);
      });
    }
    function clearCabinetMiniatures() {
      cabinetGeneration++;
      removeGiftHits(miniatureHits);
      miniaturePositions.clear();
      miniatures.splice(0).forEach(item => item.dispose());
      giftCabinet.shelfObjects.clear();
    }
    const customCabinetDisposals: Array<() => void> = [];
    syncCabinetItems.current = items => {
      clearCabinetMiniatures();
      customCabinetDisposals.splice(0).forEach(dispose => dispose());
      const generation = cabinetGeneration;
      items.forEach((entry, index) => {
        const prop = makeGiftMiniature(entry.model ?? 'print');
        const point = cabinetShelfPoint(index);
        prop.group.position.copy(point);
        prop.group.position.z -= .063;
        if (entry.rotation) prop.group.rotation.y = THREE.MathUtils.degToRad(entry.rotation);
        if (entry.scale) prop.group.scale.setScalar(entry.scale);
        miniaturePositions.set(entry.id, point);
        registerGiftModel(prop.group, miniatureHits, 'gift-miniature', entry.id);
        miniatures.push(prop);
        giftCabinet.shelfObjects.add(prop.group);
        void loadGiftVisual(entry).then(model => {
          if (!model) return;
          if (generation !== cabinetGeneration) { disposeGiftModel(model); return; }
          prop.group.children.forEach(child => { child.visible = false; });
          registerGiftModel(model, miniatureHits, 'gift-miniature', entry.id);
          prop.group.add(model);
          customCabinetDisposals.push(() => disposeGiftModel(model));
          renderer.shadowMap.needsUpdate = true;
        }).catch(() => { /* Keep the standard miniature if the asset cannot be decoded. */ });
      });
      renderer.shadowMap.needsUpdate = true;
    };
    function clearPlacedGifts() {
      placedGeneration++;
      removeGiftHits(placedGiftHits);
      placedGiftVisuals.splice(0).forEach(dispose => dispose());
      placedEntries.clear();
      placedRoot.clear();
      setPlacedGift(undefined);
    }
    syncPlacedGifts.current = (items, preview) => {
      clearPlacedGifts();
      const generation = placedGeneration;
      const objects = items.filter(item => item.slot !== 'cabinet' && item.slot !== preview?.slot);
      if (preview) objects.push(preview);
      objects.forEach(gift => {
        const draft = gift === preview;
        const position = roomGiftPosition(gift, point => giftCabinet.worldAt(point));
        if (!position) return;
        const prop = makeGiftMiniature(gift.model ?? 'print');
        const shell = new THREE.Group();
        shell.userData.giftSlot = gift.slot;
        shell.position.set(...position);
        const yaw = gift.slot === 'cabinet' || gift.slot === 'poster' ? -Math.PI / 2 : gift.slot === 'console' || gift.slot === 'bookshelf' ? Math.PI : 0;
        shell.rotation.y = yaw + THREE.MathUtils.degToRad(gift.rotation ?? 0);
        shell.scale.setScalar((gift.scale ?? 1) * giftSlotScale(gift.slot));
        shell.add(prop.group);
        placedRoot.add(shell);
        placedGiftVisuals.push(prop.dispose);
        if (!draft) {
          placedEntries.set(gift.id, gift);
          registerGiftModel(prop.group, placedGiftHits, 'gift-placed', gift.id);
        }
        void loadGiftVisual(gift, draft).then(model => {
          if (!model) return;
          if (generation !== placedGeneration) { disposeGiftModel(model); return; }
          prop.group.visible = false;
          shell.add(model);
          if (!draft) registerGiftModel(model, placedGiftHits, 'gift-placed', gift.id);
          placedGiftVisuals.push(() => disposeGiftModel(model));
          renderer.shadowMap.needsUpdate = true;
        }).catch(() => { /* Keep the standard miniature. */ });
        const previewKey = gift.id + ':' + gift.slot;
        if (draft && previewKey !== lastPreview) {
          lastPreview = previewKey;
          if (gift.slot === 'cabinet') openCabinet();
          else {
            const target = new THREE.Vector3(...position).add(new THREE.Vector3(0, .13, 0));
            const offset = gift.slot === 'console' || gift.slot === 'bookshelf' ? new THREE.Vector3(.025,.88,-2.05)
              : gift.slot === 'poster' ? new THREE.Vector3(-1.6,.18,.2) : new THREE.Vector3(1.05,.94,1.8);
            // Preview framing is intentional here and never used for ordinary visitors.
            controls.minDistance = .7;
            userOrbitedRef.current = true;
            transitionTo(target.clone().add(offset), target, stateRef.current.reducedMotion ? 0 : 720, false, true);
          }
        }
      });
      renderer.shadowMap.needsUpdate = true;
    };
    syncCabinetHighlight.current = id => {
      const point = id ? miniaturePositions.get(id) : undefined;
      selectionRing.visible = Boolean(point);
      if (point) selectionRing.position.copy(point).add(new THREE.Vector3(0, .003, -.06));
    };
    let hitGiftId: string | undefined;
    let monitorPhase: MonitorVisit = 'idle';
    let monitorSaved: ReturnType<typeof getCameraSnapshot> | null = null;
    let monitorLight = 0;
    let monitorCutout = false;
    let monitorTransform = '';
    let cabinetPhase: 'closed' | 'approach' | 'open' | 'return' = 'closed';
    let cabinetSaved: (ReturnType<typeof getCameraSnapshot> & { fov: number }) | null = null;
    let cabinetAccessFocus: HTMLElement | null = null;
    let leafAmount = 0;
    let leafMotion = { from: 0, to: 0, started: 0, duration: 1 };
    let cabinetLens: { from: number; to: number; started: number; duration: number } | null = null;
    let letterAmount = 0;
    let envelopeHighlighted = false;
    let waitingVisible = true;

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

    // Dedicated roomy Analog Turntable + Spinning Vinyl + Warm Strobe Glow (clearly visible even at midnight!)
    const turntableGroup = new THREE.Group();
    wallNearGroup.add(turntableGroup);
    const ttPlinthMat = new THREE.MeshStandardMaterial({
      color: '#7a563b',
      roughness: 0.56,
      metalness: 0.06,
      emissive: '#3b2412',
      emissiveIntensity: 0.22,
    });
    const ttPlinth = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.085, 0.38, 3, 0.015), ttPlinthMat));
    ttPlinth.position.set(rx(2.26), 0.67, rz(5.88));
    turntableGroup.add(ttPlinth);

    // Brushed brass/champagne platter rim catching warm lamp & evening light
    const platterRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.166, 0.169, 0.012, 28),
      new THREE.MeshStandardMaterial({ color: '#c7ae82', roughness: 0.36, metalness: 0.62, emissive: '#594224', emissiveIntensity: 0.24 }),
    );
    platterRim.position.set(rx(2.23), 0.718, rz(5.88));
    turntableGroup.add(platterRim);

    // Warm glowing amber analog strobe / power indicator LED on front corner of plinth
    const ttStrobeLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffd08a', emissive: '#ffaa44', emissiveIntensity: 1.8, roughness: 0.2 }),
    );
    ttStrobeLed.position.set(rx(2.07), 0.714, rz(5.74));
    turntableGroup.add(ttStrobeLed);

    const vinylGroup = new THREE.Group();
    vinylGroup.position.set(rx(2.23), 0.728, rz(5.88));
    const vinylDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.012, 28), new THREE.MeshStandardMaterial({ color: '#221f1d', roughness: 0.30, metalness: 0.12 }));
    const vinylLabel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.014, 18),
      new THREE.MeshStandardMaterial({ color: '#c96544', emissive: '#6e2c18', emissiveIntensity: 0.34, roughness: 0.68 }),
    );
    const vinylGrooveMark = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.016, 0.008), new THREE.MeshStandardMaterial({ color: '#6b6056' }));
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
    const tvCanvasMat = new THREE.MeshStandardMaterial({
      map: tvTex,
      emissive: '#FFFFFF',
      emissiveMap: tvTex,
      emissiveIntensity: 0.78,
      roughness: 0.28,
    });
    // WebGL alpha-cutout material: punches an exact depth-tested transparent window (alpha=0)
    // ONLY where tvScreen passes the 3D depth test, so the floor lamp, pole, armchair & walls
    // occlude the live YouTube video behind the canvas pixel-by-pixel!
    const tvCutoutMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      opacity: 0,
      blending: THREE.NoBlending,
      side: THREE.FrontSide,
    });
    const tvScreen = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(
      new THREE.PlaneGeometry(1.35, 0.76),
      tvCanvasMat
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

    // Wide Floating Shelf above TV + Curated Books + Pothos + Spider-Man
    wallNearGroup.add(booksGallery.tvShelfGroup);
    plants.shelfPlant.position.set(rx(2.24), 2.09, rz(6.04));
    wallNearGroup.add(plants.shelfPlant);
    tagPlantHotspot(plants.shelfPlant, 'plant-pothos');

    const collectible = createShelfAcrobat(
      new THREE.Vector3(rx(2.64), 2.088, rz(6.04)),
      new THREE.Vector3(rx(2.64), ROOM_H - .085, rz(ROOM_D - .062)),
    );
    roomRoot.add(collectible.actor, collectible.web);
    const collectibleHit = new THREE.Mesh(
      new THREE.SphereGeometry(.129, 8, 6), new THREE.MeshBasicMaterial({ visible: false }),
    );
    collectibleHit.position.y = .094;
    collectible.actor.add(collectibleHit);
    tagHotspot(collectibleHit, 'spiderman');
    const activateCollectible = () => {
      const current = stateRef.current;
      if (current.hasOverlay || current.tvVisit !== 'idle' || current.notebookVisit !== 'idle' || !wallNearGroup.visible) return;
      if (collectible.activate(camera, current.reducedMotion)) {
        renderer.domElement.style.cursor = 'grab';
        hoveredIdRef.current = null;
        setHoveredInfo(null);
        setFocusedId(null);
        setCollectiblePlaying(true);
      }
    };

    const spideyHeadScratch = new THREE.Vector3();
    let lastSpideyQuip: string | null = null;
    const syncSpideyBubble = () => {
      const bubble = spideyBubbleRef.current;
      if (!bubble) return;
      const quip = collectible.active && !stateRef.current.hasOverlay ? collectible.quip : null;
      if (quip !== lastSpideyQuip) {
        lastSpideyQuip = quip;
        bubble.textContent = quip ?? '';
      }
      if (!quip) {
        bubble.hidden = true;
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        bubble.hidden = true;
        return;
      }
      camera.updateMatrixWorld();
      collectible.headWorld(spideyHeadScratch).project(camera);
      if (spideyHeadScratch.z > 1 || spideyHeadScratch.z < -1) {
        bubble.hidden = true;
        return;
      }
      const rawX = rect.left + (spideyHeadScratch.x * 0.5 + 0.5) * rect.width;
      const rawY = rect.top + (-spideyHeadScratch.y * 0.5 + 0.5) * rect.height - 26;
      const clampedX = Math.max(115, Math.min(window.innerWidth - 115, rawX));
      const clampedY = Math.max(58, Math.min(window.innerHeight - 90, rawY));
      bubble.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
      bubble.hidden = false;
    };

    const stopCollectible = () => {
      if (!collectible.active) return;
      collectible.reset();
      syncSpideyBubble();
      renderer.shadowMap.needsUpdate = true;
      setCollectiblePlaying(false);
    };
    const collectibleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !collectible.active) return;
      event.preventDefault();
      stopCollectible();
    };
    window.addEventListener('keydown', collectibleEscape);

    // Tall Solid-Oak Bookcase (x 0.52..1.40, z 5.82..6.18) with curated books & opal accent lamp
    wallNearGroup.add(booksGallery.bookcaseGroup);
    const libraryBounds = new THREE.Box3().setFromObject(booksGallery.bookcaseGroup);
    const libraryMeshes = new Set<THREE.Object3D>(booksGallery.bookMeshes);
    for (const shelfGroup of [booksGallery.bookcaseGroup, booksGallery.chimneyShelvesGroup, booksGallery.tvShelfGroup, sillBooksGroup]) {
      shelfGroup.traverse(object => {
        if ((object as THREE.Mesh).isMesh) libraryMeshes.add(object);
      });
    }
    interactiveMeshes.push(...libraryMeshes);
    let libraryPhase: typeof libraryVisit = 'idle';
    let librarySaved: ReturnType<typeof getCameraSnapshot> | undefined;
    let libraryFocus: HTMLElement | null = null;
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
    writingDesk.bookStack.traverse(object => {
      if ((object as THREE.Mesh).isMesh) libraryMeshes.add(object);
    });
    writingDesk.monitor.group.traverse(object => { object.userData.hotspot = 'desk-monitor'; });

    const officeChair = createOfficeChair3d();
    const dChair = officeChair.group;
    dChair.position.set(rx(1.66), 0, rz(1.24));
    dChair.rotation.y = 0.22;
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
    const eyepieceZ = .442;
    const eyepieceRadius = .043;
    const eyepieceBrass = new THREE.TorusGeometry(.049, .006, 9, 40);
    const eyepieceRing = new THREE.Mesh(eyepieceBrass, mBrass);
    eyepieceRing.position.z = eyepieceZ + .002;
    const eyepieceHousing = new THREE.LatheGeometry([
      new THREE.Vector2(.055, 0), new THREE.Vector2(.055, .028),
      new THREE.Vector2(.049, .048), new THREE.Vector2(.049, .065),
    ], 32);
    eyepieceHousing.rotateX(Math.PI / 2);
    const housing = new THREE.Mesh(eyepieceHousing, mBrass);
    housing.position.z = eyepieceZ - .064;
    const lensGeometry = new THREE.CircleGeometry(eyepieceRadius, 40);
    const lensMaterial = new THREE.MeshBasicMaterial({ color: '#111f34' });
    const lens = new THREE.Mesh(lensGeometry, lensMaterial);
    lens.position.z = eyepieceZ;
    teleTube.add(tubeBody, brassCap, housing, eyepieceRing, lens);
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
    tagPlantHotspot(plants.floorPlant, 'plant-ficus');

    const plantProjScratch = new THREE.Vector3();
    const getPlantWorldPos = (id: PlantId): THREE.Vector3 => {
      if (id === 'plant-ficus') return new THREE.Vector3(rx(4.56), 0.54, rz(2.9));
      if (id === 'plant-pothos') return new THREE.Vector3(rx(2.24), 2.02, rz(6.0));
      return new THREE.Vector3(rx(2.7), 1.15, rz(-0.02));
    };
    const projectPlant = (id: PlantId): { x: number; y: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      camera.updateMatrixWorld();
      plantProjScratch.copy(getPlantWorldPos(id)).project(camera);
      if (plantProjScratch.z > 1 || plantProjScratch.z < -1) return null;
      return {
        x: rect.left + (plantProjScratch.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-plantProjScratch.y * 0.5 + 0.5) * rect.height,
      };
    };
    const activatePlant = (id: PlantId) => {
      const current = stateRef.current;
      if (current.hasOverlay || current.tvVisit !== 'idle' || current.notebookVisit !== 'idle') return;
      if (id === 'plant-pothos' && !wallNearGroup.visible) return;
      if (id === 'plant-eucalyptus' && !wallFarGroup.visible) return;
      plantAnimator.trigger(id, current.reducedMotion);
      audioEngine.playLeafRustle(getRoomPlant(id).kind);
      const pt = projectPlant(id);
      const rect = renderer.domElement.getBoundingClientRect();
      const align: 'left' | 'right' = pt && rect.width > 0 && pt.x > rect.left + rect.width * 0.5 ? 'left' : 'right';
      const mobilePlacement: 'top' | 'bottom' = pt && rect.height > 0 && pt.y > rect.top + rect.height * 0.48 ? 'top' : 'bottom';
      setActivePlant({ id, align, mobilePlacement });
    };

    lighting.lanternGroup.position.set(rx(2.96), 2.68, rz(3.05));
    roomRoot.add(lighting.lanternGroup);

    // ================= 10. HANDCRAFTED 3D LILI THE CALICO CAT + AUTONOMOUS NAVIGATION =================
    const collectObjectTextures = (root: THREE.Object3D): THREE.Texture[] => {
      const seen = new Set<THREE.Texture>();
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (!mat) continue;
          for (const value of Object.values(mat)) {
            if (value instanceof THREE.Texture) seen.add(value);
          }
        }
      });
      return [...seen];
    };

    const precompileDynamicObject = async (object: THREE.Object3D) => {
      if (disposed || contextLost) return;
      // Never upload textures or trigger shader compiles mid-drag; wait briefly until pointer releases
      while (activePointers.size > 0 && !disposed && !contextLost) {
        await new Promise((resolve) => window.setTimeout(resolve, 120));
      }
      if (disposed || contextLost) return;
      for (const tex of collectObjectTextures(object)) {
        if (disposed || contextLost) return;
        renderer.initTexture(tex);
      }
      if (typeof renderer.compileAsync === 'function') {
        await renderer.compileAsync(object, camera, scene).catch(() => {});
      }
    };

    const catSurfaces = createZuckerwatteSurfaces(floorTop, rugMesh, cozyBed.bed, lounge.chair, lounge.stool, sillSurface);
    let liliAgent = new LiliBehaviorAgent('bed_foot', catSurfaces);
    const catContact = (x: number, z: number) => liliAgent.getContactHeight(x, z);
    const lili = createLiliGlbCat3d(mTerracotta, mWalnut, mOchre, catContact, precompileDynamicObject);
    const catShadow = createZuckerwatteContactShadow();
    roomRoot.add(catShadow.mesh);
    const liliGroup = lili.group;
    liliGroup.position.copy(liliAgent.worldPos);
    liliGroup.rotation.y = liliAgent.yaw;
    // Always-visible lightweight hit collider so clicking/tapping Zuckerwatte works reliably even after the GLB replaces fallback meshes!
    const liliHitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.36, 0.56),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    liliHitBox.name = 'lili-hit-box';
    liliHitBox.position.set(0, 0.16, 0);
    liliGroup.add(liliHitBox);
    roomRoot.add(liliGroup);
    tagHotspot(liliGroup, 'lili');

    const catFx = createZuckerwattePropsAndFx();
    liliGroup.add(catFx.localGroup);
    roomRoot.add(catFx.worldGroup);

    // Live interactive red laser target + cat thought cloud state
    const laserSurfaces: THREE.Object3D[] = [floorTop, rugMesh, cozyBed.bed, lounge.chair, lounge.stool];
    const laserRay = new THREE.Raycaster();
    const laserNdc = new THREE.Vector2();
    const laserTargetWorld = new THREE.Vector3(rx(2.78), 0.02, rz(2.75));
    let laserUserMovedAt = 0;
    const catHeadScratch = new THREE.Vector3();
    let catThoughtText: string | null = null;
    let catThoughtUntil = 0;
    let catThoughtSeed = 0;
    let lastRenderedCatThought: string | null = null;
    let lastMoodKey = '';
    let lastLiliActionSeen: LiliAction = 'idle';
    let lastLiliTrickSeen: CatTrickId | null = null;
    let feedCrunchTimer = 0;
    let sneezeSoundPlayed = false;
    let greebleSparkPlayed = false;
    let spideyNoticedThisSwing = false;

    const showCatThought = (text: string, durationMs = 3600) => {
      catThoughtText = text;
      catThoughtUntil = performance.now() + durationMs;
    };
    const showCatThoughtCategory = (category: CatThoughtCategory, durationMs = 3600) => {
      catThoughtSeed += 1;
      showCatThought(pickCatThought(category, catThoughtSeed), durationMs);
    };
    const triggerCatBoop = () => {
      lili.anim.triggerBoop();
      catFx.triggerExclaim();
      liliVoice.prepare();
      if (catThoughtSeed % 3 === 2) liliVoice.playSneeze();
      else liliVoice.playChirp();
      showCatThoughtCategory('boop', 3400);
      onLiliAffectionRef.current?.();
    };
    const syncCatThoughtBubble = (nowMs: number) => {
      const bubble = catThoughtRef.current;
      if (!bubble) return;
      const activeText =
        !stateRef.current.hasOverlay && catThoughtText && nowMs < catThoughtUntil
          ? catThoughtText
          : null;
      if (activeText !== lastRenderedCatThought) {
        lastRenderedCatThought = activeText;
        bubble.textContent = activeText ?? '';
      }
      if (!activeText) {
        bubble.hidden = true;
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        bubble.hidden = true;
        return;
      }
      camera.updateMatrixWorld();
      lili.getHeadWorld(catHeadScratch).project(camera);
      if (catHeadScratch.z > 1 || catHeadScratch.z < -1) {
        bubble.hidden = true;
        return;
      }
      const rawX = rect.left + (catHeadScratch.x * 0.5 + 0.5) * rect.width;
      const rawY = rect.top + (-catHeadScratch.y * 0.5 + 0.5) * rect.height - 24;
      const clampedX = Math.max(116, Math.min(window.innerWidth - 116, rawX));
      const clampedY = Math.max(66, Math.min(window.innerHeight - 190, rawY));
      bubble.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
      bubble.hidden = false;
    };
    const updateLaserFromClient = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      laserNdc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      laserRay.setFromCamera(laserNdc, camera);
      const hits = laserRay.intersectObjects(laserSurfaces, true);
      if (!hits.length) return false;
      laserTargetWorld.copy(hits[0].point);
      laserUserMovedAt = performance.now();
      return true;
    };

    const liliVoice = new LiliSpatialAudio();
    const liliAudioPosition = new THREE.Vector3();
    const liliAudioBack = new THREE.Vector3();
    const liliOccluders: THREE.Mesh[] = [];
    for (const furniture of [cozyBed.bed, lounge.chair, lounge.stool, deskGroup,
      wallFarGroup, wallNearGroup, wallLeftGroup, wallRightGroup]) {
      furniture.traverse(object => {
        if (object instanceof THREE.Mesh && !Array.isArray(object.material)
          && !object.material.transparent && object.material.colorWrite) liliOccluders.push(object);
      });
    }
    lighting.lanternGroup.traverse(object => { if (object instanceof THREE.Mesh) liliOccluders.push(object); });
    const liliCanInteract = () => {
      const state = stateRef.current;
      return isActiveRef.current && pageVisibleRef.current && !state.hasOverlay
        && state.tvVisit === 'idle' && state.liliAction === 'idle';
    };
    const petting = createLiliPettingInput({
      canvas: renderer.domElement,
      camera, cat: lili, occluders: liliOccluders,
      available: liliCanInteract,
      allowRotation: allowed => { controls.enableRotate = allowed; },
      notice: (yaw, pitch) => {
        const context = liliAgent.getSocialContext(lili.anim);
        const nearby = camera.position.distanceToSquared(liliAgent.worldPos) < 14;
        if (!nearby) return;
        liliAgent.social.notice(yaw, pitch, context, nearby);
      },
      stroke: (contact, yaw, pitch) => {
        liliVoice.prepare();
        const prevTemp = liliAgent.social.temperament;
        const wasAttentive = liliAgent.social.restingWithVisitor;
        liliAgent.social.stroke(contact, yaw, pitch, liliAgent.getSocialContext(lili.anim));
        if (liliAgent.social.temperament === 'overstimulated' && prevTemp !== 'overstimulated') {
          showCatThoughtCategory('overstimulated', 3600);
        } else if (!wasAttentive && liliAgent.social.restingWithVisitor) {
          showCatThoughtCategory('pet', 3400);
          onLiliAffectionRef.current?.();
        }
      },
    });

    const navDebug = import.meta.env.DEV ? createNavDebugOverlay() : null;
    if (navDebug) roomRoot.add(navDebug.group);
    let debugVisible = false;
    let lastDebugHudMs = 0;
    let labAutonomous = true;
    let labSpeed = 1;
    let labTransition: { to: LiliAnimState; remaining: number } | undefined;
    let labSkeleton: THREE.SkeletonHelper | undefined;
    let labContacts: THREE.Group | undefined;
    const inspectContact = new THREE.Vector3();
    let lastCommandedSpot: LiliSpot = stateRef.current.liliSpot;

    // Frustum culling helper for lightweight off-screen skeletal throttling (behavior logic ALWAYS advances!)
    const liliFrustum = new THREE.Frustum();
    const liliProjScreenMat = new THREE.Matrix4();
    let offscreenAnimSkip = 0;
    const liliBounds = new THREE.Sphere(new THREE.Vector3(), 0.48);
    let liliHeardMusic = false;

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

    const applyGraphics = (profile: QualityProfile) => {
      if (renderer.getPixelRatio() !== profile.pixelRatio) renderer.setPixelRatio(profile.pixelRatio);
      atmosphere.setShadowResolution(profile.shadowMapSize);
      const scale = exteriorScale[profile.tier];
      let repaint = false;
      for (const layer of [extSky, extFar, extMid, extFore]) {
        const width = Math.round(layer.cw * scale);
        const height = Math.round(layer.ch * scale);
        if (layer.canvas.width === width && layer.canvas.height === height) continue;
        layer.tex.dispose();
        layer.canvas.width = width;
        layer.canvas.height = height;
        repaint = true;
      }
      if (repaint) paintExteriorLayers(stateRef.current.timePhase, stateRef.current.isDecember, true);
      container.dataset.qualityTier = profile.tier;
      container.dataset.dpr = String(profile.pixelRatio);
      container.dataset.shadowSize = String(profile.shadowMapSize);
    };
    const stopGraphicsPreference = onGraphicsPreferenceChange(() => {
      applyGraphics(qualityMonitor.setPreference(getGraphicsPreference(), container.clientWidth || window.innerWidth));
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
      lili: liliGroup,
    };

    const getHitHotspot = (clientX: number, clientY: number): HotspotId | PlantId | 'tv-power' | 'gift-cabinet' | 'gift-miniature' | 'gift-placed' | 'gift-letter' | 'desk-monitor' | 'bookshelf' | null => {
      hitFrame = undefined;
      hitGiftId = undefined;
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
        const hotspot = libraryEnabled.current && libraryMeshes.has(hit.object)
          ? 'bookshelf'
          : hit.object.userData.hotspot;
        if (visible && hotspot) {
          hitFrame = hit.object.userData.gallerySlot as number | undefined;
          hitGiftId = hit.object.userData.giftId as string | undefined;
          return hotspot as HotspotId | PlantId | 'tv-power' | 'gift-cabinet' | 'gift-miniature' | 'gift-placed' | 'gift-letter' | 'desk-monitor' | 'bookshelf';
        }
      }
      return null;
    };

    let lastHoverRaycastMs = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (stateRef.current.liliAction === 'laser' && !stateRef.current.hasOverlay) {
        if (e.pointerType !== 'touch' || activePointers.size === 1) {
          updateLaserFromClient(e.clientX, e.clientY);
        }
      }
      // Never leave sticky hover labels on touchscreens or while orbiting/dragging
      if (e.pointerType === 'touch' || activePointers.size > 0 || stateRef.current.hasOverlay) {
        if (hoveredIdRef.current) {
          hoveredIdRef.current = null;
          setHoveredInfo(null);
        }
        return;
      }
      // Move existing tooltip smoothly via DOM ref without triggering React re-renders on every pixel!
      if (hoveredIdRef.current && hoverTagRef.current) {
        hoverTagRef.current.style.left = `${e.clientX}px`;
        hoverTagRef.current.style.top = `${e.clientY - 18}px`;
      }
      // Throttle expensive 3D raycasting to ~22Hz during pointer movement
      const now = performance.now();
      if (now - lastHoverRaycastMs < 45) return;
      lastHoverRaycastMs = now;

      const target = getHitHotspot(e.clientX, e.clientY);
      if (cabinetPhase !== 'closed' || libraryPhase !== 'idle' || gallery.engaged) {
        const galleryReady = gallery.state.phase === 'active' || gallery.state.phase === 'nested';
        const canExit = cabinetPhase === 'open' ? target !== 'gift-cabinet' && target !== 'gift-miniature' && target !== 'gift-letter'
          : libraryPhase === 'open' ? target !== 'bookshelf'
          : galleryReady && target !== 'photos';
        const canSelect = cabinetPhase === 'open' && (target === 'gift-miniature' || target === 'gift-letter')
          || galleryReady && target === 'photos';
        renderer.domElement.style.cursor = canExit ? 'zoom-out' : canSelect ? 'pointer' : 'default';
        return;
      }
      const hit = target === 'tv-power' || target === 'spiderman' || target === 'gift-cabinet' || target === 'gift-miniature' || target === 'gift-placed' || target === 'gift-letter' || target === 'desk-monitor' ? null : target;
      renderer.domElement.style.cursor = target ? 'pointer' : 'grab';
      if (hit !== hoveredIdRef.current) {
        hoveredIdRef.current = hit;
        setHoveredInfo(hit ? { id: hit, x: e.clientX, y: e.clientY } : null);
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
      const petted = petting.consumed(e.pointerId);
      const multi = wasMultiTouch;
      if (activePointers.size === 0) {
        wasMultiTouch = false;
      }
      if (petted || multi || !pointerDownInfo || pointerDownInfo.id !== e.pointerId || e.button !== 0) {
        pointerDownInfo = null;
        return;
      }
      const moved = Math.hypot(e.clientX - pointerDownInfo.x, e.clientY - pointerDownInfo.y);
      const heldMs = performance.now() - pointerDownInfo.time;
      const recentlyWheeled = performance.now() - lastWheelMs < 220;
      pointerDownInfo = null;

      // Prevent accidental clicks after dragging, pinching, slow holds, or wheel-zooming
      const tapTolerance = e.pointerType === 'touch' ? 16 : 7;
      if (moved > tapTolerance || heldMs > 520 || recentlyWheeled || stateRef.current.hasOverlay) return;

      if (stateRef.current.liliAction === 'laser') {
        if (updateLaserFromClient(e.clientX, e.clientY)) {
          liliVoice.playEkEk();
          showCatThoughtCategory('laser_chase', 2600);
          return;
        }
      }

      const hit = getHitHotspot(e.clientX, e.clientY);
      if (monitorPhase !== 'idle' || gallery.state.phase === 'returning') return;
      if (libraryPhase !== 'idle') {
        if (libraryPhase === 'open' && hit !== 'bookshelf') closeLibrary();
        return;
      }
      if (cabinetPhase !== 'closed') {
        if (cabinetPhase === 'open' && hit === 'gift-miniature' && hitGiftId) {
          showCabinetLetter(false);
          setCabinetSelection(hitGiftId);
        } else if (cabinetPhase === 'open' && hit === 'gift-letter') {
          setCabinetSelection(null);
          showCabinetLetter(!letterOpenRef.current);
        } else if (cabinetPhase === 'open' && hit !== 'gift-cabinet' && hit !== 'gift-miniature') {
          closeCabinet();
        }
        return;
      }
      if ((gallery.state.phase === 'active' || gallery.state.phase === 'nested') && hit !== 'photos') {
        closeGallery(true);
        return;
      }
      if (hit) {
        hoveredIdRef.current = null;
        setHoveredInfo(null);
        if (isPlantId(hit)) {
          activatePlant(hit);
          return;
        }
        if (activePlantRef.current) setActivePlant(null);
        if (hit === 'photos') galleryControl.current?.open(gallery.engaged ? hitFrame : undefined);
        else if (gallery.engaged) return;
        else if (hit === 'tv-power') onToggleTvPower();
        else if (hit === 'gift-cabinet' || hit === 'gift-miniature' || hit === 'gift-letter') openCabinet();
        else if (hit === 'desk-monitor') openMonitor();
        else if (hit === 'bookshelf') openLibrary();
        else if (hit === 'gift-placed') setPlacedGift(hitGiftId ? placedEntries.get(hitGiftId) : undefined);
        else if (hit === 'spiderman') activateCollectible();
        else if (hit === 'lili' && stateRef.current.zoomTarget === 'lili') {
          triggerCatBoop();
        }
        else {
          if (hit === 'door') setDoorVisited(true);
          onSelectRef.current(hit);
        }
      } else if (activePlantRef.current) {
        setActivePlant(null);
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

    let liliPreviousMin: number | undefined;
    const transitionTo = (pos: THREE.Vector3, target: THREE.Vector3, durationMs: number, television = false, gallery = false) => {
      if (stateRef.current.zoomTarget !== 'lili' && liliPreviousMin !== undefined) {
        controls.minDistance = liliPreviousMin;
        liliPreviousMin = undefined;
      }
      // Flush any residual OrbitControls inertia before starting a programmatic glide
      syncControlsWithoutKick();

      camAnim.television = television || gallery;
      camAnim.tvArc = television && Math.max(camera.position.z, pos.z) > tvScreen.position.z
        ? (camera.position.x + pos.x < 0 ? -1 : 1) * 1.65 : 0;
      if (durationMs <= 16) {
        camera.position.copy(pos);
        controls.target.copy(target);
        camAnim.active = false;
        camAnim.useSpherical = false;
        if (stateRef.current.tvVisit === 'idle' && !gallery) syncControlsWithoutKick();
        camera.lookAt(target);
        return;
      }
      camAnim.fromPos.copy(camera.position);
      camAnim.toPos.copy(pos);
      camAnim.fromTarget.copy(controls.target);
      camAnim.toTarget.copy(target);

      // For wide room orbits (e.g. Sanctuary <-> Cinema), interpolate in spherical coordinates
      // so the camera glides smoothly AROUND the room instead of diving straight through the center!
      const fromOff = camOffsetScratch.copy(camera.position).sub(controls.target);
      camAnim.fromSpherical.setFromVector3(fromOff);
      const toOff = pos.clone().sub(target);
      camAnim.toSpherical.setFromVector3(toOff);
      let dTheta = camAnim.toSpherical.theta - camAnim.fromSpherical.theta;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      camAnim.deltaTheta = dTheta;
      camAnim.useSpherical =
        !television &&
        !gallery &&
        Math.abs(dTheta) > 0.55 &&
        camAnim.fromSpherical.radius > 2.2 &&
        camAnim.toSpherical.radius > 2.2;

      camAnim.startMs = performance.now();
      camAnim.durationMs = camAnim.useSpherical ? Math.max(durationMs, 920) : durationMs;
      camAnim.active = true;
    };

    function frameLibrary(duration: number) {
      const width = container!.clientWidth || window.innerWidth;
      const height = container!.clientHeight || window.innerHeight;
      const aspect = width / Math.max(1, height);
      const portrait = width <= 720 && aspect < 1;
      const center = libraryBounds.getCenter(new THREE.Vector3());
      const size = libraryBounds.getSize(new THREE.Vector3());
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const distance = Math.max(size.y / (portrait ? 1.46 : 1.81), size.x / (aspect * 1.25)) / tangent;
      const target = center.clone().add(new THREE.Vector3(portrait ? 0 : -.77, portrait ? -.58 : 0, 0));
      const position = target.clone().add(new THREE.Vector3(portrait ? .47 : 1.27, .23, -distance));
      transitionTo(position, target, duration, false, true);
    }

    function openLibrary() {
      const current = stateRef.current;
      if (current.zoomTarget === 'lili') {
        savedCamRef.current = null;
        window.dispatchEvent(new Event('amirs-room:close-lili'));
      } else if (current.zoomTarget) {
        return;
      }
      if (!libraryEnabled.current || libraryPhase !== 'idle' || monitorPhase !== 'idle' || cabinetPhase !== 'closed'
          || gallery.engaged || current.hasOverlay
          || current.tvVisit !== 'idle' || current.notebookVisit !== 'idle') return;
      libraryFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      librarySaved = getCameraSnapshot();
      libraryPhase = 'approach';
      setLibraryVisit('approach');
      setHoveredInfo(null);
      setPlacedGift(undefined);
      frameLibrary(current.reducedMotion ? 0 : 930);
    }

    function closeLibrary() {
      if (!librarySaved || libraryPhase === 'return') return;
      libraryPhase = 'return';
      setLibraryVisit('return');
      transitionTo(librarySaved.pos, librarySaved.target, stateRef.current.reducedMotion ? 0 : 930, false, true);
    }

    function finishLibrary(restoreFocus: boolean) {
      if (libraryPhase === 'idle') return;
      const previous = libraryFocus;
      libraryPhase = 'idle';
      librarySaved = undefined;
      libraryFocus = null;
      setLibraryVisit('idle');
      if (restoreFocus) requestAnimationFrame(() => { if (!disposed) restoreRoomFocus(previous); });
    }

    const libraryEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || libraryPhase === 'idle') return;
      event.preventDefault();
      closeLibrary();
    };
    window.addEventListener('keydown', libraryEscape);
    libraryControl.current = { open: openLibrary, close: closeLibrary, cancel: () => finishLibrary(false) };

    const monitorScreen = writingDesk.monitor.screen;
    const screenSize = writingDesk.monitor.size;
    const monitorBounds = new DOMRect(0, 0, DESKTOP_WIDTH, DESKTOP_HEIGHT);
    const monitorCorners = [
      new THREE.Vector3(-screenSize.width / 2, screenSize.height / 2, 0),
      new THREE.Vector3(screenSize.width / 2, screenSize.height / 2, 0),
      new THREE.Vector3(screenSize.width / 2, -screenSize.height / 2, 0),
      new THREE.Vector3(-screenSize.width / 2, -screenSize.height / 2, 0),
    ];
    const monitorSample = new THREE.Vector3();
    const monitorFacing = new THREE.Vector3();
    const monitorCenter = new THREE.Vector3();
    const monitorRay = new THREE.Raycaster();
    const monitorPointer = new THREE.Vector2();
    const monitorLastProjection = {
      position: new THREE.Vector3(Infinity, Infinity, Infinity),
      orientation: new THREE.Quaternion(),
      width: 0, height: 0, fov: 0, affine: false, transform: '',
    };

    function frameMonitor(duration: number) {
      const portrait = camera.aspect < .85;
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const horizontal = screenSize.width / (2 * tangent * camera.aspect * (portrait ? .94 : .77));
      const vertical = screenSize.height / (2 * tangent * (portrait ? .58 : .50));
      monitorScreen.updateWorldMatrix(true, false);
      const forward = new THREE.Vector3(0, 0, 1).transformDirection(monitorScreen.matrixWorld);
      const center = monitorScreen.getWorldPosition(new THREE.Vector3());
      const target = center.clone().add(new THREE.Vector3(0, portrait ? -.044 : -.105, 0));
      const position = center.clone().addScaledVector(forward, Math.max(horizontal, vertical));
      position.y += portrait ? .08 : .14;
      transitionTo(position, target, duration, false, true);
    }

    function openMonitor() {
      const current = stateRef.current;
      if (libraryPhase !== 'idle' || monitorPhase !== 'idle' || cabinetPhase !== 'closed' || gallery.engaged ||
          current.hasOverlay || current.zoomTarget || current.tvVisit !== 'idle' || current.notebookVisit !== 'idle') return;
      monitorReturnFocus.current = document.activeElement === monitorLaunchRef.current;
      monitorSaved = getCameraSnapshot();
      monitorPhase = 'approach';
      const duration = current.reducedMotion ? 0 : 940;
      controls.enabled = false;
      frameMonitor(duration);
      setHoveredInfo(null);
      setPlacedGift(undefined);
      setMonitorVisit('approach');
      setMonitorPower(true);
    }

    function closeMonitor() {
      if (!monitorSaved || monitorPhase === 'return') return;
      monitorPhase = 'return';
      setMonitorVisit('return');
      const duration = stateRef.current.reducedMotion ? 0 : 940;
      transitionTo(monitorSaved.pos, monitorSaved.target, duration, false, true);
    }

    function finishMonitor() {
      if (monitorPhase === 'idle') return;
      monitorPhase = 'idle';
      monitorSaved = null;
      setMonitorVisit('idle');
    }

    function projectMonitor() {
      const width = container?.clientWidth ?? 0;
      const height = container?.clientHeight ?? 0;
      if (!width || !height || (monitorPhase === 'idle' && !monitorPowerRef.current)) return '';
      const useAffine = monitorPhase === 'open' || isGeckoEngine();
      const cached = monitorLastProjection;
      if (cached.position.equals(camera.position) && cached.orientation.equals(camera.quaternion)
          && cached.width === width && cached.height === height && cached.fov === camera.fov
          && cached.affine === useAffine) return cached.transform;
      cached.position.copy(camera.position);
      cached.orientation.copy(camera.quaternion);
      cached.width = width;
      cached.height = height;
      cached.fov = camera.fov;
      cached.affine = useAffine;
      cached.transform = '';
      monitorScreen.updateWorldMatrix(true, false);
      camera.updateMatrixWorld();
      monitorScreen.getWorldPosition(monitorCenter);
      monitorFacing.set(0, 0, 1).transformDirection(monitorScreen.matrixWorld);
      if (monitorSample.subVectors(camera.position, monitorCenter).dot(monitorFacing) <= .08) return '';
      const points: DOMPointReadOnly[] = [];
      for (const corner of monitorCorners) {
        monitorSample.copy(corner).applyMatrix4(monitorScreen.matrixWorld);
        if (monitorCenter.copy(monitorSample).applyMatrix4(camera.matrixWorldInverse).z >= -camera.near - .01) return '';
        monitorSample.project(camera);
        points.push(new DOMPointReadOnly((monitorSample.x * .5 + .5) * width, (.5 - monitorSample.y * .5) * height));
      }
      const quad = points as unknown as ScreenQuad;
      const metrics = measureScreenQuad(quad);
      if (!metrics.windingPositive || metrics.minWidthPx < 10) return '';
      const transform = (useAffine ? coverAffineScreenTransform : screenTransform)(quad, monitorBounds);
      cached.transform = transform === 'none' ? '' : transform;
      return cached.transform;
    }

    // The alpha cutout handles visual occlusion. Apply the same rule to pointer input behind the canvas.
    function monitorPointerVisible(x: number, y: number) {
      if (monitorPhase !== 'open') return false;
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      monitorPointer.set(2 * (x - rect.left) / rect.width - 1, 1 - 2 * (y - rect.top) / rect.height);
      monitorRay.setFromCamera(monitorPointer, camera);
      const screenHit = monitorRay.intersectObject(monitorScreen, false)[0];
      if (!screenHit) return false;
      monitorRay.far = screenHit.distance - .001;
      const covered = monitorRay.intersectObjects([...occluderRoots, liliGroup], true).some(({ object }) => {
        for (let node: THREE.Object3D | null = object; node; node = node.parent) if (!node.visible) return false;
        const material = (object as THREE.Mesh).material;
        return material && (Array.isArray(material) ? material : [material])
          .some(mat => mat.visible && (!mat.transparent || mat.opacity > .65));
      });
      monitorRay.far = Infinity;
      return !covered;
    }

    monitorControl.current = { open: openMonitor, close: closeMonitor, cancel: finishMonitor, checkPointer: monitorPointerVisible };
    const monitorEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || monitorPhase === 'idle') return;
      event.preventDefault();
      closeMonitor();
    };
    window.addEventListener('keydown', monitorEscape);

    function setCabinetLens(fov: number, duration: number) {
      if (duration > 0) cabinetLens = { from: camera.fov, to: fov, started: performance.now(), duration };
      else {
        cabinetLens = null;
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    function frameCabinet(duration: number) {
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      const aspect = w / h;
      const portrait = aspect < .85;
      const fov = portrait ? 58 : 48;
      const tangent = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
      const horizontal = CABINET_VIEW.width / (2 * tangent * aspect * (portrait ? .88 : .86));
      const vertical = CABINET_VIEW.height / (2 * tangent * (portrait ? .86 : .90));
      const face = giftCabinet.worldAt(new THREE.Vector3(portrait ? -.02 : .06, CABINET_CENTER + .12, .22));
      const position = face.clone().add(new THREE.Vector3(-Math.max(horizontal, vertical) * .92, .12, portrait ? .14 : .22));
      setCabinetLens(fov, duration);
      transitionTo(position, face, duration, false, true);
    }
    function animateCabinetDoors(to: number, duration: number, delay = 0) {
      leafMotion = { from: leafAmount, to, started: performance.now() + delay, duration: Math.max(1, duration) };
    }
    function openCabinet() {
      const current = stateRef.current;
      if (libraryPhase !== 'idle' || monitorPhase !== 'idle' || cabinetPhase !== 'closed' || gallery.engaged ||
          current.hasOverlay || current.tvVisit !== 'idle' || current.notebookVisit !== 'idle') return;
      cabinetAccessFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      cabinetSaved = { ...getCameraSnapshot(), fov: camera.fov };
      cabinetPhase = 'approach';
      const duration = current.reducedMotion ? 0 : 1370;
      frameCabinet(duration);
      animateCabinetDoors(1, duration * .84, duration * .11);
      setPlacedGift(undefined);
      showCabinetLetter(false);
      setCabinetPage(0);
      setCabinetSelection(null);
      setCabinetVisit(true);
    }
    function closeCabinet() {
      if (!cabinetSaved || cabinetPhase === 'return') return;
      cabinetPhase = 'return';
      showCabinetLetter(false);
      setCabinetReady(false);
      setCabinetSelection(null);
      const duration = stateRef.current.reducedMotion ? 0 : 1270;
      animateCabinetDoors(0, duration * .78);
      setCabinetLens(cabinetSaved.fov, duration);
      transitionTo(cabinetSaved.pos, cabinetSaved.target, duration, false, true);
    }
    function finishCabinet() {
      if (cabinetPhase === 'closed') return;
      cabinetPhase = 'closed';
      if (cabinetSaved) setCabinetLens(cabinetSaved.fov, 0);
      cabinetSaved = null;
      showCabinetLetter(false);
      letterAmount = 0;
      envelopeHighlighted = false;
      giftCabinet.setLetter(0, false);
      animateCabinetDoors(0, 0);
      leafAmount = 0;
      giftCabinet.setOpen(0);
      setCabinetVisit(false);
      setCabinetReady(false);
      setCabinetSelection(null);
      restoreRoomFocus(cabinetAccessFocus);
      cabinetAccessFocus = null;
    }
    function projectCabinetTags() {
      const rect = container!.getBoundingClientRect();
      camera.updateMatrixWorld();
      function project(point: THREE.Vector3) {
        const ndc = giftCabinet.worldAt(point).project(camera);
        return { x: (.5 + ndc.x / 2) * rect.width, y: (.5 - ndc.y / 2) * rect.height };
      }
      setLetterPoint(project(giftCabinet.envelopePoint));
      setCabinetPoints(Array.from({ length: CABINET_GIFTS_PER_PAGE }, (_, index) => {
        const point = cabinetShelfPoint(index);
        point.y -= .116;
        point.z += .09;
        return project(point);
      }));
    }
    const stepBackCabinet = () => {
      if (letterOpenRef.current) showCabinetLetter(false);
      else closeCabinet();
    };
    cabinetControl.current = { open: openCabinet, close: stepBackCabinet, cancel: finishCabinet };
    const cabinetEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat && cabinetPhase !== 'closed') {
        event.preventDefault();
        stepBackCabinet();
      }
    };
    window.addEventListener('keydown', cabinetEscape);

    const galleryBounds = new THREE.Box3().setFromObject(booksGallery.galleryGroup);
    const frameGallery = (slot: number | undefined, duration: number) => {
      const frame = slot === undefined ? undefined : booksGallery.galleryGroup.children[slot];
      const center = frame ? frame.getWorldPosition(new THREE.Vector3()) : galleryBounds.getCenter(new THREE.Vector3());
      const rect = container.getBoundingClientRect();
      const aspect = rect.width / Math.max(1, rect.height);
      const mobile = rect.width <= 680;
      const size = frame ? new THREE.Box3().setFromObject(frame).getSize(new THREE.Vector3()) : galleryBounds.getSize(new THREE.Vector3());
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      // Bring clicked photographs noticeably closer for an intimate museum close-up on both mobile & desktop!
      const distance = frame
        ? Math.max(
            size.y / (mobile ? 1.38 : 1.56),
            size.z / (aspect * (mobile ? 1.82 : 1.18))
          ) / tangent
        : Math.max(size.y / 1.56, size.z / (aspect * 1.64)) / tangent;
      const target = center.clone();
      if (frame) {
        if (mobile) target.y -= distance * tangent * 0.22;
        else target.z -= distance * tangent * aspect * 0.21;
      } else if (mobile) {
        // Shift full gallery wall slightly upward on portrait mobile so all 6 frames sit cleanly above the Memories card!
        target.y -= distance * tangent * 0.20;
      }
      const position = target.clone().add(new THREE.Vector3(distance, 0, 0));
      transitionTo(position, target, duration, false, true);
    };
    const showGallery = (slot: number | undefined) => {
      setGalleryView(slot ?? 'wall');
      frameGallery(slot, stateRef.current.reducedMotion ? 0 : slot === undefined ? 1140 : 970);
    };
    const openGallery = (slot?: number) => {
      const current = stateRef.current;
      if (libraryPhase !== 'idle' || monitorPhase !== 'idle' || cabinetPhase !== 'closed' ||
        current.tvVisit !== 'idle' || current.notebookVisit !== 'idle' || current.hasOverlay || current.zoomTarget) return;
      if (slot !== undefined && !booksGallery.galleryGroup.children[slot]) return;
      const move = gallery.open(slot, () => {
        const active = document.activeElement;
        const focus = active instanceof HTMLElement && active !== document.body ? active
          : document.querySelector<HTMLElement>('.hud-index-btn');
        return { ...getCameraSnapshot(), fov: camera.fov, focus };
      });
      if (move?.destination === 'visit') showGallery(move.detail);
    };
    function closeGallery(toRoom = false) {
      const move = gallery.back(toRoom);
      if (!move) return;
      if (move.destination === 'visit') { showGallery(move.detail); return; }
      setGalleryView(null);
      setGalleryArrived(false);
      camera.fov = move.origin.fov;
      camera.updateProjectionMatrix();
      transitionTo(move.origin.pos, move.origin.target, stateRef.current.reducedMotion ? 0 : 940, false, true);
    }
    function cancelGallery() {
      const origin = gallery.reset();
      if (!origin) return;
      setGalleryView(null);
      setGalleryArrived(false);
      camera.fov = origin.fov;
      camera.updateProjectionMatrix();
      transitionTo(origin.pos, origin.target, 0, false, true);
    }
    galleryControl.current = { open: openGallery, back: closeGallery, cancel: cancelGallery };
    const requestGallery = () => openGallery();
    const galleryEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat && !event.defaultPrevented && gallery.engaged) { event.preventDefault(); closeGallery(); }
    };
    const requestMonitor = () => monitorControl.current?.open();
    const requestCabinet = () => cabinetControl.current?.open();
    const requestLibrary = () => libraryControl.current?.open();
    window.addEventListener(OPEN_SPATIAL_GALLERY, requestGallery);
    window.addEventListener('amirs-room:open-monitor', requestMonitor);
    window.addEventListener('amirs-room:open-cabinet', requestCabinet);
    window.addEventListener('amirs-room:open-library', requestLibrary);
    window.addEventListener('keydown', galleryEscape, true);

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

    const eyeCenter = new THREE.Vector3();
    const eyeNormal = new THREE.Vector3();
    const eyeEdge = new THREE.Vector3();
    let telescopeFramed = false;
    let telescopeWorld: ReturnType<typeof import('../features/telescope/telescopeWorld').createTelescopeWorld> | undefined;
    let telescopePaint: THREE.WebGLRenderTarget | undefined;
    let telescopeLoad = 0;
    let telescopeLoadStarted = false;
    let lastLensDraw = 0;

    function releaseTelescopeWorld() {
      telescopeLoad++;
      telescopeLoadStarted = false;
      telescopeWorld?.dispose();
      telescopeWorld = undefined;
      telescopePaint?.dispose();
      telescopePaint = undefined;
      lensMaterial.map = null;
      lensMaterial.color.set('#111f34');
      lensMaterial.needsUpdate = true;
      lastLensDraw = 0;
    }

    function requestTelescopeWorld() {
      if(telescopeLoadStarted) return;
      telescopeLoadStarted = true;
      const request = telescopeLoad;
      import('../features/telescope/telescopeWorld').then(({createTelescopeWorld}) => {
        if(request === telescopeLoad && !disposed) telescopeWorld = createTelescopeWorld(renderer);
      }).catch(() => { /* Keep the lightweight optical field when the miniature is unavailable. */ });
    }

    function focusTelescope(durationMs: number) {
      teleTube.localToWorld(eyeCenter.set(0, 0, eyepieceZ));
      eyeNormal.set(0, 0, 1).transformDirection(teleTube.matrixWorld);
      const halfDiagonal = Math.hypot(camera.aspect, 1);
      const distance = eyepieceRadius / (Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * halfDiagonal * 1.10);
      transitionTo(eyeCenter.clone().addScaledVector(eyeNormal, distance), eyeCenter.clone(), durationMs, false, true);
      telescopeFramed = true;
    }

    function updateTelescopeOptics(arrived: boolean, rendered: boolean) {
      if (!container) return;
      teleTube.localToWorld(eyeCenter.set(0, 0, eyepieceZ));
      eyeNormal.set(0, 0, 1).transformDirection(teleTube.matrixWorld);
      const facing = eyeEdge.subVectors(camera.position, eyeCenter).normalize().dot(eyeNormal);
      camera.updateMatrixWorld();
      eyeCenter.project(camera);
      teleTube.localToWorld(eyeEdge.set(eyepieceRadius, 0, eyepieceZ)).project(camera);
      const rect = container.getBoundingClientRect();
      telescopeOptics.current = {
        x: rect.left + (.5 + eyeCenter.x * .5) * rect.width,
        y: rect.top + (.5 - eyeCenter.y * .5) * rect.height,
        radius: eyeCenter.z > 1 || eyeCenter.z < -1 ? 0 : Math.hypot((eyeEdge.x - eyeCenter.x) * rect.width, (eyeEdge.y - eyeCenter.y) * rect.height) * .5,
        facing,
        arrived,
        rendered,
      };
    }

    const nbCornersScratch: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3] = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ];

    let notebookFocusStarted = false;
    let notebookOpeningWide = false;
    let notebookReadyReported = false;

    function focusNotebook(durationMs: number) {
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      const aspect = w / Math.max(1, h);
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);

      // In portrait, show the full cover swing before moving in to the reading page.
      const isNarrow = w <= 768;
      const portrait = isPortraitNotebook(w, h);
      const { notebookVisit, reducedMotion } = stateRef.current;
      notebookOpeningWide = portrait && notebookVisit === 'approach' && !reducedMotion && notebookOpenProgress < 1;
      const singlePage = portrait && !notebookOpeningWide;
      const fillW = singlePage ? 0.89 : isNarrow ? 0.90 : 0.64;
      const fillH = isNarrow ? 0.72 : 0.68;
      const distForH = (NB_PAGE_D / fillH) / (2 * tanHalfFov);
      const distForW = ((singlePage ? NB_PAGE_W : NB_SPREAD_W) / (fillW * aspect)) / (2 * tanHalfFov);
      const distance = Math.max(distForH, distForW);

      const target = writingDesk.notebook.getSpreadWorldCenter(new THREE.Vector3());
      const { forward, up, right } = writingDesk.notebook.getSpreadBasis();
      writingDesk.notebook.setPenLayout(portrait ? 'below' : 'side');
      if (singlePage) {
        target.addScaledVector(right, NB_PAGE_W / 2 + .002);
        target.addScaledVector(forward, 0.014);
      } else if (!isNarrow) target.addScaledVector(forward, -.012);
      // Keep a slight forward tilt so the page edges and cover stay visible.
      const pos = target
        .clone()
        .addScaledVector(up, distance * (portrait || !isNarrow ? .983 : .968))
        .addScaledVector(forward, distance * (portrait || !isNarrow ? .184 : .245));
      transitionTo(pos, target, durationMs, false, true);
      notebookFocusStarted = true;
    }

    function frameClosingNotebook(duration: number) {
      const target = writingDesk.notebook.getSpreadWorldCenter(new THREE.Vector3());
      const { forward, up, right } = writingDesk.notebook.getSpreadBasis();
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const distance = Math.max(NB_PAGE_D / (.63 * 2 * tangent), (NB_PAGE_W + .018) / (.72 * 2 * tangent * camera.aspect));
      target.addScaledVector(right, .012);
      const position = target.clone().addScaledVector(up, distance * .97).addScaledVector(forward, distance * .243);
      transitionTo(position, target, duration, false, true);
    }

    function projectNotebook(): NotebookSpreadProjection | null {
      const rect = renderer.domElement.getBoundingClientRect();
      if (contextLost || camAnim.active || notebookOpenProgress < .999 || rect.width <= 0 || rect.height <= 0) return null;
      camera.updateMatrixWorld();
      if (isPortraitNotebook(rect.width, rect.height)) {
        writingDesk.notebook.getReadingPageWorldCorners(nbCornersScratch);
      } else {
        writingDesk.notebook.getSpreadWorldCorners(nbCornersScratch);
      }
      const projected = nbCornersScratch.map((corner) => {
        const ndc = corner.clone().project(camera);
        return new DOMPointReadOnly(
          rect.left + (ndc.x * 0.5 + 0.5) * rect.width,
          rect.top + (-ndc.y * 0.5 + 0.5) * rect.height
        );
      }) as [DOMPointReadOnly, DOMPointReadOnly, DOMPointReadOnly, DOMPointReadOnly];

      const topW = Math.hypot(projected[1].x - projected[0].x, projected[1].y - projected[0].y);
      const botW = Math.hypot(projected[2].x - projected[3].x, projected[2].y - projected[3].y);
      const leftH = Math.hypot(projected[3].x - projected[0].x, projected[3].y - projected[0].y);
      const rightH = Math.hypot(projected[2].x - projected[1].x, projected[2].y - projected[1].y);
      const ribbon = writingDesk.notebook.getRibbonWorldPoint(new THREE.Vector3()).project(camera);
      const penTail = new THREE.Vector3();
      const penTip = new THREE.Vector3();
      writingDesk.notebook.getPenWorldEndpoints(penTail, penTip);
      penTail.project(camera);
      penTip.project(camera);
      const pen = computePenScreenBounds(
        { x: rect.left + (.5 + penTail.x * .5) * rect.width, y: rect.top + (.5 - penTail.y * .5) * rect.height, ndcZ: penTail.z },
        { x: rect.left + (.5 + penTip.x * .5) * rect.width, y: rect.top + (.5 - penTip.y * .5) * rect.height, ndcZ: penTip.z },
        window.innerWidth,
        window.innerHeight,
      );
      return {
        quad: projected,
        ribbon: { x: rect.left + (.5 + ribbon.x * .5) * rect.width, y: rect.top + (.5 - ribbon.y * .5) * rect.height },
        pulseRibbon: writingDesk.notebook.pulseRibbon,
        pen,
        triggerPenClick: writingDesk.notebook.triggerPenClick,
        widthPx: (topW + botW) * 0.5,
        heightPx: (leftH + rightH) * 0.5,
      };
    }

    let afterNotebookDraw: (() => void) | undefined;
    let notebookTurning = false;
    const setNotebookTurn: NotebookTurnFrame = (progress, direction, ink, grip, afterDraw) => {
      notebookTurning = progress > 0 && progress < 1;
      writingDesk.notebook.setPageTurn(progress, direction, ink, grip);
      if (afterDraw) {
        const prev = afterNotebookDraw;
        afterNotebookDraw = prev ? () => { prev(); afterDraw(); } : afterDraw;
      }
    };

    let notebookOpenProgress = 0;
    const notebookCover = { from: 0, to: 0, start: 0, duration: 0 };
    let notebookReframeAt: number | null = null;

    const screenCorners = [
      new THREE.Vector3(-.675, .38, 0), new THREE.Vector3(.675, .38, 0),
      new THREE.Vector3(.675, -.38, 0), new THREE.Vector3(-.675, -.38, 0),
    ];
    const occlusionSamples = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-.52, .27, 0),
      new THREE.Vector3(.52, .27, 0),
      new THREE.Vector3(.52, -.27, 0),
      new THREE.Vector3(-.52, -.27, 0),
    ];
    // Solid room geometry & furniture that can physically occlude the TV screen from the camera
    const occluderRoots: THREE.Object3D[] = [
      wallFarGroup,
      wallLeftGroup,
      wallRightGroup,
      lounge.chair,
      lounge.stool,
      lighting.floorLamp,
      sideTableTop,
      sideTableStem,
      plants.floorPlant,
      cozyBed.bed,
      writingDesk.desk,
      dChair,
      telescopeGroup,
      booksGallery.bookcaseGroup,
    ];
    const occlusionRay = new THREE.Raycaster();
    const screenCenterW = new THREE.Vector3();
    const screenNormalW = new THREE.Vector3();
    const toCamW = new THREE.Vector3();
    const sampleW = new THREE.Vector3();
    const viewPos = new THREE.Vector3();

    function isScreenOccluded(): boolean {
      const visibleOccluders = occluderRoots.filter((obj) => obj.visible);
      if (visibleOccluders.length === 0) return false;
      let blockedCount = 0;
      for (let i = 0; i < occlusionSamples.length; i++) {
        sampleW.copy(occlusionSamples[i]);
        tvScreen.localToWorld(sampleW);
        toCamW.copy(sampleW).sub(camera.position);
        const distToScreen = toCamW.length();
        if (distToScreen <= 0.15) continue;
        toCamW.divideScalar(distToScreen);
        occlusionRay.set(camera.position, toCamW);
        occlusionRay.near = 0.05;
        occlusionRay.far = distToScreen - 0.05;
        const hits = occlusionRay.intersectObjects(visibleOccluders, true);
        let sampleBlocked = false;
        for (const hit of hits) {
          const mat = (hit.object as THREE.Mesh).material as THREE.Material | undefined;
          if (hit.object.visible && (!mat || !mat.transparent || mat.opacity > 0.4)) {
            sampleBlocked = true;
            break;
          }
        }
        if (sampleBlocked) {
          blockedCount += 1;
          // With pixel-perfect WebGL NoBlending occlusion, partial furniture (like the floor lamp)
          // naturally occludes the video in front! Only pause if substantially blocked (>= 4/5 samples).
          if (blockedCount >= 4) return true;
        }
      }
      return false;
    }

    function projectTv(): TvScreenProjection | null {
      // 1. Cutaway wall check: never project a floating TV when wallNearGroup is hidden!
      if (!wallNearGroup.visible) return null;

      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;

      tvScreen.updateWorldMatrix(true, false);
      camera.updateMatrixWorld();

      // 2. True 3D backface culling using the screen mesh's actual world front normal
      tvScreen.getWorldPosition(screenCenterW);
      screenNormalW.set(0, 0, 1).transformDirection(tvScreen.matrixWorld).normalize();
      toCamW.copy(camera.position).sub(screenCenterW).normalize();
      if (screenNormalW.dot(toCamW) <= 0.08) return null;

      // 3. Camera near-plane check: prevent NDC blow-up if any corner is behind the camera
      const projectedCorners: DOMPointReadOnly[] = [];
      for (const corner of screenCorners) {
        sampleW.copy(corner);
        tvScreen.localToWorld(sampleW);
        viewPos.copy(sampleW).applyMatrix4(camera.matrixWorldInverse);
        if (viewPos.z >= -camera.near - 0.02) return null;
        sampleW.project(camera);
        projectedCorners.push(
          new DOMPointReadOnly(
            rect.left + (sampleW.x / 2 + 0.5) * rect.width,
            rect.top + (0.5 - sampleW.y / 2) * rect.height
          )
        );
      }

      const quad = projectedCorners as unknown as ScreenQuad;
      // 4. Positive 2D winding check: guarantees zero mirrored or reversed projection
      const metrics = measureScreenQuad(quad);
      if (!metrics.windingPositive) return null;

      // 5. True 3D raycast occlusion check when viewing from the room (at a distance)
      const occluded = stateRef.current.tvVisit === 'idle' ? isScreenOccluded() : false;

      return {
        quad,
        frontFacing: true,
        occluded,
        inFrustum: metrics.inFrustum,
        minWidthPx: metrics.minWidthPx,
        minHeightPx: metrics.minHeightPx,
      };
    }

    const projVec = new THREE.Vector3();
    const projectHotspot = (id: HotspotId): { x: number; y: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      projVec.copy(getHotspotWorldPos(id, stateRef.current.liliSpot, liveLiliPosRef.current)).project(camera);
      if (projVec.z > 1) return null;
      return {
        x: Math.max(76, Math.min(rect.width - 76, rect.left + (projVec.x * 0.5 + 0.5) * rect.width)),
        y: Math.max(72, Math.min(rect.height - 90, rect.top + (-projVec.y * 0.5 + 0.5) * rect.height)),
      };
    };

    // Keep liliVisitLight.visible = true permanently (intensity = 0 when idle) to avoid Three.js full-scene shader recompilation!
    const liliVisitLight = new THREE.PointLight('#f8dfc7', 0, 1.65, 2);
    scene.add(liliVisitLight);
    let framedLiliAt: THREE.Vector3 | undefined;
    const visibilityRay = new THREE.Raycaster();
    function focusLili(durationMs: number) {
      const body = liliAgent.worldPos;
      const low = lili.anim.state === 'sleep' || lili.anim.state === 'lie' || lili.anim.state === 'settle_sleep';
      const portrait = camera.aspect < .85;
      const subjectHeight = low ? .10 : lili.anim.state === 'sit' ? .14 : .17;
      const focus = body.clone().add(new THREE.Vector3(0, subjectHeight, 0));
      const head = new THREE.Vector3();
      const back = new THREE.Vector3();
      lili.getPettingPoints(head, back);
      if (head.distanceTo(body) < .5) focus.lerp(head, .22);
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const distance = Math.max(1.08, (low ? .58 : .52) / (2 * tangent * camera.aspect * .74));
      const heading = Math.atan2(-body.z, -body.x);
      let best = Infinity;
      let position = focus.clone().add(new THREE.Vector3(distance, .6, 0));
      roomRoot.updateMatrixWorld(true);
      for (const turn of [0, .52, -.52, 1.05, -1.05, 1.58, -1.58]) {
        const angle = heading + turn;
        const candidate = focus.clone().add(new THREE.Vector3(Math.cos(angle) * distance,
          distance * (low ? .59 : .43), Math.sin(angle) * distance));
        if (Math.abs(candidate.x) > ROOM_W / 2 - .09 || Math.abs(candidate.z) > ROOM_D / 2 - .09) continue;
        let score = Math.abs(turn);
        for (const point of [focus, head, back]) {
          if (point.distanceTo(body) > .52) continue;
          const ray = point.clone().sub(candidate);
          visibilityRay.far = Math.max(.01, ray.length() - .025);
          visibilityRay.set(candidate, ray.normalize());
          if (visibilityRay.intersectObjects(liliOccluders, false).length) score += 12;
        }
        if (score < best) { best = score; position = candidate; }
      }
      liliPreviousMin ??= controls.minDistance;
      controls.minDistance = .64;
      framedLiliAt = body.clone();
      // Reserve the bottom of the frame for Zuckerwatte's companion dock so her paws & props stay clear!
      focus.y -= distance * tangent * (portrait ? .24 : .18);
      transitionTo(position, focus, durationMs);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      const asp = w / Math.max(1, h);
      if (cabinetPhase === 'closed' && gallery.state.phase !== 'returning') camera.fov = asp < 0.85 ? 42 : 35;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      if (stateRef.current.zoomTarget === 'telescope') {
        const remaining = telescopeFramed ? Math.max(0, camAnim.startMs + camAnim.durationMs - performance.now()) : TELESCOPE_APPROACH_MS;
        focusTelescope(stateRef.current.reducedMotion ? 0 : remaining);
      }
      const notebookVisit = stateRef.current.notebookVisit;
      if (notebookVisit === 'open') focusNotebook(0);
      else if (notebookVisit === 'approach') {
        const remaining = notebookFocusStarted
          ? Math.max(0, camAnim.startMs + camAnim.durationMs - performance.now())
          : NOTEBOOK_APPROACH_MS;
        focusNotebook(stateRef.current.reducedMotion ? 0 : remaining);
      }
      if (libraryPhase === 'open') frameLibrary(0);
      else if (libraryPhase === 'approach') frameLibrary(Math.max(0, camAnim.startMs + camAnim.durationMs - performance.now()));
      const visit = gallery.state;
      if (visit.phase !== 'idle' && visit.phase !== 'returning') {
        frameGallery(visit.detail, visit.phase === 'approaching' && camAnim.active
          ? Math.max(0, camAnim.startMs + camAnim.durationMs - performance.now()) : 0);
      }
      if (monitorPhase === 'open') frameMonitor(0);
      else if (monitorPhase === 'approach') frameMonitor(Math.max(0, camAnim.startMs + camAnim.durationMs - performance.now()));
      if (cabinetPhase === 'open') { frameCabinet(0); projectCabinetTags(); }
      else if (cabinetPhase === 'approach') frameCabinet(Math.max(0, camAnim.startMs + camAnim.durationMs - performance.now()));
      controls.rotateSpeed = w < 768 ? 0.72 : 0.85;
      controls.maxDistance = asp < 0.95 ? 24 : asp > 1.85 || h < 480 ? 16.5 : 14.2;
      if (visit.phase !== 'idle') {
        controls.maxDistance = Math.max(controls.maxDistance, visit.origin.pos.distanceTo(visit.origin.target));
      }
      if (
        stateRef.current.tvVisit === 'idle' &&
        stateRef.current.notebookVisit === 'idle' &&
        !gallery.engaged &&
        cabinetPhase === 'closed' && monitorPhase === 'idle' && libraryPhase === 'idle' &&
        !savedCamRef.current &&
        !stateRef.current.zoomTarget &&
        !userOrbitedRef.current &&
        !stateRef.current.activeTapeTitle
      ) {
        const fit = getResponsivePreset(VIEW_CAMERAS[stateRef.current.viewMode], w, h);
        transitionTo(fit.pos, fit.target, 0);
      }
      if (stateRef.current.zoomTarget === 'tv' && !camAnim.active) focusTv(0);
      if (stateRef.current.zoomTarget === 'lili') focusLili(0);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // ================= ANIMATION LOOP (PAUSED AT 0% CPU IN 2D OR INACTIVE TAB!) =================
    let lastLiliStatus = '';
    let rafId = 0;
    let characterLoadFrame = 0;
    let disposed = false;
    let catPhysics: Awaited<ReturnType<typeof import('../engine/physics/ZuckerwatteFloorPhysics').createZuckerwatteFloorPhysics>> | undefined;
    if (import.meta.env.DEV && new URLSearchParams(location.search).get('catPhysics') === '1') {
      void import('../engine/physics/ZuckerwatteFloorPhysics').then(({ createZuckerwatteFloorPhysics }) => {
        if (disposed) return;
        return createZuckerwatteFloorPhysics({
          floor: floorTop, rug: rugMesh, bed: cozyBed.bed, loungeChair: lounge.chair,
          footstool: lounge.stool, desk: writingDesk.desk, deskChair: dChair, sideTable: sideTableStem,
        }).then(physics => {
          if (disposed) physics.dispose();
          else {
            catPhysics = physics;
            liliAgent.floorMotion = physics.move;
          }
        });
      }).catch((error: unknown) => {
        if (!disposed) console.warn('Zuckerwatte physics unavailable. Using the existing walk.', error);
      });
    }

    const sceneBuiltMs = Math.round(performance.now() - sceneStart);
    onLoadProgressRef.current?.(52);
    let compiledReady = false;
    let contextLost = false;
    let diagnostics: ReturnType<typeof import('../lib/roomPerformanceDiagnostics').createRoomPerformanceDiagnostics> | undefined;
    if (import.meta.env.DEV) {
      void import('../lib/roomPerformanceDiagnostics').then(({ createRoomPerformanceDiagnostics }) => {
        if (disposed) return;
        diagnostics = createRoomPerformanceDiagnostics(renderer);
        diagnostics.mark(`Scene built in ${sceneBuiltMs} ms`);
        if (compiledReady) diagnostics.mark('First room frame already visible');
      });
    }
    let needsImmediateSnap = true;
    let lastTvDraw = -1;
    let lastWallMask = -1;
    let pendingWallShadow = false;
    let lastSunMoving = false;
    let lastSunShadowMs = 0;
    let lastTvPowered: boolean | undefined;
    let lastTvChannel: TvChannel | undefined;
    let lastTvTapeTitle: string | null | undefined = undefined;
    let lastLiliSpot: LiliSpot | null = null;
    let lastPhaseRendered: TimePhase | null = null;
    let lastExtPhase: TimePhase = stateRef.current.timePhase;
    let lastExtDec: boolean = stateRef.current.isDecember;
    let lastFrameMs = performance.now();
    let lastScheduleMs = lastFrameMs;
    const camOffset = new THREE.Vector3();
    const cabinetLightScratch = new THREE.Vector3();
    const lastCamPos = new THREE.Vector3().copy(camera.position);
    const lastCamQuat = new THREE.Quaternion().copy(camera.quaternion);
    const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    const hoverScaleEntries = Object.entries(hoverScaleTargets).filter(
      (entry): entry is [HotspotId, THREE.Object3D] => Boolean(entry[1]),
    );
    const startMs = performance.now();

    const renderSingleFrame = (immediate = false) => {
      const nowMs = performance.now();
      const rawDtMs = nowMs - lastFrameMs;
      const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
      lastFrameMs = nowMs;
      const t = (nowMs - startMs) / 1000;
      const st = stateRef.current;
      const phase = TIME_PHASES[st.timePhase];
      const reduced = st.reducedMotion;
      const telescopeLocked = st.zoomTarget === 'telescope' || (telescopeFramed && st.hasOverlay);

      // Pause 60fps 3D room rendering when fully covered by non-spatial overlays (Turntable, Guestbook, etc.)
      if (st.hasOverlay && st.tvVisit === 'idle' && st.notebookVisit === 'idle' && !telescopeLocked && !camAnim.active && !immediate) {
        return;
      }

      // Fast path while inside the telescope lens: skip all hidden room simulation (Lili AI, TV, atmosphere, monitor)
      if (st.zoomTarget === 'telescope' && telescopeFramed && !camAnim.active && telescopeWorld && container) {
        const width = Math.max(1, container.clientWidth);
        const height = Math.max(1, container.clientHeight);
        telescopeWorld.prepare(nowMs, true, reduced, width, height);
        renderer.render(telescopeWorld.scene, telescopeWorld.camera);
        updateTelescopeOptics(true, true);
        if (import.meta.env.DEV) diagnostics?.sample(rawDtMs, qualityMonitor.getProfile());
        return;
      }

      if (notebookReframeAt !== null && nowMs >= notebookReframeAt) {
        if (st.notebookVisit === 'close' && !reduced) {
          frameClosingNotebook(Math.max(0, NOTEBOOK_CLOSE_MS - 174 - (nowMs - notebookReframeAt)));
        }
        notebookReframeAt = null;
      }

      const notebookApproaching = st.notebookVisit === 'approach';
      // Smooth C2 quintic S-curve camera transition (zero start/end jolt, spherical arc for wide orbits!)
      let camAnimJustFinished = false;
      if (camAnim.active) {
        const progress = (nowMs - camAnim.startMs) / camAnim.durationMs;
        if ((immediate && !notebookApproaching) || reduced || camAnim.durationMs <= 16 || progress >= 1) {
          camera.position.copy(camAnim.toPos);
          controls.target.copy(camAnim.toTarget);
          camAnim.active = false;
          camAnim.useSpherical = false;
          camAnimJustFinished = true;
        } else {
          const eased = easeInOutQuintic(progress);
          controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, eased);
          if (camAnim.useSpherical) {
            camSphericalScratch.radius = THREE.MathUtils.lerp(camAnim.fromSpherical.radius, camAnim.toSpherical.radius, eased);
            camSphericalScratch.phi = THREE.MathUtils.lerp(camAnim.fromSpherical.phi, camAnim.toSpherical.phi, eased);
            camSphericalScratch.theta = camAnim.fromSpherical.theta + camAnim.deltaTheta * eased;
            camOffsetScratch.setFromSpherical(camSphericalScratch);
            camera.position.copy(controls.target).add(camOffsetScratch);
          } else {
            camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, eased);
            if (camAnim.tvArc) camera.position.x += Math.sin(Math.PI * eased) * camAnim.tvArc;
          }
        }
      }
      const galleryArrival = camAnim.active ? undefined : gallery.arrive();
      if (galleryArrival?.destination === 'visit') setGalleryArrived(true);
      const tvLocked = telescopeLocked || st.tvVisit !== 'idle' || st.notebookVisit !== 'idle' || gallery.engaged || cabinetPhase !== 'closed' || monitorPhase !== 'idle' || libraryPhase !== 'idle';
      if (tvLocked) {
        if (controls.enabled) {
          syncControlsWithoutKick();
        }
        controls.enabled = false;
        camera.lookAt(controls.target);
      } else {
        controls.enabled = true;
        if (camAnim.active) {
          // Never let OrbitControls fight an active programmatic glide
          camera.lookAt(controls.target);
        } else if (camAnimJustFinished) {
          // Hand off seamlessly to OrbitControls with zero residual velocity kick
          syncControlsWithoutKick();
          camera.lookAt(controls.target);
        } else {
          // Frame-rate-independent damping so orbit/zoom feel is identically silky at 30, 60 & 120 Hz
          controls.dampingFactor = 1 - Math.exp(-7.5 * dt);
          controls.update();
        }
      }

      if (galleryArrival?.destination === 'room') restoreRoomFocus(galleryArrival.origin.focus);
      if (!camAnim.active && libraryPhase === 'approach') {
        libraryPhase = 'open';
        setLibraryVisit('open');
      }
      if (!camAnim.active && libraryPhase === 'return') finishLibrary(true);
      if (!camAnim.active && monitorPhase === 'approach') { monitorPhase = 'open'; setMonitorVisit('open'); }
      if (!camAnim.active && monitorPhase === 'return') finishMonitor();
      if (cabinetLens) {
        const progress = reduced ? 1 : THREE.MathUtils.clamp((nowMs - cabinetLens.started) / cabinetLens.duration, 0, 1);
        camera.fov = THREE.MathUtils.lerp(cabinetLens.from, cabinetLens.to, progress * progress * (3 - 2 * progress));
        camera.updateProjectionMatrix();
        if (progress === 1) cabinetLens = null;
      }
      const waiting = waitingForGift.current;
      if (waitingVisible !== waiting) {
        waitingVisible = waiting;
        giftCabinet.setWaiting(waiting);
        renderer.shadowMap.needsUpdate = true;
      }
      if (!camAnim.active && cabinetPhase === 'approach') {
        cabinetPhase = 'open';
        projectCabinetTags();
        setCabinetReady(true);
      }
      if (!camAnim.active && cabinetPhase === 'return') finishCabinet();

      if (cabinetPhase !== 'closed') {
        const desiredLetter = letterOpenRef.current ? 1 : 0;
        const nextLetter = reduced ? desiredLetter : THREE.MathUtils.damp(letterAmount, desiredLetter, 7.3, dt);
        const highlighted = highlightEnvelope.current && !letterOpenRef.current;
        if (Math.abs(letterAmount - nextLetter) > .0001 || envelopeHighlighted !== highlighted) {
          letterAmount = nextLetter;
          envelopeHighlighted = highlighted;
          giftCabinet.setLetter(letterAmount, highlighted);
          renderer.shadowMap.needsUpdate = true;
        }
        const a = reduced ? 1 : THREE.MathUtils.clamp((nowMs - leafMotion.started) / leafMotion.duration, 0, 1);
        const nextAmount = THREE.MathUtils.lerp(leafMotion.from, leafMotion.to, a * a * (3 - 2 * a));
        if (nextAmount !== leafAmount) {
          leafAmount = nextAmount;
          giftCabinet.setOpen(leafAmount);
          renderer.shadowMap.needsUpdate = true;
        }
      }

      camOffset.copy(camera.position).sub(controls.target);
      // Hysteresis band (0.54..0.72m) prevents cutaway walls from flickering or thrashing shadows near 90° orbit angles
      wallFarGroup.visible = immediate ? camOffset.z > -0.6 : (wallFarGroup.visible ? camOffset.z > -0.72 : camOffset.z > -0.54);
      wallNearGroup.visible = immediate ? camOffset.z < 0.6 : (wallNearGroup.visible ? camOffset.z < 0.72 : camOffset.z < 0.54);
      wallLeftGroup.visible = immediate ? camOffset.x > -0.6 : (wallLeftGroup.visible ? camOffset.x > -0.72 : camOffset.x > -0.54);
      wallRightGroup.visible = cabinetPhase === 'open' || (immediate ? camOffset.x < 0.6 : (wallRightGroup.visible ? camOffset.x < 0.72 : camOffset.x < 0.54));
      for (const gift of placedRoot.children) {
        const slot = gift.userData.giftSlot;
        gift.visible = slot === 'sill' || slot === 'desk' ? wallFarGroup.visible
          : slot === 'console' || slot === 'bookshelf' ? wallNearGroup.visible
          : slot === 'cabinet' || slot === 'poster' ? wallRightGroup.visible : true;
      }

      // Live animated cartoon right on the 3D TV screen (adaptive cadence, calm pacing, only when TV wall is visible!)
      const tvInterval = qualityMonitor.getProfile().tvIntervalSec;
      if (st.tvPowered !== lastTvPowered) {
        tvCanvasMat.emissiveIntensity = st.tvPowered ? .78 : 0;
        tvPowerMaterial.color.set(st.tvPowered ? '#f5cb91' : '#64605c');
      }
      const useCutout = Boolean(st.tvPowered && st.trailerLiveInRoom && wallNearGroup.visible && st.tvVisit !== 'open');
      const targetScreenMat = useCutout ? tvCutoutMat : tvCanvasMat;
      if (tvScreen.material !== targetScreenMat) {
        tvScreen.material = targetScreenMat;
      }
      const tvStateDirty =
        st.tvPowered !== lastTvPowered ||
        st.tvChannel !== lastTvChannel ||
        st.activeTapeTitle !== lastTvTapeTitle;
      const dragging = activePointers.size > 0;
      if (wallNearGroup.visible && (tvStateDirty || immediate || (!dragging && st.tvPowered && !st.activeTapeTitle && st.tvVisit !== 'open' && !reduced && t - lastTvDraw > tvInterval))) {
        if (!st.tvPowered) {
          tvCtx.fillStyle = '#101013';
          tvCtx.fillRect(0, 0, 320, 180);
        } else if (st.activeTapeTitle) {
          // Depth-tested 3D VHS screen fallback when trailer is paused/occluded/too small in the room
          const grad = tvCtx.createLinearGradient(0, 0, 0, 180);
          grad.addColorStop(0, '#221c18');
          grad.addColorStop(1, '#121010');
          tvCtx.fillStyle = grad;
          tvCtx.fillRect(0, 0, 320, 180);
          tvCtx.fillStyle = 'rgba(240, 210, 165, 0.06)';
          for (let sy = 0; sy < 180; sy += 4) tvCtx.fillRect(0, sy, 320, 1);
          tvCtx.fillStyle = '#d4a36a';
          tvCtx.font = '600 11px monospace';
          tvCtx.textAlign = 'center';
          tvCtx.fillText('VHS · ON AIR', 160, 68);
          tvCtx.fillStyle = '#f5ead6';
          tvCtx.font = '600 17px Georgia, serif';
          tvCtx.fillText(st.activeTapeTitle.slice(0, 26), 160, 98);
          tvCtx.fillStyle = 'rgba(235, 220, 198, 0.68)';
          tvCtx.font = '500 10px monospace';
          tvCtx.fillText('CLICK TV TO WATCH', 160, 126);
        } else {
          renderTvCartoonFrame(tvCtx, 320, 180, st.tvChannel, tvCartoonClock(nowMs, reduced));
        }
        lastTvPowered = st.tvPowered;
        lastTvChannel = st.tvChannel;
        lastTvTapeTitle = st.activeTapeTitle;
        tvTex.needsUpdate = true;
        lastTvDraw = t;
      }

      if (st.timePhase !== lastExtPhase || st.isDecember !== lastExtDec) {
        paintExteriorLayers(st.timePhase, st.isDecember, true);
        lastExtPhase = st.timePhase;
        lastExtDec = st.isDecember;
      }
      // Spread exterior canvas repaints across frames (1 layer per frame) to avoid 1-second hitching
      if (exteriorQueue.length > 0 && !camAnim.active) {
        exteriorQueue.shift()?.();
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
      if (phaseChanged || immediate) {
        const mirrorTints: Record<TimePhase, { color: string; emissive: string; intensity: number }> = {
          morning: { color: '#eaf1f5', emissive: '#c8d6df', intensity: 0.24 },
          afternoon: { color: '#eff4f7', emissive: '#d6e2ea', intensity: 0.28 },
          twilight: { color: '#8f9eb5', emissive: '#6e5a4d', intensity: 0.22 },
          midnight: { color: '#5c6b82', emissive: '#594230', intensity: 0.18 },
        };
        const mt = mirrorTints[st.timePhase];
        mirrorMat.color.set(mt.color);
        mirrorMat.emissive.set(mt.emissive);
        mirrorMat.emissiveIntensity = mt.intensity;
      }
      const sunMoved = atmosphere.update(reduced ? 0 : t, st.timePhase, immediate || reduced, st.notebookVisit !== 'idle' && st.notebookVisit !== 'return');
      const wallMask =
        (wallFarGroup.visible ? 1 : 0) |
        (wallNearGroup.visible ? 2 : 0) |
        (wallLeftGroup.visible ? 4 : 0) |
        (wallRightGroup.visible ? 8 : 0);
      const sunJustSettled = lastSunMoving && !sunMoved;
      lastSunMoving = sunMoved;
      const sunShadowDue = sunMoved && (immediate || nowMs - lastSunShadowMs >= 110);
      const wallChanged = wallMask !== lastWallMask;
      if (wallChanged) {
        lastWallMask = wallMask;
        if (activePointers.size > 0 && !immediate) {
          pendingWallShadow = true;
        } else {
          renderer.shadowMap.needsUpdate = true;
          pendingWallShadow = false;
        }
      } else if (pendingWallShadow && activePointers.size === 0) {
        renderer.shadowMap.needsUpdate = true;
        pendingWallShadow = false;
      }
      if (sunShadowDue || sunJustSettled || st.liliSpot !== lastLiliSpot) {
        if (dragging && !immediate && st.liliSpot === lastLiliSpot) {
          pendingWallShadow = true;
        } else {
          renderer.shadowMap.needsUpdate = true;
          if (sunShadowDue) lastSunShadowMs = nowMs;
          lastLiliSpot = st.liliSpot;
        }
      }

      if (!notebookApproaching) {
        notebookFocusStarted = false;
        notebookReadyReported = false;
      }
      if (st.notebookVisit === 'idle' || st.notebookVisit === 'return') {
        writingDesk.notebook.setPenLayout('side');
      }
      const notebookAtDestination = notebookApproaching && notebookFocusStarted && !camAnim.active;
      const notebookTarget = st.notebookVisit === 'open' || (notebookApproaching && (notebookAtDestination || notebookCover.to === 1)) ? 1 : 0;
      if (notebookCover.to !== notebookTarget) {
        notebookCover.from = notebookOpenProgress;
        notebookCover.to = notebookTarget;
        notebookCover.start = nowMs + (notebookTarget === 1 ? 120 : notebookOpenProgress > .9 ? 65 : 0);
        notebookCover.duration = notebookTarget === 1 ? NOTEBOOK_OPEN_MS : NOTEBOOK_CLOSE_MS - 95;
        if (notebookTarget === 0 && notebookCover.from > .95 && st.notebookVisit === 'close' && !reduced
            && isPortraitNotebook(renderer.domElement.clientWidth, renderer.domElement.clientHeight)) {
          notebookReframeAt = nowMs + 174;
        }
      }
      if (notebookOpenProgress !== notebookTarget) {
        const snap = reduced || (notebookTarget === 0 && immediate) || st.notebookVisit === 'return';
        const amount = snap ? 1 : THREE.MathUtils.clamp((nowMs - notebookCover.start) / notebookCover.duration, 0, 1);
        const progress = THREE.MathUtils.lerp(notebookCover.from, notebookTarget, amount);
        if (progress !== notebookOpenProgress) {
          notebookOpenProgress = progress;
          writingDesk.notebook.setOpenProgress(progress);
        }
      }

      if (st.notebookVisit !== 'idle') writingDesk.notebook.updateRibbon(nowMs);
      if (st.notebookVisit !== 'idle' || writingDesk.notebook.isPenAnimating()) writingDesk.notebook.updatePen(nowMs);

      // Update lamps/candles & desk coffee steam only when visible or when time phase shifts.
      if (immediate || phaseChanged || !reduced) {
        lighting.update(reduced ? 0 : t, phase.lampGlow);
        if (wallFarGroup.visible || immediate || phaseChanged) {
          writingDesk.update(reduced ? 0 : t, phase.lampGlow);
        }
        lastPhaseRendered = st.timePhase;
      }

      // Calm slow ambient sway & interactive botanical spring animations
      if (!reduced) {
        lighting.lanternGroup.rotation.z = Math.sin(t * 0.42) * 0.018;
      } else {
        lighting.lanternGroup.rotation.z = 0;
      }
      const plantHover = !st.hasOverlay && isPlantId(hoveredIdRef.current) ? hoveredIdRef.current : null;
      plantAnimator.setHover(plantHover);
      plantAnimator.update(rawDtMs / 1000, t, reduced, wallNearGroup.visible, wallFarGroup.visible);

      const doorHovered =
        wallLeftGroup.visible &&
        !st.hasOverlay &&
        (hoveredIdRef.current === 'door' || doorCueHoveredRef.current);
      roomDoor.update(rawDtMs / 1000, t, doorHovered, phase.lampGlow, reduced);
      syncDoorCue();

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

      const collectibleDt = THREE.MathUtils.clamp(rawDtMs / 1000, .001, .09);
      const collectibleWasActive = collectible.active;
      const spideyHovered = !collectible.active && wallNearGroup.visible && !st.hasOverlay && hoveredIdRef.current === 'spiderman';
      collectible.setHover(spideyHovered, camera);
      if (collectible.update(collectibleDt, camera, reduced)) renderer.shadowMap.needsUpdate = true;
      if (collectibleWasActive && !collectible.active) setCollectiblePlaying(false);
      syncSpideyBubble();
      collectible.actor.visible = wallNearGroup.visible || collectible.active;
      collectibleHit.visible = wallNearGroup.visible && !collectible.active;

      // Subtle damped hover/focus scale breath on discrete interactive 3D objects
      const activeHover = hoveredIdRef.current;
      for (let i = 0; i < hoverScaleEntries.length; i++) {
        const [hid, obj] = hoverScaleEntries[i];
        const goalScale = activeHover === hid && !reduced ? 1.022 : 1.0;
        if (Math.abs(goalScale - obj.scale.x) > 0.0002) {
          const s = obj.scale.x + (goalScale - obj.scale.x) * Math.min(1, dt * 7);
          obj.scale.setScalar(s);
        }
      }

      // If the visitor explicitly clicked a spot button inside Lili's popover, command real walking & jumping!
      if (st.liliSpot !== lastCommandedSpot) {
        lastCommandedSpot = st.liliSpot;
        liliAgent.commandGoToLegacySpot(st.liliSpot);
      }

      // Autonomous behavior, needs & room navigation (always advances independently of camera/UI!)
      const canInteract = liliCanInteract();
      if (st.isPlayingMusic && !liliHeardMusic) {
        const dx = ttPlinth.position.x - liliAgent.worldPos.x;
        const dz = ttPlinth.position.z - liliAgent.worldPos.z;
        if (Math.hypot(dx, dz) < 3.4) {
          const angle = Math.atan2(-dz, dx) - liliAgent.yaw;
          lili.anim.noticeSound(Math.atan2(Math.sin(angle), Math.cos(angle)));
          if (lili.anim.state !== 'sleep') showCatThoughtCategory('music', 3400);
        }
      }
      liliHeardMusic = st.isPlayingMusic;

      // Sync active trick, laser pointer & audio/thought cues cleanly!
      lili.anim.setTrick(st.liliAction === 'trick' ? st.liliTrick : null);
      liliAgent.setActiveTrick(st.liliAction === 'trick' ? st.liliTrick : null);

      if (st.liliAction !== lastLiliActionSeen || st.liliTrick !== lastLiliTrickSeen) {
        lastLiliActionSeen = st.liliAction;
        lastLiliTrickSeen = st.liliTrick;
        sneezeSoundPlayed = false;
        greebleSparkPlayed = false;
        feedCrunchTimer = 0.25;
        if (st.liliAction === 'pet') {
          liliVoice.prepare();
          showCatThoughtCategory('pet', 4000);
        } else if (st.liliAction === 'feed') {
          liliVoice.playCrunch();
          showCatThoughtCategory('feed', 4200);
        } else if (st.liliAction === 'play') {
          liliVoice.playChirp();
          showCatThoughtCategory('play', 4400);
        } else if (st.liliAction === 'laser') {
          liliVoice.playEkEk();
          laserUserMovedAt = 0;
          showCatThoughtCategory('laser_start', 3600);
        } else if (st.liliAction === 'trick' && st.liliTrick) {
          if (st.liliTrick === 'zoomies') {
            liliVoice.playChirp();
            catFx.triggerExclaim();
          } else if (st.liliTrick === 'biscuits') {
            liliVoice.prepare();
          } else if (st.liliTrick === 'belly_flop') {
            liliVoice.playChirp();
          }
          const tMsg = getTrickTimedThought(st.liliTrick, 0, ++catThoughtSeed);
          if (tMsg) showCatThought(tMsg, 2600);
        }
      }

      // Autonomous figure-8 teasing laser dot whenever pointer hasn't recently steered it
      let activeLaserPos: THREE.Vector3 | null = null;
      if (st.liliAction === 'laser') {
        if (nowMs - laserUserMovedAt > 1400) {
          const base = liliAgent.worldPos;
          const angle = t * 1.35;
          const rad = liliAgent.currentSurface === 'floor' ? 0.62 : 0.36;
          const lx = THREE.MathUtils.clamp(base.x + Math.cos(angle) * rad, rx(1.05), rx(4.25));
          const lz = THREE.MathUtils.clamp(base.z + Math.sin(angle * 2) * rad * 0.58, rz(1.25), rz(4.85));
          const ly = catContact(lx, lz) ?? base.y;
          laserTargetWorld.set(lx, ly, lz);
        }
        activeLaserPos = laserTargetWorld;
        liliAgent.setLaserTarget(laserTargetWorld);
      } else {
        liliAgent.setLaserTarget(null);
      }

      // Timed comedy cues during active tricks & feeding
      if (st.liliAction === 'feed' && !reduced) {
        feedCrunchTimer -= rawDtMs / 1000;
        if (feedCrunchTimer <= 0) {
          liliVoice.playCrunch();
          feedCrunchTimer = 1.05;
        }
      }
      if (st.liliAction === 'trick' && st.liliTrick) {
        const tt = lili.anim.trickTime;
        const timedThought = getTrickTimedThought(st.liliTrick, tt, catThoughtSeed);
        if (timedThought && timedThought !== catThoughtText) {
          showCatThought(timedThought, 2400);
        }
        if (st.liliTrick === 'sneeze' && !sneezeSoundPlayed && tt >= 1.88) {
          sneezeSoundPlayed = true;
          liliVoice.playSneeze();
          catFx.triggerExclaim();
        }
        if (st.liliTrick === 'zoomies' && !greebleSparkPlayed && tt >= 2.15) {
          greebleSparkPlayed = true;
          catFx.triggerExclaim();
          liliVoice.playEkEk();
        }
      }

      // Cross-object comedy: Zuckerwatte notices Spider-Man swinging!
      if (collectible.active && !spideyNoticedThisSwing && lili.anim.state !== 'sleep') {
        spideyNoticedThisSwing = true;
        catFx.triggerExclaim();
        showCatThoughtCategory('spidey', 4200);
      } else if (!collectible.active) {
        spideyNoticedThisSwing = false;
      }
      // Preserve timing at lower mobile frame rates and apply bone transforms only once per frame.
      const catElapsed = Math.min(.1, Math.max(.001, rawDtMs / 1000)) * (import.meta.env.DEV ? labSpeed : 1);
      const catSteps = Math.ceil(catElapsed * 30);
      const catDt = catElapsed / catSteps;
      const advanceLili = () => {
        const previousYaw = liliAgent.yaw;
        liliAgent.timePhase = st.timePhase;
        if (!import.meta.env.DEV || labAutonomous) liliAgent.update(catDt, lili.anim, st.liliAction, reduced, canInteract);
        if (import.meta.env.DEV && labTransition) {
          labTransition.remaining -= catDt;
          if (labTransition.remaining <= 0) {
            lili.anim.setState(labTransition.to);
            labTransition = undefined;
          }
        }
        const turn = liliAgent.yaw - previousYaw;
        lili.anim.setMotionContext(Math.atan2(Math.sin(turn), Math.cos(turn)) / catDt,
          liliAgent.activity === 'window_watching', liliAgent.wakeProgress, liliAgent.routeYaw);
      };
      const catAction = (): LiliAction => st.liliAction === 'idle' && liliAgent.activity === 'playing' ? 'play' : st.liliAction;
      for (let i = 1; i < catSteps; i++) {
        advanceLili();
        lili.update(t, catDt, catAction(), reduced, false);
      }
      advanceLili();
      liliGroup.position.copy(liliAgent.worldPos);
      liliGroup.rotation.y = liliAgent.yaw;
      liveLiliPosRef.current.copy(liliAgent.worldPos);
      const viewingCat = st.zoomTarget === 'lili';
      if (viewingCat) {
        const status = liliAgent.getStatusLine(lili.anim);
        if (status !== lastLiliStatus) {
          lastLiliStatus = status;
          onLiliStatus(status);
        }
        // Keep the frame still while the cat moves. Reframe only after
        // she settles at a different location.
        if (!camAnim.active && liliAgent.stationary &&
          framedLiliAt && framedLiliAt.distanceToSquared(liliAgent.worldPos) > .36) focusLili(reduced ? 0 : 780);
      }
      // Reuse liliVisitLight (zero extra PointLights!) to warmly illuminate the open cabinet interior at dusk/night
      const cabinetLit = cabinetPhase !== 'closed' && leafAmount > 0.02;
      if (cabinetLit) {
        liliVisitLight.color.set('#ffe4be');
        liliVisitLight.distance = 2.6;
        liliVisitLight.intensity = 1.45 * leafAmount;
        liliVisitLight.position.copy(giftCabinet.worldAt(cabinetLightScratch.set(0, 1.85, .52)));
      } else {
        liliVisitLight.color.set('#f8dfc7');
        liliVisitLight.distance = 1.65;
        liliVisitLight.intensity = viewingCat && (st.timePhase === 'midnight' || st.timePhase === 'twilight') ? .62 : 0;
        if (liliVisitLight.intensity > 0) {
          liliVisitLight.position.copy(liliAgent.worldPos).lerp(camera.position, .30);
          liliVisitLight.position.y += .16;
        }
      }

      // Optimize skeletal GPU updates when Lili is outside the camera frustum without breaking logical state
      camera.updateMatrixWorld();
      liliProjScreenMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      liliFrustum.setFromProjectionMatrix(liliProjScreenMat);
      liliBounds.center.copy(liliAgent.worldPos);
      liliBounds.center.y += 0.15;
      const liliInView = liliFrustum.intersectsSphere(liliBounds);
      const updateLiliRig = liliInView || immediate || ++offscreenAnimSkip >= 4;
      if (updateLiliRig) offscreenAnimSkip = 0;
      lili.update(t, catDt, catAction(), reduced, updateLiliRig);
      const hunterMode =
        st.liliAction === 'laser' ||
        st.liliAction === 'play' ||
        (st.liliAction === 'trick' && st.liliTrick === 'zoomies');
      lili.setHunterGlow(hunterMode ? 1 : 0);
      if (updateLiliRig) catShadow.update(liliAgent.worldPos, liliAgent.yaw,
        lili.anim.state === 'sleep' || lili.anim.state === 'lie', catContact);

      const purr =
        st.liliAction === 'pet' || (st.liliAction === 'trick' && st.liliTrick === 'biscuits')
          ? 0.85
          : canInteract
            ? liliAgent.social.purrLevel
            : 0;
      const vocal = liliAgent.social.takeVocal() && canInteract;
      if (vocal || purr > 0) liliVoice.prepare();
      if (liliVoice.isPrepared) {
        lili.getPettingPoints(liliAudioPosition, liliAudioBack);
        liliAudioPosition.applyMatrix4(camera.matrixWorldInverse);
        liliVoice.update(liliAudioPosition, purr, vocal);
      }

      catFx.update({
        dt: rawDtMs / 1000,
        t,
        reduced,
        action: catAction(),
        trick: st.liliAction === 'trick' ? st.liliTrick : null,
        sleeping: lili.anim.state === 'sleep' || lili.anim.state === 'settle_sleep',
        purring: purr > 0.3,
        movingFast: st.liliAction === 'laser' && lili.anim.state === 'walk',
        headWorld: lili.getHeadWorld(catHeadScratch),
        feetWorld: liliAgent.worldPos,
        laserPos: activeLaserPos,
      });
      syncCatThoughtBubble(nowMs);

      if (viewingCat) {
        const mood = deriveCatMood({
          action: st.liliAction,
          trick: st.liliTrick,
          animState: lili.anim.state,
          temperament: liliAgent.social.temperament,
          purrLevel: purr,
        });
        const moodKey = `${mood.label}|${mood.tone}`;
        if (moodKey !== lastMoodKey) {
          lastMoodKey = moodKey;
          onLiliMoodRef.current?.(mood);
        }
      }

      if (navDebug && debugVisible) {
        if (labContacts?.visible) {
          const pawNames = ['footFL_016', 'footFR_025', 'footBL_06', 'footBR_029'];
          for (let i = 0; i < pawNames.length; i++) {
            const marker = labContacts.children[i];
            const foot = liliGroup.getObjectByName(pawNames[i]);
            marker.visible = Boolean(foot);
            if (!foot) continue;
            foot.getWorldPosition(inspectContact);
            const support = liliAgent.getContactHeight(inspectContact.x, inspectContact.z);
            marker.position.copy(inspectContact);
            if (support !== undefined) marker.position.y = support + .004;
            (marker as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.color.set(
              support === undefined ? '#ec7168' : Math.abs(inspectContact.y - support - .009) < .024 ? '#82e4aa' : '#f1bb70',
            );
          }
        }
        navDebug.updateActivePath(liliAgent.activePath, liliAgent.currentStepIndex);
        if (nowMs - lastDebugHudMs > 180) {
          lastDebugHudMs = nowMs;
          setDebugHud(liliAgent.getDebugSnapshot(lili.anim));
        }
      }

      const nextTransform = projectMonitor();
      const surface = monitorSurfaceRef.current;
      if (surface && nextTransform !== monitorTransform) {
        monitorTransform = nextTransform;
        surface.style.visibility = nextTransform ? 'visible' : 'hidden';
        surface.style.transform = nextTransform || 'none';
      }
      const cutout = Boolean(surface && nextTransform);
      const power = monitorPowerRef.current ? 1 : 0;
      const nextLight = reduced ? power : THREE.MathUtils.damp(monitorLight, power, 8, dt);
      if (cutout !== monitorCutout || Math.abs(nextLight - monitorLight) > .0001) {
        monitorCutout = cutout;
        monitorLight = nextLight;
        writingDesk.monitor.update(monitorLight, monitorCutout);
      }
      const near = telescopeLocked ? .012 : .1;
      if (near !== camera.near) {
        camera.near = near;
        camera.updateProjectionMatrix();
      }
      const telescopeInside = st.zoomTarget === 'telescope' && telescopeFramed && !camAnim.active;
      let renderRoom = true;
      if (telescopeLocked && container) {
        const width = Math.max(1, container.clientWidth);
        const height = Math.max(1, container.clientHeight);
        const compactDevice = width < 768 || isCoarsePointer;
        // On phones, let the camera zoom finish smoothly before constructing & compiling the telescope world
        if (!compactDevice || telescopeInside) requestTelescopeWorld();
        if (telescopeWorld) {
          telescopeWorld.prepare(nowMs, telescopeInside, reduced, width, height);
          if (telescopeInside) {
            renderer.render(telescopeWorld.scene, telescopeWorld.camera);
            renderRoom = false;
          } else if (!compactDevice && (!telescopePaint || nowMs - lastLensDraw >= 120)) {
            const ratio = Math.min(1, 256 / Math.max(width, height));
            const w = Math.round(width * ratio), h = Math.round(height * ratio);
            telescopePaint ??= new THREE.WebGLRenderTarget(w, h);
            telescopePaint.setSize(w, h);
            renderer.setRenderTarget(telescopePaint);
            renderer.render(telescopeWorld.scene, telescopeWorld.camera);
            renderer.setRenderTarget(null);
            if (lensMaterial.map !== telescopePaint.texture) {
              lensMaterial.map = telescopePaint.texture;
              lensMaterial.color.set(0xffffff);
              lensMaterial.needsUpdate = true;
            }
            lastLensDraw = nowMs;
          }
        }
        updateTelescopeOptics(telescopeInside, Boolean(telescopeWorld && (telescopeInside || telescopePaint)));
      } else if (telescopeFramed) {
        telescopeFramed = false;
        telescopeOptics.current = null;
        releaseTelescopeWorld();
      }
      if (renderRoom) renderer.render(scene, camera);
      const notebookDrawn = afterNotebookDraw;
      afterNotebookDraw = undefined;
      notebookDrawn?.();
      if (notebookAtDestination && notebookOpenProgress === 1 && !notebookReadyReported) {
        if (notebookOpeningWide) {
          focusNotebook(360);
        } else {
          notebookReadyReported = true;
          st.onNotebookOpened();
        }
      }
      if (import.meta.env.DEV) diagnostics?.sample(rawDtMs, qualityMonitor.getProfile());
    };

    // Dev-only debug toggle (Shift+D) and inspection controller (stripped completely from production builds!)
    const hideLab = () => {
      debugVisible = false;
      navDebug?.setVisible(false);
      if (labContacts) labContacts.visible = false;
      if (labSkeleton) labSkeleton.visible = false;
      labSpeed = 1;
      if (!labAutonomous) liliAgent.commandGoToNode(liliAgent.currentNodeId, 'sitting_observing');
      labAutonomous = true;
      labTransition = undefined;
      setDebugHud(null);
    };
    const placeCat = (node: string) => {
      liliAgent = new LiliBehaviorAgent(node, catSurfaces);
      liliAgent.floorMotion = catPhysics?.move;
      lili.anim.setState('stand');
    };
    const labPose = (state: LiliAnimState, posture?: SleepPosture) => {
      if (state === 'jump') return labRef.current?.jump('floor_bed_side', 'bed_foot');
      if (state === 'walk') {
        placeCat('floor_rug_west');
        labAutonomous = true;
        liliAgent.commandGoToNode('floor_center', 'standing_observing');
        return;
      }
      labAutonomous = false;
      labTransition = undefined;
      if (posture && (state === 'sleep' || state === 'settle_sleep')) lili.anim.setSleepPosture(posture);
      lili.anim.setState(state, { returnState: 'stand' });
    };

    const onDebugKeyDown = (e: KeyboardEvent) => {
      if (!import.meta.env.DEV || !navDebug) return;
      if (e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        if (debugVisible) hideLab();
        else {
          debugVisible = true;
          setDebugHud(liliAgent.getDebugSnapshot(lili.anim));
        }
      }
    };
    if (import.meta.env.DEV && navDebug) {
      const jump = (from: string, to: string) => {
        placeCat(from);
        labAutonomous = true;
        labTransition = undefined;
        return liliAgent.commandGoToNode(to, 'standing_observing');
      };
      labRef.current = {
        pose: labPose,
        transition: (from, to) => {
          labPose(from);
          labAutonomous = false;
          labTransition = { to, remaining: 1.15 };
        },
        jump,
        setSpeed: speed => { labSpeed = THREE.MathUtils.clamp(speed, .25, 1); },
        setBones: visible => {
          if (!labSkeleton) {
            labSkeleton = new THREE.SkeletonHelper(liliGroup.getObjectByName('_rootJoint') ?? liliGroup);
            scene.add(labSkeleton);
          }
          labSkeleton.visible = visible;
        },
        setContacts: visible => {
          if (!labContacts) {
            labContacts = new THREE.Group();
            const geo = new THREE.SphereGeometry(.014, 8, 6);
            for (let i = 0; i < 4; i++) labContacts.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ depthTest: false })));
            roomRoot.add(labContacts);
          }
          labContacts.visible = visible;
        },
        resume: () => {
          labTransition = undefined;
          labAutonomous = true;
          liliAgent.commandGoToNode(liliAgent.currentNodeId, 'sitting_observing');
        },
      };
      (window as Window & { __spideyDebug?: unknown }).__spideyDebug = {
        snapshot: collectible.debug,
        screenPoint: () => projectHotspot('spiderman'),
      };
      (window as Window & { __plantsDebug?: unknown }).__plantsDebug = {
        screenPoint: (id: PlantId) => projectPlant(id),
        activate: (id: PlantId) => activatePlant(id),
        hitTest: (x: number, y: number) => getHitHotspot(x, y),
      };
      (window as Window & { __roomMonitor?: unknown }).__roomMonitor = {
        state: () => ({ phase: monitorPhase, powered: monitorPowerRef.current, position: camera.position.toArray(), target: controls.target.toArray() }),
        point: () => {
          const rect = container.getBoundingClientRect();
          const point = monitorScreen.getWorldPosition(new THREE.Vector3()).project(camera);
          return { x: rect.left + (.5 + point.x / 2) * rect.width, y: rect.top + (.5 - point.y / 2) * rect.height };
        },
      };
      (window as Window & { __giftCabinet?: unknown }).__giftCabinet = {
        state: () => ({ phase: cabinetPhase, open: leafAmount, fov: camera.fov, position: camera.position.toArray(), target: controls.target.toArray() }),
        point: () => {
          const rect = container.getBoundingClientRect();
          const point = giftCabinet.worldAt(new THREE.Vector3(0, 1.45, .405)).project(camera);
          return { x: rect.left + (.5 + point.x / 2) * rect.width, y: rect.top + (.5 - point.y / 2) * rect.height };
        },
      };
      closeLabRef.current = hideLab;
      window.addEventListener('keydown', onDebugKeyDown);
      (window as unknown as Record<string, unknown>).__liliDebug = {
        setVisible: (v: boolean) => {
          debugVisible = v;
          navDebug.setVisible(v);
          setDebugHud(v ? liliAgent.getDebugSnapshot(lili.anim) : null);
        },
        goTo: (nodeId: string, arrival?: string) =>
          liliAgent.commandGoToNode(nodeId, arrival as Parameters<typeof liliAgent.commandGoToNode>[1]),
        getState: () => ({ ...liliAgent.getDebugSnapshot(lili.anim), sleepPosture: lili.anim.sleepPosture }),
        lab: labRef.current,
        place: placeCat,
        floorPhysics: () => catPhysics?.snapshot(),
        probeFloorWalk: (x: number, z: number) => liliAgent.probeFloorWalk(x, z),
        support: catSurfaces,
        getPettingPoints: () => petting.projectPoints(),
        contacts: () => ['footFL_016', 'footFR_025', 'footBL_06', 'footBR_029'].map(name => {
          const bone = liliGroup.getObjectByName(name);
          if (!bone) return null;
          bone.getWorldPosition(inspectContact);
          const contact = catContact(inspectContact.x, inspectContact.z);
          return { name, position: inspectContact.toArray(), surfaceY: contact };
        }),
        getReaction: () => ({ ...liliAgent.social.reaction }),
        getPositions: () => ({ cat: liliAgent.worldPos.toArray(), camera: camera.position.toArray() }),
        setCamera: (pos: [number, number, number], target: [number, number, number]) => {
          camAnim.active = false;
          controls.minDistance = 0.6;
          camera.position.set(pos[0], pos[1], pos[2]);
          controls.target.set(target[0], target[1], target[2]);
          controls.enableDamping = false;
          controls.update();
          controls.enableDamping = true;
          renderSingleFrame(true);
        },
        followLili: (offset: [number, number, number] = [1.5, 1.15, 1.5]) => {
          camAnim.active = false;
          controls.minDistance = 0.6;
          camera.position.set(
            liliAgent.worldPos.x + offset[0],
            liliAgent.worldPos.y + offset[1],
            liliAgent.worldPos.z + offset[2]
          );
          controls.target.set(liliAgent.worldPos.x, liliAgent.worldPos.y + 0.18, liliAgent.worldPos.z);
          controls.enableDamping = false;
          controls.update();
          controls.enableDamping = true;
          renderSingleFrame(true);
        },
      };
    }

    const animate = () => {
      if (disposed || contextLost || !isActiveRef.current || !pageVisibleRef.current) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const snap = needsImmediateSnap;
      const now = performance.now();
      const camMoving =
        camera.position.distanceToSquared(lastCamPos) > 1e-6 ||
        Math.abs(camera.quaternion.dot(lastCamQuat)) < 0.999999;
      const navigating = camAnim.active || activePointers.size > 0 || camMoving;
      const highMotion =
        navigating ||
        collectible.animating ||
        plantAnimator.animating ||
        roomDoor.animating ||
        stateRef.current.liliAction !== 'idle' ||
        Boolean(afterNotebookDraw) ||
        notebookTurning ||
        cabinetPhase !== 'closed' ||
        libraryPhase !== 'idle' ||
        monitorPhase !== 'idle' ||
        gallery.engaged ||
        notebookOpenProgress !== notebookCover.to ||
        writingDesk.notebook.isPenAnimating() ||
        stateRef.current.zoomTarget === 'telescope';

      // Smart GPU governor: up to 60 fps during any interaction/motion (capped on 120Hz displays),
      // calm 30 fps when the room is resting idle — cuts continuous GPU/CPU/battery load by 50-75%!
      const minIntervalMs = highMotion ? 15 : 32;
      if (!snap && now - lastFrameMs < minIntervalMs) return;

      if (!snap && highMotion) {
        const updated = qualityMonitor.recordFrame(now - lastScheduleMs, navigating);
        if (updated) applyGraphics(updated);
      }
      lastScheduleMs = now;
      needsImmediateSnap = false;
      renderSingleFrame(snap);
      lastCamPos.copy(camera.position);
      lastCamQuat.copy(camera.quaternion);
    };

    const startLoop = () => {
      if (disposed || contextLost || !compiledReady || !pageVisibleRef.current) return;
      handleResize();
      lastFrameMs = performance.now();
      lastScheduleMs = lastFrameMs;
      needsImmediateSnap = true;
      if (!rafId) {
        animate();
      }
    };

    const stopLoop = () => {
      stopCollectible();
      liliVoice.quiet();
      petting.cancel();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    loopControlRef.current = {
      start: startLoop,
      stop: stopLoop,
      activateCollectible,
      activatePlant,
      transitionTo,
      getCameraSnapshot,
      projectHotspot,
      focusTv,
      focusTelescope,
      focusLili,
      projectTv,
      focusNotebook,
      projectNotebook,
      setNotebookTurn,
    };

    // Set initial cutaway wall visibility BEFORE compileAsync so hidden back-wall shaders don't delay first paint!
    const initOffset = camera.position.clone().sub(controls.target);
    wallFarGroup.visible = initOffset.z > -0.6;
    wallNearGroup.visible = initOffset.z < 0.6;
    wallLeftGroup.visible = initOffset.x > -0.6;
    wallRightGroup.visible = initOffset.x < 0.6;

    // Parallel non-blocking GPU shader compilation (KHR_parallel_shader_compile) so UI never freezes!
    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      liliVoice.quiet();
      petting.cancel();
      setGraphicsError('The browser paused 3D rendering. Reconnecting…');
    };
    const onContextRestored = () => {
      contextLost = false;
      setGraphicsError(undefined);
      renderer.shadowMap.needsUpdate = true;
      if (!compiledReady) finishInit();
      else startLoop();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const finishInit = () => {
      if (disposed || contextLost || compiledReady) return;
      compiledReady = true;
      onLoadProgressRef.current?.(78);

      // Pre-draw the initial TV frame and run a 1×1 scissor-clipped warmup render with all 4 cutaway walls
      // + Spidey temporarily visible so every VBO/VAO, texture, and shadow-map depth shader is GPU-resident
      // BEFORE the user's first rotation (eliminating the 140-170ms+ mid-drag freeze when revealing the TV wall!).
      const st = stateRef.current;
      if (!st.tvPowered) {
        tvCtx.fillStyle = '#101013';
        tvCtx.fillRect(0, 0, 320, 180);
      } else if (!st.activeTapeTitle) {
        renderTvCartoonFrame(tvCtx, 320, 180, st.tvChannel, tvCartoonClock(performance.now(), st.reducedMotion));
      }
      if (!st.activeTapeTitle || !st.tvPowered) {
        lastTvPowered = st.tvPowered;
        lastTvChannel = st.tvChannel;
        lastTvTapeTitle = st.activeTapeTitle;
        tvTex.needsUpdate = true;
      }

      const prevWallVis = [wallFarGroup.visible, wallNearGroup.visible, wallLeftGroup.visible, wallRightGroup.visible];
      const prevCollectibleVis = collectible.actor.visible;
      const savedCamPos = camera.position.clone();
      const savedCamQuat = camera.quaternion.clone();
      wallFarGroup.visible = true;
      wallNearGroup.visible = true;
      wallLeftGroup.visible = true;
      wallRightGroup.visible = true;
      collectible.actor.visible = true;
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, 1, 1);
      renderer.shadowMap.needsUpdate = true;
      // Render 1×1 pixel from Cinema angle so wallNearGroup (TV, Turntable, Bookcase, Spidey)
      // and wallRightGroup (Cabinet) are 100% inside the frustum and never frustum-culled!
      camera.position.set(-6.5, 5.2, -6.5);
      camera.lookAt(0, 1.0, 0);
      camera.updateMatrixWorld(true);
      renderer.render(scene, camera);
      camera.position.copy(savedCamPos);
      camera.quaternion.copy(savedCamQuat);
      camera.updateMatrixWorld(true);
      renderer.setScissorTest(false);
      [wallFarGroup.visible, wallNearGroup.visible, wallLeftGroup.visible, wallRightGroup.visible] = prevWallVis;
      collectible.actor.visible = prevCollectibleVis;
      renderer.shadowMap.needsUpdate = true;

      renderSingleFrame(true);
      setIsReady(true);
      onLoadProgressRef.current?.(100);
      // Let the first room frame and door transition settle smoothly before loading the optional detailed cat GLB
      let idleHandle = 0;
      const scheduleCatLoad = () => {
        if (disposed) return;
        if (activePointers.size > 0 || camAnim.active) {
          characterLoadFrame = window.setTimeout(scheduleCatLoad, 220);
          return;
        }
        lili.loadDetailedModel();
      };
      if (typeof window.requestIdleCallback === 'function') {
        idleHandle = window.requestIdleCallback(scheduleCatLoad, { timeout: 900 });
        characterLoadFrame = idleHandle;
      } else {
        characterLoadFrame = window.setTimeout(scheduleCatLoad, 550);
      }
      if (import.meta.env.DEV) diagnostics?.mark('First room frame');
      if (isActiveRef.current && pageVisibleRef.current) {
        startLoop();
        // A same-tab return from a mobile PayPal approval resumes the selected tag.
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
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(characterLoadFrame);
      window.clearTimeout(characterLoadFrame);
      loopControlRef.current = null;
      stopLoop();
      controls.removeEventListener('start', stopGlide);
      controls.dispose();
      stopGraphicsPreference();
      if (import.meta.env.DEV) diagnostics?.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointercancel', handlePointerCancel);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', handleResize);
      if (import.meta.env.DEV) {
        window.removeEventListener('keydown', onDebugKeyDown);
        delete (window as Window & { __spideyDebug?: unknown }).__spideyDebug;
        delete (window as Window & { __plantsDebug?: unknown }).__plantsDebug;
      }
      window.removeEventListener('keydown', collectibleEscape);
      collectible.dispose();
      collectibleHit.geometry.dispose();
      collectibleHit.material.dispose();
      lounge.dispose();
      cozyBed.dispose();
      plantAnimator.dispose();
      plants.dispose();
      roomDoor.dispose();
      lighting.dispose();
      writingDesk.dispose();
      officeChair.dispose();
      window.removeEventListener('keydown', libraryEscape);
      libraryControl.current = null;
      window.removeEventListener('keydown', monitorEscape);
      monitorControl.current = null;
      if (import.meta.env.DEV) delete (window as Window & { __roomMonitor?: unknown }).__roomMonitor;
      window.removeEventListener(OPEN_SPATIAL_GALLERY, requestGallery);
      window.removeEventListener('amirs-room:open-monitor', requestMonitor);
      window.removeEventListener('amirs-room:open-cabinet', requestCabinet);
      window.removeEventListener('amirs-room:open-library', requestLibrary);
      window.removeEventListener('keydown', galleryEscape, true);
      galleryControl.current = null;
      window.removeEventListener('keydown', cabinetEscape);
      cabinetControl.current = null;
      if (import.meta.env.DEV) delete (window as Window & { __giftCabinet?: unknown }).__giftCabinet;
      clearCabinetMiniatures();
      customCabinetDisposals.splice(0).forEach(dispose => dispose());
      clearPlacedGifts();
      syncPlacedGifts.current = null;
      syncCabinetItems.current = null;
      syncCabinetHighlight.current = null;
      ringGeometry.dispose();
      ringMaterial.dispose();
      giftCabinet.dispose();
      updateGalleryPrints.current = null;
      booksGallery.dispose();
      petting.dispose();
      liliVoice.dispose();
      lili.dispose();
      catFx.dispose();
      catShadow.dispose();
      catPhysics?.dispose();
      navDebug?.dispose();
      labSkeleton?.dispose();
      labContacts?.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
      labRef.current = null;
      atmosphere.dispose();
      wallGeometries.forEach(geometry => geometry.dispose());
      portalMaskGeo.dispose();
      portalMaskMat.dispose();
      extStreetSkirtGeo.dispose();
      extStreetSkirtMat.dispose();
      for (const layer of [extSky, extFar, extMid, extFore]) {
        layer.tex.dispose();
        layer.geo.dispose();
        layer.mat.dispose();
      }
      // These maps are created and shared only by the live room stage.
      for (const texture of [oakFloorTex, plasterTex, oakTex, walnutTex, rugTex, rustKnitTex, ochreKnitTex, tvTex, mirrorTex]) texture.dispose();
      for (const material of [mPlaster, mTrim, mOakFloor, mOak, mWalnut, mLinen, mRust, mOchre, mVelvet, mTerracotta, mBrass, mCharcoal]) material.dispose();
      releaseTelescopeWorld();
      eyepieceBrass.dispose();
      eyepieceHousing.dispose();
      lensGeometry.dispose();
      lensMaterial.dispose();
      telescopeOptics.current = null;
      tvCanvasMat.dispose();
      tvCutoutMat.dispose();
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
    <div className={`room-3d-wrap ${isActive ? '' : 'is-hidden'}`} aria-hidden={!isActive} data-gift-cabinet={isActive && cabinetVisit ? '' : undefined}
      data-library-visit={isActive && libraryVisit !== 'idle' ? libraryVisit : undefined}
      data-monitor-visit={isActive && monitorVisit !== 'idle' ? monitorVisit : undefined}
      data-monitor-powered={isActive && monitorPowered ? '' : undefined}>
      {isActive && <MonitorDesktop surfaceRef={monitorSurfaceRef} visit={monitorVisit}
        powered={monitorPowered} reducedMotion={reducedMotion} setPower={setMonitorPower}
        stepBack={() => monitorControl.current?.close()}
        checkPointer={(x, y) => monitorControl.current?.checkPointer(x, y) ?? false} />}
      <div
        ref={mountRef}
        className={`room-3d-canvas ${isReady ? 'is-ready' : ''}`}
        aria-label="Interactive 3D Cozy Diorama of Amir's Room"
      />

      {isActive && libraryVisit === 'open' && <Suspense fallback={<StepBackButton onClick={() => libraryControl.current?.close()} />}>
        <LibraryVisit settings={librarySettings} back={() => libraryControl.current?.close()} />
      </Suspense>}

      {/* Keyboard-only accessible focus layer for 3D objects (invisible until Tabbed!) */}
      {isActive && isReady && !hasOverlay && galleryView === null && !cabinetVisit && monitorVisit === 'idle' && libraryVisit === 'idle' && (
        <div className="room-3d-a11y-layer" role="region" aria-label="Interactive objects in 3D room">
          <button type="button" className="room-3d-a11y-btn" onClick={onToggleTvPower}>
            {tvPowered ? 'Power off TV' : 'Power on TV'}
          </button>
          {librarySettings.visible && <button type="button" className="room-3d-a11y-btn" onClick={() => libraryControl.current?.open()}>Bookshelf — My Library</button>}
          <button ref={monitorLaunchRef} type="button" className="room-3d-a11y-btn" onClick={() => monitorControl.current?.open()}>Desk monitor</button>
          <button type="button" className="room-3d-a11y-btn" onClick={() => cabinetControl.current?.open()}>Wooden cabinet</button>
          {PLANT_IDS.map((plantId) => {
            const plant = getRoomPlant(plantId);
            return (
              <button
                key={plantId}
                type="button"
                className="room-3d-a11y-btn"
                onClick={() => loopControlRef.current?.activatePlant(plantId)}
              >
                {plant.name}
              </button>
            );
          })}
          {cabinetFeed.memories.filter(gift => gift.slot !== 'cabinet').map(gift => (
            <button type="button" className="room-3d-a11y-btn" key={gift.id} onClick={() => setPlacedGift(gift)}>
              Gift in the room — {gift.name}
            </button>
          ))}
          {ALL_HOTSPOTS.map((id) => {
            const pt = focusedId === id ? hoveredInfo : null;
            return (
              <button
                key={id}
                type="button"
                className="room-3d-a11y-btn"
                data-room-hotspot={id}
                style={pt ? { left: pt.x, top: pt.y } : undefined}
                aria-label={`${LABELS[id].title} — ${LABELS[id].sub}`}
                onFocus={() => handleKeyboardFocus3D(id)}
                onBlur={handleKeyboardBlur3D}
                onClick={() => {
                  if (id === 'photos') galleryControl.current?.open();
                  else if (id === 'spiderman') loopControlRef.current?.activateCollectible();
                  else onSelectObject(id);
                }}
              >
                {LABELS[id].title}
              </button>
            );
          })}
        </div>
      )}

      {isActive && giftPreview && <div className="gift-preview-indicator" role="status">Private placement preview</div>}
      {isActive && !cabinetVisit && placedGift && (
        <>
          <StepBackButton onClick={() => setPlacedGift(undefined)} />
          <GiftMemoryTag gift={placedGift} close={() => setPlacedGift(undefined)} />
        </>
      )}

      {isActive && cabinetReady && (
        <CabinetShelf
          entries={cabinetItems} points={cabinetPoints}
          selected={cabinetItems.find(item => item.id === cabinetSelection)}
          letterOpen={letterOpen} letterPoint={letterPoint} paypalMe={cabinetFeed.paypalMe}
          waiting={cabinetFeed.memories.length === 0 && !giftPreview}
          highlightLetter={highlighted => { highlightEnvelope.current = highlighted; }}
          page={cabinetCurrentPage} pages={cabinetPages}
          select={id => { showCabinetLetter(false); setCabinetSelection(id); }}
          toggleLetter={() => { setCabinetSelection(null); showCabinetLetter(!letterOpenRef.current); }}
          changePage={page => { setCabinetPage(page); setCabinetSelection(null); }}
        />
      )}

      {isActive && cabinetVisit && (
        <StepBackButton ref={cabinetBack} onClick={() => cabinetControl.current?.close()} />
      )}

      {isActive && galleryView !== null && (
        <>
          <StepBackButton ref={galleryBack} onClick={() => galleryControl.current?.back()} />
          <GalleryPlaque visible={galleryArrived}
            print={typeof galleryView === 'number' ? publishedPrints.find(print => print.slot === galleryView) ?? fallbackPrints[galleryView] : undefined}
            select={slot => galleryControl.current?.open(slot)} />
        </>
      )}

      {isActive && graphicsError && <div className="room-3d-loading"><ErrorState>{graphicsError}</ErrorState></div>}
      {isActive && !isReady && !graphicsError && (
        <div className="room-3d-loading mono-stamp">
          <LoadingIndicator>Warming up 3D room…</LoadingIndicator>
        </div>
      )}

      {import.meta.env.DEV && isActive && debugHud && labRef.current && (
        <ZuckerwatteLab snapshot={debugHud} controls={labRef.current} close={closeLabRef.current} />
      )}

      <button
        ref={doorCueRef}
        type="button"
        className="door-guestbook-cue"
        hidden
        aria-label="Room Door — Open Guestbook and About Amir"
        onPointerEnter={() => { doorCueHoveredRef.current = true; }}
        onPointerLeave={() => { doorCueHoveredRef.current = false; }}
        onClick={() => {
          doorCueHoveredRef.current = false;
          setDoorVisited(true);
          onSelectObject('door');
        }}
      >
        <span className="door-guestbook-cue__dot" aria-hidden="true" />
        <span className="door-guestbook-cue__text">Guestbook</span>
      </button>

      <div
        ref={catThoughtRef}
        className="zuckerwatte-thought-bubble"
        role="status"
        aria-live="polite"
        hidden
      />

      <div
        ref={spideyBubbleRef}
        className="spidey-3d-bubble"
        role="status"
        aria-live="polite"
        hidden
      />

      {isActive && !hasOverlay && !cabinetVisit && monitorVisit === 'idle' && libraryVisit === 'idle' && galleryView === null && activePlant && (
        <PlantStoryCard
          plant={getRoomPlant(activePlant.id)}
          align={activePlant.align}
          mobilePlacement={activePlant.mobilePlacement}
          onClose={() => setActivePlant(null)}
        />
      )}

      {isActive && !hasOverlay && !cabinetVisit && monitorVisit === 'idle' && libraryVisit === 'idle' && !collectiblePlaying && zoomTarget !== 'lili' && hoveredInfo && (
        <div
          ref={hoverTagRef}
          className="hover-3d-tag"
          style={{ left: hoveredInfo.x, top: hoveredInfo.y - 18 }}
          aria-hidden="true"
        >
          <strong>
            {hoveredInfo.id === 'bookshelf'
              ? 'My Library'
              : isPlantId(hoveredInfo.id)
                ? getRoomPlant(hoveredInfo.id).name
                : LABELS[hoveredInfo.id].title}
          </strong>
          <span>
            {hoveredInfo.id === 'bookshelf'
              ? 'Bookshelf · Goodreads'
              : isPlantId(hoveredInfo.id)
                ? getRoomPlant(hoveredInfo.id).hoverSub
                : LABELS[hoveredInfo.id].sub}
          </span>
        </div>
      )}
    </div>
  );
};
