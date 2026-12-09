import { useCallback, useEffect, useRef, useState } from 'react';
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
import { TV_APPROACH_MS, type ScreenQuad, type TvVisit } from './lib/tvApproach';
import { useModalFocusTrap } from './lib/modalFocusTrap';
import type { RoomViewMode } from './lib/iso';
import type { TvChannel } from './lib/tvCartoonCanvas';
import type { SeriesItem } from './lib/bingers';
import { readSoundtrack, saveSoundtrack } from './lib/soundtrackStorage';
import { audioEngine } from './lib/audioEngine';
import { DoorEntry } from './components/DoorEntry';
import { type RenderDimension, RoomStage } from './components/RoomStage';
import { RoomHud } from './components/RoomHud';
import type { HotspotId, LiliSpot } from './components/illustrations/SanctuaryView';
import type { LiliAction } from './components/illustrations/LiliCat';
import { DiaryOverlay } from './components/overlays/DiaryOverlay';
import { type TrackItem, TurntableOverlay } from './components/overlays/TurntableOverlay';
import { type PhotoMemory, PhotoWallOverlay } from './components/overlays/PhotoWallOverlay';
import { CinemaOverlay, type FilmItem } from './components/overlays/CinemaOverlay';
import { type CuriosityStar, TelescopeOverlay } from './components/overlays/TelescopeOverlay';
import { GuestbookDoorOverlay } from './components/overlays/GuestbookDoorOverlay';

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
  'Wait—is Lili watching me?',
  '3.40 m ceiling. Plenty of swing room.',
  'Don’t tell Amir I moved his vinyls.',
];

type ActiveOverlay = 'diary' | 'photos' | 'turntable' | 'tv' | 'telescope' | 'door' | null;

export function App() {
  const initialNow = getFrankfurtNow();

  const [hasEntered, setHasEntered] = useState(false);
  const [renderMode, setRenderMode] = useState<RenderDimension>('2d');
  const [viewMode, setViewMode] = useState<RoomViewMode>('sanctuary');
  const [tvChannel, setTvChannel] = useState<TvChannel>(
    (mediaProfiles.defaultChannel as TvChannel) || 'cat-mouse'
  );
  const [timePhase, setTimePhase] = useState<TimePhase>(initialNow.phase);
  const [frankfurtClock, setFrankfurtClock] = useState(initialNow.formattedTime);
  const [isDecember, setIsDecember] = useState(initialNow.isDecember);

  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(null);
  const [isClosingOverlay, setIsClosingOverlay] = useState(false);
  const [zoomTarget, setZoomTarget] = useState<HotspotId | null>(null);

  const [tvFramingMonitor, setTvFramingMonitor] = useState(false);
  const [tvVisit, setTvVisit] = useState<TvVisit>('idle');
  const tvScreenRef = useRef<(() => ScreenQuad | null) | null>(null);
  const originalTvView = useRef<RoomViewMode | null>(null);
  const openSoundtrackAfterTv = useRef(false);

  const reducedMotion = useReducedMotion();
  const pageVisible = usePageVisible();

  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const spideyTimerRef = useRef<number | null>(null);
  const liliTimerRef = useRef<number | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const overlayStageRef = useRef<HTMLDivElement | null>(null);

  // Trap keyboard Tab cycling inside any active content overlay; App's closeOverlay handles focus restore cleanly
  useModalFocusTrap(overlayStageRef, Boolean(activeOverlay) && !isClosingOverlay && (activeOverlay !== 'tv' || tvVisit === 'open'), false);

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
  const [tvPowered, setTvPowered] = useState(true);
  const lastTvTapeClips = useRef(new Map<string, string>());
  const lastTvGiphyIds = useRef(new Map<string, string>());
  const toggleTvPower = useCallback(() => setTvPowered(value => !value), []);
  const selectedTrackRef = useRef(activeTrack);
  const [musicDocked, setMusicDocked] = useState(false);
  const transport = useRef<{ pause: () => void; next: () => void } | null>(null);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [volume, setVolume] = useState(() => {
    const saved = readSoundtrack().volume;
    return typeof saved === 'number' && saved >= 0 && saved <= 1 ? saved : audioEngine.getVolume();
  });
  useEffect(() => { audioEngine.setVolume(volume); }, [volume]);

  // Lili state
  const [liliSpot, setLiliSpot] = useState<LiliSpot>('bed');
  const [liliAction, setLiliAction] = useState<LiliAction>('idle');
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

  // Subtle ambient Lili spot wandering every 45s when idle & tab active
  useEffect(() => {
    if (!hasEntered || !pageVisible || liliMenuOpen || liliAction !== 'idle' || activeOverlay) return;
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
    const el = lastFocusRef.current;
    if (el && document.contains(el)) {
      window.setTimeout(() => el.focus({ preventScroll: true }), 40);
    }
    lastFocusRef.current = null;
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
    setZoomTarget(null);
    if (!activeOverlay) return;
    if (activeOverlay === 'turntable') {
      setMusicDocked(Boolean((activeTrack.videoId || activeTrack.playlistId) && isPlayingMusic));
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
    }, 280);
  }, [activeOverlay, activeTrack.videoId, activeTrack.playlistId, isPlayingMusic, reducedMotion, restoreFocus, tvVisit, finishTvReturn]);

  const closeLiliMenu = useCallback(() => {
    setLiliMenuOpen(false);
    setZoomTarget((prev) => (prev === 'lili' ? null : prev));
  }, []);

  // Escape closes any active artifact overlay or Lili popover cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeOverlay || zoomTarget) {
          closeOverlay();
        }
        if (liliMenuOpen) {
          closeLiliMenu();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeOverlay, zoomTarget, liliMenuOpen, closeOverlay, closeLiliMenu]);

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
      triggerSpidey();
      return;
    }

    if (document.activeElement instanceof HTMLElement) {
      lastFocusRef.current = document.activeElement;
    }
    setLiliMenuOpen(false);
    setZoomTarget(id);
    if (id === 'tv') {
      setTvFramingMonitor(musicDocked);
      if (renderMode === '2d' && viewMode !== 'cinema') {
        originalTvView.current = viewMode;
        setViewMode('cinema');
      }
      setTvVisit('approach');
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

  const handleNavigateFromIndex = (id: HotspotId) => {
    if (id === 'tv') {
      handleSelectObject(id);
      return;
    }
    const cinemaItems: HotspotId[] = ['turntable', 'tv', 'spiderman', 'door'];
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
    audioEngine.stopTrack();
    setIsPlayingMusic(false);
    setPlayerRecord(undefined);
    setActiveTrack(track);
    saveSoundtrack({ trackId: track.id, previewId: track.collection === 'Preview' ? track.playlistId : undefined });
    if (track.preset) audioEngine.playTrack(track.preset, track.audioUrl, setIsPlayingMusic);
  };

  const handleTogglePlay = () => {
    if (!activeTrack.preset) {
      if (isPlayingMusic) transport.current?.pause();
      else handleSelectObject('turntable');
      return;
    }
    if (isPlayingMusic) {
      audioEngine.stopTrack();
      setIsPlayingMusic(false);
    } else {
      audioEngine.playTrack(activeTrack.preset, activeTrack.audioUrl, setIsPlayingMusic);
    }
  };

  const handleVolumeChange = (value: number) => {
    setVolume(value);
    saveSoundtrack({ volume: value });
  };

  const handleLiliAction = (action: Exclude<LiliAction, 'idle'>) => {
    setLiliAction(action);
    if (action === 'pet') {
      audioEngine.playCatPurr();
      setLiliStatusText('Lili closes her eyes and purrs softly against your hand.');
    } else if (action === 'feed') {
      setLiliStatusText('Crunch, crunch… terracotta treat bowl emptied in record time.');
    } else {
      setLiliStatusText('Wide eyes! Batting enthusiastically at the ochre yarn ball.');
    }
    if (liliTimerRef.current) window.clearTimeout(liliTimerRef.current);
    liliTimerRef.current = window.setTimeout(() => {
      setLiliAction('idle');
      liliTimerRef.current = null;
    }, 3200);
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
          : 'Perched on the deep window sill watching the street.'
    );
  };

  return (
    <div className={`app-shell ${!pageVisible ? 'is-page-hidden' : ''}`}>
      {/* Subtle analog paper/film grain across the entire room */}
      <div className="analog-grain" aria-hidden="true" />

      {!hasEntered ? (
        <DoorEntry
          timePhase={timePhase}
          frankfurtClock={frankfurtClock}
          onEnter={handleEnterRoom}
        />
      ) : (
        <>
          <div className="room-input-scope" inert={tvVisit !== 'idle'}>
          <RoomStage
            renderMode={renderMode}
            viewMode={viewMode}
            timePhase={timePhase}
            isDecember={isDecember}
            isPlayingMusic={isPlayingMusic}
            tvChannel={tvChannel}
            tvPowered={tvPowered}
            onToggleTvPower={toggleTvPower}
            tvFramingMonitor={tvFramingMonitor}
            tvVisit={tvVisit}
            tvScreenRef={tvScreenRef}
            zoomTarget={zoomTarget}
            hasOverlay={!!activeOverlay || tvVisit !== 'idle'}
            reducedMotion={reducedMotion}
            pageVisible={pageVisible}
            liliSpot={liliSpot}
            liliAction={liliAction}
            liliMenuOpen={liliMenuOpen}
            liliStatusText={liliStatusText}
            spideySwinging={spideySwinging}
            spideyQuip={SPIDEY_QUIPS[spideyQuipIdx]}
            onSelectObject={handleSelectObject}
            onFlipView={handleFlipView}
            onLiliAction={handleLiliAction}
            onMoveLili={handleMoveLili}
            onCloseLiliMenu={closeLiliMenu}
          />

          <RoomHud
            renderMode={renderMode}
            viewMode={viewMode}
            timePhase={timePhase}
            frankfurtClock={frankfurtClock}
            isDecember={isDecember}
            isPlayingMusic={isPlayingMusic}
            currentTrackTitle={playerRecord?.title || activeTrack.title}
            onSelectRenderMode={(m) => {
              closeLiliMenu();
              setRenderMode(m);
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

          {(activeOverlay || musicDocked) && (
            <div ref={overlayStageRef} data-smart-tv={tvVisit !== 'idle' || undefined} className={`overlay-stage ${isClosingOverlay ? 'is-closing' : ''} ${!activeOverlay ? 'music-only' : ''}`}>
              {activeOverlay === 'diary' && <DiaryOverlay onClose={closeOverlay} />}
              {activeOverlay === 'photos' && <PhotoWallOverlay photos={PHOTOS} onClose={closeOverlay} />}
              {(activeOverlay === 'turntable' || musicDocked) && (
                <TurntableOverlay
                  tracks={TRACKS}
                  selectedCollection={collection}
                  onCollectionChange={handleCollectionChange}
                  onPlayerRecord={setPlayerRecord}
                  docked={activeOverlay !== 'turntable'}
                  transport={transport}
                  onDismissMonitor={() => setMusicDocked(false)}
                  onOpenDeck={() => handleSelectObject('turntable')}
                  onPlaying={setIsPlayingMusic}
                  activeTrack={activeTrack}
                  isPlaying={isPlayingMusic}
                  volume={volume}
                  onSelectTrack={handleSelectTrack}
                  onTogglePlay={handleTogglePlay}
                  onVolumeChange={handleVolumeChange}
                  onClose={closeOverlay}
                />
              )}
              {activeOverlay === 'tv' && (
                <CinemaOverlay
                  films={FILMS}
                  defaultSeries={DEFAULT_SERIES}
                  tvChannel={tvChannel}
                  onChangeChannel={setTvChannel}
                  powered={tvPowered}
                  visit={tvVisit}
                  screenRef={tvScreenRef}
                  reducedMotion={reducedMotion}
                  onHandoffComplete={tvVisit === 'conceal' ? finishTvReturn : () => setTvVisit('open')}
                  onTogglePower={toggleTvPower}
                  lastTapeClips={lastTvTapeClips}
                  lastGiphyIds={lastTvGiphyIds}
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
                <TelescopeOverlay stars={STARS} timePhase={timePhase} onClose={closeOverlay} />
              )}
              {activeOverlay === 'door' && (
                <GuestbookDoorOverlay
                  onClose={closeOverlay}
                  onStepOutside={() => {
                    closeOverlay();
                    setMusicDocked(false);
                    audioEngine.stopTrack();
                    setIsPlayingMusic(false);
                    setHasEntered(false);
                  }}
                />
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
