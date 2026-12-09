import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  ExternalLink,
  Link2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { useRecordPlayer } from '../../lib/useRecordPlayer';
import type { MotifPreset } from '../../lib/audioEngine';

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  year: string;
  rpm: string;
  duration: string;
  sleeveBg: string;
  sleeveAccent: string;
  labelColor: string;
  preset?: MotifPreset;
  videoId?: string;
  playlistId?: string;
  musicUrl?: string;
  available?: boolean;
  artwork?: string;
  collection?: string;
  collectionId?: string;
  featured?: boolean;
  audioUrl?: string;
  story: string;
}

interface TurntableOverlayProps {
  positions: Map<string, number>;
  onPlaying: (playing: boolean) => void;
  tracks: TrackItem[];
  activeTrack: TrackItem;
  isPlaying: boolean;
  volume: number;
  onSelectTrack: (track: TrackItem) => void;
  onTogglePlay: () => void;
  onVolumeChange: (v: number) => void;
  onClose: () => void;
}

const SLEEVES_PER_PAGE = 12;

export const TurntableOverlay: React.FC<TurntableOverlayProps> = ({
  tracks,
  positions,
  onPlaying,
  activeTrack,
  isPlaying,
  volume,
  onSelectTrack,
  onTogglePlay,
  onVolumeChange,
  onClose,
}) => {
  const [autoPlayNext, setAutoPlayNext] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState<string>(
    activeTrack.collection || tracks[0]?.collection || 'My Soundtrack'
  );
  const [notesOnly, setNotesOnly] = useState(false);
  const [cratePage, setCratePage] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  // Derive distinct curated collections in order
  const collections = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tracks) {
      const name = t.collection || 'My Soundtrack';
      map.set(name, (map.get(name) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [tracks]);

  const hasAnyNotes = useMemo(
    () => tracks.some((t) => Boolean(t.story && t.story.trim())),
    [tracks]
  );

  // Filter crate by active collection divider (and optional personal notes filter)
  const crateTracks = useMemo(() => {
    let list = tracks.filter((t) => (t.collection || 'My Soundtrack') === selectedCollection);
    if (notesOnly) {
      list = list.filter((t) => Boolean(t.story && t.story.trim()));
    }
    return list;
  }, [tracks, selectedCollection, notesOnly]);

  const totalPages = Math.max(1, Math.ceil(crateTracks.length / SLEEVES_PER_PAGE));
  const safePage = Math.min(cratePage, totalPages - 1);
  const pageTracks = useMemo(() => {
    const start = safePage * SLEEVES_PER_PAGE;
    return crateTracks.slice(start, start + SLEEVES_PER_PAGE);
  }, [crateTracks, safePage]);

  // Keep crate page synced if activeTrack jumps to another page
  useEffect(() => {
    if (activeTrack.collection && activeTrack.collection !== 'Preview') {
      const exists = collections.some((c) => c.name === activeTrack.collection);
      if (exists && activeTrack.collection !== selectedCollection) {
        setSelectedCollection(activeTrack.collection);
      }
    }
  }, [activeTrack.collection, collections, selectedCollection]);

  const activeIdxInCrate = useMemo(
    () => crateTracks.findIndex((t) => t.id === activeTrack.id),
    [crateTracks, activeTrack.id]
  );

  const selectWithPlay = useCallback(
    (track: TrackItem) => {
      setAutoPlayNext(true);
      onSelectTrack(track);
      const idx = crateTracks.findIndex((t) => t.id === track.id);
      if (idx >= 0) {
        setCratePage(Math.floor(idx / SLEEVES_PER_PAGE));
      }
    },
    [crateTracks, onSelectTrack]
  );

  const stepTrack = useCallback(
    (delta: number) => {
      if (crateTracks.length === 0) return;
      const base = activeIdxInCrate >= 0 ? activeIdxInCrate : 0;
      const nextIdx = (base + delta + crateTracks.length) % crateTracks.length;
      const next = crateTracks[nextIdx];
      if (next) selectWithPlay(next);
    },
    [crateTracks, activeIdxInCrate, selectWithPlay]
  );

  const handleTrackEnded = useCallback(() => {
    if (crateTracks.length <= 1 || activeIdxInCrate < 0) return;
    const nextIdx = activeIdxInCrate + 1;
    if (nextIdx < crateTracks.length) {
      const next = crateTracks[nextIdx];
      if (next && next.available !== false) {
        selectWithPlay(next);
      }
    }
  }, [crateTracks, activeIdxInCrate, selectWithPlay]);

  const remote = Boolean(activeTrack.videoId || activeTrack.playlistId);
  const player = useRecordPlayer({
    videoId: activeTrack.available === false ? undefined : activeTrack.videoId,
    playlistId: activeTrack.playlistId,
    volume,
    autoPlayNext,
    onPlaying,
    onEnded: handleTrackEnded,
    positions,
  });

  const title = (activeTrack.playlistId && player.record?.title) || activeTrack.title;
  const artist = (activeTrack.playlistId && player.record?.author) || activeTrack.artist;
  const musicLink =
    activeTrack.playlistId && player.record?.video_id
      ? `https://music.youtube.com/watch?v=${encodeURIComponent(player.record.video_id)}&list=${encodeURIComponent(activeTrack.playlistId)}`
      : activeTrack.musicUrl;

  const tonearmEngaged = isPlaying || player.buffering;

  function handlePreviewSubmit(event: React.FormEvent) {
    event.preventDefault();
    try {
      const link = new URL(url.trim());
      const list = link.searchParams.get('list');
      if (
        !['music.youtube.com', 'www.youtube.com', 'youtube.com'].includes(link.hostname) ||
        !list ||
        !/^[a-zA-Z0-9_-]+$/.test(list)
      ) {
        throw Error();
      }
      setError('');
      setAutoPlayNext(true);
      onSelectTrack({
        id: list,
        playlistId: list,
        title: 'Public YouTube Music Playlist',
        artist: 'YouTube Music',
        collection: 'Preview',
        musicUrl: `https://music.youtube.com/playlist?list=${list}`,
        sleeveBg: '#795744',
        sleeveAccent: '#DFC29B',
        labelColor: '#A77854',
        year: '',
        rpm: '',
        duration: '',
        story: '',
      });
      setPreviewOpen(false);
    } catch {
      setError('Paste a valid public YouTube Music playlist link (containing ?list=…).');
    }
  }

  return (
    <div
      className="artifact-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="My Soundtrack — Turntable & Record Collection"
    >
      <div className="turntable-workspace turntable-collection-shell" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="artifact-close" onClick={onClose} aria-label="Close turntable">
          <X size={18} />
          <span>Step back</span>
        </button>

        {/* Top Listening Station: Analog Turntable Deck + Liner Notes & Framed YouTube Monitor */}
        <div className="turntable-grid">
          {/* Left: Top-Down Handcrafted Analog Platter & Tonearm */}
          <div className="deck-plinth">
            <div className="deck-top-meta">
              <span className="mono-stamp">MY SOUNDTRACK · ANALOG DECK</span>
              <span className="mono-stamp">{activeTrack.rpm || '33⅓ RPM'}</span>
            </div>

            <div className="platter-bay">
              {/* Rotating grooved vinyl with real circular album-art center label */}
              <div className={`vinyl-disc ${isPlaying ? 'is-spinning' : ''}`}>
                <div className="vinyl-grooves" />
                <div className="vinyl-sheen" />
                <div
                  className={`vinyl-label ${activeTrack.artwork ? 'has-art' : ''}`}
                  style={{ backgroundColor: activeTrack.labelColor }}
                >
                  {activeTrack.artwork ? (
                    <img
                      src={activeTrack.artwork}
                      alt=""
                      className="vinyl-label-art"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="vinyl-label-title">{title.slice(0, 14)}</span>
                  )}
                  <span className="vinyl-label-ring" aria-hidden="true" />
                  <span className="vinyl-label-spindle" aria-hidden="true" />
                </div>
              </div>

              {/* Pivoting brushed-metal tonearm */}
              <div className={`tonearm-assembly ${tonearmEngaged ? 'is-dropped' : ''}`} aria-hidden="true">
                <div className="tonearm-base" />
                <div className="tonearm-rod" />
                <div className="tonearm-headshell" />
              </div>
            </div>

            {/* Minimalist Mechanical Controls */}
            <div className="deck-controls">
              <div className="deck-transport-group">
                {crateTracks.length > 1 && (
                  <button
                    type="button"
                    className="deck-icon-btn"
                    onClick={() => stepTrack(-1)}
                    aria-label="Previous record"
                    title="Previous record"
                  >
                    <SkipBack size={15} />
                  </button>
                )}

                <button
                  type="button"
                  className={`deck-switch ${tonearmEngaged ? 'is-on' : ''}`}
                  onClick={remote ? player.toggle : onTogglePlay}
                  disabled={remote && (!player.ready || activeTrack.available === false)}
                  aria-label={isPlaying ? 'Lift needle and pause' : 'Drop needle and play'}
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                  <span>
                    {player.buffering ? 'Cueing…' : isPlaying ? 'Lift needle' : 'Drop needle'}
                  </span>
                </button>

                {crateTracks.length > 1 && (
                  <button
                    type="button"
                    className="deck-icon-btn"
                    onClick={() => stepTrack(1)}
                    aria-label="Next record"
                    title="Next record"
                  >
                    <SkipForward size={15} />
                  </button>
                )}
              </div>

              <div className="deck-right-controls">
                <label className="deck-volume">
                  <Volume2 size={15} />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={volume}
                    onChange={(e) => onVolumeChange(Number(e.target.value))}
                    aria-label="Turntable volume"
                  />
                </label>

                <span
                  className={`deck-led ${tonearmEngaged ? 'is-lit' : ''}`}
                  title={isPlaying ? 'Turntable spinning' : 'Standby'}
                />
              </div>
            </div>
          </div>

          {/* Right: Folded Paper Liner Notes + Visible Framed YouTube Monitor */}
          <div className="liner-notes-card">
            <div className="liner-header">
              <span className="mono-stamp">
                {activeTrack.collection || 'RECORD COLLECTION'}
                {activeTrack.year ? ` · ${activeTrack.year}` : ''}
              </span>
              {activeTrack.duration && <span className="mono-stamp">{activeTrack.duration}</span>}
            </div>

            <div className="liner-now-playing">
              {activeTrack.artwork && (
                <div className="liner-cover-thumb">
                  <img
                    src={activeTrack.artwork}
                    alt={`${title} cover art`}
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
              <div className="liner-title-block">
                <h2 className="liner-title">{title}</h2>
                <p className="liner-artist">{artist}</p>
              </div>
            </div>

            {/* Optional Personal Note — ONLY rendered if configured by Amir */}
            {activeTrack.story && activeTrack.story.trim().length > 0 && (
              <blockquote className="liner-personal-note">
                <span className="mono-stamp">PERSONAL NOTE</span>
                <p className="liner-story">{activeTrack.story}</p>
              </blockquote>
            )}

            {/* Official Visible YouTube Embedded Listening Monitor (>= 200x200px, ToS-compliant) */}
            {remote && (
              <div className="yt-monitor-shell">
                <div className="yt-monitor-head">
                  <span className="mono-stamp">YOUTUBE MUSIC · LIVE MONITOR</span>
                  {musicLink && (
                    <a
                      href={musicLink}
                      target="_blank"
                      rel="noreferrer"
                      className="yt-music-link"
                    >
                      <span>Open in YouTube Music</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>

                {activeTrack.available !== false ? (
                  <div className="yt-monitor-frame">
                    <div ref={player.mount} className="yt-monitor-mount" />
                  </div>
                ) : (
                  <div className="yt-unavailable-box">
                    <p>Embedding is restricted for this recording by the label.</p>
                    {musicLink && (
                      <a
                        href={musicLink}
                        target="_blank"
                        rel="noreferrer"
                        className="tactile-btn"
                      >
                        <ExternalLink size={14} />
                        <span>Listen on YouTube Music</span>
                      </a>
                    )}
                  </div>
                )}

                {player.message && (
                  <p className="yt-status-line mono-stamp" role="status">
                    {player.message}
                  </p>
                )}
              </div>
            )}

            <p className="liner-hint">
              {remote
                ? 'Playback pauses when you step back into the room and resumes where you left off.'
                : isPlaying
                  ? 'Music stays playing softly even if you step back into the room.'
                  : 'Pick a vinyl sleeve from the crate below or drop the needle.'}
            </p>
          </div>
        </div>

        {/* Bottom: Physical Wooden Record Crate with Cardboard Collection Dividers */}
        <section className="sleeve-crate record-crate-section" aria-label="Personal vinyl record crate">
          <div className="crate-toolbar">
            <div className="crate-dividers" role="tablist" aria-label="Curated record collections">
              {collections.map((col) => {
                const active = col.name === selectedCollection;
                return (
                  <button
                    key={col.name}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`crate-divider-tab ${active ? 'is-active' : ''}`}
                    onClick={() => {
                      setSelectedCollection(col.name);
                      setCratePage(0);
                    }}
                  >
                    <span>{col.name}</span>
                    <small>{col.count}</small>
                  </button>
                );
              })}

              {hasAnyNotes && (
                <button
                  type="button"
                  className={`crate-divider-tab crate-filter-tab ${notesOnly ? 'is-active' : ''}`}
                  aria-pressed={notesOnly}
                  onClick={() => {
                    setNotesOnly((n) => !n);
                    setCratePage(0);
                  }}
                >
                  <span>With notes</span>
                </button>
              )}
            </div>

            <div className="crate-toolbar-right">
              <button
                type="button"
                className={`crate-preview-toggle ${previewOpen ? 'is-open' : ''}`}
                aria-expanded={previewOpen}
                onClick={() => setPreviewOpen((o) => !o)}
              >
                <Link2 size={13} />
                <span>Load playlist URL</span>
              </button>
            </div>
          </div>

          {previewOpen && (
            <form className="crate-preview-form" onSubmit={handlePreviewSubmit}>
              <input
                type="url"
                required
                placeholder="https://music.youtube.com/playlist?list=..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                aria-label="Public YouTube Music playlist URL"
              />
              <button type="submit" className="tactile-btn">
                Load
              </button>
              {error && (
                <span className="crate-preview-error" role="status">
                  {error}
                </span>
              )}
            </form>
          )}

          {/* Square 12" Vinyl Sleeves */}
          <div className="crate-grid">
            {pageTracks.map((track) => {
              const selected = track.id === activeTrack.id;
              const hasNote = Boolean(track.story && track.story.trim());
              return (
                <button
                  key={track.id}
                  type="button"
                  className={`crate-sleeve ${selected ? 'is-selected' : ''}`}
                  onClick={() => selectWithPlay(track)}
                >
                  <div
                    className="crate-sleeve-cover"
                    style={{ backgroundColor: track.sleeveBg }}
                  >
                    <span
                      className="crate-vinyl-peek"
                      style={{ borderColor: track.labelColor }}
                      aria-hidden="true"
                    />
                    {track.artwork ? (
                      <img
                        src={track.artwork}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="crate-cover-fallback">
                        <span
                          className="sleeve-art-dot"
                          style={{ backgroundColor: track.sleeveAccent }}
                        />
                        <Disc3 size={22} opacity={0.45} />
                      </div>
                    )}
                    {selected && (
                      <span className="crate-on-platter mono-stamp">
                        {isPlaying ? 'Spinning' : 'On platter'}
                      </span>
                    )}
                    {hasNote && (
                      <span
                        className="crate-note-dot"
                        title="Includes personal note"
                        aria-label="Includes personal note"
                      />
                    )}
                  </div>

                  <div className="crate-sleeve-meta">
                    <strong className="crate-sleeve-title">{track.title}</strong>
                    <span className="crate-sleeve-artist">{track.artist}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Crate Flip-Through Pagination (keeps 100+ tracks calm & tactile!) */}
          {totalPages > 1 && (
            <div className="crate-pagination">
              <span className="mono-stamp">
                {crateTracks.length} RECORDS · {safePage * SLEEVES_PER_PAGE + 1}–
                {Math.min((safePage + 1) * SLEEVES_PER_PAGE, crateTracks.length)}
              </span>

              <div className="crate-page-controls">
                <button
                  type="button"
                  className="crate-page-btn"
                  disabled={safePage === 0}
                  onClick={() => setCratePage((p) => Math.max(0, p - 1))}
                  aria-label="Previous crate page"
                >
                  <ChevronLeft size={15} />
                  <span>Prev</span>
                </button>

                <span className="mono-stamp crate-page-indicator">
                  {safePage + 1} / {totalPages}
                </span>

                <button
                  type="button"
                  className="crate-page-btn"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setCratePage((p) => Math.min(totalPages - 1, p + 1))}
                  aria-label="Next crate page"
                >
                  <span>Next</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
