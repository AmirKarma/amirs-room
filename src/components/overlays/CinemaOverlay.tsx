import React, { useEffect, useRef, useState } from 'react';
import { Clapperboard, ExternalLink, Film, Link2, RefreshCw, Tv, Upload, X } from 'lucide-react';
import { renderTvCartoonFrame, type TvChannel } from '../../lib/tvCartoonCanvas';
import {
  fetchLetterboxdFeed,
  formatStars,
  getCachedLetterboxdMovies,
  getSavedLetterboxdUser,
  type LetterboxdMovie,
} from '../../lib/letterboxd';
import {
  getSavedBingersSeries,
  getSavedBingersUser,
  parseBingersCsv,
  saveBingersUser,
  type SeriesItem,
} from '../../lib/bingers';
import mediaProfiles from '../../content/mediaProfiles.json';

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
}

type TvTab = 'live' | 'letterboxd' | 'bingers' | 'connect';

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
}) => {
  const [activeTab, setActiveTab] = useState<TvTab>('live');
  const [selectedFilm, setSelectedFilm] = useState<FilmItem>(films[0]);

  // Letterboxd live state
  const [lbUsername, setLbUsername] = useState(() => getSavedLetterboxdUser(mediaProfiles.letterboxdUsername));
  const [lbMovies, setLbMovies] = useState<LetterboxdMovie[]>(() => getCachedLetterboxdMovies() ?? []);
  const [lbLoading, setLbLoading] = useState(false);
  const [lbStatus, setLbStatus] = useState<string>('');
  const [lbSubView, setLbSubView] = useState<'recent' | 'top'>('recent');

  // Bingers state
  const [bingersHandle, setBingersHandle] = useState(() => getSavedBingersUser(mediaProfiles.bingersUsername));
  const [seriesList, setSeriesList] = useState<SeriesItem[]>(() => getSavedBingersSeries() ?? defaultSeries);
  const [bingersStatus, setBingersStatus] = useState<string>('');
  const [seriesFilter, setSeriesFilter] = useState<'recent' | 'top'>('recent');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live retro cartoon animation loop when viewing the TV screen (throttled ~30fps, pauses when hidden or reduced-motion)
  useEffect(() => {
    if (activeTab !== 'live') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      renderTvCartoonFrame(ctx, canvas.width, canvas.height, tvChannel, 0.8);
      return;
    }

    let raf = 0;
    const start = performance.now();
    let lastDraw = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      if (now - lastDraw < 32) return;
      lastDraw = now;
      const t = ((now - start) / 1000) * 0.85;
      renderTvCartoonFrame(ctx, canvas.width, canvas.height, tvChannel, t);
    };
    renderTvCartoonFrame(ctx, canvas.width, canvas.height, tvChannel, 0);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [activeTab, tvChannel]);

  // Auto-refresh Letterboxd if a default username was configured in mediaProfiles.json and not yet cached
  useEffect(() => {
    if (lbUsername && lbMovies.length === 0) {
      void handleSyncLetterboxd(lbUsername);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSyncLetterboxd = async (userToFetch = lbUsername) => {
    if (!userToFetch.trim()) {
      setLbStatus('Enter your Letterboxd username to pull your real recently watched & top films.');
      return;
    }
    setLbLoading(true);
    setLbStatus('');
    try {
      const synced = await fetchLetterboxdFeed(userToFetch);
      setLbMovies(synced);
      setLbStatus(`Synced ${synced.length} films live from letterboxd.com/${userToFetch.replace(/^@/, '')}`);
    } catch (err) {
      setLbStatus(err instanceof Error ? err.message : 'Could not sync Letterboxd feed.');
    } finally {
      setLbLoading(false);
    }
  };

  const handleBingersCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBingersCsv(text);
      setSeriesList(parsed);
      setBingersStatus(`Imported ${parsed.length} series from ${file.name}!`);
    } catch (err) {
      setBingersStatus(err instanceof Error ? err.message : 'Could not read CSV file.');
    }
  };

  const handleSaveBingersProfile = (e: React.FormEvent) => {
    e.preventDefault();
    saveBingersUser(bingersHandle);
    setBingersStatus(
      bingersHandle.trim()
        ? `Linked Bingers handle @${bingersHandle.trim().replace(/^@/, '')}. Drop a Bingers CSV export anytime to sync your full watch log.`
        : 'Cleared Bingers handle.'
    );
  };

  // Compute Top vs Recent Movies (from real Letterboxd feed if synced, else curated favorites)
  const topLetterboxd = [...lbMovies]
    .filter((m) => (m.rating ?? 0) >= 4)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 8);
  const displayedLbMovies = lbSubView === 'top' && topLetterboxd.length > 0 ? topLetterboxd : lbMovies.slice(0, 10);

  // Compute Top vs Recent Series
  const topSeries = [...seriesList]
    .filter((s) => s.status === 'favorite' || (s.rating ?? 0) >= 4.5)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const displayedSeries = seriesFilter === 'top' && topSeries.length > 0 ? topSeries : seriesList;

  return (
    <div className="artifact-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="My Cinema — TV, Letterboxd & Bingers">
      <div className="cinema-cabinet cinema-cabinet-wide" onClick={(e) => e.stopPropagation()}>
        {/* Retro Walnut & Charcoal TV Frame */}
        <div className="tv-bezel">
          {/* Mechanical Channel / Input Bar */}
          <div className="tv-input-bar" role="tablist" aria-label="TV channels and connected services">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'live'}
              className={`tv-tab-btn ${activeTab === 'live' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('live')}
            >
              <Tv size={14} />
              <span>On Air</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'letterboxd'}
              className={`tv-tab-btn ${activeTab === 'letterboxd' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('letterboxd')}
            >
              <Film size={14} />
              <span>Letterboxd · Movies</span>
              {lbMovies.length > 0 && <span className="tv-live-dot" title="Live synced" />}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bingers'}
              className={`tv-tab-btn ${activeTab === 'bingers' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('bingers')}
            >
              <Clapperboard size={14} />
              <span>Bingers · Series</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'connect'}
              className={`tv-tab-btn ${activeTab === 'connect' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('connect')}
            >
              <Link2 size={14} />
              <span>Connect Accounts</span>
            </button>
            <button type="button" className="tv-power-btn" onClick={onClose} aria-label="Close TV">
              <X size={15} />
              <span>Power off</span>
            </button>
          </div>

          <div className="tv-panel-scroll">

          {/* ============ TAB 1: LIVE CARTOON TV + FAVORITE VHS SHELF ============ */}
          {activeTab === 'live' && (
            <div className="cinema-grid">
              <div className="tv-live-column">
                <div className="tv-cartoon-screen">
                  <canvas ref={canvasRef} width={520} height={300} className="tv-cartoon-canvas" />
                </div>

                {/* Mechanical Retro Channel Switcher */}
                <div className="tv-channel-strip">
                  <div className="tv-channel-buttons">
                    <button
                      type="button"
                      className={`ch-btn ${tvChannel === 'cat-mouse' ? 'is-active' : ''}`}
                      onClick={() => onChangeChannel('cat-mouse')}
                    >
                      CH 01 · Cat &amp; Mouse
                    </button>
                    <button
                      type="button"
                      className={`ch-btn ${tvChannel === 'spiderman' ? 'is-active' : ''}`}
                      onClick={() => onChangeChannel('spiderman')}
                    >
                      CH 02 · Web-Slinger
                    </button>
                  </div>
                  <span className="mono-stamp tv-sync-hint">Also playing live in the room</span>
                </div>

                <div className="cinema-note-card">
                  <span className="mono-stamp">
                    FEATURED TAPE · {selectedFilm.director} ({selectedFilm.year})
                  </span>
                  <h3 className="cinema-mini-title">{selectedFilm.title}</h3>
                  <p className="cinema-mini-quote">{selectedFilm.quote}</p>
                  <p>{selectedFilm.note}</p>
                </div>
              </div>

              <aside className="vhs-shelf" aria-label="Favorite film tapes">
                <div className="vhs-shelf-head">
                  <Film size={15} />
                  <span className="mono-stamp">ALL-TIME FAVORITE TAPES</span>
                </div>
                <div className="vhs-stack">
                  {films.map((film) => (
                    <button
                      key={film.id}
                      type="button"
                      className={`vhs-spine ${film.id === selectedFilm.id ? 'is-active' : ''}`}
                      style={{ '--spine': film.spineColor } as React.CSSProperties}
                      onClick={() => setSelectedFilm(film)}
                    >
                      <span className="vhs-label-sticker">
                        <strong>{film.title}</strong>
                        <span>
                          {film.director} · {film.year}
                        </span>
                      </span>
                      <span className="vhs-notch" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </aside>
            </div>
          )}

          {/* ============ TAB 2: LETTERBOXD — TOP & RECENTLY WATCHED MOVIES ============ */}
          {activeTab === 'letterboxd' && (
            <div className="media-feed-panel">
              <div className="media-feed-top">
                <div>
                  <span className="mono-stamp">
                    LETTERBOXD {lbUsername ? `· @${lbUsername.replace(/^@/, '')}` : '· CURATED PICKS (CONNECT FOR LIVE SYNC)'}
                  </span>
                  <h3>Movies &amp; Diary</h3>
                </div>
                <div className="media-sub-controls">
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
                  {lbUsername ? (
                    <button
                      type="button"
                      className="media-filter-pill"
                      onClick={() => void handleSyncLetterboxd(lbUsername)}
                      disabled={lbLoading}
                      title="Refresh live from Letterboxd"
                    >
                      <RefreshCw size={12} className={lbLoading ? 'spin-slow' : ''} /> Sync
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="media-filter-pill accent"
                      onClick={() => setActiveTab('connect')}
                    >
                      + Connect Letterboxd
                    </button>
                  )}
                </div>
              </div>

              {lbMovies.length > 0 ? (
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
                        <span className="poster-stars">{formatStars(movie.rating)}</span>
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
                  <div className="connect-callout">
                    <span>
                      Showing Amir’s hand-picked favorites — connect your Letterboxd handle to pull your live
                      posters, star ratings, and recently watched diary automatically.
                    </span>
                    <button type="button" className="tactile-btn" onClick={() => setActiveTab('connect')}>
                      Connect Letterboxd
                    </button>
                  </div>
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
                  <button
                    type="button"
                    className="media-filter-pill accent"
                    onClick={() => setActiveTab('connect')}
                  >
                    + Sync Bingers CSV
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

          {/* ============ TAB 4: CONNECT LETTERBOXD & BINGERS ============ */}
          {activeTab === 'connect' && (
            <div className="connect-panel-grid">
              {/* Letterboxd Live Sync Box */}
              <div className="connect-card">
                <div className="connect-card-head">
                  <Film size={16} />
                  <span className="mono-stamp">LETTERBOXD LIVE RSS SYNC</span>
                </div>
                <h3>Connect your Letterboxd</h3>
                <p>
                  Enter your public Letterboxd username. Your room pulls your real recently watched movies,
                  posters, star ratings, and diary reviews straight from Letterboxd’s RSS feed.
                </p>
                <form
                  className="connect-form-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSyncLetterboxd(lbUsername);
                  }}
                >
                  <input
                    id="letterboxd-username"
                    name="letterboxdUsername"
                    type="text"
                    aria-label="Letterboxd username"
                    placeholder="e.g. your_letterboxd_name"
                    value={lbUsername}
                    onChange={(e) => setLbUsername(e.target.value)}
                  />
                  <button type="submit" className="tactile-btn" disabled={lbLoading}>
                    <RefreshCw size={14} className={lbLoading ? 'spin-slow' : ''} />
                    <span>{lbLoading ? 'Syncing…' : 'Sync Live'}</span>
                  </button>
                </form>
                {lbStatus && <p className="connect-status">{lbStatus}</p>}
                {lbUsername && (
                  <a
                    href={`https://letterboxd.com/${lbUsername.replace(/^@/, '')}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="connect-ext-link"
                  >
                    Open letterboxd.com/{lbUsername.replace(/^@/, '')} <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {/* Bingers Profile & CSV Export Importer */}
              <div className="connect-card">
                <div className="connect-card-head">
                  <Clapperboard size={16} />
                  <span className="mono-stamp">BINGERS SERIES SYNC</span>
                </div>
                <h3>Connect your Bingers</h3>
                <p>
                  Bingers doesn’t expose a public RSS feed, so you can link your handle and drop your exported
                  <code>watches.csv</code>, <code>ratings.csv</code>, or <code>library.csv</code> from the Bingers app —
                  your Top &amp; Recently Watched series update immediately.
                </p>

                <form className="connect-form-row" onSubmit={handleSaveBingersProfile}>
                  <input
                    id="bingers-handle"
                    name="bingersHandle"
                    type="text"
                    aria-label="Bingers handle"
                    placeholder="@your_bingers_handle"
                    value={bingersHandle}
                    onChange={(e) => setBingersHandle(e.target.value)}
                  />
                  <button type="submit" className="tactile-btn ghost-dark">
                    Save handle
                  </button>
                </form>

                <label className="csv-drop-btn">
                  <Upload size={15} />
                  <span>Import Bingers CSV (watches.csv / ratings.csv / library.csv)</span>
                  <input type="file" accept=".csv,text/csv" onChange={handleBingersCsvUpload} hidden />
                </label>

                {bingersStatus && <p className="connect-status">{bingersStatus}</p>}
              </div>
            </div>
          )}
          </div>

          <div className="tv-chin">
            <span className="mono-stamp">
              MY CINEMA · {activeTab === 'live' ? (tvChannel === 'cat-mouse' ? 'CH 01 CAT & MOUSE' : 'CH 02 WEB-SLINGER') : activeTab.toUpperCase()}
            </span>
            <span className="tv-led-warm" />
          </div>
        </div>
      </div>
    </div>
  );
};
