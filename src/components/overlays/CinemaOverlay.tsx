import { SpatialExitSurface, StepBackButton } from '../ui/RoomControls';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Clapperboard, Disc3, ExternalLink, Film, Heart, Pause, Power, SkipForward, Tv } from 'lucide-react';
import { coverAffineScreenTransform, isGeckoEngine, screenTransform, TV_HANDOFF_MS, TV_PLAYER_MIN_PX, type TvScreenProjection, type TvVisit } from '../../lib/tvApproach';
import type { TvChannel } from '../../lib/tvCartoonCanvas';
import { TvCartoon } from '../TvCartoon';
import { formatStars } from '../../lib/letterboxd';
import type { SeriesItem } from '../../lib/bingers';
import watchedFilms from '../../content/letterboxdWatched.json';
import lbMovies from '../../content/letterboxdRecent.json';
import { FavoriteTapes, type FavoriteTape } from './FavoriteTapes';
import { TapeTrailer } from './TapeTrailer';
import type { TrailerTransport } from '../../lib/mediaCoordinator';
import mediaProfiles from '../../content/mediaProfiles.json';
import './cinemaHousing.css';

export interface FilmItem {
  id: string;
  title: string;
  director: string;
  year: number;
  country: string;
  spineColor: string;
  screenTone: [string, string, string];
  quote: string;
  note: string;
}

interface CinemaOverlayProps {
  films: FilmItem[];
  defaultSeries: SeriesItem[];
  tvChannel: TvChannel;
  onChangeChannel: (ch: TvChannel) => void;
  onClose: () => void;
  powered: boolean;
  visit: TvVisit;
  renderMode: '2d' | '3d';
  screenRef: React.RefObject<(() => TvScreenProjection | null) | null>;
  reducedMotion: boolean;
  onHandoffComplete: () => void;
  onRoomTrailerVisible: (visible: boolean) => void;
  onTogglePower: () => void;
  activeTape: FavoriteTape | null;
  tapeRevision: number;
  tapeStartSeconds: number;
  powerEpoch: number;
  trailerMessage: string;
  trailerTransportRef: React.MutableRefObject<TrailerTransport | null>;
  onSelectTape: (tape: FavoriteTape) => void;
  onClearTapeForTab: () => void;
  onSaveTapePosition: (sec: number) => void;
  onTrailerPlaying: (playing: boolean, epoch: number) => void;
  onTrailerEnded: (epoch: number) => void;
  onTrailerMessage: (msg: string) => void;
  music: {
    playing: boolean;
    title: string;
    artist: string;
    artwork?: string;
    canSkip: boolean;
    onOpen: () => void;
    onPause: () => void;
    onNext: () => void;
  };
}

function CinemaMusicControls({ music }: { music: CinemaOverlayProps['music'] }) {
  return (
    <div className={`cinema-music ${music.playing ? 'is-playing' : ''}`}
      role="group" aria-label="Now playing" inert={!music.playing}>
      <button type="button" className="cinema-track" onClick={music.onOpen} aria-label="Open My Soundtrack">
        <span className="cinema-track-art">
          <Disc3 size={20} aria-hidden="true" />
          {music.artwork && <img key={music.artwork} src={music.artwork} alt=""
            onError={(event) => { event.currentTarget.hidden = true; }} />}
        </span>
        <span className="cinema-track-meta">
          <strong>{music.title}</strong>
          <small>{music.artist}</small>
        </span>
      </button>
      <button type="button" className="cinema-music-action" onClick={music.onPause} aria-label="Pause soundtrack">
        <Pause size={15} aria-hidden="true" />
      </button>
      <button type="button" className="cinema-music-action" onClick={music.onNext}
        disabled={!music.canSkip} aria-label="Next soundtrack track">
        <SkipForward size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

type TvTab = 'live' | 'letterboxd' | 'bingers';

const CHANNEL_INFO: Record<TvChannel, { code: string; short: string; title: string }> = {
  'cat-mouse': { code: 'CH 01', short: 'Cat & Mouse', title: 'Cat & Mouse' },
  spiderman: { code: 'CH 02', short: 'Web-Slinger', title: 'Web-Slinger' },
};

function truncateNote(text: string, max = 92): string {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).replace(/[.,;:!?—-]+$/, '')}…`;
}

export const CinemaOverlay: React.FC<CinemaOverlayProps> = ({
  films,
  defaultSeries,
  tvChannel,
  onChangeChannel,
  onClose,
  powered, visit, renderMode, screenRef, reducedMotion, onHandoffComplete, onRoomTrailerVisible,
  onTogglePower,
  activeTape,
  tapeRevision,
  tapeStartSeconds,
  powerEpoch,
  trailerMessage,
  trailerTransportRef,
  onSelectTape,
  onClearTapeForTab,
  onSaveTapePosition,
  onTrailerPlaying,
  onTrailerEnded,
  onTrailerMessage,
  music,
}) => {
  const [activeTab, setActiveTab] = useState<TvTab>('live');
  const [roomCompliant, setRoomCompliant] = useState(false);
  const roomCompliantRef = useRef(false);
  const showTrailer = Boolean(powered && activeTape && (visit !== 'open' || activeTab === 'live'));
  const isFocused = visit === 'open';

  useLayoutEffect(() => {
    if (!showTrailer || !isFocused) return;
    function revealSlot() {
      const slot = slotRef.current;
      const viewport = surfaceRef.current?.hasAttribute('data-tv-compact') ? chromeRef.current : scrollRef.current;
      if (!slot || !viewport) return;
      const bounds = viewport.getBoundingClientRect();
      const screen = slot.getBoundingClientRect();
      if (screen.top < bounds.top || screen.bottom > bounds.bottom) {
        viewport.scrollTop += screen.top - bounds.top;
      }
    }
    let frame = 0;
    function afterResize() {
      cancelAnimationFrame(frame);
      // Wait for the resized TV projection and its scroll container to settle.
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(revealSlot); });
    }
    revealSlot();
    window.addEventListener('resize', afterResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', afterResize);
    };
  }, [showTrailer, isFocused, tapeRevision]);

  function selectTape(tape: FavoriteTape) {
    onSelectTape(tape);
  }

  function selectChannel(channel: TvChannel) {
    onChangeChannel(channel);
  }

  function selectTab(tab: TvTab) {
    if (tab !== 'live') onClearTapeForTab();
    setActiveTab(tab);
  }

  const surfaceRef = useRef<HTMLDivElement>(null);
  const bezelPowerRef = useRef<HTMLButtonElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const cartoonRef = useRef<HTMLDivElement>(null);
  const trailerLayerRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(onHandoffComplete);
  useLayoutEffect(() => { completedRef.current = onHandoffComplete; });
  const roomVisCbRef = useRef(onRoomTrailerVisible);
  useLayoutEffect(() => { roomVisCbRef.current = onRoomTrailerVisible; });
  useLayoutEffect(() => () => roomVisCbRef.current(false), []);

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    const chrome = chromeRef.current;
    const cartoon = cartoonRef.current;
    const trailerLayer = trailerLayerRef.current;
    if (!surface || !chrome || !cartoon) return;

    function updateRoomCompliance(next: boolean) {
      if (next !== roomCompliantRef.current) {
        roomCompliantRef.current = next;
        setRoomCompliant(next);
      }
      const isRoom = visit === 'idle' || visit === 'approach' || visit === 'return';
      roomVisCbRef.current(Boolean(showTrailer && isRoom && next));
    }

    function placeSurface() {
      const projection = screenRef.current?.();
      if (!surface) return;

      const isRoomMode = visit === 'idle' || visit === 'approach' || visit === 'return';
      const compliant = Boolean(
        projection &&
          projection.frontFacing &&
          !projection.occluded &&
          projection.inFrustum &&
          projection.minWidthPx >= 96 &&
          projection.minHeightPx >= 54
      );

      if (visit !== 'open') {
        updateRoomCompliance(Boolean(compliant && projection &&
          projection.minWidthPx >= TV_PLAYER_MIN_PX && projection.minHeightPx >= TV_PLAYER_MIN_PX));
      }
      if (isRoomMode) {
        if (!compliant || !projection) {
          // Hide the projected surface when its screen is too small or out of view.
          surface.style.visibility = 'hidden';
          surface.style.opacity = '0';
          surface.style.transform = 'none';
          return;
        }
        // True projective homography from canonical 16:9 box onto the exact 3D/2D TV screen quad
        const baseW = 640;
        const baseH = 360;
        surface.style.visibility = 'visible';
        surface.style.opacity = '1';
        surface.style.width = `${baseW}px`;
        surface.style.height = `${baseH}px`;
        surface.style.transform = screenTransform(projection.quad, new DOMRect(0, 0, baseW, baseH));
        return;
      }

      if (!projection) {
        surface.style.visibility = 'hidden';
        surface.style.opacity = '0';
        return;
      }
      const [a, b, c, d] = projection.quad;
      const width = Math.hypot(b.x - a.x, b.y - a.y);
      const height = Math.hypot(d.x - a.x, d.y - a.y);
      if (width < 1 || height < 1) {
        surface.style.visibility = 'hidden';
        surface.style.opacity = '0';
        return;
      }
      surface.style.visibility = 'visible';
      surface.style.opacity = '1';
      const shortViewport = window.innerWidth <= 1049 && window.innerHeight <= 768;
      surface.toggleAttribute('data-tv-compact', window.innerWidth <= 860 || shortViewport || height < 300);
      surface.style.width = `${width}px`;
      surface.style.height = `${height}px`;
      surface.style.transform = (isGeckoEngine() ? coverAffineScreenTransform : screenTransform)(projection.quad, new DOMRect(0, 0, width, height));
      const power = bezelPowerRef.current;
      if (power) {
        power.style.left = `${(c.x + d.x) / 2 + ((c.x + d.x) - (a.x + b.x)) * .014}px`;
        power.style.top = `${(c.y + d.y) / 2 + ((c.y + d.y) - (a.y + b.y)) * .014}px`;
      }
    }

    function measureSlot() {
      const slot = slotRef.current?.getBoundingClientRect();
      const bounds = surface?.getBoundingClientRect();
      const scrollViewport = activeTab === 'live' && surface?.hasAttribute('data-tv-compact') ? chrome : scrollRef.current;
      const viewport = scrollViewport?.getBoundingClientRect();
      if (!slot || !bounds || !viewport || !surface || !bounds.width || !bounds.height) return null;
      // The projection includes the border, but absolute child offsets start inside it.
      const scaleX = surface.offsetWidth / bounds.width;
      const scaleY = surface.offsetHeight / bounds.height;
      const topClip = Math.max(0, viewport.top - slot.top) * scaleY;
      const bottomClip = Math.max(0, slot.bottom - viewport.bottom) * scaleY;
      return {
        left: `${(slot.left - bounds.left) * scaleX - surface.clientLeft}px`,
        top: `${(slot.top - bounds.top) * scaleY - surface.clientTop}px`,
        width: `${slot.width * scaleX}px`,
        height: `${slot.height * scaleY}px`,
        clipPath: `inset(${topClip}px 0 ${bottomClip}px 0 round 5px)`,
        opacity: topClip + bottomClip >= slot.height * scaleY ? 0 : 1,
      };
    }

    const full = { left: '0px', top: '0px', width: '100%', height: '100%', clipPath: 'inset(0 round 0px)', opacity: 1 };

    function syncLayers() {
      if (!cartoon) return;
      if (visit === 'open') {
        updateRoomCompliance(true);
        const slotStyle = measureSlot() ?? { ...full, opacity: 0 };
        Object.assign(cartoon.style, slotStyle);
        if (trailerLayer) Object.assign(trailerLayer.style, slotStyle);
      } else {
        // Clear any committed inline opacity from previous reveal animation so CSS hides chrome cleanly
        if (visit !== 'conceal') {
          chrome!.style.opacity = '';
        }
        Object.assign(cartoon.style, full);
        if (trailerLayer) Object.assign(trailerLayer.style, full);
      }
    }

    placeSurface();
    syncLayers();

    let frame = 0;
    const syncSurface = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { placeSurface(); syncLayers(); });
    };

    // Continuously track projected room TV screen while stepping back, returning, or playing in the room
    let trackRaf = 0;
    let tracking = visit !== 'open';
    const trackLoop = () => {
      if (!tracking) return;
      placeSurface();
      trackRaf = requestAnimationFrame(trackLoop);
    };
    if (tracking) {
      trackRaf = requestAnimationFrame(trackLoop);
    }

    const scroll = scrollRef.current;
    const observer = new ResizeObserver(syncLayers);
    if (slotRef.current) observer.observe(slotRef.current);
    if (scroll) observer.observe(scroll);
    scroll?.addEventListener('scroll', syncLayers, { passive: true });
    chrome.addEventListener('scroll', syncLayers, { passive: true });
    window.addEventListener('resize', syncSurface);

    const effects: Animation[] = [];
    let cancelled = false;
    if (visit === 'reveal' || visit === 'conceal') {
      const entering = visit === 'reveal';
      const slot = measureSlot() ?? { ...full, opacity: 0 };
      const duration = reducedMotion ? 0 : TV_HANDOFF_MS;
      const timing = { duration, fill: 'both' as const, easing: 'cubic-bezier(.27,.58,.24,1)' };
      const domOpacity = getComputedStyle(chrome).opacity;
      const targetLayer = showTrailer && trailerLayer ? trailerLayer : cartoon;
      const midFlight = targetLayer.style.left !== '' && !entering
        ? { left: targetLayer.style.left, top: targetLayer.style.top, width: targetLayer.style.width,
            height: targetLayer.style.height, clipPath: targetLayer.style.clipPath, opacity: Number(targetLayer.style.opacity) }
        : slot;
      effects.push(
        chrome.animate(entering ? [{ opacity: 0 }, { opacity: 1, offset: .86 }, { opacity: 1 }] :
          [{ opacity: domOpacity }, { opacity: 0, offset: .78 }, { opacity: 0 }], timing),
        targetLayer.animate(entering ? [full, slot] : [midFlight, full], timing),
      );
      Promise.all(effects.map(effect => effect.finished)).then(() => {
        if (!cancelled) completedRef.current();
      }, () => {});
    }

    return () => {
      cancelled = true;
      tracking = false;
      cancelAnimationFrame(trackRaf);
      if (visit === 'reveal' && surface.isConnected) {
        effects.forEach(effect => effect.commitStyles());
      }
      effects.forEach(effect => effect.cancel());
      cancelAnimationFrame(frame);
      observer.disconnect();
      scroll?.removeEventListener('scroll', syncLayers);
      chrome.removeEventListener('scroll', syncLayers);
      window.removeEventListener('resize', syncSurface);
    };
  }, [visit, screenRef, activeTab, powered, reducedMotion, showTrailer]);

  const lbUsername = mediaProfiles.letterboxdUsername;
  const [lbSubView, setLbSubView] = useState<'all' | 'recent' | 'top' | 'liked'>('all');
  const bingersHandle = mediaProfiles.bingersUsername;
  const seriesList = defaultSeries;
  const [seriesFilter, setSeriesFilter] = useState<'recent' | 'top'>('recent');

  const topLetterboxd = [...watchedFilms]
    .filter((m) => (m.rating ?? 0) >= 4)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 8);
  const likedFilms = watchedFilms.filter(movie => movie.liked);
  const filmsByView = { all: watchedFilms, liked: likedFilms, top: topLetterboxd, recent: lbMovies };
  const displayedLbMovies = filmsByView[lbSubView];

  // Compute Top vs Recent Series
  const topSeries = [...seriesList]
    .filter((s) => s.status === 'favorite' || (s.rating ?? 0) >= 4.5)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const displayedSeries = seriesFilter === 'top' && topSeries.length > 0 ? topSeries : seriesList;

  const currentChannel = CHANNEL_INFO[tvChannel];
  const liveStatusLabel = showTrailer && activeTape
    ? trailerMessage || `${activeTape.director} · ${activeTape.year}`
    : 'Playing in room';

  return (
    <>
    {visit === 'open' && (
      <>
        <SpatialExitSurface onExit={onClose} />
        <StepBackButton onClick={onClose} />
      </>
    )}
    <section ref={surfaceRef} className={`tv-smart-surface modern-cinema ${activeTab === 'live' && powered ? 'tv-on-air' : ''} ${powered ? 'is-powered' : 'is-standby'}`}
      data-tv-visit={visit} data-render-mode={renderMode} aria-label="My Cinema — TV, Letterboxd & Bingers" inert={visit !== 'open'}>
        <div ref={chromeRef} className="tv-bezel tv-smart-chrome">
          {powered && <div className="tv-input-bar">
            <div className="tv-tab-group" role="tablist" aria-label="TV channels and connected services">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'live'}
              className={`tv-tab-btn ${activeTab === 'live' ? 'is-active' : ''}`}
              onClick={() => selectTab('live')}
            >
              <Tv size={14} aria-hidden="true" />
              <span className="tv-tab-label-full">On Air</span>
              <span className="tv-tab-label-short">On Air</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'letterboxd'}
              className={`tv-tab-btn ${activeTab === 'letterboxd' ? 'is-active' : ''}`}
              onClick={() => selectTab('letterboxd')}
            >
              <Film size={14} aria-hidden="true" />
              <span className="tv-tab-label-full">Letterboxd · Movies</span>
              <span className="tv-tab-label-short">Movies</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bingers'}
              className={`tv-tab-btn ${activeTab === 'bingers' ? 'is-active' : ''}`}
              onClick={() => selectTab('bingers')}
            >
              <Clapperboard size={14} aria-hidden="true" />
              <span className="tv-tab-label-full">Bingers · Series</span>
              <span className="tv-tab-label-short">Series</span>
            </button>
            </div>

            {!music.playing && (
              <div className="tv-header-status" aria-live="polite">
                <span className={`tv-status-dot ${showTrailer && activeTape ? 'is-tape' : 'is-live'}`} aria-hidden="true" />
                <span className="mono-stamp">
                  {showTrailer && activeTape
                    ? `VHS · ${activeTape.title}`
                    : `${currentChannel.code} · ${currentChannel.short}`}
                </span>
              </div>
            )}

            <CinemaMusicControls music={music} />
          </div>}

          {powered ? <div ref={scrollRef} className="tv-panel-scroll">

          {/* ============ TAB 1: LIVE CARTOON TV + FAVORITE VHS SHELF ============ */}
          {activeTab === 'live' && (
            <div className="cinema-grid">
              <div className="tv-live-column">
                <div ref={slotRef} className="tv-cartoon-screen tv-cartoon-slot" />

                {/* Program Status & Tactile Channel Deck */}
                <div className="tv-deck">
                  <div className="tv-program-bar">
                    <div className="tv-program-info">
                      <span className={`tv-onair-pill ${showTrailer && activeTape ? 'is-tape' : 'is-live'}`}>
                        <span className="tv-status-dot" aria-hidden="true" />
                        {showTrailer && activeTape ? 'VHS' : 'LIVE'}
                      </span>
                      <strong className="tv-program-title">
                        {showTrailer && activeTape ? activeTape.title : currentChannel.title}
                      </strong>
                    </div>
                    <span className="mono-stamp tv-sync-hint" aria-live="polite">
                      {liveStatusLabel}
                    </span>
                  </div>

                  <div className="tv-channel-buttons" role="group" aria-label="Switch TV channel">
                    <button
                      type="button"
                      className={`ch-btn ${!activeTape && tvChannel === 'cat-mouse' ? 'is-active' : ''}`}
                      onClick={() => selectChannel('cat-mouse')}
                    >
                      <span className="ch-code">CH 01</span>
                      <span className="ch-name">Cat &amp; Mouse</span>
                    </button>
                    <button
                      type="button"
                      className={`ch-btn ${!activeTape && tvChannel === 'spiderman' ? 'is-active' : ''}`}
                      onClick={() => selectChannel('spiderman')}
                    >
                      <span className="ch-code">CH 02</span>
                      <span className="ch-name">Web-Slinger</span>
                    </button>
                  </div>
                </div>

              </div>

              <FavoriteTapes selectedId={activeTape?.id} onSelect={selectTape} />
            </div>
          )}

          {/* ============ TAB 2: LETTERBOXD — TOP & RECENTLY WATCHED MOVIES ============ */}
          {activeTab === 'letterboxd' && (
            <div className="media-feed-panel">
              <div className="media-feed-top">
                <div className="media-feed-heading">
                  <div className="media-feed-kicker">
                    <span className="mono-stamp">
                      LETTERBOXD · @{lbUsername}
                    </span>
                    <a
                      className="media-profile-link"
                      href={`https://letterboxd.com/${lbUsername}/films/`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Profile <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>
                  <h3>Movies &amp; Diary</h3>
                </div>
                <div className="media-sub-controls" role="group" aria-label="Filter movies">
                  <button
                    type="button"
                    className={`media-filter-pill ${lbSubView === 'all' ? 'is-active' : ''}`}
                    onClick={() => setLbSubView('all')}
                  >
                    All ({watchedFilms.length})
                  </button>
                  <button
                    type="button"
                    className={`media-filter-pill ${lbSubView === 'recent' ? 'is-active' : ''}`}
                    onClick={() => setLbSubView('recent')}
                  >
                    Recent
                  </button>
                  <button
                    type="button"
                    className={`media-filter-pill ${lbSubView === 'top' ? 'is-active' : ''}`}
                    onClick={() => setLbSubView('top')}
                  >
                    Top Rated
                  </button>
                  <button
                    type="button"
                    className={`media-filter-pill ${lbSubView === 'liked' ? 'is-active' : ''}`}
                    onClick={() => setLbSubView('liked')}
                  >
                    Liked ({likedFilms.length})
                  </button>
                </div>
              </div>

              {displayedLbMovies.length > 0 ? (
                <div className="poster-shelf-grid">
                  {displayedLbMovies.map((movie) => (
                    <a
                      key={movie.id}
                      href={movie.link || `https://letterboxd.com/${lbUsername}/`}
                      target="_blank"
                      rel="noreferrer"
                      className="media-poster-card"
                    >
                      <div className="poster-thumb">
                        {movie.posterUrl ? (
                          <img src={movie.posterUrl} alt={movie.title} loading="lazy" />
                        ) : (
                          <div className="poster-fallback">{movie.title}</div>
                        )}
                        {movie.liked && (
                          <span className="poster-stars poster-like" role="img" aria-label="Liked on Letterboxd">
                            <Heart size={13} fill="currentColor" aria-hidden="true" />
                          </span>
                        )}
                        {movie.rating != null && <span className="poster-stars">{formatStars(movie.rating)}</span>}
                      </div>
                      <div className="poster-meta">
                        <strong>{movie.title}</strong>
                        <span>
                          {movie.year} {movie.watchedDate ? `· ${movie.watchedDate}` : ''}
                        </span>
                        {movie.review && <p className="poster-review">“{truncateNote(movie.review, 92)}”</p>}
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="curated-fallback-list">
                  <div className="poster-shelf-grid">
                    {films.map((film) => (
                      <div key={film.id} className="media-poster-card">
                        <div
                          className="poster-thumb"
                          style={{
                            background: `linear-gradient(155deg, ${film.screenTone[1]} 0%, ${film.screenTone[0]} 100%)`,
                          }}
                        >
                          <div className="poster-fallback">
                            <span>{film.title}</span>
                            <small>{film.director}</small>
                          </div>
                          <span className="poster-stars">★★★★★</span>
                        </div>
                        <div className="poster-meta">
                          <strong>{film.title}</strong>
                          <span>
                            {film.year} · {film.country}
                          </span>
                          <p className="poster-review">“{truncateNote(film.note, 92)}”</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============ TAB 3: BINGERS — TOP & RECENTLY WATCHED SERIES ============ */}
          {activeTab === 'bingers' && (
            <div className="media-feed-panel">
              <div className="media-feed-top">
                <div className="media-feed-heading">
                  <span className="mono-stamp">
                    BINGERS {bingersHandle ? `· @${bingersHandle}` : '· SERIES WATCHLOG'}
                  </span>
                  <h3>Series Watchlog</h3>
                </div>
                <div className="media-sub-controls" role="group" aria-label="Filter series">
                  <button
                    type="button"
                    className={`media-filter-pill ${seriesFilter === 'recent' ? 'is-active' : ''}`}
                    onClick={() => setSeriesFilter('recent')}
                  >
                    Recent ({seriesList.length})
                  </button>
                  <button
                    type="button"
                    className={`media-filter-pill ${seriesFilter === 'top' ? 'is-active' : ''}`}
                    onClick={() => setSeriesFilter('top')}
                  >
                    Top Rated ({topSeries.length})
                  </button>
                </div>
              </div>

              <div className="series-card-grid">
                {displayedSeries.map((show) => (
                  <article
                    key={show.id}
                    className="series-ticket-card"
                    style={{ borderLeftColor: show.accentColor }}
                  >
                    <div className="series-ticket-head">
                      <span className="series-progress-tag">{show.progress}</span>
                      <span className="series-stars">{formatStars(show.rating)}</span>
                    </div>
                    <h4>
                      {show.title} {show.year ? <small>({show.year})</small> : null}
                    </h4>
                    <p>{show.note}</p>
                    <span className="mono-stamp">{show.watchedDate}</span>
                  </article>
                ))}
              </div>
            </div>
          )}

          </div> : (
            <div className="tv-panel-scroll tv-standby-glass" role="region" aria-label="TV screen off">
              <button
                type="button"
                className="tv-standby-wake"
                onClick={onTogglePower}
              >
                <span className="tv-standby-led" aria-hidden="true" />
                <Power size={15} aria-hidden="true" />
                <span>Turn on TV</span>
              </button>
            </div>
          )}

        </div>
        <div ref={cartoonRef} className="tv-cartoon-layer">
          {powered && !showTrailer && (activeTab === 'live' || visit === 'conceal') &&
            <TvCartoon channel={tvChannel} reducedMotion={reducedMotion} />}
        </div>
        <div
          ref={trailerLayerRef}
          className={`tv-trailer-layer ${isFocused && showTrailer ? 'is-focused' : 'is-room'}`}
          aria-hidden={!isFocused || !showTrailer}
        >
          {showTrailer && activeTape && (
            <TapeTrailer
              key={tapeRevision}
              tape={activeTape}
              startSeconds={tapeStartSeconds}
              epoch={powerEpoch}
              surfaceMode={isFocused ? 'focused' : 'room'}
              spatialVisible={roomCompliant}
              reducedMotion={reducedMotion}
              transportRef={trailerTransportRef}
              onPositionChange={onSaveTapePosition}
              onPlaying={onTrailerPlaying}
              onEnded={onTrailerEnded}
              onMessage={onTrailerMessage}
            />
          )}
        </div>
    </section>
    <button ref={bezelPowerRef} type="button" className="tv-physical-power" hidden={visit !== 'open'}
      data-powered={powered} onClick={onTogglePower}
      aria-label={powered ? 'Power off TV' : 'Power on TV'} title={powered ? 'Power off' : 'Power on'}>
      <span><Power size={11} aria-hidden="true" /></span>
    </button>
    </>
  );
};
