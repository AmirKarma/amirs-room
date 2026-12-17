import { loadRoom3DStage } from '../lib/loadRoomStage';
import { StepBackButton } from './ui/RoomControls';
import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Crosshair, Heart, Sparkles, Utensils, X, Zap } from 'lucide-react';
import { CAT_TRICKS, type CatMoodSummary, type CatTrickId } from '../features/cat/catPersonality';
import type { TimePhase } from '../lib/frankfurtTime';
import type { RoomViewMode } from '../lib/iso';
import { projectIllustratedScreen, readIllustratedScreen, tvViewingFrame, type TvScreenProjection, type TvVisit } from '../lib/tvApproach';
import type { NotebookSpreadProjection, NotebookVisit } from '../lib/notebookApproach';
import type { TelescopeOptics } from '../features/telescope/optics';
import { ENABLE_2D_MODE } from '../lib/featureFlags';
import { useModalFocusTrap } from '../lib/modalFocusTrap';
import { type HotspotId, type LiliSpot, SanctuaryView } from './illustrations/SanctuaryView';
import { CinemaView } from './illustrations/CinemaView';
import type { LiliAction } from './illustrations/LiliCat';
import type { TvChannel } from '../lib/tvCartoonCanvas';

const Room3DStage = lazy(() => loadRoom3DStage().then((m) => ({ default: m.Room3DStage })));

export type RenderDimension = '2d' | '3d';

interface RoomStageProps {
  renderMode: RenderDimension;
  viewMode: RoomViewMode;
  timePhase: TimePhase;
  isDecember: boolean;
  isPlayingMusic: boolean;
  tvChannel: TvChannel;
  tvPowered: boolean;
  activeTapeTitle?: string | null;
  trailerLiveInRoom?: boolean;
  onToggleTvPower: () => void;
  tvFramingMonitor: boolean;
  tvVisit: TvVisit;
  tvScreenRef: React.RefObject<(() => TvScreenProjection | null) | null>;
  telescopeOptics: React.RefObject<TelescopeOptics | null>;
  notebookVisit: NotebookVisit;
  onNotebookOpened: () => void;
  notebookSpreadRef: React.RefObject<(() => NotebookSpreadProjection | null) | null>;
  notebookTurnRef: React.RefObject<((progress: number, direction: 1 | -1) => void) | null>;
  zoomTarget: HotspotId | null;
  hasOverlay: boolean;
  reducedMotion: boolean;
  pageVisible: boolean;
  liliSpot: LiliSpot;
  liliAction: LiliAction;
  liliTrick: CatTrickId | null;
  liliMood: CatMoodSummary;
  liliAffection: number;
  liliMenuOpen: boolean;
  liliStatusText: string;
  spideySwinging: boolean;
  spideyQuip: string;
  onSelectObject: (id: HotspotId) => void;
  onFlipView: (next: RoomViewMode, focusTarget?: HotspotId) => void;
  onLiliAction: (action: Exclude<LiliAction, 'idle'>) => void;
  onLiliMood: (mood: CatMoodSummary) => void;
  onLiliAffection: () => void;
  onMoveLili: (spot: LiliSpot) => void;
  onCloseLiliMenu: () => void;
  isEntered?: boolean;
  onLoadProgress?: (progress: number) => void;
}

// View-aware gentle guided camera focus origins for 2D mode
const CAMERA_ZOOM: Record<RoomViewMode, Partial<Record<HotspotId, { origin: string; scale: number }>>> = {
  sanctuary: {
    diary: { origin: '62% 35%', scale: 1.28 },
    photos: { origin: '44% 31%', scale: 1.28 },
    telescope: { origin: '66% 49%', scale: 1.26 },
    window: { origin: '72% 28%', scale: 1.2 },
    turntable: { origin: '29% 72%', scale: 1.24 },
    door: { origin: '16% 52%', scale: 1.26 },
  },
  cinema: {
    tv: { origin: '65% 38%', scale: 1.28 },
    turntable: { origin: '72% 48%', scale: 1.3 },
    spiderman: { origin: '70% 28%', scale: 1.26 },
    door: { origin: '84% 64%', scale: 1.26 },
  },
};

function getLiliZoom(viewMode: RoomViewMode, liliSpot: LiliSpot): { origin: string; scale: number } {
  if (viewMode === 'cinema') {
    return liliSpot === 'armchair' ? { origin: '62% 58%', scale: 1.18 } : { origin: '49% 56%', scale: 1.18 };
  }
  if (liliSpot === 'bed') return { origin: '74% 62%', scale: 1.18 };
  if (liliSpot === 'armchair') return { origin: '39% 59%', scale: 1.18 };
  return { origin: '71% 39%', scale: 1.2 };
}

export const RoomStage: React.FC<RoomStageProps> = ({
  renderMode,
  viewMode,
  timePhase,
  isDecember,
  isPlayingMusic,
  tvChannel, tvPowered, activeTapeTitle, trailerLiveInRoom, onToggleTvPower, tvFramingMonitor, tvVisit, tvScreenRef,
  telescopeOptics, notebookVisit, onNotebookOpened, notebookSpreadRef, notebookTurnRef,
  zoomTarget,
  hasOverlay,
  reducedMotion,
  pageVisible,
  liliSpot,
  liliAction,
  liliTrick,
  liliMood,
  liliAffection,
  liliMenuOpen,
  liliStatusText,
  spideySwinging,
  spideyQuip,
  onSelectObject,
  onFlipView,
  onLiliAction,
  onLiliMood,
  onLiliAffection,
  onMoveLili,
  onCloseLiliMenu,
  isEntered = true,
  onLoadProgress,
}) => {
  const [hovered, setHovered] = useState<HotspotId | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [hasMounted3D, setHasMounted3D] = useState(renderMode === '3d');
  const cameraRef = useRef<HTMLDivElement>(null);
  const originalTvTransform = useRef('');
  const [tvTransform, setTvTransform] = useState<string>();
  const [steadyView, setSteadyView] = useState<RoomViewMode | null>(null);
  const tvLocked = tvVisit !== 'idle';

  useLayoutEffect(() => {
    if (renderMode !== '2d') return;
    const project = () => (cameraRef.current ? projectIllustratedScreen(cameraRef.current) : null);
    tvScreenRef.current = project;
    return () => { if (tvScreenRef.current === project) tvScreenRef.current = null; };
  }, [renderMode, tvScreenRef]);

  useLayoutEffect(() => {
    const camera = cameraRef.current;
    if (renderMode !== '2d' || !camera) return;
    if (tvVisit === 'idle') {
      if (originalTvTransform.current && originalTvTransform.current !== 'none') {
        const previous = new DOMMatrixReadOnly(originalTvTransform.current);
        setParallax({ x: previous.m41, y: previous.m42 });
      }
      if (steadyView !== viewMode) setSteadyView(null);
      originalTvTransform.current = '';
      setTvTransform(undefined);
    } else if (tvVisit === 'approach') {
      setSteadyView(viewMode);
      const corners = readIllustratedScreen(camera);
      if (!corners) return;
      const stage = camera.parentElement?.getBoundingClientRect();
      if (!stage) return;
      originalTvTransform.current = getComputedStyle(camera).transform;
      const inverse = new DOMMatrixReadOnly(originalTvTransform.current === 'none' ? undefined : originalTvTransform.current).inverse();
      const originX = stage.left + camera.offsetLeft;
      const originY = stage.top + camera.offsetTop;
      const points = corners.map(point => new DOMPoint(point.x - originX, point.y - originY).matrixTransform(inverse));
      const [topLeft, topRight, , bottomLeft] = points;
      const rightX = topRight.x - topLeft.x, rightY = topRight.y - topLeft.y;
      const downX = bottomLeft.x - topLeft.x, downY = bottomLeft.y - topLeft.y;
      const determinant = rightX * downY - rightY * downX;
      if (Math.abs(determinant) < .001) return;
      const frame = tvViewingFrame(window.innerWidth, window.innerHeight, tvFramingMonitor);
      const a = downY * frame.width / determinant, c = -downX * frame.width / determinant;
      const b = -rightY * frame.height / determinant, d = rightX * frame.height / determinant;
      const tx = frame.x - frame.width / 2 - originX - a * topLeft.x - c * topLeft.y;
      const ty = frame.y - frame.height / 2 - originY - b * topLeft.x - d * topLeft.y;
      setTvTransform(`matrix(${a},${b},${c},${d},${tx},${ty})`);
    } else if (tvVisit === 'return') {
      setTvTransform(originalTvTransform.current || undefined);
    }
  }, [renderMode, tvVisit, viewMode, tvFramingMonitor]);

  const [liveLiliStatus, setLiveLiliStatus] = useState('');
  const liliPopoverRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(liliPopoverRef, liliMenuOpen, true);

  // Mount 3D on demand the moment user switches to 3D, and keep it warm (paused at 0% CPU when back in 2D)
  useEffect(() => {
    if (renderMode === '3d') {
      setHasMounted3D(true);
    }
  }, [renderMode]);

  // Reset hovered tag cleanly when switching view sides or opening overlays
  useEffect(() => {
    setHovered(null);
  }, [viewMode, renderMode, hasOverlay]);

  // On roomy desktop viewports, quietly pre-warm the 3D scene during idle time after entering 2D
  // so clicking 3D feels instant (skipped on mobile to keep 2D memory ultra-light!)
  useEffect(() => {
    if (hasMounted3D || window.innerWidth < 820) return;
    let cancelled = false;
    const triggerWarm = () => {
      if (!cancelled) setHasMounted3D(true);
    };
    const timer = window.setTimeout(() => {
      if ('requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
          triggerWarm,
          { timeout: 1000 }
        );
      } else {
        triggerWarm();
      }
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [hasMounted3D]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (renderMode === '3d' || reducedMotion || hasOverlay || tvLocked) return;
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    setParallax({ x: -nx * 11, y: -ny * 7 });
  };

  const handleMouseLeave = () => {
    if (!tvLocked) setParallax({ x: 0, y: 0 });
  };

  const handleHover2D = (id: HotspotId | null) => {
    setHovered(id);
    if (id && !hasInteracted) setHasInteracted(true);
  };

  const handleSelectWithTrack = (id: HotspotId) => {
    if (!hasInteracted) setHasInteracted(true);
    onSelectObject(id);
  };

  const zoom =
    zoomTarget === 'lili'
      ? getLiliZoom(viewMode, liliSpot)
      : zoomTarget
        ? CAMERA_ZOOM[viewMode][zoomTarget]
        : undefined;
  const isOverlayZoom = Boolean(!tvLocked && zoom && zoomTarget !== 'lili');

  return (
    <main
      className={`room-stage ${renderMode === '3d' ? 'is-3d-stage' : ''}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => {
        if (liliMenuOpen && renderMode === '2d') onCloseLiliMenu();
      }}
    >
      {hasMounted3D && (
        <Suspense
          fallback={
            renderMode === '3d' && isEntered ? (
              <div className="room-3d-loading mono-stamp" role="status" aria-live="polite">
                Loading 3D room…
              </div>
            ) : null
          }
        >
          <Room3DStage
            isActive={renderMode === '3d' && isEntered}
            onLoadProgress={onLoadProgress}
            viewMode={viewMode}
            timePhase={timePhase}
            isDecember={isDecember}
            isPlayingMusic={isPlayingMusic}
            tvChannel={tvChannel}
            tvPowered={tvPowered}
            activeTapeTitle={activeTapeTitle}
            trailerLiveInRoom={trailerLiveInRoom}
            onToggleTvPower={onToggleTvPower}
            tvFramingMonitor={tvFramingMonitor}
            tvVisit={tvVisit}
            tvScreenRef={tvScreenRef}
            telescopeOptics={telescopeOptics}
            notebookVisit={notebookVisit}
            onNotebookOpened={onNotebookOpened}
            notebookSpreadRef={notebookSpreadRef}
            notebookTurnRef={notebookTurnRef}
            zoomTarget={zoomTarget}
            hasOverlay={hasOverlay}
            reducedMotion={reducedMotion}
            pageVisible={pageVisible}
            liliSpot={liliSpot}
            liliAction={liliAction}
            liliTrick={liliTrick}
            onLiliStatus={setLiveLiliStatus}
            onLiliMood={onLiliMood}
            onLiliAffection={onLiliAffection}
            onSelectObject={handleSelectWithTrack}
          />
        </Suspense>
      )}

      {ENABLE_2D_MODE && renderMode === '2d' && (
        /* Guided Camera & Parallax Container (2D Storybook Gouache) */
        <>
          <div
            ref={cameraRef}
            className={`room-camera ${tvLocked ? 'tv-guided-camera' : ''} ${isOverlayZoom ? 'is-zoomed' : ''}`}
            style={{
              transformOrigin: tvLocked ? '0 0' : zoom?.origin ?? '50% 50%',
              transform: tvLocked
                ? tvTransform ?? `translate3d(${parallax.x}px, ${parallax.y}px, 0)`
                : reducedMotion
                  ? 'none'
                  : zoom
                    ? `scale(${zoom.scale})`
                    : `translate3d(${parallax.x.toFixed(1)}px, ${parallax.y.toFixed(1)}px, 0)`,
            }}
          >
            <div key={viewMode} className={`room-diorama-enter ${tvLocked || steadyView === viewMode ? 'tv-view-steady' : ''}`}>
              {viewMode === 'sanctuary' ? (
                <SanctuaryView
                  timePhase={timePhase}
                  isDecember={isDecember}
                  isPlayingMusic={isPlayingMusic}
                  liliSpot={liliSpot}
                  liliAction={liliAction}
                  hovered={hovered}
                  onHover={handleHover2D}
                  onSelect={handleSelectWithTrack}
                  onFlipToCinema={(focus) => {
                    if (!hasInteracted) setHasInteracted(true);
                    onFlipView('cinema', focus);
                  }}
                />
              ) : (
                <CinemaView
                  timePhase={timePhase}
                  isPlayingMusic={isPlayingMusic}
                  tvChannel={tvChannel}
                  tvPowered={tvPowered}
                  onToggleTvPower={onToggleTvPower}
                  reducedMotion={reducedMotion}
                  tvScreenCovered={tvVisit === 'open'}
                  liliSpot={liliSpot}
                  liliAction={liliAction}
                  spideySwinging={spideySwinging}
                  hovered={hovered}
                  onHover={handleHover2D}
                  onSelect={handleSelectWithTrack}
                  onFlipToSanctuary={(focus) => {
                    if (!hasInteracted) setHasInteracted(true);
                    onFlipView('sanctuary', focus);
                  }}
                />
              )}
            </div>
          </div>

          {/* Quiet arrival whisper for discoverability — disappears automatically on first interaction */}
          <div
            className={`room-2d-whisper mono-stamp ${hasInteracted || hasOverlay || liliMenuOpen ? 'is-dismissed' : ''}`}
            aria-hidden="true"
          >
            <span className="hud-label-full">Hover or tap objects to explore · Tab to browse</span>
            <span className="hud-label-short">Tap any object or open Index</span>
          </div>
        </>
      )}

      {/* Direct In-Room Lili Companion Card (Zero heavy modal!) */}
      {liliMenuOpen && (
        <>
          {renderMode === '3d' && <StepBackButton onClick={onCloseLiliMenu} />}
          <div
            ref={liliPopoverRef}
            className={`lili-companion-popover ${renderMode === '3d' ? 'lili-companion-popover--3d' : ''}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Interact with Zuckerwatte the cat"
          >
          <div className="lili-pop-head">
            <div className="lili-pop-title">
              <strong>Zuckerwatte</strong>
              <span className={`lili-mood-pill lili-mood-pill--${liliMood.tone}`}>{liliMood.label}</span>
            </div>
            <div className="lili-affection" aria-label={`Affection ${liliAffection} of 5 hearts`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Heart
                  key={n}
                  size={12}
                  className={n <= liliAffection ? 'is-filled' : ''}
                  fill={n <= liliAffection ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              ))}
            </div>
            {renderMode === '2d' && <button
              type="button"
              className="lili-close-btn"
              onClick={onCloseLiliMenu}
              aria-label="Close Zuckerwatte controls"
            >
              <X size={16} />
            </button>}
          </div>
          <p className="lili-status-line" role="status">{renderMode === '3d' ? liveLiliStatus : liliStatusText}</p>
          {renderMode === '3d' && (
            <p className="lili-gesture-hint mono-stamp">
              {liliAction === 'laser'
                ? 'Move pointer or tap floor to steer the red laser dot'
                : 'Stroke her to pet · Tap her nose to boop'}
            </p>
          )}
          <div className="lili-action-row">
            <button
              type="button"
              className={`lili-btn ${liliAction === 'pet' ? 'is-active' : ''}`}
              onClick={() => onLiliAction('pet')}
            >
              <Heart size={14} /> <span>Pet</span>
            </button>
            <button
              type="button"
              className={`lili-btn ${liliAction === 'feed' ? 'is-active' : ''}`}
              onClick={() => onLiliAction('feed')}
            >
              <Utensils size={14} /> <span>Treats</span>
            </button>
            <button
              type="button"
              className={`lili-btn ${liliAction === 'play' ? 'is-active' : ''}`}
              onClick={() => onLiliAction('play')}
            >
              <Sparkles size={14} /> <span>Yarn</span>
            </button>
            <button
              type="button"
              className={`lili-btn lili-btn--laser ${liliAction === 'laser' ? 'is-active' : ''}`}
              onClick={() => onLiliAction('laser')}
            >
              <Crosshair size={14} /> <span>{liliAction === 'laser' ? 'Stop' : 'Laser'}</span>
            </button>
            <button
              type="button"
              className={`lili-btn lili-btn--trick ${liliAction === 'trick' ? 'is-active' : ''}`}
              onClick={() => onLiliAction('trick')}
              title="Cycle funny cat tricks: 3 AM Zoomies, Biscuits, Belly Flop & Sneeze"
            >
              <Zap size={14} /> <span>{liliAction === 'trick' && liliTrick ? CAT_TRICKS[liliTrick].shortLabel : 'Tricks'}</span>
            </button>
          </div>
          <div className="lili-spot-row">
            <span className="mono-stamp">CALL TO:</span>
            {(['bed', 'armchair', 'window', 'rug'] as LiliSpot[]).map((spot) => (
              <button
                key={spot}
                type="button"
                className={`lili-spot-chip ${liliSpot === spot ? 'is-active' : ''}`}
                onClick={() => onMoveLili(spot)}
              >
                {spot === 'bed' ? 'Bed' : spot === 'armchair' ? 'Armchair' : spot === 'window' ? 'Window' : 'Rug'}
              </button>
            ))}
          </div>
          </div>
        </>
      )}

      {/* Playful Spider-Man Web-Swing Easter Egg across the Altbau ceiling! */}
      {ENABLE_2D_MODE && renderMode === '2d' && spideySwinging && (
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
