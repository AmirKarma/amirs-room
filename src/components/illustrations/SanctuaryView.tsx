import { LoungeSeating } from './LoungeSeating';
import { CozyBed } from './CozyBed';
import { FloorBotanicalPlant, SillEucalyptusVase } from './IndoorPlants';
import {
  AkariPendantLamp,
  WallBrassSconce,
  WindowsillCandles,
} from './LightingFixtures';
import { WritingDesk } from './WritingDesk';
import { ChimneyBookshelves2D, GalleryWall2D } from './BooksAndGallery';
import { SanctuaryAtmosphere2D, SanctuaryContactShadows2D } from './RoomAtmosphere2D';
import React, { useMemo } from 'react';
import {
  CHAMFER_Z,
  CHIMNEY_W,
  CHIMNEY_Z,
  DUCT_X,
  DUCT_Z,
  isoA,
  ptsStr,
  ROOM_D,
  ROOM_H,
  ROOM_W,
} from '../../lib/iso';
import { TIME_PHASES, type TimePhase } from '../../lib/frankfurtTime';
import { get2DFrankfurtWindowDataUrl } from '../../lib/frankfurtExterior';
import { type LiliAction, LiliCat } from './LiliCat';

export type HotspotId =
  | 'window'
  | 'diary'
  | 'photos'
  | 'turntable'
  | 'tv'
  | 'telescope'
  | 'lili'
  | 'spiderman'
  | 'door';

export type LiliSpot = 'bed' | 'armchair' | 'window' | 'rug';

interface SanctuaryViewProps {
  timePhase: TimePhase;
  isDecember: boolean;
  isPlayingMusic: boolean;
  liliSpot: LiliSpot;
  liliAction: LiliAction;
  hovered: HotspotId | null;
  onHover: (id: HotspotId | null) => void;
  onSelect: (id: HotspotId) => void;
  onFlipToCinema: (focusTarget?: HotspotId) => void;
}

const INK = '#3A2E26';

export const SanctuaryView: React.FC<SanctuaryViewProps> = ({
  timePhase,
  isDecember,
  isPlayingMusic,
  liliSpot,
  liliAction,
  hovered,
  onHover,
  onSelect,
  onFlipToCinema,
}) => {
  const phase = TIME_PHASES[timePhase];
  const p = isoA;
  const W = ROOM_W;
  const D = ROOM_D;
  const H = ROOM_H;
  const CW = CHIMNEY_W;
  const CZ = CHIMNEY_Z;
  const CHZ = CHAMFER_Z;

  // Wide, airy Altbau floor perimeter (5.65m x 6.20m)
  const floorPts = [
    p(CW, 0, 0),
    p(W, 0, 0),
    p(W, 0, DUCT_Z),
    p(DUCT_X, 0, DUCT_Z),
    p(DUCT_X, 0, D),
    p(0, 0, D),
    p(0, 0, CHZ),
    p(CW, 0, CZ),
  ];

  // Cutaway floor slab rim
  const slabDrop = 26;
  const slabFront1 = [
    p(0, 0, D),
    p(DUCT_X, 0, D),
    { x: p(DUCT_X, 0, D).x, y: p(DUCT_X, 0, D).y + slabDrop },
    { x: p(0, 0, D).x, y: p(0, 0, D).y + slabDrop },
  ];
  const slabFront2 = [
    p(DUCT_X, 0, D),
    p(DUCT_X, 0, DUCT_Z),
    { x: p(DUCT_X, 0, DUCT_Z).x, y: p(DUCT_X, 0, DUCT_Z).y + slabDrop },
    { x: p(DUCT_X, 0, D).x, y: p(DUCT_X, 0, D).y + slabDrop },
  ];
  const slabFront3 = [
    p(DUCT_X, 0, DUCT_Z),
    p(W, 0, DUCT_Z),
    { x: p(W, 0, DUCT_Z).x, y: p(W, 0, DUCT_Z).y + slabDrop },
    { x: p(DUCT_X, 0, DUCT_Z).x, y: p(DUCT_X, 0, DUCT_Z).y + slabDrop },
  ];
  const slabRight = [
    p(W, 0, 0),
    p(W, 0, DUCT_Z),
    { x: p(W, 0, DUCT_Z).x, y: p(W, 0, DUCT_Z).y + slabDrop },
    { x: p(W, 0, 0).x, y: p(W, 0, 0).y + slabDrop },
  ];

  // Walls
  const farWall = [p(CW, 0, 0), p(W, 0, 0), p(W, H, 0), p(CW, H, 0)];
  const chimneyWall = [p(CW, 0, 0), p(CW, 0, CZ), p(CW, H, CZ), p(CW, H, 0)];
  const chamferWall = [p(CW, 0, CZ), p(0, 0, CHZ), p(0, H, CHZ), p(CW, H, CZ)];
  const doorWall = [p(0, 0, CHZ), p(0, 0, D), p(0, H, D), p(0, H, CHZ)];

  // Wall top thickness caps
  const t = 0.14;
  const farWallCap = [p(CW - t, H, -t), p(W, H, -t), p(W, H, 0), p(CW, H, 0)];
  const chimneyWallCap = [p(CW - t, H, -t), p(CW, H, 0), p(CW, H, CZ), p(CW - t, H, CZ - 0.05)];
  const chamferWallCap = [p(CW - t, H, CZ - 0.05), p(CW, H, CZ), p(0, H, CHZ), p(-t, H, CHZ - 0.05)];
  const doorWallCap = [p(-t, H, CHZ - 0.05), p(0, H, CHZ), p(0, H, D), p(-t, H, D)];

  // Grand Wide Frankfurt Altbau Window (x 2.02..3.94 -> 1.92m wide!)
  const winTL = p(2.02, 2.66, 0);
  const winTR = p(3.94, 2.66, 0);
  const winBR = p(3.94, 0.95, 0);
  const winBL = p(2.02, 0.95, 0);

  // Exact SVG affine matrix mapping [0..560] x [0..500] onto the 24° isometric window opening
  const winScreenMatrix = `matrix(${((winTR.x - winTL.x) / 560).toFixed(4)} ${((winTR.y - winTL.y) / 560).toFixed(4)} ${((winBL.x - winTL.x) / 500).toFixed(4)} ${((winBL.y - winTL.y) / 500).toFixed(4)} ${winTL.x} ${winTL.y})`;

  // Cached 4-layer painterly Frankfurt neighborhood panorama matching the 3D window vista
  const windowVistaUrl = useMemo(
    () => get2DFrankfurtWindowDataUrl(timePhase, isDecember),
    [timePhase, isDecember]
  );

  // Lili anchor position across her 3 spacious spots
  const liliAnchor =
    liliSpot === 'bed'
      ? p(4.78, 0.72, 1.92)
      : liliSpot === 'armchair'
        ? p(2.15, 0.62, 4.22)
        : p(2.98, 1.02, 0.02);

  // Lamp halo centers
  const lanternPos = p(2.96, 2.64, 3.05);
  const deskLampPos = p(2.22, 1.12, 0.3);
  const sconcePos = p(0.98, 2.48, 3.52);
  const candleCenter = p(3.54, 1.08, -0.04);

  const hotspotA11y = (id: HotspotId, label: string, activate: () => void) => ({
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': label,
    onClick: activate,
    onMouseEnter: () => onHover(id),
    onMouseLeave: () => onHover(null),
    onFocus: () => onHover(id),
    onBlur: () => onHover(null),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    },
  });

  // Subtle courtyard twig palette matching Frankfurt time of day
  const branchColor =
    timePhase === 'morning'
      ? '#495A42'
      : timePhase === 'afternoon'
        ? '#3E553C'
        : timePhase === 'twilight'
          ? '#2D344A'
          : '#1A2438';
  const leafColor = isDecember
    ? timePhase === 'midnight'
      ? '#4E607E'
      : '#A4B0BE'
    : timePhase === 'morning'
      ? '#648052'
      : timePhase === 'afternoon'
        ? '#557A4D'
        : timePhase === 'twilight'
          ? '#3E4C62'
          : '#243448';

  const labelMap: Record<HotspotId, { title: string; sub: string; anchor: { x: number; y: number } }> = {
    window: { title: 'Frankfurt Window', sub: `${phase.germanLabel} · Click to shift sky`, anchor: p(2.98, 2.82, 0) },
    diary: { title: 'My Thoughts', sub: 'Diary · فارسی / DE / EN', anchor: p(1.9, 1.12, 0.5) },
    photos: { title: 'My Memories', sub: 'Photo Wall · 6 pinned prints', anchor: p(0.78, 2.52, 1.9) },
    telescope: { title: 'My Curiosity', sub: 'Telescope · Look at the sky', anchor: p(3.16, 1.56, 1.16) },
    lili: { title: 'Lili', sub: 'Roommate · Pet, feed or play', anchor: { x: liliAnchor.x, y: liliAnchor.y - 46 } },
    turntable: { title: 'My Soundtrack', sub: 'Flip room to Turntable & TV →', anchor: p(2.3, 0.8, 5.72) },
    tv: { title: 'My Cinema', sub: 'Flip room to TV →', anchor: p(3.2, 0.8, 5.72) },
    spiderman: { title: 'Spider-Man', sub: 'Hiding above the TV shelf', anchor: p(2.6, 1.6, 5.7) },
    door: { title: 'Room Door', sub: 'Entryway & Guestbook', anchor: p(0.05, 1.98, 5.65) },
  };

  return (
    <svg
      viewBox="30 72 1160 764"
      className="room-svg"
      role="img"
      aria-label="Amir's wide Frankfurt Altbau room — Sanctuary view"
    >
      <defs>
        <linearGradient id="wallFarGrad" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#ECE3D4" />
          <stop offset="100%" stopColor="#D7CBB6" />
        </linearGradient>
        <linearGradient id="wallLeftGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E1D6C3" />
          <stop offset="100%" stopColor="#CBBCA4" />
        </linearGradient>
        <linearGradient id="oakFloorGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B8865C" />
          <stop offset="52%" stopColor="#9E6E47" />
          <stop offset="100%" stopColor="#855837" />
        </linearGradient>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={phase.skyTop} />
          <stop offset="100%" stopColor={phase.skyBottom} />
        </linearGradient>
        <radialGradient id="warmLampHalo">
          <stop offset="0%" stopColor="#FFE1A6" stopOpacity="0.92" />
          <stop offset="38%" stopColor="#F1AE5E" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#F1AE5E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="dioramaShadow">
          <stop offset="0%" stopColor="#2A1E16" stopOpacity="0.24" />
          <stop offset="70%" stopColor="#2A1E16" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#2A1E16" stopOpacity="0" />
        </radialGradient>
        <clipPath id="altbauWindowClip">
          <polygon points={ptsStr([winTL, winTR, winBR, winBL])} />
        </clipPath>
      </defs>

      <ellipse cx="612" cy="760" rx="560" ry="110" fill="url(#dioramaShadow)" />

      <g>
        {/* ============ 1. CUTAWAY FLOOR SLAB & HONEY-OAK FLOORBOARDS ============ */}
        <polygon points={ptsStr(slabFront1)} fill="#8A6345" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points={ptsStr(slabFront2)} fill="#765238" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points={ptsStr(slabFront3)} fill="#8A6345" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points={ptsStr(slabRight)} fill="#735036" stroke={INK} strokeWidth="2" strokeLinejoin="round" />

        <polygon points={ptsStr(floorPts)} fill="url(#oakFloorGrad)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />

        <g stroke="#6D472B" strokeWidth="1.05" opacity="0.33">
          {[0.4, 0.78, 1.22, 1.66, 2.1, 2.54, 2.98, 3.42, 3.86, 4.3, 4.74, 5.18, 5.48].map((xLine) => {
            const zStart = xLine < CW ? CHZ - (xLine / CW) * (CHZ - CZ) : 0.02;
            const zEnd = xLine > DUCT_X ? DUCT_Z - 0.02 : D - 0.02;
            const a = p(xLine, 0.005, zStart);
            const b = p(xLine, 0.005, zEnd);
            return <line key={xLine} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
          })}
        </g>

        {/* Soft Furniture Contact Shadows & Wall-Floor AO */}
        <SanctuaryContactShadows2D />

        {/* ============ 2. ALTBAU PLASTER WALLS, MOLDINGS & SKIRTING ============ */}
        <polygon points={ptsStr(farWall)} fill="url(#wallFarGrad)" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
        <polygon points={ptsStr(chimneyWall)} fill="url(#wallLeftGrad)" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
        <polygon points={ptsStr(chamferWall)} fill="#D3C6B1" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points={ptsStr(doorWall)} fill="#C7B9A2" stroke={INK} strokeWidth="2" strokeLinejoin="round" />

        <polygon points={ptsStr(farWallCap)} fill="#F2ECE0" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <polygon points={ptsStr(chimneyWallCap)} fill="#EDE5D6" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <polygon points={ptsStr(chamferWallCap)} fill="#E5DAC7" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points={ptsStr(doorWallCap)} fill="#DDD1BC" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />

        <polygon
          points={ptsStr([p(CW, H - 0.14, 0), p(W, H - 0.14, 0), p(W, H, 0), p(CW, H, 0)])}
          fill="#F5F0E6"
          stroke={INK}
          strokeWidth="1.2"
          opacity="0.9"
        />
        <polygon
          points={ptsStr([p(CW, H - 0.14, 0), p(CW, H - 0.14, CZ), p(CW, H, CZ), p(CW, H, 0)])}
          fill="#EFE8DC"
          stroke={INK}
          strokeWidth="1.2"
          opacity="0.9"
        />
        <polygon
          points={ptsStr([p(CW, 0, 0), p(W, 0, 0), p(W, 0.15, 0), p(CW, 0.15, 0)])}
          fill="#F1EAE0"
          stroke={INK}
          strokeWidth="1.1"
        />
        <polygon
          points={ptsStr([p(CW, 0, 0), p(CW, 0, CZ), p(CW, 0.15, CZ), p(CW, 0.15, 0)])}
          fill="#EAE1D3"
          stroke={INK}
          strokeWidth="1.1"
        />

        {/* ============ 3. ENTRYWAY: MIRROR, COAT RAIL & ALTBAU DOOR ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'door' ? 'is-hovered' : ''}`}
          {...hotspotA11y('door', 'Room Door — Entryway and Guestbook', () => onFlipToCinema('door'))}
        >
          <polygon
            points={ptsStr([p(0.01, 0.02, 5.18), p(0.01, 0.02, 6.1), p(0.01, 2.38, 6.1), p(0.01, 2.38, 5.18)])}
            fill="#F3ECE0"
            stroke={INK}
            strokeWidth="1.7"
          />
          <polygon
            points={ptsStr([p(0.02, 0.04, 5.26), p(0.02, 0.04, 6.02), p(0.02, 2.28, 6.02), p(0.02, 2.28, 5.26)])}
            fill="#C79E75"
            stroke={INK}
            strokeWidth="1.5"
          />
          <polygon
            points={ptsStr([p(0.58, 0.74, 4.2), p(0.22, 0.74, 4.64), p(0.22, 2.04, 4.64), p(0.58, 2.04, 4.2)])}
            fill="#6B4834"
            stroke={INK}
            strokeWidth="1.6"
          />
          <polygon
            points={ptsStr([p(0.54, 0.8, 4.25), p(0.26, 0.8, 4.59), p(0.26, 1.98, 4.59), p(0.54, 1.98, 4.25)])}
            fill="#C9D4DA"
            opacity="0.72"
          />
          <path
            d={`M ${p(0.16, 1.84, 4.72).x} ${p(0.16, 1.84, 4.72).y} q -14 26 -8 64 l 24 8 q 6 -36 -4 -68 z`}
            fill="#374C3E"
            stroke={INK}
            strokeWidth="1.5"
          />
          <path
            d={`M ${p(0.12, 1.82, 4.76).x} ${p(0.12, 1.82, 4.76).y} q -6 22 4 46 l 9 2 q -4 -22 -4 -46 z`}
            fill="#C78E43"
            stroke={INK}
            strokeWidth="1.2"
          />
        </g>

        {/* ============ 4. GRAND WIDE FRANKFURT ALTBAU WINDOW ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'window' ? 'is-hovered' : ''}`}
          {...hotspotA11y('window', 'Frankfurt Window — shift time of day', () => onSelect('window'))}
        >
          <polygon points={ptsStr([winTL, winTR, winBR, winBL])} fill="url(#skyGrad)" stroke={INK} strokeWidth="2" />

          <g clipPath="url(#altbauWindowClip)">
            {windowVistaUrl && (
              <g transform={winScreenMatrix}>
                <image
                  href={windowVistaUrl}
                  x="0"
                  y="0"
                  width="560"
                  height="500"
                  preserveAspectRatio="none"
                />
              </g>
            )}

            {/* Gentle swaying foreground courtyard branches catching the Frankfurt breeze */}
            <g className="branch-sway" style={{ pointerEvents: 'none' }} opacity={timePhase === 'midnight' ? 0.85 : 0.92}>
              <g transform={`translate(${p(2.05, 2.58, 0).x}, ${p(2.05, 2.58, 0).y})`}>
                <path d="M -8 -6 Q 14 4, 34 22 M 10 2 Q 22 -4, 32 -1" fill="none" stroke={branchColor} strokeWidth="2" strokeLinecap="round" />
                <ellipse cx="18" cy="11" rx="6" ry="2.8" transform="rotate(26 18 11)" fill={leafColor} opacity="0.88" />
                <ellipse cx="29" cy="18" rx="5.4" ry="2.4" transform="rotate(34 29 18)" fill={leafColor} opacity="0.82" />
                <ellipse cx="26" cy="-1" rx="4.8" ry="2.2" transform="rotate(-14 26 -1)" fill={leafColor} opacity="0.8" />
              </g>
            </g>
            <g className="branch-sway branch-sway-alt" style={{ pointerEvents: 'none' }} opacity={timePhase === 'midnight' ? 0.8 : 0.88}>
              <g transform={`translate(${p(3.92, 2.48, 0).x}, ${p(3.92, 2.48, 0).y})`}>
                <path d="M 8 -4 Q -12 8, -28 20 M -6 5 Q -16 1, -24 5" fill="none" stroke={branchColor} strokeWidth="1.8" strokeLinecap="round" />
                <ellipse cx="-14" cy="10" rx="5.4" ry="2.4" transform="rotate(-24 -14 10)" fill={leafColor} opacity="0.84" />
                <ellipse cx="-24" cy="17" rx="4.8" ry="2.1" transform="rotate(-32 -24 17)" fill={leafColor} opacity="0.78" />
                <ellipse cx="-20" cy="4" rx="4.2" ry="1.9" transform="rotate(14 -20 4)" fill={leafColor} opacity="0.76" />
              </g>
            </g>

            {phase.starsOpacity > 0 && (
              <g fill="#FFF7DF" opacity={phase.starsOpacity * 0.72}>
                {[
                  [2.24, 2.52, 1.3],
                  [2.98, 2.54, 1.5],
                  [3.42, 2.44, 1.2],
                  [3.72, 2.56, 1.4],
                ].map(([sx, sy, r], idx) => {
                  const pt = p(sx, sy, -0.02);
                  return <circle key={idx} cx={pt.x} cy={pt.y} r={r} className="twinkle-star" />;
                })}
              </g>
            )}

            {isDecember && (
              <>
                <g className="window-snow" fill="#FFFFFF" opacity="0.82">
                  {[
                    [2.18, 2.36, 2.1],
                    [2.54, 1.96, 1.7],
                    [2.9, 2.44, 2.1],
                    [3.28, 1.98, 1.7],
                    [3.68, 2.26, 2.0],
                    [2.38, 1.48, 1.9],
                    [3.44, 1.52, 2.0],
                    [3.02, 1.66, 1.6],
                  ].map(([fx, fy, r], idx) => {
                    const pt = p(fx, fy, 0);
                    return <circle key={idx} cx={pt.x} cy={pt.y} r={r} />;
                  })}
                </g>
                <g className="window-snow window-snow-far" fill="#EBF2FA" opacity="0.56">
                  {[
                    [2.34, 2.16, 1.4],
                    [2.72, 2.5, 1.5],
                    [3.12, 2.18, 1.3],
                    [3.56, 2.46, 1.5],
                    [3.8, 1.82, 1.4],
                    [2.64, 1.56, 1.4],
                  ].map(([fx, fy, r], idx) => {
                    const pt = p(fx, fy, 0);
                    return <circle key={idx} cx={pt.x} cy={pt.y} r={r} />;
                  })}
                </g>
              </>
            )}

            {isDecember && (
              <g transform={`translate(${p(3.44, 2.38, 0).x}, ${p(3.44, 2.38, 0).y})`}>
                <line x1="0" y1="-30" x2="0" y2="-11" stroke="#4D3E33" strokeWidth="1" />
                <polygon
                  points="0,-14 3.8,-4.5 13.5,-4.5 6,2.2 8.6,12 0,6 -8.6,12 -6,2.2 -13.5,-4.5 -3.8,-4.5"
                  fill="#FBE5B0"
                  stroke="#9C6E3B"
                  strokeWidth="1.1"
                />
                <circle cx="0" cy="0" r="20" fill="url(#warmLampHalo)" opacity={0.3 + phase.lampGlow * 0.55} />
              </g>
            )}
          </g>

          {/* White Altbau mullions & transom */}
          <polygon points={ptsStr([winTL, winTR, winBR, winBL])} fill="none" stroke="#F6F0E5" strokeWidth="7" strokeLinejoin="round" />
          <polygon points={ptsStr([winTL, winTR, winBR, winBL])} fill="none" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <line x1={p(2.98, 2.66, 0).x} y1={p(2.98, 2.66, 0).y} x2={p(2.98, 0.95, 0).x} y2={p(2.98, 0.95, 0).y} stroke="#F6F0E5" strokeWidth="5.5" />
          <line x1={p(2.98, 2.66, 0).x} y1={p(2.98, 2.66, 0).y} x2={p(2.98, 0.95, 0).x} y2={p(2.98, 0.95, 0).y} stroke={INK} strokeWidth="1.2" />
          <line x1={p(2.02, 2.2, 0).x} y1={p(2.02, 2.2, 0).y} x2={p(3.94, 2.2, 0).x} y2={p(3.94, 2.2, 0).y} stroke="#F6F0E5" strokeWidth="5.5" />
          <line x1={p(2.02, 2.2, 0).x} y1={p(2.02, 2.2, 0).y} x2={p(3.94, 2.2, 0).x} y2={p(3.94, 2.2, 0).y} stroke={INK} strokeWidth="1.2" />

          {/* Deep warm oak sill */}
          <polygon
            points={ptsStr([p(1.9, 0.95, 0), p(4.06, 0.95, 0), p(4.06, 0.95, 0.18), p(1.9, 0.95, 0.18)])}
            fill="#C79767"
            stroke={INK}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <polygon
            points={ptsStr([p(1.9, 0.95, 0.18), p(4.06, 0.95, 0.18), p(4.06, 0.89, 0.18), p(1.9, 0.89, 0.18)])}
            fill="#9C6E45"
            stroke={INK}
            strokeWidth="1.5"
          />

          {/* Sill treasures */}
          <g transform={`translate(${p(2.36, 0.99, 0.06).x}, ${p(2.36, 0.99, 0.06).y})`}>
            <rect x="-13" y="-5" width="26" height="6" rx="2" fill="#465D4E" stroke={INK} strokeWidth="1.1" />
            <rect x="-11" y="-10" width="22" height="5" rx="2" fill="#B76C4A" stroke={INK} strokeWidth="1.1" />
          </g>
          <SillEucalyptusVase x={p(2.74, 1.0, 0.06).x} y={p(2.74, 1.0, 0.06).y} />
          <WindowsillCandles
            lampGlow={phase.lampGlow}
            candles={[
              { ...p(3.42, 0.96, 0.07), height: 17, width: 8.4, delay: 0 },
              { ...p(3.56, 0.96, 0.08), height: 12.5, width: 7.8, delay: 0.65 },
              { ...p(3.7, 0.96, 0.07), height: 20.5, width: 8.8, delay: 1.35 },
            ]}
          />
        </g>

        {/* ============ 5. LEFT CHIMNEY BREAST: GALLERY WALL & 3 CURATED BOOK SHELVES ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'photos' ? 'is-hovered' : ''}`}
          {...hotspotA11y('photos', 'Photo Wall — My Memories', () => onSelect('photos'))}
        >
          <GalleryWall2D />
        </g>

        <ChimneyBookshelves2D />
        <WallBrassSconce x={sconcePos.x} y={sconcePos.y} lampGlow={phase.lampGlow} />

        {/* ============ 6. WIDE COZY RUG (GENEROUS OPEN LOUNGE) ============ */}
        <g>
          <polygon
            points={ptsStr([p(1.45, 0.01, 2.75), p(4.35, 0.01, 2.75), p(4.35, 0.01, 4.95), p(1.45, 0.01, 4.95)])}
            fill="#894939"
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <polygon
            points={ptsStr([p(1.62, 0.015, 2.9), p(4.18, 0.015, 2.9), p(4.18, 0.015, 4.8), p(1.62, 0.015, 4.8)])}
            fill="#9B5542"
            stroke="#DFC498"
            strokeWidth="2.2"
            strokeDasharray="6 4"
          />
          <polygon
            points={ptsStr([p(1.66, 0.02, 3.28), p(4.14, 0.02, 3.28), p(4.14, 0.02, 3.48), p(1.66, 0.02, 3.48)])}
            fill="#C79045"
            opacity="0.88"
          />
          <polygon
            points={ptsStr([p(1.66, 0.02, 4.24), p(4.14, 0.02, 4.24), p(4.14, 0.02, 4.44), p(1.66, 0.02, 4.44)])}
            fill="#C79045"
            opacity="0.88"
          />
        </g>

        {/* ============ 7. HANDCRAFTED SOLID-OAK WRITING DESK + PERSONAL OBJECTS ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'diary' ? 'is-hovered' : ''}`}
          {...hotspotA11y('diary', 'Open Diary — My Thoughts in Persian, German, and English', () => onSelect('diary'))}
        >
          <WritingDesk lampGlow={phase.lampGlow} />
        </g>

        {/* Sleek Black Ergonomic Office Chair */}
        <g transform={`translate(${p(1.66, 0.36, 1.24).x}, ${p(1.66, 0.36, 1.24).y})`}>
          <ellipse cx="0" cy="31" rx="25" ry="11" fill="rgba(26,22,18,0.24)" />
          {/* 5-star matte-black swivel base & casters */}
          <line x1="0" y1="24" x2="-19" y2="30" stroke="#22252B" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="0" y1="24" x2="19" y2="29" stroke="#22252B" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="0" y1="24" x2="-10" y2="36" stroke="#22252B" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="0" y1="24" x2="11" y2="35" stroke="#22252B" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="-19" cy="32" r="2.6" fill="#181A1E" />
          <circle cx="19" cy="31" r="2.6" fill="#181A1E" />
          <circle cx="-10" cy="38" r="2.6" fill="#181A1E" />
          <circle cx="11" cy="37" r="2.6" fill="#181A1E" />
          {/* Gas-lift column & chrome piston */}
          <line x1="0" y1="12" x2="0" y2="25" stroke="#8C939E" strokeWidth="3.2" />
          <line x1="0" y1="18" x2="0" y2="25" stroke="#202328" strokeWidth="5.0" strokeLinecap="round" />
          {/* Contoured black waterfall seat & armrests */}
          <ellipse cx="0" cy="9" rx="22" ry="11" fill="#23262C" stroke={INK} strokeWidth="1.6" />
          <ellipse cx="-1" cy="7" rx="16.5" ry="7.8" fill="#2D3138" stroke="rgba(255,255,255,0.08)" strokeWidth="0.9" />
          <path d="M -21 4 L -21 -6 M -25 -6 L -15 -7" stroke="#262A31" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 19 6 L 19 -5 M 14 -6 L 23 -4" stroke="#262A31" strokeWidth="3.2" strokeLinecap="round" />
          {/* Curved black mesh backrest & Y-frame */}
          <path d="M -18 3 C -23 -15, -16 -34, 0 -33 C 14 -32, 18 -15, 13 1 Z" fill="#1E2127" stroke="#14161A" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M -14 -2 C -17 -15, -12 -28, 0 -28 C 10 -27, 13 -14, 10 -2 Z" fill="#2A2E35" opacity="0.72" />
          <path d="M -13 -12 Q -2 -10 10 -13" fill="none" stroke="#3E434D" strokeWidth="2.2" strokeLinecap="round" />
        </g>

        {/* ============ 8. BRASS & IVORY TELESCOPE (OWN WIDE SUNLIT SPOTLIGHT!) ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'telescope' ? 'is-hovered' : ''}`}
          transform={`translate(${p(3.16, 0.56, 1.16).x}, ${p(3.16, 0.56, 1.16).y})`}
          {...hotspotA11y('telescope', 'Telescope — My Curiosity', () => onSelect('telescope'))}
        >
          <ellipse cx="0" cy="50" rx="19" ry="8.5" fill="rgba(42,28,18,0.18)" />
          <line x1="0" y1="-2" x2="-16" y2="50" stroke="#855A38" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="0" y1="-2" x2="16" y2="48" stroke="#6E482B" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="0" y1="-2" x2="0" y2="54" stroke="#9B6E47" strokeWidth="3.3" strokeLinecap="round" />
          <circle cx="0" cy="-4" r="5.2" fill="#C99B4E" stroke={INK} strokeWidth="1.4" />
          <g transform="rotate(-34)">
            <rect x="-28" y="-8.5" width="56" height="13" rx="6.5" fill="#F4ECDC" stroke={INK} strokeWidth="1.7" />
            <rect x="18" y="-10" width="15" height="16" rx="3" fill="#CFA052" stroke={INK} strokeWidth="1.6" />
            <rect x="-34" y="-5" width="9" height="6" rx="2" fill="#46403B" stroke={INK} strokeWidth="1.3" />
            <ellipse cx="33" cy="-2" rx="3" ry="7" fill="#90AFC8" stroke={INK} strokeWidth="1.2" />
          </g>
        </g>

        {/* ============ 9. HANDCRAFTED SOLID-OAK BED (FAR RIGHT CORNER) ============ */}
        <g>
          <CozyBed />
        </g>

        {/* ============ 10. BOTANICAL FLOOR PLANT & WARDROBE FLOOR OUTLINE ============ */}
        <FloorBotanicalPlant x={p(4.56, 0.15, 2.9).x} y={p(4.56, 0.15, 2.9).y} />

        <polygon
          points={ptsStr([p(5.0, 0.012, 2.95), p(5.62, 0.012, 2.95), p(5.62, 0.012, 5.65), p(5.0, 0.012, 5.65)])}
          fill="#E5D9C4"
          fillOpacity="0.3"
          stroke="#7A654F"
          strokeWidth="1.2"
          strokeDasharray="5 4"
        />

        <LoungeSeating />

        {/* ============ 12. FOREGROUND GLIMPSE OF TURNTABLE ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'turntable' ? 'is-hovered' : ''}`}
          transform={`translate(${p(2.28, 0.3, 5.76).x}, ${p(2.28, 0.3, 5.76).y})`}
          {...hotspotA11y('turntable', 'Flip room to Turntable and TV', () => onFlipToCinema('turntable'))}
        >
          <polygon points="-46,4 8,-23 56,0 2,27" fill="#6F4C36" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="-46,4 2,27 2,43 -46,20" fill="#5A3C29" stroke={INK} strokeWidth="1.6" />
          <polygon points="2,27 56,0 56,16 2,43" fill="#8C6446" stroke={INK} strokeWidth="1.6" />
          <g transform="translate(2, 1)">
            {/* True flat isometric vinyl platter rotation */}
            <g transform="scale(1, 0.5)">
              <g className={isPlayingMusic ? 'mini-vinyl-spin' : ''}>
                <circle cx="0" cy="0" r="23" fill="#23201E" stroke={INK} strokeWidth="1.6" />
                <circle cx="0" cy="0" r="16" fill="none" stroke="#38332F" strokeWidth="1" />
                <path d="M 6 -17 A 18 18 0 0 1 17 -6" fill="none" stroke="rgba(255,244,224,0.22)" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="0" cy="0" r="7.5" fill="#C87551" />
                <line x1="2.5" y1="0" x2="6.2" y2="0" stroke="#F6E6CA" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
                <circle cx="0" cy="0" r="1.6" fill="#F3E8D4" />
              </g>
            </g>
            {isPlayingMusic && (
              <g className="music-notes" fill="#DF9C52">
                <text x="-8" y="-18" fontSize="13">♪</text>
                <text x="10" y="-26" fontSize="11">♫</text>
              </g>
            )}
          </g>
        </g>

        {/* ============ 13. LILI THE CAT ============ */}
        <LiliCat
          x={liliAnchor.x}
          y={liliAnchor.y}
          scale={liliSpot === 'window' ? 0.86 : 1.08}
          action={liliAction}
          facingLeft={liliSpot === 'bed'}
          isHovered={hovered === 'lili'}
          onClick={() => onSelect('lili')}
          onHover={(h) => onHover(h ? 'lili' : null)}
        />

        {/* ============ 14. OVERHEAD AKARI RICE-PAPER PENDANT LANTERN ============ */}
        <AkariPendantLamp x={lanternPos.x} y={lanternPos.y} lampGlow={phase.lampGlow} />

        {/* ============ 15. SPATIALLY COHERENT ATMOSPHERIC LIGHTING & LOCAL LAMP POOLS ============ */}
        <SanctuaryAtmosphere2D
          timePhase={timePhase}
          lanternPos={lanternPos}
          deskLampPos={deskLampPos}
          sconcePos={sconcePos}
          candleCenter={candleCenter}
        />

        {/* ============ 16. HOVER PAPER TAG ============ */}
        {hovered && labelMap[hovered] && (
          <g
            transform={`translate(${labelMap[hovered].anchor.x}, ${labelMap[hovered].anchor.y - 16})`}
            className="hover-paper-tag"
            style={{ pointerEvents: 'none' }}
          >
            <rect x="-88" y="-26" width="176" height="44" rx="10" fill="#FBF5E9" stroke="#5A4534" strokeWidth="1.4" />
            <text x="0" y="-7" textAnchor="middle" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#2A221C">
              {labelMap[hovered].title}
            </text>
            <text x="0" y="10" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#726153">
              {labelMap[hovered].sub}
            </text>
          </g>
        )}
      </g>
    </svg>
  );
};
