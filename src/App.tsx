import { OPEN_SPATIAL_GALLERY } from './features/memories/types';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import catalog from './content/musicCatalog.json';
import musicConfig from './content/musicConfig.json';
import tracksData from './content/tracks.json';
import photosData from './content/photos.json';
import filmsData from './content/films.json';
import seriesData from './content/series.json';
import curiosityData from './content/curiosity.json';
import mediaProfiles from './content/mediaProfiles.json';
import { getFrankfurtNow, PHASE_ORDER, type TimePhase } from './lib/frankfurtTime';
import { usePageVisible, useReducedMotion } from './lib/motionPrefs';
import { TV_APPROACH_MS, type TvScreenProjection, type TvVisit } from './lib/tvApproach';
import {
  NOTEBOOK_CLOSE_MS,
  NOTEBOOK_RETURN_MS,
  type NotebookSpreadProjection,
  type NotebookVisit,
  type NotebookTurnFrame,
} from './lib/notebookApproach';
import { usePublishedJournal } from './features/journal/usePublishedJournal';
import type { JournalLang } from './features/journal/types';
import { useModalFocusTrap } from './lib/modalFocusTrap';
import type { RoomViewMode } from './lib/iso';
import type { TvChannel } from './lib/tvCartoonCanvas';
import type { SeriesItem } from './lib/bingers';
import { readSoundtrack, saveSoundtrack } from './lib/soundtrackStorage';
import { ENABLE_2D_MODE, resolveRenderMode } from './lib/featureFlags';
import { useMediaCoordinator } from './lib/mediaCoordinator';
import { audioEngine } from './lib/audioEngine';
import { DoorEntry } from './components/DoorEntry';
import { type RenderDimension, RoomStage } from './components/RoomStage';
import { preloadRoom3DStage } from './lib/loadRoomStage';
import { RoomHud } from './components/RoomHud';
import type { HotspotId, LiliSpot } from './components/illustrations/SanctuaryView';
import type { LiliAction } from './components/illustrations/LiliCat';
import { CAT_TRICKS, CAT_TRICK_ORDER, type CatMoodSummary, type CatTrickId } from './features/cat/catPersonality';
import type { SoundtrackTransport, TrackItem } from './components/overlays/TurntableOverlay';
import type { PhotoMemory } from './components/overlays/PhotoWallOverlay';
import type { FilmItem } from './components/overlays/CinemaOverlay';
import type { CuriosityStar } from './components/overlays/TelescopeOverlay';
import { TELESCOPE_RETURN_MS, type TelescopeOptics } from './features/telescope/optics';

// Lazy-load heavy overlays so initial Door Entry & 3D Room load significantly faster on mobile Safari
const NotebookReader = lazy(() => import('./features/journal/NotebookReader').then((m) => ({ default: m.NotebookReader })));
const DiaryOverlay = lazy(() => import('./components/overlays/DiaryOverlay').then((m) => ({ default: m.DiaryOverlay })));
const TurntableOverlay = lazy(() => import('./components/overlays/TurntableOverlay').then((m) => ({ default: m.TurntableOverlay })));
const PhotoWallOverlay = lazy(() => import('./components/overlays/PhotoWallOverlay').then((m) => ({ default: m.PhotoWallOverlay })));
const CinemaOverlay = lazy(() => import('./components/overlays/CinemaOverlay').then((m) => ({ default: m.CinemaOverlay })));
const TelescopeOverlay = lazy(() => import('./components/overlays/TelescopeOverlay').then((m) => ({ default: m.TelescopeOverlay })));
const TelescopeVisit = lazy(() => import('./features/telescope/TelescopeVisit').then((m) => ({ default: m.TelescopeVisit })));
const GuestbookDoorOverlay = lazy(() => import('./components/overlays/GuestbookDoorOverlay').then((m) => ({ default: m.GuestbookDoorOverlay })));

const recordOverrides = (musicConfig.records ?? {}) as Record<
  string,
  { title?: string; artist?: string; note?: string; cover?: string; featured?: boolean; year?: string; rpm?: string }
>;

const playlistSleeves: TrackItem[] = (musicConfig.collections ?? []).map((col) => ({
  id: col.playlistId,
  playlistId: col.playlistId,
  collectionId: col.id || col.playlistId,
  title: col.title,
  artist: 'YouTube Music',
  collection: col.title,
  musicUrl: 'https://music.youtube.com/playlist?list=' + col.playlistId,
  story: '',
  year: '',
  rpm: '',
  duration: '',
  sleeveBg: col.palette?.sleeveBg || '#795744',
  sleeveAccent: col.palette?.sleeveAccent || '#dfc29b',
  labelColor: col.palette?.labelColor || '#a77854',
}));

const TRACKS: TrackItem[] = catalog.length
  ? (catalog as TrackItem[]).map((track) => {
      const ov = track.videoId ? recordOverrides[track.videoId] : undefined;
      if (!ov) return track;
      return {
        ...track,
        title: ov.title || track.title,
        artist: ov.artist || track.artist,
        story: ov.note ?? track.story,
        artwork: ov.cover || track.artwork,
        featured: Boolean(ov.featured ?? track.featured),
        year: ov.year ?? track.year,
        rpm: ov.rpm ?? track.rpm,
      };
    })
  : playlistSleeves.length
    ? playlistSleeves
    : (tracksData.map((track) => ({ ...track, story: '', collection: 'Room demos' })) as TrackItem[]);
const PHOTOS = photosData as PhotoMemory[];
const FILMS = filmsData as FilmItem[];
const DEFAULT_SERIES = seriesData as SeriesItem[];
const STARS = curiosityData as CuriosityStar[];

const SPIDEY_QUIPS = [
  'Friendly neighborhood Altbau.',
  'Wait—is Zuckerwatte watching me?',
  '3.40 m ceiling. Plenty of swing room.',
  'Don’t tell Amir I moved his vinyls.',
];

type ActiveOverlay = 'diary' | 'photos' | 'turntable' | 'tv' | 'telescope' | 'door' | null;

export function App() {
  const initialNow = getFrankfurtNow();

  const [hasEntered, setHasEntered] = useState(false);
  const [preloadArmed, setPreloadArmed] = useState(false);
  const [roomLoadProgress, setRoomLoadProgress] = useState(0);
  const [renderMode, setRenderMode] = useState<RenderDimension>(() => resolveRenderMode('3d'));
  const effectiveRenderMode: RenderDimension = ENABLE_2D_MODE ? renderMode : '3d';
  const handleRoomLoadProgress = useCallback((pct: number) => {
    setRoomLoadProgress((prev) => (pct > prev ? pct : prev));
  }, []);

  // Quietly preload and warm the 3D room behind the entry door right after first paint
  // so stepping inside lands immediately on a GPU-ready scene with zero startup freeze.
  useEffect(() => {
    if (effectiveRenderMode !== '3d') {
      setRoomLoadProgress(100);
      return;
    }
    const timer = window.setTimeout(() => {
      setPreloadArmed(true);
      preloadRoom3DStage();
      setRoomLoadProgress((prev) => Math.max(prev, 15));
    }, 160);
    return () => window.clearTimeout(timer);
  }, [effectiveRenderMode]);
  const [viewMode, setViewMode] = useState<RoomViewMode>('sanctuary');
  const [timePhase, setTimePhase] = useState<TimePhase>(initialNow.phase);
  const [frankfurtClock, setFrankfurtClock] = useState(initialNow.formattedTime);
  const [isDecember, setIsDecember] = useState(initialNow.isDecember);

  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(null);
  const [isClosingOverlay, setIsClosingOverlay] = useState(false);
  const [zoomTarget, setZoomTarget] = useState<HotspotId | null>(null);
  const spatialTelescope = activeOverlay === 'telescope' && effectiveRenderMode === '3d';

  const [tvFramingMonitor, setTvFramingMonitor] = useState(false);
  const [tvVisit, setTvVisit] = useState<TvVisit>('idle');
  const [roomTrailerVisible, setRoomTrailerVisible] = useState(false);
  const tvScreenRef = useRef<(() => TvScreenProjection | null) | null>(null);
  const originalTvView = useRef<RoomViewMode | null>(null);
  const openSoundtrackAfterTv = useRef(false);

  // Spatial physical notebook ("Pages & Fragments") state
  const { entries: journalEntries } = usePublishedJournal();
  const [notebookVisit, setNotebookVisit] = useState<NotebookVisit>('idle');
  const notebookSpreadRef = useRef<(() => NotebookSpreadProjection | null) | null>(null);
  const notebookTurnRef = useRef<NotebookTurnFrame | null>(null);
  const lastNotebookEntryRef = useRef<string | null>(null);
  const lastNotebookFilterRef = useRef<JournalLang>('en');

  const reducedMotion = useReducedMotion();
  const pageVisible = usePageVisible();

  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const spideyTimerRef = useRef<number | null>(null);
  const liliTimerRef = useRef<number | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const overlayStageRef = useRef<HTMLDivElement | null>(null);
  const telescopeOptics = useRef<TelescopeOptics | null>(null);

  // Trap keyboard Tab cycling inside any active content overlay; App's closeOverlay handles focus restore cleanly
  useModalFocusTrap(
    overlayStageRef,
    Boolean(activeOverlay) &&
      !spatialTelescope &&
      !isClosingOverlay &&
      (activeOverlay !== 'tv' || tvVisit === 'open') &&
      (activeOverlay !== 'diary' || notebookVisit === 'open' || effectiveRenderMode === '2d'),
    false
  );

  // Turntable audio state (persists seamlessly when leaving the overlay!)
  const [activeTrack, setActiveTrack] = useState<TrackItem>(() => {
    const saved = readSoundtrack();
    if (typeof saved.previewId === 'string' && /^[\w-]+$/.test(saved.previewId)) {
      return { ...TRACKS[0], id: saved.previewId, playlistId: saved.previewId, videoId: undefined,
        available: undefined, artwork: undefined, title: 'Public YouTube Music Playlist',
        artist: 'YouTube Music', collection: 'Preview', story: '', duration: '', year: '', rpm: '',
        musicUrl: 'https://music.youtube.com/playlist?list=' + saved.previewId };
    }
    return TRACKS.find(track => track.id === saved.trackId) ?? TRACKS[0];
  });
  const [collection, setCollection] = useState(() => {
    const saved = readSoundtrack().collection;
    return TRACKS.some(track => (track.collection || 'My Soundtrack') === saved)
      ? saved! : activeTrack.collection === 'Preview' ? TRACKS[0].collection || 'My Soundtrack'
        : activeTrack.collection || 'My Soundtrack';
  });
  const [playerRecord, setPlayerRecord] = useState<YT.VideoData>();
  const selectedTrackRef = useRef(activeTrack);
  const [musicDocked, setMusicDocked] = useState(false);
  const transport = useRef<SoundtrackTransport | null>(null);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const isPlayingMusicRef = useRef(false);
  isPlayingMusicRef.current = isPlayingMusic;

  const [volume, setVolume] = useState(() => {
    const saved = readSoundtrack().volume;
    return typeof saved === 'number' && saved >= 0 && saved <= 1 ? saved : audioEngine.getVolume();
  });
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  useEffect(() => { audioEngine.setVolume(volume); }, [volume]);

  const media = useMediaCoordinator({
    defaultChannel: (mediaProfiles.defaultChannel as TvChannel) || 'cat-mouse',
    getActiveTrackId: () => selectedTrackRef.current.id,
    getVolume: () => volumeRef.current,
    isMusicPlaying: () => isPlayingMusicRef.current,
    suspendMusic: () => transport.current?.suspend() ?? audioEngine.suspendTrack(setIsPlayingMusic),
  });

  const handleMusicPlaying = useCallback((playing: boolean) => {
    setIsPlayingMusic(playing);
    if (playing) {
      media.handleManualMusicStart();
    }
  }, [media.handleManualMusicStart]);

  // Lili state
  const [liliSpot, setLiliSpot] = useState<LiliSpot>('bed');
  const [liliAction, setLiliAction] = useState<LiliAction>('idle');
  const [liliTrick, setLiliTrick] = useState<CatTrickId | null>(null);
  const liliTrickIdxRef = useRef(0);
  const [liliAffection, setLiliAffection] = useState(2);
  const [liliMood, setLiliMood] = useState<CatMoodSummary>({ label: 'Cozy & Curious', tone: 'calm' });
  const [liliMenuOpen, setLiliMenuOpen] = useState(false);
  const [liliStatusText, setLiliStatusText] = useState('Curled up peacefully on the rust wool blanket.');

  // Spider-Man Easter egg state
  const [spideySwinging, setSpideySwinging] = useState(false);
  const [spideyQuipIdx, setSpideyQuipIdx] = useState(0);

  // Sync Frankfurt time attribute on <html> for ambient tokens
  useEffect(() => {
    document.documentElement.setAttribute('data-time', timePhase);
  }, [timePhase]);

  // Clean up any pending transition timers on unmount
  useEffect(() => {
    return () => {
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (spideyTimerRef.current) window.clearTimeout(spideyTimerRef.current);
      if (liliTimerRef.current) window.clearTimeout(liliTimerRef.current);
    };
  }, []);

  // Keep live Frankfurt clock fresh every 30s (pauses cleanly when tab is hidden)
  useEffect(() => {
    if (!pageVisible) return;
    const tick = () => {
      const now = getFrankfurtNow();
      setFrankfurtClock(now.formattedTime);
    };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [pageVisible]);

  // Legacy 2D-only ambient spot timer (in 3D mode, Zuckerwatte navigates and jumps autonomously via LiliBehaviorAgent!)
  useEffect(() => {
    if (renderMode === '3d') return;
    if (!hasEntered || !pageVisible || liliMenuOpen || liliAction !== 'idle' || activeOverlay || media.trailerPlaying) return;
    const id = window.setInterval(() => {
      setLiliSpot((prev) => {
        const spots: LiliSpot[] = ['bed', 'armchair', 'window'];
        const next = spots[(spots.indexOf(prev) + 1) % spots.length];
        setLiliStatusText(
          next === 'bed'
            ? 'Curled up peacefully on the rust wool blanket.'
            : next === 'armchair'
              ? 'Claimed the forest-green velvet armchair.'
              : 'Sitting on the window sill watching Frankfurt.'
        );
        return next;
      });
    }, 45000);
    return () => clearInterval(id);
  }, [hasEntered, pageVisible, liliMenuOpen, liliAction, activeOverlay]);

  const restoreFocus = useCallback(() => {
    const previous = lastFocusRef.current;
    lastFocusRef.current = null;
    requestAnimationFrame(() => {
      if (lastFocusRef.current) return;
      const fallback = document.querySelector<HTMLElement>('.hud-index-btn');
      const telescope = previous?.dataset.roomHotspot === 'telescope'
        ? document.querySelector<HTMLElement>('[data-room-hotspot="telescope"]')
        : null;
      const target = previous?.isConnected && !previous.closest('[inert]') ? previous : telescope ?? fallback;
      target?.focus({ preventScroll: true });
    });
  }, []);

  const finishTvReturn = useCallback(() => {
    setActiveOverlay(null);
    setZoomTarget(null);
    setTvVisit('return');
  }, []);

  useEffect(() => {
    if (tvVisit !== 'approach' && tvVisit !== 'return') return;
    const timeout = window.setTimeout(() => {
      if (tvVisit === 'approach') {
        setActiveOverlay('tv');
        setTvVisit(reducedMotion ? 'open' : 'reveal');
      } else {
        if (originalTvView.current) setViewMode(originalTvView.current);
        originalTvView.current = null;
        setTvVisit('idle');
        if (!openSoundtrackAfterTv.current) restoreFocus();
      }
    }, reducedMotion ? 0 : TV_APPROACH_MS + 16);
    return () => window.clearTimeout(timeout);
  }, [tvVisit, reducedMotion, restoreFocus]);

  // The scene reports when the approach and cover animation have both been drawn.
  const handleNotebookOpened = useCallback(() => {
    setActiveOverlay('diary');
    setNotebookVisit('open');
  }, []);

  useEffect(() => {
    if (notebookVisit === 'close') {
      const timeout = window.setTimeout(() => {
        setActiveOverlay(null);
        setZoomTarget(null);
        setNotebookVisit('return');
      }, reducedMotion ? 0 : NOTEBOOK_CLOSE_MS);
      return () => window.clearTimeout(timeout);
    }
    if (notebookVisit === 'return') {
      const timeout = window.setTimeout(() => {
        setNotebookVisit('idle');
        restoreFocus();
      }, reducedMotion ? 0 : NOTEBOOK_RETURN_MS + 16);
      return () => window.clearTimeout(timeout);
    }
  }, [notebookVisit, reducedMotion, restoreFocus]);

  const handlePersistNotebookSelection = useCallback((entryId: string, lang: JournalLang) => {
    lastNotebookEntryRef.current = entryId;
    lastNotebookFilterRef.current = lang;
  }, []);

  const handleNotebookTurnFrame = useCallback<NotebookTurnFrame>((progress, direction, ink, grip, afterDraw) => {
    if (notebookTurnRef.current) notebookTurnRef.current(progress, direction, ink, grip, afterDraw);
    else afterDraw?.();
  }, []);

  const closeOverlay = useCallback(() => {
    if (openTimerRef.current) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (tvVisit !== 'idle') {
      if (tvVisit === 'approach' || reducedMotion && tvVisit !== 'return') finishTvReturn();
      else if (tvVisit === 'reveal' || tvVisit === 'open') setTvVisit('conceal');
      return;
    }
    if (notebookVisit !== 'idle') {
      if (notebookVisit === 'open' || notebookVisit === 'approach') {
        notebookTurnRef.current?.(0, 1);
        setNotebookVisit('close');
      }
      return;
    }
    if (activeOverlay === 'telescope' && isClosingOverlay) return;
    setZoomTarget(null);
    if (!activeOverlay) return;
    if (activeOverlay === 'turntable') {
      setMusicDocked(Boolean((activeTrack.videoId || activeTrack.playlistId) && (isPlayingMusic || media.musicSuspendedForTrailer)));
      setActiveOverlay(null);
      setIsClosingOverlay(false);
      restoreFocus();
      return;
    }
    if (reducedMotion) {
      setActiveOverlay(null);
      setIsClosingOverlay(false);
      restoreFocus();
      return;
    }
    setIsClosingOverlay(true);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setActiveOverlay(null);
      setIsClosingOverlay(false);
      closeTimerRef.current = null;
      restoreFocus();
    }, activeOverlay === 'telescope' && effectiveRenderMode === '3d' ? TELESCOPE_RETURN_MS + 34 : 280);
  }, [activeOverlay, isClosingOverlay, effectiveRenderMode, activeTrack.videoId, activeTrack.playlistId, isPlayingMusic, media.musicSuspendedForTrailer, notebookVisit, reducedMotion, restoreFocus, tvVisit, finishTvReturn]);

  const closeLiliMenu = useCallback(() => {
    setLiliMenuOpen(false);
    setZoomTarget((prev) => (prev === 'lili' ? null : prev));
    setLiliAction((prev) => (prev === 'laser' ? 'idle' : prev));
  }, []);

  useEffect(() => {
    const onCloseLili = () => closeLiliMenu();
    window.addEventListener('amirs-room:close-lili', onCloseLili);
    return () => window.removeEventListener('amirs-room:close-lili', onCloseLili);
  }, [closeLiliMenu]);

  const stopSpidey = useCallback(() => {
    if (spideyTimerRef.current !== null) window.clearTimeout(spideyTimerRef.current);
    spideyTimerRef.current = null;
    setSpideySwinging(false);
  }, []);

  // Escape closes any active artifact overlay or Lili popover cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.repeat && !e.defaultPrevented) {
        if (activeOverlay || zoomTarget) {
          closeOverlay();
        }
        if (liliMenuOpen) {
          closeLiliMenu();
        } else if (spideySwinging && !activeOverlay && !zoomTarget) {
          stopSpidey();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeOverlay, zoomTarget, liliMenuOpen, closeOverlay, closeLiliMenu, spideySwinging, stopSpidey]);

  const handleEnterRoom = () => {
    audioEngine.playDoorKnock();
    setHasEntered(true);
  };

  const triggerSpidey = () => {
    if (spideySwinging) return;
    audioEngine.playWebThwip();
    setSpideySwinging(true);
    setSpideyQuipIdx((i) => (i + 1) % SPIDEY_QUIPS.length);
    if (spideyTimerRef.current) window.clearTimeout(spideyTimerRef.current);
    spideyTimerRef.current = window.setTimeout(() => {
      setSpideySwinging(false);
      spideyTimerRef.current = null;
    }, reducedMotion ? 2200 : 4300);
  };

  const handleSelectObject = (id: HotspotId) => {
    if (openTimerRef.current) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
      setIsClosingOverlay(false);
    }

    if (tvVisit !== 'idle') {
      if (id === 'turntable' && tvVisit === 'open') {
        openSoundtrackAfterTv.current = true;
        closeOverlay();
      }
      return;
    }
    if (notebookVisit !== 'idle') {
      return;
    }

    if (id === 'photos' && effectiveRenderMode === '3d') {
      window.dispatchEvent(new Event(OPEN_SPATIAL_GALLERY));
      return;
    }

    if (id === 'window') {
      // Clicking the window shifts softly to the next Frankfurt time of day!
      setTimePhase((prev) => PHASE_ORDER[(PHASE_ORDER.indexOf(prev) + 1) % PHASE_ORDER.length]);
      return;
    }
    if (id === 'lili') {
      setLiliMenuOpen((open) => {
        const next = !open;
        setZoomTarget(next ? 'lili' : null);
        return next;
      });
      return;
    }
    if (id === 'spiderman') {
      if (effectiveRenderMode === '2d') triggerSpidey();
      return;
    }

    if (document.activeElement instanceof HTMLElement) {
      lastFocusRef.current = id === 'telescope' && document.activeElement === document.body ? null : document.activeElement;
    }
    setLiliMenuOpen(false);
    setZoomTarget(id);
    if (id === 'tv') {
      setTvFramingMonitor(musicDocked);
      if (effectiveRenderMode === '2d' && viewMode !== 'cinema') {
        originalTvView.current = viewMode;
        setViewMode('cinema');
      }
      setTvVisit('approach');
      return;
    }
    if (id === 'diary' && effectiveRenderMode === '3d') {
      setNotebookVisit('approach');
      return;
    }
    if (id === 'telescope' && effectiveRenderMode === '3d') {
      telescopeOptics.current = null;
      setActiveOverlay(id);
      return;
    }
    const delay = reducedMotion ? 0 : 280;
    if (delay === 0) {
      setActiveOverlay(id as ActiveOverlay);
    } else {
      openTimerRef.current = window.setTimeout(() => {
        setActiveOverlay(id as ActiveOverlay);
        openTimerRef.current = null;
      }, delay);
    }
  };

  useEffect(() => {
    if (tvVisit === 'idle' && openSoundtrackAfterTv.current) {
      openSoundtrackAfterTv.current = false;
      handleSelectObject('turntable');
    }
  });

  const handleNavigateFromIndex = (id: HotspotId | 'monitor' | 'cabinet' | 'library') => {
    if (id === 'monitor') {
      closeLiliMenu();
      window.dispatchEvent(new Event('amirs-room:open-monitor'));
      return;
    }
    if (id === 'cabinet') {
      closeLiliMenu();
      window.dispatchEvent(new Event('amirs-room:open-cabinet'));
      return;
    }
    if (id === 'library') {
      closeLiliMenu();
      window.dispatchEvent(new Event('amirs-room:open-library'));
      return;
    }
    if (id === 'tv' || (effectiveRenderMode === '3d' && (id === 'diary' || id === 'telescope'))) {
      handleSelectObject(id);
      return;
    }
    const cinemaItems: HotspotId[] = ['turntable', 'tv', 'door'];
    const targetSide: RoomViewMode = cinemaItems.includes(id) ? 'cinema' : 'sanctuary';

    if (viewMode !== targetSide) {
      setViewMode(targetSide);
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      openTimerRef.current = window.setTimeout(() => handleSelectObject(id), reducedMotion ? 40 : 280);
    } else {
      handleSelectObject(id);
    }
  };

  const handleFlipView = (next: RoomViewMode, focusTarget?: HotspotId) => {
    setLiliMenuOpen(false);
    setZoomTarget(null);
    setViewMode(next);
    if (focusTarget && focusTarget !== 'window') {
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      openTimerRef.current = window.setTimeout(() => handleSelectObject(focusTarget), reducedMotion ? 40 : 300);
    }
  };

  const handleCollectionChange = (name: string) => {
    setCollection(name);
    saveSoundtrack({ collection: name });
  };

  const handleSelectTrack = (track: TrackItem) => {
    if (selectedTrackRef.current.id === track.id) return;
    selectedTrackRef.current = track;
    media.handleManualMusicStart();
    audioEngine.stopTrack();
    setIsPlayingMusic(false);
    setPlayerRecord(undefined);
    setActiveTrack(track);
    saveSoundtrack({ trackId: track.id, previewId: track.collection === 'Preview' ? track.playlistId : undefined });
    if (track.preset) audioEngine.playTrack(track.preset, track.audioUrl, handleMusicPlaying);
  };

  const handleTogglePlay = () => {
    if (!activeTrack.preset) {
      if (isPlayingMusic) {
        media.handleManualMusicPause();
        transport.current?.pause();
      } else {
        handleSelectObject('turntable');
      }
      return;
    }
    if (isPlayingMusic) {
      media.handleManualMusicPause();
      audioEngine.stopTrack();
      setIsPlayingMusic(false);
    } else {
      media.handleManualMusicStart();
      audioEngine.playTrack(activeTrack.preset, activeTrack.audioUrl, handleMusicPlaying);
    }
  };

  const handleVolumeChange = (value: number) => {
    setVolume(value);
    saveSoundtrack({ volume: value });
  };

  const bumpLiliAffection = useCallback(() => {
    setLiliAffection((v) => Math.min(5, v + 1));
  }, []);

  const handleLiliAction = (action: Exclude<LiliAction, 'idle'>) => {
    if (liliTimerRef.current) {
      window.clearTimeout(liliTimerRef.current);
      liliTimerRef.current = null;
    }

    if (action === 'laser') {
      if (liliAction === 'laser') {
        setLiliAction('idle');
        setLiliTrick(null);
        return;
      }
      setLiliTrick(null);
      setLiliAction('laser');
      setLiliAffection((v) => Math.min(5, v + 1));
      setLiliStatusText('Locked onto the red laser dot! Move cursor or tap the floor.');
      liliTimerRef.current = window.setTimeout(() => {
        setLiliAction('idle');
        liliTimerRef.current = null;
      }, 30000);
      return;
    }

    if (action === 'trick') {
      const nextTrick = CAT_TRICK_ORDER[liliTrickIdxRef.current % CAT_TRICK_ORDER.length];
      liliTrickIdxRef.current += 1;
      setLiliTrick(nextTrick);
      setLiliAction('trick');
      setLiliAffection((v) => Math.min(5, v + 1));
      setLiliStatusText(CAT_TRICKS[nextTrick].statusLine);
      liliTimerRef.current = window.setTimeout(() => {
        setLiliAction('idle');
        setLiliTrick(null);
        liliTimerRef.current = null;
      }, Math.round(CAT_TRICKS[nextTrick].duration * 1000));
      return;
    }

    setLiliTrick(null);
    setLiliAction(action);
    setLiliAffection((v) => Math.min(5, v + 1));
    if (action === 'pet') {
      if (effectiveRenderMode === '2d') audioEngine.playCatPurr();
      setLiliStatusText('Zuckerwatte closes her eyes and purrs softly against your hand.');
    } else if (action === 'feed') {
      setLiliStatusText('Crunch, crunch… salmon kibble bowl emptied in record time.');
    } else {
      setLiliStatusText('Wide eyes! Wiggling and batting the rolling ochre yarn ball.');
    }
    liliTimerRef.current = window.setTimeout(() => {
      setLiliAction('idle');
      liliTimerRef.current = null;
    }, action === 'play' ? 6200 : 5400);
  };

  const handleMoveLili = (spot: LiliSpot) => {
    setLiliSpot(spot);
    if (spot === 'bed' || spot === 'window') {
      setViewMode('sanctuary');
    }
    setLiliStatusText(
      spot === 'bed'
        ? 'Hopped onto the rust wool blanket for a nap.'
        : spot === 'armchair'
          ? 'Settled right into the green velvet armchair.'
          : spot === 'rug'
            ? 'Trotted onto the warm center rug to stretch out.'
            : 'Perched on the deep window sill watching the street.'
    );
  };

  return (
    <div className={`app-shell ${!pageVisible ? 'is-page-hidden' : ''}`}>
      {/* Subtle analog paper/film grain across the entire room */}
      <div className="analog-grain" aria-hidden="true" />

      {!hasEntered && (
        <DoorEntry
          timePhase={timePhase}
          frankfurtClock={frankfurtClock}
          loadProgress={effectiveRenderMode === '3d' ? roomLoadProgress : 100}
          onStart={effectiveRenderMode === '3d' ? () => {
            setPreloadArmed(true);
            preloadRoom3DStage();
          } : undefined}
          onEnter={handleEnterRoom}
        />
      )}

      {(hasEntered || preloadArmed) && (
        <div
          className={hasEntered ? 'room-entered-shell' : 'room-preload-shell'}
          aria-hidden={!hasEntered || undefined}
          inert={!hasEntered}
        >
          <div className={`room-input-scope ${effectiveRenderMode === '3d' && liliMenuOpen ? 'is-cat-visit' : ''}`} inert={tvVisit !== 'idle' || notebookVisit !== 'idle' || spatialTelescope}>
          <RoomStage
            isEntered={hasEntered}
            onLoadProgress={handleRoomLoadProgress}
            renderMode={effectiveRenderMode}
            viewMode={viewMode}
            timePhase={timePhase}
            isDecember={isDecember}
            isPlayingMusic={isPlayingMusic}
            tvChannel={media.tvChannel}
            tvPowered={media.tvPowered}
            activeTapeTitle={media.activeTape?.title ?? null}
            trailerLiveInRoom={roomTrailerVisible}
            onToggleTvPower={media.toggleTvPower}
            tvFramingMonitor={tvFramingMonitor}
            tvVisit={tvVisit}
            tvScreenRef={tvScreenRef}
            telescopeOptics={telescopeOptics}
            notebookVisit={notebookVisit}
            onNotebookOpened={handleNotebookOpened}
            notebookSpreadRef={notebookSpreadRef}
            notebookTurnRef={notebookTurnRef}
            zoomTarget={zoomTarget}
            hasOverlay={!!activeOverlay || tvVisit !== 'idle' || notebookVisit !== 'idle'}
            reducedMotion={reducedMotion}
            pageVisible={pageVisible}
            liliSpot={liliSpot}
            liliAction={liliAction}
            liliTrick={liliTrick}
            liliMood={liliMood}
            liliAffection={liliAffection}
            liliMenuOpen={liliMenuOpen}
            liliStatusText={liliStatusText}
            spideySwinging={spideySwinging}
            spideyQuip={SPIDEY_QUIPS[spideyQuipIdx]}
            onSelectObject={handleSelectObject}
            onFlipView={handleFlipView}
            onLiliAction={handleLiliAction}
            onLiliMood={setLiliMood}
            onLiliAffection={bumpLiliAffection}
            onMoveLili={handleMoveLili}
            onCloseLiliMenu={closeLiliMenu}
          />

          <RoomHud
            renderMode={effectiveRenderMode}
            viewMode={viewMode}
            timePhase={timePhase}
            frankfurtClock={frankfurtClock}
            isDecember={isDecember}
            isPlayingMusic={isPlayingMusic}
            currentTrackTitle={playerRecord?.title || activeTrack.title}
            onSelectRenderMode={(m) => {
              closeLiliMenu();
              setRenderMode(resolveRenderMode(m));
            }}
            onToggleView={() => {
              closeLiliMenu();
              setZoomTarget(null);
              setViewMode((v) => (v === 'sanctuary' ? 'cinema' : 'sanctuary'));
            }}
            onSelectTime={setTimePhase}
            onToggleDecember={() => setIsDecember((d) => !d)}
            onToggleMusic={handleTogglePlay}
            onNavigateObject={handleNavigateFromIndex}
          />

          </div>

          {(activeOverlay || notebookVisit !== 'idle' || musicDocked || (media.tvPowered && Boolean(media.activeTape))) && (
            <div ref={overlayStageRef} data-spatial-telescope={spatialTelescope || undefined} data-smart-tv={tvVisit !== 'idle' || undefined} data-spatial-notebook={notebookVisit !== 'idle' || undefined} className={`overlay-stage ${isClosingOverlay ? 'is-closing' : ''} ${!activeOverlay && notebookVisit === 'idle' ? 'music-only' : ''}`}>
              <Suspense fallback={null}>
              {activeOverlay === 'diary' && effectiveRenderMode === '2d' && <DiaryOverlay onClose={closeOverlay} />}
              {effectiveRenderMode === '3d' && notebookVisit !== 'idle' && (
                <NotebookReader
                  entries={journalEntries}
                  visit={notebookVisit}
                  reducedMotion={reducedMotion}
                  initialEntryId={lastNotebookEntryRef.current}
                  initialFilter={lastNotebookFilterRef.current}
                  projectNotebookRef={notebookSpreadRef}
                  onPageTurnFrame={handleNotebookTurnFrame}
                  onPersistSelection={handlePersistNotebookSelection}
                  onSetDown={closeOverlay}
                />
              )}
              {activeOverlay === 'photos' && <PhotoWallOverlay photos={PHOTOS} onClose={closeOverlay} />}
              {(activeOverlay === 'turntable' || musicDocked) && (
                <TurntableOverlay
                  tracks={TRACKS}
                  selectedCollection={collection}
                  onCollectionChange={handleCollectionChange}
                  onPlayerRecord={setPlayerRecord}
                  docked={activeOverlay !== 'turntable'}
                  suspendedForTrailer={media.trailerPlaying}
                  transport={transport}
                  onDismissMonitor={() => {
                    media.handleManualMusicPause();
                    setMusicDocked(false);
                  }}
                  onOpenDeck={() => handleSelectObject('turntable')}
                  onPlaying={handleMusicPlaying}
                  activeTrack={activeTrack}
                  isPlaying={isPlayingMusic}
                  volume={volume}
                  onSelectTrack={handleSelectTrack}
                  onTogglePlay={handleTogglePlay}
                  onVolumeChange={handleVolumeChange}
                  onClose={closeOverlay}
                />
              )}
              {(activeOverlay === 'tv' || (media.tvPowered && Boolean(media.activeTape))) && (
                <CinemaOverlay
                  films={FILMS}
                  defaultSeries={DEFAULT_SERIES}
                  tvChannel={media.tvChannel}
                  onChangeChannel={media.selectChannel}
                  powered={media.tvPowered}
                  visit={tvVisit}
                  renderMode={effectiveRenderMode}
                  screenRef={tvScreenRef}
                  reducedMotion={reducedMotion}
                  onHandoffComplete={tvVisit === 'conceal' ? finishTvReturn : () => setTvVisit('open')}
                  onRoomTrailerVisible={setRoomTrailerVisible}
                  onTogglePower={media.toggleTvPower}
                  activeTape={media.activeTape}
                  tapeRevision={media.tapeRevision}
                  tapeStartSeconds={media.tapePositionRef.current}
                  powerEpoch={media.powerEpochRef.current}
                  trailerMessage={media.trailerMessage}
                  trailerTransportRef={media.trailerTransportRef}
                  onSelectTape={media.selectTape}
                  onClearTapeForTab={media.clearTapeForTab}
                  onSaveTapePosition={media.saveTapePosition}
                  onTrailerPlaying={media.handleTrailerPlaying}
                  onTrailerEnded={media.handleTrailerEnded}
                  onTrailerMessage={media.setTrailerMessage}
                  music={{
                    playing: isPlayingMusic,
                    title: playerRecord?.title || activeTrack.title,
                    artist: playerRecord?.author || activeTrack.artist,
                    artwork: playerRecord ? TRACKS.find(track => track.videoId === playerRecord.video_id)?.artwork : activeTrack.artwork,
                    canSkip: Boolean(activeTrack.playlistId) || TRACKS
                      .slice(TRACKS.findIndex(track => track.id === activeTrack.id) + 1)
                      .some(track => track.collection === activeTrack.collection && track.available !== false),
                    onOpen: () => handleSelectObject('turntable'),
                    onPause: handleTogglePlay,
                    onNext: () => transport.current?.next(),
                  }}
                  onClose={closeOverlay}
                />
              )}
              {activeOverlay === 'telescope' && (
                effectiveRenderMode === '3d'
                  ? <TelescopeVisit optics={telescopeOptics} returning={isClosingOverlay} onBack={closeOverlay} />
                  : <TelescopeOverlay stars={STARS} timePhase={timePhase} onClose={closeOverlay} />
              )}
              {activeOverlay === 'door' && (
                <GuestbookDoorOverlay
                  onClose={closeOverlay}
                  onStepOutside={() => {
                    closeOverlay();
                    media.resetAllOnExit();
                    setMusicDocked(false);
                    audioEngine.stopTrack();
                    setIsPlayingMusic(false);
                    setHasEntered(false);
                  }}
                />
              )}
              </Suspense>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
