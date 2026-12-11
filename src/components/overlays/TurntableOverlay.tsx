import { StepBackButton } from '../ui/RoomControls';
import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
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

export interface SoundtrackTransport {
  pause: () => void;
  next: () => void;
  suspend: () => (() => void) | undefined;
}

interface TurntableOverlayProps {
  selectedCollection: string;
  onCollectionChange: (collection: string) => void;
  onPlayerRecord: (record: YT.VideoData | undefined) => void;
  docked: boolean;
  suspendedForTrailer: boolean;
  transport: React.Ref<SoundtrackTransport>;
  onDismissMonitor: () => void;
  onOpenDeck: () => void;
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
  selectedCollection,
  onCollectionChange,
  onPlayerRecord,
  docked, suspendedForTrailer, transport, onDismissMonitor, onOpenDeck,
  onPlaying,
  activeTrack,
  isPlaying,
  volume,
  onSelectTrack,
  onTogglePlay,
  onVolumeChange,
  onClose,
}) => {
  const [playRequest, setPlayRequest] = useState<string>();
  const pendingTrack = useRef(activeTrack);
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

  useEffect(() => {
    pendingTrack.current = activeTrack;
    const index = crateTracks.findIndex(track => track.id === activeTrack.id);
    if (index >= 0) setCratePage(Math.floor(index / SLEEVES_PER_PAGE));
  }, [activeTrack, crateTracks]);

  function selectWithPlay(track: TrackItem) {
    if (pendingTrack.current.id === track.id) {
      if (!isPlaying && !player.buffering) {
        if (remote) player.toggle();
        else onTogglePlay();
      }
      return;
    }
    pendingTrack.current = track;
    setPlayRequest(track.id);
    onSelectTrack(track);
  }

  function stepTrack(delta: number) {
    if (!crateTracks.length) return;
    const index = crateTracks.findIndex(track => track.id === pendingTrack.current.id);
    const base = index < 0 && delta < 0 ? 0 : index;
    selectWithPlay(crateTracks[(base + delta + crateTracks.length) % crateTracks.length]);
  }

  function handleTrackEnded() {
    if (pendingTrack.current.id !== activeTrack.id) return;
    const queue = tracks.filter(track => track.collection === activeTrack.collection);
    const index = queue.findIndex(track => track.id === activeTrack.id);
    const next = index >= 0 && queue.slice(index + 1).find(track => track.available !== false);
    if (next) {
      onCollectionChange(next.collection || 'My Soundtrack');
      selectWithPlay(next);
    }
  }

  const remote = Boolean(activeTrack.videoId || activeTrack.playlistId);
  const player = useRecordPlayer({
    selectionId: activeTrack.id,
    enabled: activeTrack.available !== false,
    videoId: activeTrack.videoId,
    playlistId: activeTrack.playlistId,
    volume,
    autoPlay: playRequest === activeTrack.id,
    onPlaying,
    onEnded: handleTrackEnded,
    onRecord: onPlayerRecord,
    onVolume: onVolumeChange,
  });

  useImperativeHandle(transport, () => ({
    pause: player.pause,
    suspend: player.suspend,
    next: activeTrack.playlistId && !activeTrack.videoId ? player.next : handleTrackEnded,
  }));

  const title = (activeTrack.playlistId && player.record?.title) || activeTrack.title;
  const artist = (activeTrack.playlistId && player.record?.author) || activeTrack.artist;
  const musicLink =
    activeTrack.playlistId && player.record?.video_id
      ? `https://music.youtube.com/watch?v=${encodeURIComponent(player.record.video_id)}&list=${encodeURIComponent(activeTrack.playlistId)}`
      : activeTrack.musicUrl;

  const tonearmEngaged = isPlaying;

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
      setPlayRequest(list);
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
      className={docked ? 'turntable-docked' : 'artifact-backdrop'}
      onClick={docked ? undefined : onClose}
      role={docked ? 'region' : 'dialog'}
      aria-modal={docked ? undefined : true}
      aria-label="My Soundtrack — Turntable & Record Collection"
    >
      {!docked && <StepBackButton onClick={event => { event.stopPropagation(); onClose(); }} />}
      <div className="turntable-workspace turntable-collection-shell" onClick={(e) => e.stopPropagation()}>
        {docked && <StepBackButton inline onClick={onClose} />}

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
              <div className="yt-monitor-shell" inert={suspendedForTrailer} data-trailer-paused={suspendedForTrailer || undefined}>
                {docked && <div className="room-monitor-controls">
                  <button type="button" className="tactile-btn" onClick={onOpenDeck}>Turntable</button>
                  <button type="button" className="tactile-btn" onClick={onDismissMonitor} aria-label="Close music monitor"><X size={15} /></button>
                </div>}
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
                    <p>This recording is unavailable in the monitor.</p>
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
                ? 'Music can keep playing in the room’s visible monitor.'
                : isPlaying
                  ? 'Lift the needle to pause playback.'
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
                      onCollectionChange(col.name);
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
