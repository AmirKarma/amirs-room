import { CloseButton } from './ui/RoomControls';
import React, { useEffect, useRef, useState } from 'react';
import { Box, Compass, Disc3, Layers, List, Pause, Play, Snowflake, X } from 'lucide-react';
import { PHASE_ORDER, TIME_PHASES, type TimePhase } from '../lib/frankfurtTime';
import { getGraphicsPreference, GRAPHICS_PREFERENCES, onGraphicsPreferenceChange, setGraphicsPreference, type GraphicsPreference } from '../lib/graphicsPreference';
import { ENABLE_2D_MODE } from '../lib/featureFlags';
import { useModalFocusTrap } from '../lib/modalFocusTrap';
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
  onNavigateObject: (id: HotspotId | 'monitor' | 'cabinet' | 'library') => void;
}

const INDEX_ITEMS: { id: HotspotId | 'monitor' | 'cabinet' | 'library'; label: string; hint: string; side: RoomViewMode }[] = [
  { id: 'diary', label: 'Diary · My Thoughts', hint: 'فارسی / DE / EN notebook', side: 'sanctuary' },
  { id: 'library', label: 'Bookshelf · My Library', hint: 'Goodreads reading shelves', side: 'cinema' },
  { id: 'photos', label: 'Photo Wall · My Memories', hint: '6 pinned prints to flip', side: 'sanctuary' },
  { id: 'monitor', label: 'Desk Monitor · Connect', hint: 'LinkedIn, Instagram & links', side: 'sanctuary' },
  { id: 'telescope', label: 'Telescope · My Curiosity', hint: 'Stars & big questions', side: 'sanctuary' },
  { id: 'window', label: 'Window · Frankfurt Sky', hint: 'Shift time of day', side: 'sanctuary' },
  { id: 'turntable', label: 'Turntable · My Soundtrack', hint: 'Analog deck & stories', side: 'cinema' },
  { id: 'tv', label: 'TV · My Cinema', hint: 'Live TV · Letterboxd & Bingers', side: 'cinema' },
  { id: 'cabinet', label: 'Wooden Cabinet · Gifts', hint: 'Letter & keepsakes shelf', side: 'sanctuary' },
  { id: 'lili', label: 'Zuckerwatte · My Roommate', hint: 'Pet, feed, or play', side: 'sanctuary' },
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
  const [graphics, setGraphics] = useState(getGraphicsPreference);
  useEffect(() => onGraphicsPreferenceChange(() => setGraphics(getGraphicsPreference())), []);
  const indexDrawerRef = useRef<HTMLElement | null>(null);

  useModalFocusTrap(indexDrawerRef, indexOpen, true);

  useEffect(() => {
    if (!indexOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIndexOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [indexOpen]);

  return (
    <>
      {/* Discreet Top-Left: Quiet Room Whisper (NO conventional navbar!) */}
      <div className="hud-corner hud-top-left">
        <span className="room-whisper-title">Amir’s Room</span>
        <span className="room-whisper-sub">Frankfurt · {frankfurtClock}</span>
      </div>

      {/* Discreet Top-Right: Optional 2D vs 3D Mode Switch + Quiet Room Index */}
      <div className="hud-corner hud-top-right">
        {ENABLE_2D_MODE && (
          <div className="hud-mode-switch" role="group" aria-label="Switch between 2D Storybook and 3D Cozy room">
            <button
              type="button"
              className={`mode-switch-btn ${renderMode === '2d' ? 'is-active' : ''}`}
              onClick={() => onSelectRenderMode('2d')}
              aria-pressed={renderMode === '2d'}
            >
              <Layers size={13} />
              <span>2D</span>
            </button>
            <button
              type="button"
              className={`mode-switch-btn ${renderMode === '3d' ? 'is-active' : ''}`}
              onClick={() => onSelectRenderMode('3d')}
              aria-pressed={renderMode === '3d'}
            >
              <Box size={13} />
              <span>3D</span>
            </button>
          </div>
        )}

        <button
          type="button"
          className="hud-pill hud-index-btn"
          onClick={() => setIndexOpen((o) => !o)}
          aria-expanded={indexOpen}
          aria-label="Open room index"
        >
          {indexOpen ? <X size={15} /> : <List size={15} />}
          <span className="hud-index-label">Index</span>
        </button>
      </div>

      {/* Responsive Bottom Dock: Corner-split on desktop/landscape, zero-overlap 2-row dock on narrow mobile */}
      <div className="hud-bottom-dock">
        <div className="hud-bottom-primary">
          <button
            type="button"
            className="hud-pill hud-flip-btn"
            onClick={onToggleView}
            aria-label="Turn around inside the room"
          >
            <Compass size={15} />
            <span className="hud-label-full">
              {viewMode === 'sanctuary' ? 'Turn to TV & Turntable' : 'Turn to Window & Desk'}
            </span>
            <span className="hud-label-short">
              {viewMode === 'sanctuary' ? 'TV & Vinyl' : 'Window & Desk'}
            </span>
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
                  aria-pressed={timePhase === ph}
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
              aria-pressed={isDecember}
              title="Toggle December touch (snow & Adventsstern)"
              aria-label="Toggle December atmosphere"
            >
              <Snowflake size={14} />
            </button>
          </div>
        </div>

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
            ref={indexDrawerRef}
            className="index-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Objects in Amir's Room"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="index-drawer-head">
              <span className="mono-stamp">IN AMIR’S ROOM</span>
              <CloseButton onClick={() => setIndexOpen(false)} aria-label="Close index" />
            </div>
            <label className="index-graphics">
              <span>Graphics quality</span>
              <select value={graphics} onChange={event => setGraphicsPreference(event.target.value as GraphicsPreference)}>
                {GRAPHICS_PREFERENCES.map(value => (
                  <option value={value} key={value}>{value[0].toUpperCase() + value.slice(1)}</option>
                ))}
              </select>
            </label>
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
