import React from 'react';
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
  preset: MotifPreset;
  audioUrl?: string;
  story: string;
}

interface TurntableOverlayProps {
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
  tracks,
  activeTrack,
  isPlaying,
  volume,
  onSelectTrack,
  onTogglePlay,
  onVolumeChange,
  onClose,
}) => {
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
                  <span className="vinyl-label-title">{activeTrack.title.slice(0, 14)}</span>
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
                onClick={onTogglePlay}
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
              <h2 className="liner-title">{activeTrack.title}</h2>
              <p className="liner-artist">{activeTrack.artist}</p>
              <p className="liner-story">{activeTrack.story}</p>
              <p className="liner-hint">
                {isPlaying
                  ? 'Music stays playing softly even if you step back into the room.'
                  : 'Select a sleeve below or drop the needle to spin warm analog audio.'}
              </p>
            </div>

            <div className="sleeve-crate" aria-label="Record sleeves">
              <span className="mono-stamp">IN THE CRATE</span>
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
