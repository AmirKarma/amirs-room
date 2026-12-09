import React, { useLayoutEffect, useRef, useState } from 'react';
import { Clapperboard, Disc3, ExternalLink, Film, Heart, Pause, Power, SkipForward, Tv, X } from 'lucide-react';
import { screenTransform, TV_HANDOFF_MS, type ScreenQuad, type TvVisit } from '../../lib/tvApproach';
import type { TvChannel } from '../../lib/tvCartoonCanvas';
import { TvCartoon } from '../TvCartoon';
import { formatStars } from '../../lib/letterboxd';
import type { SeriesItem } from '../../lib/bingers';
import watchedFilms from '../../content/letterboxdWatched.json';
import lbMovies from '../../content/letterboxdRecent.json';
import { FavoriteTapes, type FavoriteTape, type TapeClip } from './FavoriteTapes';
import { GiphyTapePreview } from './GiphyTapePreview';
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
  screenRef: React.RefObject<(() => ScreenQuad | null) | null>;
  reducedMotion: boolean;
  onHandoffComplete: () => void;
  onTogglePower: () => void;
  lastTapeClips: React.RefObject<Map<string, string>>;
  lastGiphyIds: React.RefObject<Map<string, string>>;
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
  powered, visit, screenRef, reducedMotion, onHandoffComplete,
  onTogglePower, lastTapeClips, lastGiphyIds,
  music,
}) => {
  const [activeTab, setActiveTab] = useState<TvTab>('live');
  const [selection, setSelection] = useState<{ tape: FavoriteTape; clip?: TapeClip; revision: number }>();
  const revision = useRef(0);

  function selectTape(tape: FavoriteTape) {
    const clips = tape.previews ?? [];
    const previous = lastTapeClips.current.get(tape.id);
    const alternatives = clips.filter(clip => clip.src !== previous);
    const choices = alternatives.length ? alternatives : clips;
    const clip = choices[Math.floor(Math.random() * choices.length)];
    if (clip) lastTapeClips.current.set(tape.id, clip.src);
    setSelection({ tape, clip, revision: ++revision.current });
  }

  function selectChannel(channel: TvChannel) {
    setSelection(undefined);
    onChangeChannel(channel);
  }

  function selectTab(tab: TvTab) {
    if (tab !== 'live') setSelection(undefined);
    setActiveTab(tab);
  }

  const surfaceRef = useRef<HTMLDivElement>(null);
  const bezelPowerRef = useRef<HTMLButtonElement>(null);
  const standbyBackRef = useRef<HTMLButtonElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const cartoonRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(onHandoffComplete);
  useLayoutEffect(() => { completedRef.current = onHandoffComplete; });

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    const chrome = chromeRef.current;
    const cartoon = cartoonRef.current;
    if (!surface || !chrome || !cartoon) return;

    function placeSurface() {
      const corners = screenRef.current?.();
      if (!corners || !surface) return;
      const [a, b, c, d] = corners;
      const width = Math.hypot(b.x - a.x, b.y - a.y);
      const height = Math.hypot(d.x - a.x, d.y - a.y);
      if (width < 1 || height < 1) return;
      surface.style.width = `${width}px`;
      surface.style.height = `${height}px`;
      surface.style.transform = screenTransform(corners, new DOMRect(0, 0, width, height));
      const power = bezelPowerRef.current;
      if (power) {
        power.style.left = `${(c.x + d.x) / 2 + ((c.x + d.x) - (a.x + b.x)) * .014}px`;
        power.style.top = `${(c.y + d.y) / 2 + ((c.y + d.y) - (a.y + b.y)) * .014}px`;
      }
      const back = standbyBackRef.current;
      if (back) {
        back.style.left = `${b.x}px`;
        back.style.top = `${b.y}px`;
      }
    }

    function measureSlot() {
      const slot = slotRef.current?.getBoundingClientRect();
      const bounds = surface?.getBoundingClientRect();
      const viewport = scrollRef.current?.getBoundingClientRect();
      if (!slot || !bounds || !viewport || !surface || !bounds.width || !bounds.height) return null;
      const scaleX = surface.clientWidth / bounds.width;
      const scaleY = surface.clientHeight / bounds.height;
      const topClip = Math.max(0, viewport.top - slot.top) * scaleY;
      const bottomClip = Math.max(0, slot.bottom - viewport.bottom) * scaleY;
      return {
        left: `${(slot.left - bounds.left) * scaleX}px`,
        top: `${(slot.top - bounds.top) * scaleY}px`,
        width: `${slot.width * scaleX}px`,
        height: `${slot.height * scaleY}px`,
        clipPath: `inset(${topClip}px 0 ${bottomClip}px 0 round 5px)`,
        opacity: topClip + bottomClip >= slot.height * scaleY ? 0 : 1,
      };
    }

    const full = { left: '0px', top: '0px', width: '100%', height: '100%', clipPath: 'inset(0 round 0px)', opacity: 1 };

    function syncCartoon() {
      if (visit !== 'open' || !cartoon) return;
      Object.assign(cartoon.style, measureSlot() ?? { ...full, opacity: 0 });
    }

    placeSurface();
    syncCartoon();

    let frame = 0;
    const syncSurface = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { placeSurface(); syncCartoon(); });
    };
    const scroll = scrollRef.current;
    const observer = new ResizeObserver(syncCartoon);
    if (slotRef.current) observer.observe(slotRef.current);
    if (scroll) observer.observe(scroll);
    scroll?.addEventListener('scroll', syncCartoon, { passive: true });
    window.addEventListener('resize', syncSurface);

    const effects: Animation[] = [];
    let cancelled = false;
    if (visit === 'reveal' || visit === 'conceal') {
      const entering = visit === 'reveal';
      const slot = measureSlot() ?? { ...full, opacity: 0 };
      const duration = reducedMotion ? 0 : TV_HANDOFF_MS;
      const timing = { duration, fill: 'both' as const, easing: 'cubic-bezier(.27,.58,.24,1)' };
      const domOpacity = getComputedStyle(chrome).opacity;
      const midFlight = cartoon.style.left !== '' && !entering
        ? { left: cartoon.style.left, top: cartoon.style.top, width: cartoon.style.width,
            height: cartoon.style.height, clipPath: cartoon.style.clipPath, opacity: Number(cartoon.style.opacity) }
        : slot;
      effects.push(
        chrome.animate(entering ? [{ opacity: 0 }, { opacity: 1, offset: .86 }, { opacity: 1 }] :
          [{ opacity: domOpacity }, { opacity: 0, offset: .78 }, { opacity: 0 }], timing),
        cartoon.animate(entering ? [full, slot] : [midFlight, full], timing),
      );
      Promise.all(effects.map(effect => effect.finished)).then(() => {
        if (!cancelled) completedRef.current();
      }, () => {});
    }

    return () => {
      cancelled = true;
      if (visit === 'reveal' && surface.isConnected) {
        effects.forEach(effect => effect.commitStyles());
      }
      effects.forEach(effect => effect.cancel());
      cancelAnimationFrame(frame);
      observer.disconnect();
      scroll?.removeEventListener('scroll', syncCartoon);
      window.removeEventListener('resize', syncSurface);
    };
  }, [visit, screenRef, activeTab, powered, reducedMotion]);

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

  return (
    <>
    <section ref={surfaceRef} className={`tv-smart-surface modern-cinema ${powered ? 'is-powered' : 'is-standby'}`}
      data-tv-visit={visit} aria-label="My Cinema — TV, Letterboxd & Bingers" inert={visit !== 'open'}>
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
              <Tv size={14} />
              <span>On Air</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'letterboxd'}
              className={`tv-tab-btn ${activeTab === 'letterboxd' ? 'is-active' : ''}`}
              onClick={() => selectTab('letterboxd')}
            >
              <Film size={14} />
              <span>Letterboxd · Movies</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bingers'}
              className={`tv-tab-btn ${activeTab === 'bingers' ? 'is-active' : ''}`}
              onClick={() => selectTab('bingers')}
            >
              <Clapperboard size={14} />
              <span>Bingers · Series</span>
            </button>
            </div>
            <button type="button" className="tv-step-back" onClick={onClose}>
              <X size={15} aria-hidden="true" />
              <span>Step back</span>
            </button>
            <CinemaMusicControls music={music} />
          </div>}

          {powered ? <div ref={scrollRef} className="tv-panel-scroll">

          {/* ============ TAB 1: LIVE CARTOON TV + FAVORITE VHS SHELF ============ */}
          {activeTab === 'live' && (
            <div className="cinema-grid">
              <div className="tv-live-column">
                <div ref={slotRef} className="tv-cartoon-screen tv-cartoon-slot" />

                {/* Mechanical Retro Channel Switcher */}
                <div className="tv-channel-strip">
                  <div className="tv-channel-buttons">
                    <button
                      type="button"
                      className={`ch-btn ${!selection && tvChannel === 'cat-mouse' ? 'is-active' : ''}`}
                      onClick={() => selectChannel('cat-mouse')}
                    >
                      CH 01 · Cat &amp; Mouse
                    </button>
                    <button
                      type="button"
                      className={`ch-btn ${!selection && tvChannel === 'spiderman' ? 'is-active' : ''}`}
                      onClick={() => selectChannel('spiderman')}
                    >
                      CH 02 · Web-Slinger
                    </button>
                  </div>
                  <span className="mono-stamp tv-sync-hint" aria-live="polite">{selection?.tape.title ?? "Also playing live in the room"}</span>
                </div>

              </div>

              <FavoriteTapes selectedId={selection?.tape.id} onSelect={selectTape} />
            </div>
          )}

          {/* ============ TAB 2: LETTERBOXD — TOP & RECENTLY WATCHED MOVIES ============ */}
          {activeTab === 'letterboxd' && (
            <div className="media-feed-panel">
              <div className="media-feed-top">
                <div>
                  <span className="mono-stamp">
                    LETTERBOXD · @{lbUsername}
                  </span>
                  <h3>Movies &amp; Diary</h3>
                </div>
                <div className="media-sub-controls">
                  <button
                    type="button"
                    className={`media-filter-pill ${lbSubView === 'all' ? 'is-active' : ''}`}
                    onClick={() => setLbSubView('all')}
                  >
                    All Films ({watchedFilms.length})
                  </button>
                  <button
                    type="button"
                    className={`media-filter-pill ${lbSubView === 'recent' ? 'is-active' : ''}`}
                    onClick={() => setLbSubView('recent')}
                  >
                    Recently Watched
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
                  <a
                    className="media-filter-pill"
                    href={`https://letterboxd.com/${lbUsername}/films/`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Letterboxd profile <ExternalLink size={12} />
                  </a>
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
                <div>
                  <span className="mono-stamp">
                    BINGERS {bingersHandle ? `· @${bingersHandle}` : '· SERIES WATCHLOG'}
                  </span>
                  <h3>Top &amp; Recently Watched Series</h3>
                </div>
                <div className="media-sub-controls">
                  <button
                    type="button"
                    className={`media-filter-pill ${seriesFilter === 'recent' ? 'is-active' : ''}`}
                    onClick={() => setSeriesFilter('recent')}
                  >
                    Recently Watched
                  </button>
                  <button
                    type="button"
                    className={`media-filter-pill ${seriesFilter === 'top' ? 'is-active' : ''}`}
                    onClick={() => setSeriesFilter('top')}
                  >
                    Top Series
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

          </div> : <div className="tv-panel-scroll tv-standby-glass" role="img" aria-label="TV screen off" />}

        </div>
        <div ref={cartoonRef} className="tv-cartoon-layer">
          {powered && (activeTab === 'live' || visit === 'conceal') &&
            (visit === 'open' && selection
              ? <GiphyTapePreview key={`${selection.revision}:${reducedMotion}`} tape={selection.tape} clip={selection.clip}
                  reducedMotion={reducedMotion} lastIds={lastGiphyIds} />
              : <TvCartoon channel={tvChannel} reducedMotion={reducedMotion} />)}
        </div>
    </section>
    <button ref={bezelPowerRef} type="button" className="tv-physical-power" hidden={visit !== 'open'}
      data-powered={powered} onClick={() => { setSelection(undefined); onTogglePower(); }}
      aria-label={powered ? 'Power off TV' : 'Power on TV'} title={powered ? 'Power off' : 'Power on'}>
      <span><Power size={11} aria-hidden="true" /></span>
    </button>
    {!powered && visit === 'open' && (
      <button ref={standbyBackRef} type="button" className="tv-standby-back tv-step-back" onClick={onClose}>
        <X size={15} aria-hidden="true" />
        <span>Step back</span>
      </button>
    )}
    </>
  );
};
