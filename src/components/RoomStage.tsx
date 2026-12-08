import React, { useState } from 'react';
import { Heart, Sparkles, Utensils, X } from 'lucide-react';
import type { TimePhase } from '../lib/frankfurtTime';
import type { RoomViewMode } from '../lib/iso';
import { type HotspotId, type LiliSpot, SanctuaryView } from './illustrations/SanctuaryView';
import { CinemaView } from './illustrations/CinemaView';
import { Room3DStage } from './Room3DStage';
import type { LiliAction } from './illustrations/LiliCat';
import type { TvChannel } from '../lib/tvCartoonCanvas';

export type RenderDimension = '2d' | '3d';

interface RoomStageProps {
  renderMode: RenderDimension;
  viewMode: RoomViewMode;
  timePhase: TimePhase;
  isDecember: boolean;
  isPlayingMusic: boolean;
  tvChannel: TvChannel;
  zoomTarget: HotspotId | null;
  liliSpot: LiliSpot;
  liliAction: LiliAction;
  liliMenuOpen: boolean;
  liliStatusText: string;
  spideySwinging: boolean;
  spideyQuip: string;
  onSelectObject: (id: HotspotId) => void;
  onFlipView: (next: RoomViewMode, focusTarget?: HotspotId) => void;
  onLiliAction: (action: Exclude<LiliAction, 'idle'>) => void;
  onMoveLili: (spot: LiliSpot) => void;
  onCloseLiliMenu: () => void;
}

// Gentle guided camera zoom focal origins per interactive object
const CAMERA_ZOOM: Partial<Record<HotspotId, { origin: string; scale: number }>> = {
  diary: { origin: '66% 36%', scale: 1.32 },
  photos: { origin: '48% 36%', scale: 1.32 },
  telescope: { origin: '67% 46%', scale: 1.3 },
  window: { origin: '72% 28%', scale: 1.24 },
  turntable: { origin: '72% 48%', scale: 1.34 },
  tv: { origin: '66% 38%', scale: 1.3 },
  door: { origin: '84% 46%', scale: 1.28 },
};

export const RoomStage: React.FC<RoomStageProps> = ({
  renderMode,
  viewMode,
  timePhase,
  isDecember,
  isPlayingMusic,
  tvChannel,
  zoomTarget,
  liliSpot,
  liliAction,
  liliMenuOpen,
  liliStatusText,
  spideySwinging,
  spideyQuip,
  onSelectObject,
  onFlipView,
  onLiliAction,
  onMoveLili,
  onCloseLiliMenu,
}) => {
  const [hovered, setHovered] = useState<HotspotId | null>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (renderMode === '3d') return;
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    setParallax({ x: -nx * 14, y: -ny * 9 });
  };

  const handleMouseLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  const zoom = zoomTarget ? CAMERA_ZOOM[zoomTarget] : undefined;

  return (
    <main
      className={`room-stage ${renderMode === '3d' ? 'is-3d-stage' : ''}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => {
        if (liliMenuOpen) onCloseLiliMenu();
      }}
    >
      {renderMode === '3d' ? (
        <Room3DStage
          viewMode={viewMode}
          timePhase={timePhase}
          isDecember={isDecember}
          isPlayingMusic={isPlayingMusic}
          tvChannel={tvChannel}
          zoomTarget={zoomTarget}
          liliSpot={liliSpot}
          liliAction={liliAction}
          spideySwinging={spideySwinging}
          onSelectObject={onSelectObject}
        />
      ) : (
        /* Guided Camera & Parallax Container (2D Storybook Gouache) */
        <div
          className={`room-camera ${zoom ? 'is-zoomed' : ''}`}
          style={{
            transformOrigin: zoom?.origin ?? '50% 50%',
            transform: zoom
              ? `scale(${zoom.scale})`
              : `translate3d(${parallax.x.toFixed(1)}px, ${parallax.y.toFixed(1)}px, 0)`,
          }}
        >
          <div key={viewMode} className="room-diorama-enter">
            {viewMode === 'sanctuary' ? (
              <SanctuaryView
                timePhase={timePhase}
                isDecember={isDecember}
                isPlayingMusic={isPlayingMusic}
                liliSpot={liliSpot}
                liliAction={liliAction}
                hovered={hovered}
                onHover={setHovered}
                onSelect={onSelectObject}
                onFlipToCinema={(focus) => onFlipView('cinema', focus)}
              />
            ) : (
              <CinemaView
                timePhase={timePhase}
                isPlayingMusic={isPlayingMusic}
                tvChannel={tvChannel}
                liliSpot={liliSpot}
                liliAction={liliAction}
                spideySwinging={spideySwinging}
                hovered={hovered}
                onHover={setHovered}
                onSelect={onSelectObject}
                onFlipToSanctuary={(focus) => onFlipView('sanctuary', focus)}
              />
            )}
          </div>
        </div>
      )}

      {/* Direct In-Room Lili Companion Card (Zero heavy modal!) */}
      {liliMenuOpen && (
        <div
          className="lili-companion-popover"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label="Interact with Lili the cat"
        >
          <div className="lili-pop-head">
            <div>
              <strong>Lili</strong>
              <span className="mono-stamp"> · ROOMMATE</span>
            </div>
            <button type="button" onClick={onCloseLiliMenu} aria-label="Close Lili controls">
              <X size={15} />
            </button>
          </div>
          <p className="lili-status-line">{liliStatusText}</p>
          <div className="lili-action-row">
            <button
              type="button"
              className={`lili-btn ${liliAction === 'pet' ? 'is-active' : ''}`}
              onClick={() => onLiliAction('pet')}
            >
              <Heart size={14} /> Pet
            </button>
            <button
              type="button"
              className={`lili-btn ${liliAction === 'feed' ? 'is-active' : ''}`}
              onClick={() => onLiliAction('feed')}
            >
              <Utensils size={14} /> Feed
            </button>
            <button
              type="button"
              className={`lili-btn ${liliAction === 'play' ? 'is-active' : ''}`}
              onClick={() => onLiliAction('play')}
            >
              <Sparkles size={14} /> Play
            </button>
          </div>
          <div className="lili-spot-row">
            <span className="mono-stamp">FAVORITE SPOT:</span>
            {(['bed', 'armchair', 'window'] as LiliSpot[]).map((spot) => (
              <button
                key={spot}
                type="button"
                className={`lili-spot-chip ${liliSpot === spot ? 'is-active' : ''}`}
                onClick={() => onMoveLili(spot)}
              >
                {spot === 'bed' ? 'Bed' : spot === 'armchair' ? 'Armchair' : 'Window'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Playful Spider-Man Web-Swing Easter Egg across the Altbau ceiling! */}
      {spideySwinging && (
        <div className="spidey-easter-egg" aria-live="polite">
          <div className="spidey-swing-pendulum">
            <div className="spidey-silk-line" />
            <svg viewBox="0 0 64 76" className="spidey-swing-svg" aria-hidden="true">
              {/* Upside-down hanging Spider-Man silhouette */}
              <path d="M 32 4 L 32 22" stroke="#F6F0E4" strokeWidth="1.8" />
              <path d="M 22 22 L 32 16 L 42 22 L 38 40 L 26 40 Z" fill="#2A446B" stroke="#2B211C" strokeWidth="1.6" />
              <path d="M 24 38 L 40 38 L 38 52 L 26 52 Z" fill="#C93632" stroke="#2B211C" strokeWidth="1.6" />
              <circle cx="32" cy="59" r="10.5" fill="#C93632" stroke="#2B211C" strokeWidth="1.7" />
              {/* Expressive white Spider-Man lenses */}
              <path d="M 24.5 60 Q 28 62.5 30.5 58 Q 26.5 56.5 24.5 60 Z" fill="#FFFDF8" stroke="#1E1A18" strokeWidth="1" />
              <path d="M 39.5 60 Q 36 62.5 33.5 58 Q 37.5 56.5 39.5 60 Z" fill="#FFFDF8" stroke="#1E1A18" strokeWidth="1" />
            </svg>
            <div className="spidey-speech-tag">{spideyQuip}</div>
          </div>
        </div>
      )}
    </main>
  );
};
