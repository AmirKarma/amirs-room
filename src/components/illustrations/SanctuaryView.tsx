import React from 'react';
import {
  CHAMFER_Z,
  CHIMNEY_W,
  CHIMNEY_Z,
  DUCT_X,
  DUCT_Z,
  isoA,
  isoBoxFaces,
  ptsStr,
  ROOM_D,
  ROOM_H,
  ROOM_W,
} from '../../lib/iso';
import { TIME_PHASES, type TimePhase } from '../../lib/frankfurtTime';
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

export type LiliSpot = 'bed' | 'armchair' | 'window';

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

  const oppWindows = [
    { x: 2.18, y: 2.08, w: 0.28, h: 0.37, threshold: 0.1 },
    { x: 2.72, y: 2.08, w: 0.28, h: 0.37, threshold: 0.45 },
    { x: 3.3, y: 2.08, w: 0.28, h: 0.37, threshold: 0.2 },
    { x: 2.18, y: 1.42, w: 0.28, h: 0.37, threshold: 0.55 },
    { x: 2.72, y: 1.42, w: 0.28, h: 0.37, threshold: 0.08 },
    { x: 3.3, y: 1.42, w: 0.28, h: 0.37, threshold: 0.35 },
  ];

  // Spaciously separated hero furniture along the wide room
  const deskTop = isoBoxFaces(p, 1.0, 0.72, 0.06, 2.38, 0.77, 0.74);
  const bedBase = isoBoxFaces(p, 3.98, 0.04, 0.14, 5.58, 0.44, 2.38);
  const headboard = isoBoxFaces(p, 3.96, 0.14, 0.06, 5.6, 1.0, 0.16);
  const bedsideLedge = isoBoxFaces(p, 5.22, 1.0, 0.4, 5.63, 1.05, 0.96);

  // 6 curated framed pictures along chimney breast (z 0.96..2.98)
  const frames = [
    { z0: 0.96, z1: 1.46, y0: 1.54, y1: 2.18, frame: '#5B3E2B', bg: '#4E5D70', accent: '#E4AE77' },
    { z0: 1.58, z1: 1.94, y0: 1.94, y1: 2.36, frame: '#F3EBDD', bg: '#B49AA0', accent: '#F7E7D8' },
    { z0: 1.56, z1: 2.0, y0: 1.48, y1: 1.84, frame: '#8D6745', bg: '#7A8D7F', accent: '#A8614D' },
    { z0: 1.04, z1: 1.4, y0: 1.12, y1: 1.46, frame: '#EFE6D8', bg: '#B27A52', accent: '#F5E5C9' },
    { z0: 2.18, z1: 2.8, y0: 1.68, y1: 2.14, frame: '#4A382C', bg: '#2B3A52', accent: '#F2C172' },
    { z0: 2.28, z1: 2.68, y0: 2.2, y1: 2.64, frame: '#9C754F', bg: '#3E5544', accent: '#DFB062' },
  ];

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
  const bedLampPos = p(5.44, 1.32, 0.56);
  const sconcePos = p(0.98, 2.48, 3.52);
  const candleCenter = p(3.54, 1.08, -0.04);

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
        <linearGradient id="sunShaftGrad" x1="0.8" y1="0" x2="0.1" y2="1">
          <stop offset="0%" stopColor={phase.sunbeamColor} stopOpacity="0.62" />
          <stop offset="65%" stopColor={phase.sunbeamColor} stopOpacity="0.18" />
          <stop offset="100%" stopColor={phase.sunbeamColor} stopOpacity="0" />
        </linearGradient>
        <radialGradient id="warmLampHalo">
          <stop offset="0%" stopColor="#FFE1A6" stopOpacity="0.92" />
          <stop offset="38%" stopColor="#F1AE5E" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#F1AE5E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lanternGlow">
          <stop offset="0%" stopColor="#FFF0C7" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#F3B86B" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#E99E4E" stopOpacity="0" />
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
          className="interactive-hotspot"
          onClick={() => onFlipToCinema('door')}
          onMouseEnter={() => onHover('door')}
          onMouseLeave={() => onHover(null)}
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
          onClick={() => onSelect('window')}
          onMouseEnter={() => onHover('window')}
          onMouseLeave={() => onHover(null)}
          role="button"
          tabIndex={0}
          aria-label="Frankfurt Window — shift time of day"
        >
          <polygon points={ptsStr([winTL, winTR, winBR, winBL])} fill="url(#skyGrad)" stroke={INK} strokeWidth="2" />

          <g clipPath="url(#altbauWindowClip)">
            {phase.starsOpacity > 0 && (
              <g fill="#FFF7DF" opacity={phase.starsOpacity}>
                {[
                  [2.24, 2.5, 1.8],
                  [2.6, 2.38, 1.4],
                  [2.98, 2.54, 2.0],
                  [3.42, 2.42, 1.5],
                  [3.72, 2.56, 1.7],
                  [2.42, 2.22, 1.2],
                  [3.22, 2.28, 1.6],
                ].map(([sx, sy, r], idx) => {
                  const pt = p(sx, sy, -0.02);
                  return <circle key={idx} cx={pt.x} cy={pt.y} r={r} className="twinkle-star" />;
                })}
              </g>
            )}

            <polygon
              points={ptsStr([p(1.96, 0.9, -0.05), p(4.0, 0.9, -0.05), p(4.0, 2.34, -0.05), p(3.52, 2.52, -0.05), p(2.68, 2.34, -0.05), p(1.96, 2.44, -0.05)])}
              fill={phase.facadeColor}
              stroke={phase.facadeShadow}
              strokeWidth="1.5"
            />
            {isDecember && (
              <polyline
                points={ptsStr([p(1.96, 2.44, -0.05), p(2.68, 2.34, -0.05), p(3.52, 2.52, -0.05), p(4.0, 2.34, -0.05)])}
                fill="none"
                stroke="#F3F6FA"
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.88"
              />
            )}

            {oppWindows.map((w, i) => {
              const isLit = phase.litWindowsRatio >= w.threshold;
              const quad = [
                p(w.x, w.y, -0.04),
                p(w.x + w.w, w.y, -0.04),
                p(w.x + w.w, w.y - w.h, -0.04),
                p(w.x, w.y - w.h, -0.04),
              ];
              return (
                <polygon
                  key={i}
                  points={ptsStr(quad)}
                  fill={isLit ? '#F2BE6D' : phase.facadeShadow}
                  opacity={isLit ? 0.9 : 0.72}
                  stroke={phase.facadeShadow}
                  strokeWidth="1"
                />
              );
            })}

            {isDecember && (
              <g className="window-snow" fill="#FFFFFF" opacity="0.82">
                {[
                  [2.18, 2.36, 2.2],
                  [2.54, 1.96, 1.8],
                  [2.9, 2.44, 2.2],
                  [3.28, 1.98, 1.8],
                  [3.68, 2.26, 2.1],
                  [2.38, 1.48, 2.0],
                  [3.44, 1.52, 2.1],
                  [3.02, 1.66, 1.7],
                ].map(([fx, fy, r], idx) => {
                  const pt = p(fx, fy, 0);
                  return <circle key={idx} cx={pt.x} cy={pt.y} r={r} />;
                })}
              </g>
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
          <g transform={`translate(${p(2.74, 1.0, 0.06).x}, ${p(2.74, 1.0, 0.06).y})`}>
            <path d="M -2 -14 Q -8 -24 -12 -28 M 1 -14 Q 6 -26 10 -30 M 0 -14 L 1 -32" fill="none" stroke="#5D7458" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M -5 -12 C -9 -6, -8 2, 0 3 C 8 2, 9 -6, 5 -12 Z" fill="#A95C42" stroke={INK} strokeWidth="1.3" />
          </g>
          {[
            [3.42, 15],
            [3.56, 11],
            [3.7, 18],
          ].map(([cx, h], i) => {
            const pt = p(cx, 0.96, 0.07);
            return (
              <g key={i} transform={`translate(${pt.x}, ${pt.y})`}>
                <rect x="-3.5" y={-h} width="7" height={h} rx="2" fill="#F4EAD5" stroke={INK} strokeWidth="1.1" />
                <ellipse cx="0" cy={-h - 4} rx="2.6" ry="4.5" fill="#F7C25D" className="candle-flame" />
                <ellipse cx="0" cy={-h - 3} rx="1.2" ry="2.2" fill="#FFF7D6" />
              </g>
            );
          })}
        </g>

        {/* ============ 5. LEFT CHIMNEY BREAST: PHOTO WALL & 3 BOOK SHELVES ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'photos' ? 'is-hovered' : ''}`}
          onClick={() => onSelect('photos')}
          onMouseEnter={() => onHover('photos')}
          onMouseLeave={() => onHover(null)}
          role="button"
          tabIndex={0}
          aria-label="Photo Wall — My Memories"
        >
          <polygon
            points={ptsStr([p(CW + 0.01, 1.06, 0.88), p(CW + 0.01, 1.06, 2.94), p(CW + 0.01, 2.7, 2.94), p(CW + 0.01, 2.7, 0.88)])}
            fill="transparent"
          />
          {frames.map((f, idx) => {
            const outer = [p(CW + 0.01, f.y0, f.z0), p(CW + 0.01, f.y0, f.z1), p(CW + 0.01, f.y1, f.z1), p(CW + 0.01, f.y1, f.z0)];
            const pad = 0.045;
            const inner = [
              p(CW + 0.02, f.y0 + pad, f.z0 + pad),
              p(CW + 0.02, f.y0 + pad, f.z1 - pad),
              p(CW + 0.02, f.y1 - pad, f.z1 - pad),
              p(CW + 0.02, f.y1 - pad, f.z0 + pad),
            ];
            const mid = p(CW + 0.02, (f.y0 + f.y1) / 2, (f.z0 + f.z1) / 2);
            return (
              <g key={idx}>
                <polygon points={ptsStr(outer)} fill="rgba(42,30,22,0.16)" transform="translate(3, 4)" />
                <polygon points={ptsStr(outer)} fill={f.frame} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
                <polygon points={ptsStr(inner)} fill={f.bg} />
                <circle cx={mid.x} cy={mid.y - 4} r="6" fill={f.accent} opacity="0.82" />
              </g>
            );
          })}
        </g>

        {[0.94, 1.38, 1.82].map((sy, shelfIdx) => {
          const shelf = isoBoxFaces(p, CW, sy, 3.12, CW + 0.28, sy + 0.045, 3.86);
          const bookColors = ['#9A4F3B', '#3E5546', '#C69043', '#425874', '#B76D52', '#6B5546'];
          return (
            <g key={shelfIdx}>
              <polygon points={shelf.frontLeft} fill="#966A43" stroke={INK} strokeWidth="1.3" />
              <polygon points={shelf.frontRight} fill="#AD7D52" stroke={INK} strokeWidth="1.3" />
              <polygon points={shelf.top} fill="#CFA173" stroke={INK} strokeWidth="1.4" />
              {[0, 1, 2, 3, 4, 5].map((b) => {
                const bz = 3.18 + b * 0.105;
                const bh = 0.19 + ((b + shelfIdx) % 3) * 0.04;
                const bk = isoBoxFaces(p, CW + 0.03, sy + 0.045, bz, CW + 0.24, sy + 0.045 + bh, bz + 0.08);
                const col = bookColors[(b + shelfIdx * 2) % bookColors.length];
                return (
                  <g key={b}>
                    <polygon points={bk.frontRight} fill={col} stroke={INK} strokeWidth="1.05" />
                    <polygon points={bk.top} fill="#F2E7D3" stroke={INK} strokeWidth="0.9" />
                  </g>
                );
              })}
            </g>
          );
        })}
        <g transform={`translate(${sconcePos.x}, ${sconcePos.y})`}>
          <line x1="-14" y1="-4" x2="0" y2="0" stroke="#B68B46" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M -8 6 Q 0 -10 10 6 Z" fill="#F8E7C2" stroke={INK} strokeWidth="1.4" />
        </g>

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

        {/* ============ 7. SPACIOUS OAK DESK + OPEN DIARY ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'diary' ? 'is-hovered' : ''}`}
          onClick={() => onSelect('diary')}
          onMouseEnter={() => onHover('diary')}
          onMouseLeave={() => onHover(null)}
          role="button"
          tabIndex={0}
          aria-label="Open Diary — My Thoughts in Persian, German, and English"
        >
          <polygon
            points={ptsStr([p(0.98, 0.01, 0.08), p(2.4, 0.01, 0.08), p(2.4, 0.01, 0.78), p(0.98, 0.01, 0.78)])}
            fill="rgba(42,28,18,0.18)"
          />
          {[
            [1.06, 0.12],
            [2.32, 0.12],
            [1.06, 0.68],
            [2.32, 0.68],
          ].map(([lx, lz], i) => {
            const top = p(lx, 0.72, lz);
            const bot = p(lx, 0.01, lz);
            return <line key={i} x1={top.x} y1={top.y} x2={bot.x} y2={bot.y} stroke="#785031" strokeWidth="5.5" strokeLinecap="round" />;
          })}
          <polygon points={deskTop.frontLeft} fill="#9C6E44" stroke={INK} strokeWidth="1.6" />
          <polygon points={deskTop.frontRight} fill="#B38356" stroke={INK} strokeWidth="1.6" />
          <polygon points={deskTop.top} fill="#CFA273" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />

          <g transform={`translate(${p(1.56, 0.8, 0.24).x}, ${p(1.56, 0.8, 0.24).y})`}>
            <rect x="-3" y="-12" width="6" height="14" rx="2" fill="#4A4540" />
            <polygon points="-30,-42 26,-16 26,10 -30,-16" fill="#2A2826" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
            <polygon points="-26,-37 22,-15 22,5 -26,-17" fill="#475563" opacity="0.88" />
          </g>
          <g transform={`translate(${p(1.94, 0.8, 0.3).x}, ${p(1.94, 0.8, 0.3).y})`}>
            <path d="M -5 -7 L -4 3 C -2 5, 4 5, 5 3 L 6 -7 Z" fill="#EFE4D2" stroke={INK} strokeWidth="1.3" />
            <path d="M 6 -5 C 10 -5, 10 0, 5 1" fill="none" stroke={INK} strokeWidth="1.3" />
            <path className="tea-steam" d="M -1 -11 Q 3 -17 -1 -23 M 3 -10 Q 7 -15 3 -20" fill="none" stroke="#FFF9EE" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          </g>

          {/* Open Blue Linen Diary */}
          <g transform={`translate(${p(2.08, 0.78, 0.52).x}, ${p(2.08, 0.78, 0.52).y})`}>
            <polygon points="-25,-2 2,-15 28,-1 0,13" fill="#32465D" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <polygon points="-21,-3 1,-13 23,-1 1,10" fill="#FAF3E4" stroke={INK} strokeWidth="1.2" />
            <line x1="-10" y1="3" x2="12" y2="-6" stroke="#B7A994" strokeWidth="1.1" />
            <path d="M -14 -3 L -3 -7 M -11 0 L 0 -4 M 3 -3 L 14 -7 M 6 0 L 16 -4" stroke="#6E6154" strokeWidth="0.9" opacity="0.75" />
            <path d="M 1 10 L 4 20 L 7 16 L 9 20 L 7 9" fill="#B5573E" stroke={INK} strokeWidth="0.8" />
          </g>

          {/* Desk Task Lamp */}
          <g transform={`translate(${p(2.22, 0.78, 0.18).x}, ${p(2.22, 0.78, 0.18).y})`}>
            <ellipse cx="0" cy="0" rx="9" ry="4.5" fill="#B68A4A" stroke={INK} strokeWidth="1.3" />
            <path d="M 0 -2 L -2 -30 L -11 -37" fill="none" stroke="#B68A4A" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M -21 -29 C -19 -43, -4 -43, -2 -29 Z" fill="#FAF0D7" stroke={INK} strokeWidth="1.5" />
          </g>
        </g>

        {/* Cute Desk Chair with wide breathing room */}
        <g transform={`translate(${p(1.66, 0.36, 1.24).x}, ${p(1.66, 0.36, 1.24).y})`}>
          <ellipse cx="0" cy="30" rx="22" ry="10" fill="rgba(42,28,18,0.2)" />
          <line x1="-13" y1="10" x2="-16" y2="30" stroke="#7A5233" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="12" y1="10" x2="15" y2="30" stroke="#7A5233" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="0" y1="15" x2="-2" y2="35" stroke="#7A5233" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="0" cy="8" rx="22" ry="11.5" fill="#3B5343" stroke={INK} strokeWidth="1.7" />
          <ellipse cx="0" cy="5" rx="16" ry="8" fill="#E6DAC5" stroke={INK} strokeWidth="1.2" />
          <path d="M -19 4 C -25 -12, -17 -31, 0 -29 C 12 -28, 17 -14, 11 0" fill="#324739" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M -16 -21 C -9 -27, 2 -26, 7 -17 C 3 -6, -4 -2, -13 -6 Z" fill="#C78F42" stroke={INK} strokeWidth="1.3" />
        </g>

        {/* ============ 8. BRASS & IVORY TELESCOPE (OWN WIDE SUNLIT SPOTLIGHT!) ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'telescope' ? 'is-hovered' : ''}`}
          transform={`translate(${p(3.16, 0.56, 1.16).x}, ${p(3.16, 0.56, 1.16).y})`}
          onClick={() => onSelect('telescope')}
          onMouseEnter={() => onHover('telescope')}
          onMouseLeave={() => onHover(null)}
          role="button"
          tabIndex={0}
          aria-label="Telescope — My Curiosity"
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

        {/* ============ 9. PLUMP DOUBLE BED + BEDSIDE LEDGE (FAR RIGHT CORNER) ============ */}
        <g>
          <polygon
            points={ptsStr([p(3.94, 0.01, 0.16), p(5.6, 0.01, 0.16), p(5.6, 0.01, 2.42), p(3.94, 0.01, 2.42)])}
            fill="rgba(42,28,18,0.22)"
          />
          <polygon points={headboard.frontLeft} fill="#9E7147" stroke={INK} strokeWidth="1.7" />
          <polygon points={headboard.frontRight} fill="#875E38" stroke={INK} strokeWidth="1.7" />
          <polygon points={headboard.top} fill="#C6986A" stroke={INK} strokeWidth="1.7" />

          <polygon points={bedBase.frontLeft} fill="#A6784D" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points={bedBase.frontRight} fill="#8A5F39" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points={bedBase.top} fill="#EEE5D6" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />

          <path
            d={`M ${p(3.96, 0.56, 0.8).x} ${p(3.96, 0.56, 0.8).y}
                Q ${p(4.78, 0.69, 0.7).x} ${p(4.78, 0.69, 0.7).y}, ${p(5.58, 0.56, 0.82).x} ${p(5.58, 0.56, 0.82).y}
                L ${p(5.59, 0.44, 2.38).x} ${p(5.59, 0.44, 2.38).y}
                Q ${p(4.78, 0.46, 2.44).x} ${p(4.78, 0.46, 2.44).y}, ${p(3.97, 0.45, 2.38).x} ${p(3.97, 0.45, 2.38).y} Z`}
            fill="#E5D9C4"
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d={`M ${p(3.97, 0.57, 0.81).x} ${p(3.97, 0.57, 0.81).y}
                Q ${p(4.78, 0.72, 0.76).x} ${p(4.78, 0.72, 0.76).y}, ${p(5.57, 0.57, 0.82).x} ${p(5.57, 0.57, 0.82).y}
                L ${p(5.55, 0.59, 1.12).x} ${p(5.55, 0.59, 1.12).y}
                Q ${p(4.78, 0.7, 1.08).x} ${p(4.78, 0.7, 1.08).y}, ${p(3.98, 0.58, 1.11).x} ${p(3.98, 0.58, 1.11).y} Z`}
            fill="#F4ECE0"
            stroke={INK}
            strokeWidth="1.5"
          />

          <path
            d={`M ${p(3.95, 0.55, 1.6).x} ${p(3.95, 0.55, 1.6).y}
                Q ${p(4.78, 0.66, 1.58).x} ${p(4.78, 0.66, 1.58).y}, ${p(5.59, 0.55, 1.62).x} ${p(5.59, 0.55, 1.62).y}
                L ${p(5.59, 0.44, 2.26).x} ${p(5.59, 0.44, 2.26).y}
                Q ${p(4.78, 0.48, 2.34).x} ${p(4.78, 0.48, 2.34).y}, ${p(3.95, 0.45, 2.26).x} ${p(3.95, 0.45, 2.26).y} Z`}
            fill="#9C533E"
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d={`M ${p(4.1, 0.55, 1.86).x} ${p(4.1, 0.55, 1.86).y} Q ${p(4.78, 0.63, 1.85).x} ${p(4.78, 0.63, 1.85).y}, ${p(5.46, 0.54, 1.86).x} ${p(5.46, 0.54, 1.86).y}`}
            fill="none"
            stroke="#7B3C2B"
            strokeWidth="1.4"
            strokeDasharray="5 4"
            opacity="0.7"
          />

          <ellipse cx={p(4.38, 0.68, 0.4).x} cy={p(4.38, 0.68, 0.4).y} rx="34" ry="18" transform={`rotate(22 ${p(4.38, 0.68, 0.4).x} ${p(4.38, 0.68, 0.4).y})`} fill="#F6EFE3" stroke={INK} strokeWidth="1.7" />
          <ellipse cx={p(5.08, 0.68, 0.46).x} cy={p(5.08, 0.68, 0.46).y} rx="34" ry="18" transform={`rotate(22 ${p(5.08, 0.68, 0.46).x} ${p(5.08, 0.68, 0.46).y})`} fill="#F6EFE3" stroke={INK} strokeWidth="1.7" />
          <ellipse cx={p(4.86, 0.72, 0.68).x} cy={p(4.86, 0.72, 0.68).y} rx="23" ry="13" transform={`rotate(20 ${p(4.86, 0.72, 0.68).x} ${p(4.86, 0.72, 0.68).y})`} fill="#C58B3F" stroke={INK} strokeWidth="1.6" />

          <polygon points={bedsideLedge.frontLeft} fill="#966A43" stroke={INK} strokeWidth="1.4" />
          <polygon points={bedsideLedge.top} fill="#C99B6B" stroke={INK} strokeWidth="1.5" />
          <g transform={`translate(${p(5.44, 1.07, 0.56).x}, ${p(5.44, 1.07, 0.56).y})`}>
            <ellipse cx="0" cy="0" rx="8.5" ry="4.2" fill="#A95C42" stroke={INK} strokeWidth="1.3" />
            <line x1="0" y1="-2" x2="0" y2="-16" stroke="#B68B46" strokeWidth="2.4" />
            <path d="M -12 -14 L -8 -28 L 8 -28 L 12 -14 Z" fill="#FAF0D8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          </g>
        </g>

        {/* ============ 10. LUSH POTTED PLANT & WARDROBE FLOOR OUTLINE ============ */}
        <g transform={`translate(${p(4.56, 0.15, 2.9).x}, ${p(4.56, 0.15, 2.9).y})`}>
          <ellipse cx="0" cy="15" rx="23" ry="10.5" fill="rgba(42,28,18,0.2)" />
          <path d="M -16 -10 L -12 14 C -5 18, 5 18, 12 14 L 16 -10 Z" fill="#AD5F44" stroke={INK} strokeWidth="1.7" />
          <ellipse cx="0" cy="-10" rx="17" ry="7" fill="#C47457" stroke={INK} strokeWidth="1.6" />
          <ellipse cx="0" cy="-10" rx="12.5" ry="4.8" fill="#5B4435" />
          <g className="plant-sway">
            <path d="M 0 -10 Q -4 -38 -23 -46" fill="none" stroke="#4D6E48" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M 0 -10 Q 5 -42 25 -48" fill="none" stroke="#4D6E48" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M 0 -10 Q 0 -50 -4 -68" fill="none" stroke="#4D6E48" strokeWidth="2.8" strokeLinecap="round" />
            <ellipse cx="-25" cy="-46" rx="15" ry="8.5" transform="rotate(-24 -25 -46)" fill="#5E8254" stroke={INK} strokeWidth="1.4" />
            <ellipse cx="25" cy="-48" rx="16" ry="9" transform="rotate(20 25 -48)" fill="#6C9260" stroke={INK} strokeWidth="1.4" />
            <ellipse cx="-5" cy="-70" rx="12.5" ry="17" transform="rotate(-8 -5 -70)" fill="#54794B" stroke={INK} strokeWidth="1.4" />
            <ellipse cx="13" cy="-60" rx="13.5" ry="8.5" transform="rotate(-18 13 -60)" fill="#789F6B" stroke={INK} strokeWidth="1.4" />
            <ellipse cx="-14" cy="-30" rx="12.5" ry="7.2" transform="rotate(14 -14 -30)" fill="#4D7044" stroke={INK} strokeWidth="1.4" />
          </g>
        </g>

        <polygon
          points={ptsStr([p(5.0, 0.012, 2.95), p(5.62, 0.012, 2.95), p(5.62, 0.012, 5.65), p(5.0, 0.012, 5.65)])}
          fill="#E5D9C4"
          fillOpacity="0.3"
          stroke="#7A654F"
          strokeWidth="1.2"
          strokeDasharray="5 4"
        />

        {/* ============ 11. PLUMP VELVET ARMCHAIR & KNITTED RUST POUF ============ */}
        <g transform={`translate(${p(3.56, 0.16, 3.74).x}, ${p(3.56, 0.16, 3.74).y})`}>
          <ellipse cx="0" cy="14" rx="29" ry="13.5" fill="rgba(42,28,18,0.22)" />
          <path d="M -27 -2 C -27 17, 27 17, 27 -2 C 27 -17, -27 -17, -27 -2 Z" fill="#9E513C" stroke={INK} strokeWidth="1.8" />
          <ellipse cx="0" cy="-4" rx="26" ry="12.5" fill="#B2614A" stroke={INK} strokeWidth="1.5" />
          <path d="M -17 -3 Q 0 3 17 -3 M -19 5 Q 0 11 19 5" fill="none" stroke="#7A3A29" strokeWidth="1.3" strokeDasharray="4 4" />
        </g>

        <g transform={`translate(${p(2.15, 0.36, 4.22).x}, ${p(2.15, 0.36, 4.22).y})`}>
          <ellipse cx="0" cy="37" rx="46" ry="21" fill="rgba(42,28,18,0.22)" />
          <line x1="-27" y1="16" x2="-31" y2="35" stroke="#5B3D29" strokeWidth="4" strokeLinecap="round" />
          <line x1="25" y1="16" x2="29" y2="35" stroke="#5B3D29" strokeWidth="4" strokeLinecap="round" />
          <line x1="-4" y1="24" x2="-4" y2="43" stroke="#5B3D29" strokeWidth="4" strokeLinecap="round" />
          <path
            d="M -38 4 C -42 -19, -23 -38, 8 -36 C 34 -34, 44 -12, 36 12 C 25 29, -25 29, -38 4 Z"
            fill="#344B3C"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="-2" cy="8" rx="27" ry="13.5" fill="#E6DAC5" stroke={INK} strokeWidth="1.5" />
          <path d="M -40 2 C -44 -10, -29 -14, -19 -4 C -14 4, -25 18, -36 12 Z" fill="#3E5847" stroke={INK} strokeWidth="1.7" />
          <path d="M 17 14 C 25 2, 40 -2, 40 10 C 40 21, 23 27, 17 14 Z" fill="#2D4234" stroke={INK} strokeWidth="1.7" />
          <path d="M 6 -29 C 25 -27, 38 -14, 36 2 C 27 6, 19 0, 14 -12 Z" fill="#C98F42" stroke={INK} strokeWidth="1.5" />
        </g>

        {/* ============ 12. FOREGROUND GLIMPSE OF TURNTABLE ============ */}
        <g
          className="interactive-hotspot"
          transform={`translate(${p(2.28, 0.3, 5.76).x}, ${p(2.28, 0.3, 5.76).y})`}
          onClick={() => onFlipToCinema('turntable')}
          onMouseEnter={() => onHover('turntable')}
          onMouseLeave={() => onHover(null)}
          role="button"
          tabIndex={0}
          aria-label="Flip room to Turntable and TV"
        >
          <polygon points="-46,4 8,-23 56,0 2,27" fill="#6F4C36" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="-46,4 2,27 2,43 -46,20" fill="#5A3C29" stroke={INK} strokeWidth="1.6" />
          <polygon points="2,27 56,0 56,16 2,43" fill="#8C6446" stroke={INK} strokeWidth="1.6" />
          <g transform="translate(2, 1)">
            <ellipse cx="0" cy="0" rx="23" ry="11.5" fill="#23201E" stroke={INK} strokeWidth="1.4" />
            <ellipse cx="0" cy="0" rx="7.5" ry="3.8" fill="#C87551" />
            <circle cx="0" cy="0" r="1.6" fill="#F3E8D4" />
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
          onClick={() => onSelect('lili')}
        />

        {/* ============ 14. OVERHEAD GLOWING RICE-PAPER LANTERN ============ */}
        <g transform={`translate(${lanternPos.x}, ${lanternPos.y})`}>
          <g className="lantern-sway">
            <line x1="0" y1="-115" x2="0" y2="-25" stroke="#4D423A" strokeWidth="1.5" />
            <ellipse cx="0" cy="0" rx="32" ry="28" fill="#FBF2DE" stroke={INK} strokeWidth="1.7" />
            <path d="M -29 -8 Q 0 -2 29 -8 M -31 2 Q 0 8 31 2 M -27 13 Q 0 19 27 13" fill="none" stroke="#D5C2A3" strokeWidth="1.1" />
            <ellipse cx="0" cy="-26" rx="8.5" ry="3.2" fill="#B58C52" stroke={INK} strokeWidth="1.1" />
          </g>
        </g>

        {/* ============ 15. ATMOSPHERIC LIGHTING ============ */}
        <polygon
          points={ptsStr([winTL, winTR, p(3.85, 0.02, 3.35), p(1.38, 0.02, 2.55)])}
          fill="url(#sunShaftGrad)"
          opacity={timePhase === 'morning' ? 0.72 : timePhase === 'afternoon' ? 0.5 : 0.34}
          style={{ pointerEvents: 'none', transition: 'opacity 1s ease' }}
        />

        {(timePhase === 'morning' || timePhase === 'afternoon') && (
          <g className="dust-motes" fill="#FFF7DF" opacity="0.72" style={{ pointerEvents: 'none' }}>
            <circle cx="712" cy="304" r="2.2" />
            <circle cx="668" cy="354" r="1.7" />
            <circle cx="752" cy="392" r="2.3" />
            <circle cx="634" cy="420" r="1.6" />
            <circle cx="716" cy="458" r="2.0" />
            <circle cx="608" cy="472" r="1.8" />
          </g>
        )}

        <polygon
          points={ptsStr([
            p(CW, H, 0),
            p(W, H, 0),
            p(W, 0, DUCT_Z),
            p(DUCT_X, 0, DUCT_Z),
            p(DUCT_X, 0, D),
            p(0, 0, D),
            p(0, H, D),
            p(0, H, CHZ),
            p(CW, H, CZ),
          ])}
          fill={phase.roomWash}
          opacity={phase.roomWashOpacity}
          style={{ pointerEvents: 'none', mixBlendMode: 'multiply', transition: 'opacity 1.1s ease, fill 1.1s ease' }}
        />

        <g style={{ pointerEvents: 'none', mixBlendMode: 'screen', transition: 'opacity 1s ease' }} opacity={phase.lampGlow}>
          <circle cx={lanternPos.x} cy={lanternPos.y} r="160" fill="url(#lanternGlow)" />
          <circle cx={deskLampPos.x} cy={deskLampPos.y} r="96" fill="url(#warmLampHalo)" />
          <circle cx={bedLampPos.x} cy={bedLampPos.y} r="96" fill="url(#warmLampHalo)" />
          <circle cx={sconcePos.x} cy={sconcePos.y + 8} r="84" fill="url(#warmLampHalo)" />
          <circle cx={candleCenter.x} cy={candleCenter.y} r="48" fill="url(#warmLampHalo)" />
        </g>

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
