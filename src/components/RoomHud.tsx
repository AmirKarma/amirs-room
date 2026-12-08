import React, { useState } from 'react';
import { Box, Compass, Disc3, Layers, List, Pause, Play, Snowflake, X } from 'lucide-react';
import { PHASE_ORDER, TIME_PHASES, type TimePhase } from '../lib/frankfurtTime';
import type { RoomViewMode } from '../lib/iso';
import type { HotspotId } from './illustrations/SanctuaryView';
import type { RenderDimension } from './RoomStage';

interface RoomHudProps {
  renderMode: RenderDimension;
  viewMode: RoomViewMode;
  timePhase: TimePhase;
  frankfurtClock: string;
  isDecember: boolean;
  isPlayingMusic: boolean;
  currentTrackTitle: string;
  onSelectRenderMode: (mode: RenderDimension) => void;
  onToggleView: () => void;
  onSelectTime: (phase: TimePhase) => void;
  onToggleDecember: () => void;
  onToggleMusic: () => void;
  onNavigateObject: (id: HotspotId) => void;
}

const INDEX_ITEMS: { id: HotspotId; label: string; hint: string; side: RoomViewMode }[] = [
  { id: 'diary', label: 'Diary · My Thoughts', hint: 'فارسی / DE / EN notebook', side: 'sanctuary' },
  { id: 'photos', label: 'Photo Wall · My Memories', hint: '6 pinned prints to flip', side: 'sanctuary' },
  { id: 'telescope', label: 'Telescope · My Curiosity', hint: 'Stars & big questions', side: 'sanctuary' },
  { id: 'window', label: 'Window · Frankfurt Sky', hint: 'Shift time of day', side: 'sanctuary' },
  { id: 'turntable', label: 'Turntable · My Soundtrack', hint: 'Analog deck & stories', side: 'cinema' },
  { id: 'tv', label: 'TV · My Cinema', hint: 'Live TV · Letterboxd & Bingers', side: 'cinema' },
  { id: 'lili', label: 'Lili · My Roommate', hint: 'Pet, feed, or play', side: 'sanctuary' },
  { id: 'spiderman', label: 'Spider-Man · Easter Egg', hint: 'Hiding on the TV shelf', side: 'cinema' },
  { id: 'door', label: 'Room Door · Guestbook', hint: 'About Amir & notes', side: 'cinema' },
];

export const RoomHud: React.FC<RoomHudProps> = ({
  renderMode,
  viewMode,
  timePhase,
  frankfurtClock,
  isDecember,
  isPlayingMusic,
  currentTrackTitle,
  onSelectRenderMode,
  onToggleView,
  onSelectTime,
  onToggleDecember,
  onToggleMusic,
  onNavigateObject,
}) => {
  const [indexOpen, setIndexOpen] = useState(false);

  return (
    <>
      {/* Discreet Top-Left: Quiet Room Whisper (NO conventional navbar!) */}
      <div className="hud-corner hud-top-left">
        <span className="room-whisper-title">Amir’s Room</span>
        <span className="room-whisper-sub">15 m² · Frankfurt · {frankfurtClock}</span>
      </div>

      {/* Discreet Top-Right: 2D vs 3D Mode Switch + Quiet Room Index */}
      <div className="hud-corner hud-top-right">
        <div className="hud-mode-switch" role="group" aria-label="Switch between 2D Storybook and 3D Cozy room">
          <button
            type="button"
            className={`mode-switch-btn ${renderMode === '2d' ? 'is-active' : ''}`}
            onClick={() => onSelectRenderMode('2d')}
          >
            <Layers size={13} />
            <span>2D</span>
          </button>
          <button
            type="button"
            className={`mode-switch-btn ${renderMode === '3d' ? 'is-active' : ''}`}
            onClick={() => onSelectRenderMode('3d')}
          >
            <Box size={13} />
            <span>3D</span>
          </button>
        </div>

        <button
          type="button"
          className="hud-pill"
          onClick={() => setIndexOpen((o) => !o)}
          aria-expanded={indexOpen}
          aria-label="Open room index"
        >
          {indexOpen ? <X size={15} /> : <List size={15} />}
          <span>Index</span>
        </button>
      </div>

      {/* Quiet Bottom-Left: 180-deg Dollhouse Flip + Live Frankfurt Time Dial */}
      <div className="hud-corner hud-bottom-left">
        <button
          type="button"
          className="hud-pill hud-flip-btn"
          onClick={onToggleView}
          aria-label="Turn around inside the room"
        >
          <Compass size={15} />
          <span>{viewMode === 'sanctuary' ? 'Turn to TV & Turntable' : 'Turn to Window & Desk'}</span>
        </button>

        <div className="hud-time-dial" role="group" aria-label="Frankfurt time of day">
          {PHASE_ORDER.map((ph) => {
            const meta = TIME_PHASES[ph];
            return (
              <button
                key={ph}
                type="button"
                className={`time-dot-btn ${timePhase === ph ? 'is-active' : ''}`}
                onClick={() => onSelectTime(ph)}
                title={`${meta.germanLabel} (${meta.clockHint})`}
              >
                {meta.clockHint}
              </button>
            );
          })}
          <button
            type="button"
            className={`time-snow-btn ${isDecember ? 'is-active' : ''}`}
            onClick={onToggleDecember}
            title="Toggle December touch (snow & Adventsstern)"
            aria-label="Toggle December atmosphere"
          >
            <Snowflake size={13} />
          </button>
        </div>
      </div>

      {/* Quiet Bottom-Right: Persistent Spinning Vinyl Indicator (only shows music status) */}
      <div className="hud-corner hud-bottom-right">
        <button
          type="button"
          className={`hud-pill hud-vinyl-pill ${isPlayingMusic ? 'is-playing' : ''}`}
          onClick={isPlayingMusic ? onToggleMusic : () => onNavigateObject('turntable')}
          aria-label={isPlayingMusic ? 'Pause soundtrack' : 'Open turntable'}
        >
          <Disc3 size={16} className={isPlayingMusic ? 'spin-slow' : ''} />
          <span className="vinyl-pill-text">
            {isPlayingMusic ? currentTrackTitle : 'Turntable'}
          </span>
          {isPlayingMusic ? <Pause size={13} /> : <Play size={13} />}
        </button>
      </div>

      {/* Accessible Minimalist Linen Index Drawer */}
      {indexOpen && (
        <div className="index-drawer-scrim" onClick={() => setIndexOpen(false)}>
          <nav
            className="index-drawer"
            aria-label="Objects in Amir's Room"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="index-drawer-head">
              <span className="mono-stamp">IN THIS 15 M² ROOM</span>
              <button type="button" onClick={() => setIndexOpen(false)} aria-label="Close index">
                <X size={16} />
              </button>
            </div>
            <ul>
              {INDEX_ITEMS.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="index-item-btn"
                    onClick={() => {
                      setIndexOpen(false);
                      onNavigateObject(item.id);
                    }}
                  >
                    <strong>{item.label}</strong>
                    <span>{item.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
};
