import React, { useState } from 'react';
import { useRecordPlayer } from '../../lib/useRecordPlayer';
import { Pause, Play, Volume2, X } from 'lucide-react';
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

export const TurntableOverlay: React.FC<TurntableOverlayProps> = ({
  tracks, positions, onPlaying,
  activeTrack,
  isPlaying,
  volume,
  onSelectTrack,
  onTogglePlay,
  onVolumeChange,
  onClose,
}) => {
  const remote = Boolean(activeTrack.videoId || activeTrack.playlistId);
  const player = useRecordPlayer(activeTrack.available === false ? undefined : activeTrack.videoId, activeTrack.playlistId, volume, onPlaying, positions);
  const title = activeTrack.playlistId && player.record?.title || activeTrack.title;
  const artist = activeTrack.playlistId && player.record?.author || activeTrack.artist;
  const musicLink = activeTrack.playlistId && player.record?.video_id
    ? 'https://music.youtube.com/watch?v='+encodeURIComponent(player.record.video_id)+'&list='+encodeURIComponent(activeTrack.playlistId)
    : activeTrack.musicUrl;
  const [url,setUrl] = useState('');
  const [error,setError] = useState('');
  function preview(event: React.FormEvent) {
    event.preventDefault();
    try {
      const link = new URL(url);
      const list = link.searchParams.get('list');
      if (!['music.youtube.com','www.youtube.com','youtube.com'].includes(link.hostname) || !list || !/^[a-zA-Z0-9_-]+$/.test(list)) throw Error();
      setError('');
      onSelectTrack({id:list,playlistId:list,title:'Playlist preview',artist:'YouTube Music',collection:'Preview',
        musicUrl:'https://music.youtube.com/playlist?list='+list,sleeveBg:'#795744',sleeveAccent:'#dfc29b',labelColor:'#a77854',year:'',rpm:'',duration:'',story:''});
    } catch {setError('Paste a YouTube Music playlist share link.');}
  }
  return (
    <div className="artifact-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="My Soundtrack — Turntable">
      <div className="turntable-workspace" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="artifact-close" onClick={onClose} aria-label="Close turntable">
          <X size={18} />
          <span>Step back</span>
        </button>

        <div className="turntable-grid">
          {/* Left: Top-Down Handcrafted Analog Platter & Tonearm */}
          <div className="deck-plinth">
            <div className="deck-top-meta">
              <span className="mono-stamp">MY SOUNDTRACK · ANALOG DECK</span>
              <span className="mono-stamp">{activeTrack.rpm}</span>
            </div>

            <div className="platter-bay">
              {/* Rotating grooved vinyl */}
              <div className={`vinyl-disc ${isPlaying ? 'is-spinning' : ''}`}>
                <div className="vinyl-grooves" />
                <div className="vinyl-sheen" />
                <div className="vinyl-label" style={{ backgroundColor: activeTrack.labelColor }}>
                  <span className="vinyl-label-ring" />
                  <span className="vinyl-label-title">{title.slice(0, 14)}</span>
                  <span className="vinyl-label-spindle" />
                </div>
              </div>

              {/* Pivoting brushed-metal tonearm */}
              <div className={`tonearm-assembly ${isPlaying ? 'is-dropped' : ''}`} aria-hidden="true">
                <div className="tonearm-base" />
                <div className="tonearm-rod" />
                <div className="tonearm-headshell" />
              </div>
            </div>

            {/* Minimalist Mechanical Controls */}
            <div className="deck-controls">
              <button
                type="button"
                className={`deck-switch ${isPlaying ? 'is-on' : ''}`}
                onClick={remote ? player.toggle : onTogglePlay}
                disabled={remote && (!player.ready || activeTrack.available === false)}
                aria-label={isPlaying ? 'Lift needle and pause' : 'Drop needle and play'}
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                <span>{isPlaying ? 'Lift needle' : 'Drop needle'}</span>
              </button>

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

              <span className={`deck-led ${isPlaying ? 'is-lit' : ''}`} title="Power indicator" />
            </div>
          </div>

          {/* Right: Folded Paper Liner Notes + Clickable Vinyl Sleeve Crate */}
          <div className="liner-and-crate">
            <div className="liner-notes-card">
              <div className="liner-header">
                <span className="mono-stamp">LINER NOTES · {activeTrack.year}</span>
                <span className="mono-stamp">{activeTrack.duration}</span>
              </div>
              <h2 className="liner-title">{title}</h2>
              <p className="liner-artist">{artist}</p>
              {activeTrack.story && <p className="liner-story">{activeTrack.story}</p>}
              {remote && <div>
                {activeTrack.available !== false && <div ref={player.mount} style={{minWidth:200,minHeight:225}} />}
                <p role="status">{activeTrack.available === false ? 'Embedding is unavailable.' : player.message}</p>
                <a href={musicLink} target="_blank" rel="noreferrer">Open in YouTube Music</a>
              </div>}
              <p className="liner-hint">
                {remote ? 'Playback pauses when you step back into the room.' : isPlaying
                  ? 'Music stays playing softly even if you step back into the room.'
                  : 'Select a sleeve below or drop the needle to spin warm analog audio.'}
              </p>
            </div>

            <details><summary>Preview a YouTube Music playlist</summary>
              <form onSubmit={preview}><label>Public playlist link <input type="url" required value={url} onChange={e=>setUrl(e.target.value)}/></label>
              <button type="submit">Load playlist</button><span role="status">{error}</span></form>
            </details>
            <div className="sleeve-crate" aria-label="Record sleeves">
              <span className="mono-stamp">{activeTrack.collection || "IN THE CRATE"}</span>
              <div className="sleeve-row">
                {tracks.map((track) => {
                  const selected = track.id === activeTrack.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      className={`record-sleeve ${selected ? 'is-selected' : ''}`}
                      style={{ backgroundColor: track.sleeveBg }}
                      onClick={() => onSelectTrack(track)}
                    >
                      <span
                        className="sleeve-peek-vinyl"
                        style={{ borderColor: track.labelColor }}
                        aria-hidden="true"
                      />
                      {track.artwork && <img src={track.artwork} alt="" loading="lazy" style={{width:'100%',height:72,objectFit:'contain'}}/>}
                      <span className="sleeve-art-dot" style={{ backgroundColor: track.sleeveAccent }} />
                      <span className="sleeve-name">{track.title}</span>
                      <span className="sleeve-year">{track.year}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
