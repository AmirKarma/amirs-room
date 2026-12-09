import { useEffect, useRef, useState } from 'react';
import catalog from './content/musicCatalog.json';
import musicConfig from './content/musicConfig.json';
import tracksData from './content/tracks.json';
import photosData from './content/photos.json';
import filmsData from './content/films.json';
import seriesData from './content/series.json';
import curiosityData from './content/curiosity.json';
import mediaProfiles from './content/mediaProfiles.json';
import { getFrankfurtNow, PHASE_ORDER, type TimePhase } from './lib/frankfurtTime';
import type { RoomViewMode } from './lib/iso';
import type { TvChannel } from './lib/tvCartoonCanvas';
import type { SeriesItem } from './lib/bingers';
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

const playlistSleeves: TrackItem[] = musicConfig.collections.map(({title,playlistId}) => ({
  id:playlistId, playlistId, title, artist:'YouTube Music', collection:title,
  musicUrl:'https://music.youtube.com/playlist?list='+playlistId, story:'',year:'',rpm:'',duration:'',
  sleeveBg:'#795744',sleeveAccent:'#dfc29b',labelColor:'#a77854',
}));
const TRACKS: TrackItem[] = catalog.length ? catalog : playlistSleeves.length ? playlistSleeves :
  tracksData.map(track => ({...track, story: '', collection: 'Room demos'})) as TrackItem[];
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
  const [zoomTarget, setZoomTarget] = useState<HotspotId | null>(null);

  // Turntable audio state (persists seamlessly when leaving the overlay!)
  const positions = useRef(new Map<string, number>());
  const [activeTrack, setActiveTrack] = useState<TrackItem>(TRACKS[0]);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [volume, setVolume] = useState(audioEngine.getVolume());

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

  // Keep live Frankfurt clock fresh every 30s
  useEffect(() => {
    const tick = () => {
      const now = getFrankfurtNow();
      setFrankfurtClock(now.formattedTime);
    };
    const id = window.setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  // Subtle ambient Lili spot wandering every 45s when idle
  useEffect(() => {
    if (!hasEntered || liliMenuOpen || liliAction !== 'idle') return;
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
  }, [hasEntered, liliMenuOpen, liliAction]);

  // Escape closes any active artifact overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveOverlay(null);
        setZoomTarget(null);
        setLiliMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleEnterRoom = () => {
    audioEngine.playDoorKnock();
    setHasEntered(true);
  };

  const closeOverlay = () => {
    setActiveOverlay(null);
    setZoomTarget(null);
  };

  const triggerSpidey = () => {
    if (spideySwinging) return;
    audioEngine.playWebThwip();
    setSpideySwinging(true);
    setSpideyQuipIdx((i) => (i + 1) % SPIDEY_QUIPS.length);
    window.setTimeout(() => {
      setSpideySwinging(false);
    }, 3400);
  };

  const handleSelectObject = (id: HotspotId) => {
    if (id === 'window') {
      // Clicking the window shifts softly to the next Frankfurt time of day!
      setTimePhase((prev) => PHASE_ORDER[(PHASE_ORDER.indexOf(prev) + 1) % PHASE_ORDER.length]);
      return;
    }
    if (id === 'lili') {
      setLiliMenuOpen((o) => !o);
      return;
    }
    if (id === 'spiderman') {
      triggerSpidey();
      return;
    }
    setLiliMenuOpen(false);
    setZoomTarget(id);
    window.setTimeout(() => {
      setActiveOverlay(id as ActiveOverlay);
    }, 240);
  };

  const handleNavigateFromIndex = (id: HotspotId) => {
    const cinemaItems: HotspotId[] = ['turntable', 'tv', 'spiderman', 'door'];
    const targetSide: RoomViewMode = cinemaItems.includes(id) ? 'cinema' : 'sanctuary';

    if (viewMode !== targetSide) {
      setViewMode(targetSide);
      window.setTimeout(() => handleSelectObject(id), 340);
    } else {
      handleSelectObject(id);
    }
  };

  const handleFlipView = (next: RoomViewMode, focusTarget?: HotspotId) => {
    setLiliMenuOpen(false);
    setViewMode(next);
    if (focusTarget && focusTarget !== 'window') {
      window.setTimeout(() => handleSelectObject(focusTarget), 380);
    }
  };

  const handleSelectTrack = (track: TrackItem) => {
    setActiveTrack(track);
    if (track.videoId || track.playlistId) {
      audioEngine.stopTrack();
      setIsPlayingMusic(false);
      return;
    }
    setIsPlayingMusic(true);
    audioEngine.playTrack(track.preset!, track.audioUrl);
  };

  const handleTogglePlay = () => {
    if (activeTrack.videoId || activeTrack.playlistId) {
      handleSelectObject('turntable');
      return;
    }
    if (isPlayingMusic) {
      audioEngine.stopTrack();
      setIsPlayingMusic(false);
    } else {
      setIsPlayingMusic(true);
      audioEngine.playTrack(activeTrack.preset!, activeTrack.audioUrl);
    }
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    audioEngine.setVolume(v);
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
    window.setTimeout(() => {
      setLiliAction('idle');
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
    <div className="app-shell">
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
          <RoomStage
            renderMode={renderMode}
            viewMode={viewMode}
            timePhase={timePhase}
            isDecember={isDecember}
            isPlayingMusic={isPlayingMusic}
            tvChannel={tvChannel}
            zoomTarget={zoomTarget}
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
            onCloseLiliMenu={() => setLiliMenuOpen(false)}
          />

          <RoomHud
            renderMode={renderMode}
            viewMode={viewMode}
            timePhase={timePhase}
            frankfurtClock={frankfurtClock}
            isDecember={isDecember}
            isPlayingMusic={isPlayingMusic}
            currentTrackTitle={activeTrack.title}
            onSelectRenderMode={(m) => {
              setLiliMenuOpen(false);
              setRenderMode(m);
            }}
            onToggleView={() => setViewMode((v) => (v === 'sanctuary' ? 'cinema' : 'sanctuary'))}
            onSelectTime={setTimePhase}
            onToggleDecember={() => setIsDecember((d) => !d)}
            onToggleMusic={handleTogglePlay}
            onNavigateObject={handleNavigateFromIndex}
          />

          {activeOverlay === 'diary' && <DiaryOverlay onClose={closeOverlay} />}
          {activeOverlay === 'photos' && <PhotoWallOverlay photos={PHOTOS} onClose={closeOverlay} />}
          {activeOverlay === 'turntable' && (
            <TurntableOverlay
              tracks={TRACKS}
              positions={positions.current}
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
                setHasEntered(false);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

export default App;
