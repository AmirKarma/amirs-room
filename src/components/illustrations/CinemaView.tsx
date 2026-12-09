import { LoungeSeating } from './LoungeSeating';
import { CozyBed } from './CozyBed';
import { FloorBotanicalPlant, ShelfPothosPlant } from './IndoorPlants';
import { AkariPendantLamp, BookcaseAccentLamp, FloorFabricLamp } from './LightingFixtures';
import { TallBookcase2D, TvFloatingShelf2D } from './BooksAndGallery';
import { CinemaAtmosphere2D, CinemaContactShadows2D } from './RoomAtmosphere2D';
import React from 'react';
import {
  CHAMFER_Z,
  CHIMNEY_W,
  CHIMNEY_Z,
  DUCT_X,
  DUCT_Z,
  isoB,
  isoBoxFaces,
  ptsStr,
  ROOM_D,
  ROOM_H,
  ROOM_W,
} from '../../lib/iso';
import { TIME_PHASES, type TimePhase } from '../../lib/frankfurtTime';
import type { HotspotId, LiliSpot } from './SanctuaryView';
import { type LiliAction, LiliCat } from './LiliCat';
import type { TvChannel } from '../../lib/tvCartoonCanvas';

interface CinemaViewProps {
  timePhase: TimePhase;
  isPlayingMusic: boolean;
  tvChannel: TvChannel;
  liliSpot: LiliSpot;
  liliAction: LiliAction;
  spideySwinging: boolean;
  hovered: HotspotId | null;
  onHover: (id: HotspotId | null) => void;
  onSelect: (id: HotspotId) => void;
  onFlipToSanctuary: (focusTarget?: HotspotId) => void;
}

const INK = '#3A2E26';

export const CinemaView: React.FC<CinemaViewProps> = ({
  timePhase,
  isPlayingMusic,
  tvChannel,
  liliSpot,
  liliAction,
  spideySwinging,
  hovered,
  onHover,
  onSelect,
  onFlipToSanctuary,
}) => {
  const phase = TIME_PHASES[timePhase];
  const p = isoB;
  const W = ROOM_W;
  const D = ROOM_D;
  const H = ROOM_H;
  const CW = CHIMNEY_W;
  const CZ = CHIMNEY_Z;
  const CHZ = CHAMFER_Z;

  // Floor perimeter rotated 180 deg (5.65m x 6.20m)
  const floorPts = [
    p(W, 0, DUCT_Z),
    p(DUCT_X, 0, DUCT_Z),
    p(DUCT_X, 0, D),
    p(0, 0, D),
    p(0, 0, CHZ),
    p(CW, 0, CZ),
    p(CW, 0, 0),
    p(W, 0, 0),
  ];

  const drop = 26;
  const slabLeft = [
    p(W, 0, 0),
    p(CW, 0, 0),
    { x: p(CW, 0, 0).x, y: p(CW, 0, 0).y + drop },
    { x: p(W, 0, 0).x, y: p(W, 0, 0).y + drop },
  ];
  const slabMid = [
    p(CW, 0, 0),
    p(CW, 0, CZ),
    { x: p(CW, 0, CZ).x, y: p(CW, 0, CZ).y + drop },
    { x: p(CW, 0, 0).x, y: p(CW, 0, 0).y + drop },
  ];
  const slabChamfer = [
    p(CW, 0, CZ),
    p(0, 0, CHZ),
    { x: p(0, 0, CHZ).x, y: p(0, 0, CHZ).y + drop },
    { x: p(CW, 0, CZ).x, y: p(CW, 0, CZ).y + drop },
  ];
  const slabDoorEdge = [
    p(0, 0, CHZ),
    p(0, 0, D),
    { x: p(0, 0, D).x, y: p(0, 0, D).y + drop },
    { x: p(0, 0, CHZ).x, y: p(0, 0, CHZ).y + drop },
  ];

  // Back walls facing viewer (foreground doorway wall at x = 0 is cleanly cut away so bookcase sits solidly on oak floor!)
  const rightWall = [p(W, 0, DUCT_Z), p(W, 0, 0), p(W, H, 0), p(W, H, DUCT_Z)];
  const ductFront = [p(W, 0, DUCT_Z), p(DUCT_X, 0, DUCT_Z), p(DUCT_X, H, DUCT_Z), p(W, H, DUCT_Z)];
  const ductSide = [p(DUCT_X, 0, DUCT_Z), p(DUCT_X, 0, D), p(DUCT_X, H, D), p(DUCT_X, H, DUCT_Z)];
  const nearWall = [p(DUCT_X, 0, D), p(0, 0, D), p(0, H, D), p(DUCT_X, H, D)];

  // Wide, well-spaced Cinema & Turntable furniture
  const wardrobe = isoBoxFaces(p, 5.0, 0.02, 2.95, 5.64, 3.06, 5.65, true);
  const consoleBox = isoBoxFaces(p, 1.9, 0.14, 5.68, 4.35, 0.62, 6.14, true);

  // Focal positions
  const lanternPos = p(2.96, 2.64, 3.05);
  const floorLampPos = p(4.46, 1.58, 5.18);
  const bookcaseLampPos = p(1.22, 2.2, 5.96);
  const tvCenter = p(3.26, 1.16, 6.0);
  const tvTL = p(3.97, 1.56, 5.99);
  const tvTR = p(2.57, 1.56, 5.99);
  const tvBL = p(3.97, 0.76, 5.99);
  const tvScreenMatrix = `matrix(${((tvTR.x - tvTL.x) / 160).toFixed(4)} ${((tvTR.y - tvTL.y) / 160).toFixed(4)} ${((tvBL.x - tvTL.x) / 90).toFixed(4)} ${((tvBL.y - tvTL.y) / 90).toFixed(4)} ${tvTL.x} ${tvTL.y})`;
  const turntableCenter = p(2.26, 0.68, 5.86);
  const spideyPos = p(2.64, 2.2, 6.02);

  const liliAnchor = liliSpot === 'armchair' ? p(2.15, 0.62, 4.22) : p(3.56, 0.38, 3.74);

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

  const labelMap: Record<HotspotId, { title: string; sub: string; anchor: { x: number; y: number } }> = {
    turntable: { title: 'My Soundtrack', sub: 'Turntable · Spin a record', anchor: { x: turntableCenter.x, y: turntableCenter.y - 34 } },
    tv: { title: 'My Cinema', sub: 'Live TV · Letterboxd & Bingers', anchor: { x: tvCenter.x, y: tvCenter.y - 56 } },
    spiderman: { title: '???', sub: 'Wait… who is on the shelf?', anchor: { x: spideyPos.x, y: spideyPos.y - 26 } },
    door: { title: 'Room Door', sub: 'Guestbook & About Amir', anchor: p(0.24, 0.42, 5.58) },
    lili: { title: 'Lili', sub: 'Roommate · Pet, feed or play', anchor: { x: liliAnchor.x, y: liliAnchor.y - 46 } },
    window: { title: 'Frankfurt Window', sub: 'Flip room to Window & Bed →', anchor: p(3.0, 0.65, 0.7) },
    diary: { title: 'My Thoughts', sub: 'Flip room to Desk & Diary →', anchor: p(1.8, 0.7, 0.6) },
    photos: { title: 'My Memories', sub: 'Flip room to Photo Wall →', anchor: p(1.0, 1.0, 1.9) },
    telescope: { title: 'My Curiosity', sub: 'Flip room to Telescope →', anchor: p(3.1, 0.9, 1.2) },
  };

  return (
    <svg
      viewBox="74 72 1160 782"
      className="room-svg"
      role="img"
      aria-label="Amir's wide Frankfurt Altbau room — Cinema and Turntable view"
    >
      <defs>
        <linearGradient id="wallNearGradB" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#ECE3D4" />
          <stop offset="100%" stopColor="#D7CBB6" />
        </linearGradient>
        <linearGradient id="wallRightGradB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E1D6C3" />
          <stop offset="100%" stopColor="#CBBCA4" />
        </linearGradient>
        <linearGradient id="oakFloorGradB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B8865C" />
          <stop offset="52%" stopColor="#9E6E47" />
          <stop offset="100%" stopColor="#855837" />
        </linearGradient>
        <radialGradient id="dioramaShadowB">
          <stop offset="0%" stopColor="#2A1E16" stopOpacity="0.24" />
          <stop offset="70%" stopColor="#2A1E16" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#2A1E16" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tvDuskSky2D" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1D2742" />
          <stop offset="62%" stopColor="#463E5B" />
          <stop offset="100%" stopColor="#B86B4C" />
        </linearGradient>
        <clipPath id="tvScreenClip2D">
          <polygon points={ptsStr([p(3.97, 0.76, 5.99), p(2.57, 0.76, 5.99), p(2.57, 1.56, 5.99), p(3.97, 1.56, 5.99)])} />
        </clipPath>
      </defs>

      <ellipse cx="654" cy="774" rx="560" ry="110" fill="url(#dioramaShadowB)" />

      <g>
        {/* ============ 1. CUTAWAY SLAB & HONEY-OAK FLOOR ============ */}
        <polygon points={ptsStr(slabLeft)} fill="#7A563B" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points={ptsStr(slabMid)} fill="#8D6546" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points={ptsStr(slabChamfer)} fill="#7B563A" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points={ptsStr(slabDoorEdge)} fill="#6F4C32" stroke={INK} strokeWidth="2" strokeLinejoin="round" />

        <polygon points={ptsStr(floorPts)} fill="url(#oakFloorGradB)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />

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
        <CinemaContactShadows2D />

        {/* ============ 2. ALTBAU WALLS ============ */}
        <polygon points={ptsStr(rightWall)} fill="url(#wallRightGradB)" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
        <polygon points={ptsStr(ductFront)} fill="#DDD2BF" stroke={INK} strokeWidth="1.8" />
        <polygon points={ptsStr(ductSide)} fill="#CFC2AD" stroke={INK} strokeWidth="1.8" />
        <polygon points={ptsStr(nearWall)} fill="url(#wallNearGradB)" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />

        <polygon
          points={ptsStr([p(DUCT_X, H - 0.14, D), p(0, H - 0.14, D), p(0, H, D), p(DUCT_X, H, D)])}
          fill="#F5F0E6"
          stroke={INK}
          strokeWidth="1.2"
        />
        <polygon
          points={ptsStr([p(W, H - 0.14, DUCT_Z), p(W, H - 0.14, 0), p(W, H, 0), p(W, H, DUCT_Z)])}
          fill="#EFE8DC"
          stroke={INK}
          strokeWidth="1.2"
        />
        <polygon
          points={ptsStr([p(DUCT_X, 0, D), p(0, 0, D), p(0, 0.15, D), p(DUCT_X, 0.15, D)])}
          fill="#F1EAE0"
          stroke={INK}
          strokeWidth="1.1"
        />

        {/* ============ 3. TOWERING BUILT-IN ALTBAU WARDROBE ============ */}
        <g>
          <polygon points={wardrobe.frontLeft} fill="#DFD5C5" stroke={INK} strokeWidth="1.8" />
          <polygon points={wardrobe.frontRight} fill="#E7DEC9" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points={wardrobe.top} fill="#F2ECE0" stroke={INK} strokeWidth="1.7" />
          <line x1={p(5.0, 2.4, 5.65).x} y1={p(5.0, 2.4, 5.65).y} x2={p(5.0, 2.4, 2.95).x} y2={p(5.0, 2.4, 2.95).y} stroke={INK} strokeWidth="1.4" />
          <line x1={p(5.0, 0.08, 4.3).x} y1={p(5.0, 0.08, 4.3).y} x2={p(5.0, 3.06, 4.3).x} y2={p(5.0, 3.06, 4.3).y} stroke={INK} strokeWidth="1.4" />
          <polygon
            points={ptsStr([p(5.01, 0.12, 4.3), p(5.01, 0.12, 3.8), p(5.01, 2.34, 3.8), p(5.01, 2.34, 4.3)])}
            fill="#56493E"
          />
          <polygon
            points={ptsStr([p(5.02, 1.08, 4.24), p(5.02, 1.08, 4.05), p(5.02, 1.94, 4.05), p(5.02, 1.94, 4.24)])}
            fill="#3B5343"
          />
          <polygon
            points={ptsStr([p(5.02, 1.12, 4.02), p(5.02, 1.12, 3.86), p(5.02, 1.9, 3.86), p(5.02, 1.9, 4.02)])}
            fill="#C78E43"
          />
          <circle cx={p(4.99, 1.32, 4.4).x} cy={p(4.99, 1.32, 4.4).y} r="3.6" fill="#C4964E" stroke={INK} strokeWidth="1.1" />
          <circle cx={p(4.99, 2.66, 4.4).x} cy={p(4.99, 2.66, 4.4).y} r="3.2" fill="#C4964E" stroke={INK} strokeWidth="1.1" />
        </g>

        {/* ============ 4. CUTAWAY DOORWAY THRESHOLD & WOVEN ENTRY MAT ============ */}
        <g
          className={`interactive-hotspot ${hovered === 'door' ? 'is-hovered' : ''}`}
          {...hotspotA11y('door', 'Room Door — Guestbook and About Amir', () => onSelect('door'))}
        >
          {/* Brass & cream Altbau doorway threshold sill along cutaway floor edge (x = 0) */}
          <polygon
            points={ptsStr([p(0, 0.012, 6.08), p(0, 0.012, 5.16), p(0.08, 0.012, 5.16), p(0.08, 0.012, 6.08)])}
            fill="#EDE4D2"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line
            x1={p(0.04, 0.016, 6.04).x}
            y1={p(0.04, 0.016, 6.04).y}
            x2={p(0.04, 0.016, 5.2).x}
            y2={p(0.04, 0.016, 5.2).y}
            stroke="#C89B4F"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Cozy woven coir welcome doormat sitting cleanly on the honey-oak floorboards */}
          <polygon
            points={ptsStr([p(0.11, 0.015, 5.96), p(0.11, 0.015, 5.24), p(0.45, 0.015, 5.24), p(0.45, 0.015, 5.96)])}
            fill="#BD9766"
            stroke={INK}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <polygon
            points={ptsStr([p(0.15, 0.018, 5.91), p(0.15, 0.018, 5.29), p(0.41, 0.018, 5.29), p(0.41, 0.018, 5.91)])}
            fill="none"
            stroke="#7A5735"
            strokeWidth="1.1"
            strokeDasharray="4 3"
          />
        </g>

        {/* ============ 5. TALL SOLID-OAK BOOKCASE ============ */}
        <g>
          <TallBookcase2D />
          <BookcaseAccentLamp
            x={p(1.22, 2.12, 5.96).x}
            y={p(1.22, 2.12, 5.96).y}
            lampGlow={phase.lampGlow}
          />
        </g>

        {/* ============ 6. WIDE FLOATING OAK SHELF ABOVE TV + CURATED BOOKS + SPIDER-MAN ============ */}
        <g>
          <TvFloatingShelf2D />
          <ShelfPothosPlant x={p(2.24, 2.14, 6.02).x} y={p(2.24, 2.14, 6.02).y} />

          {!spideySwinging && (
            <g
              className={`interactive-hotspot spidey-perch ${hovered === 'spiderman' ? 'is-hovered' : ''}`}
              transform={`translate(${spideyPos.x}, ${spideyPos.y})`}
              {...hotspotA11y('spiderman', 'Hidden Spider-Man figurine — click for a surprise', () => onSelect('spiderman'))}
            >
              <ellipse cx="0" cy="10" rx="10.5" ry="4.2" fill="rgba(40,25,18,0.22)" />
              <path d="M -7.5 8 Q -11.5 0 -4 -1 L 4 -1 Q 11.5 0 7.5 8 Z" fill="#2A446B" stroke={INK} strokeWidth="1.3" />
              <path d="M -6.5 0 L -5.5 -10.5 L 5.5 -10.5 L 6.5 0 Z" fill="#C43430" stroke={INK} strokeWidth="1.3" />
              <circle cx="0" cy="-16.5" r="8" fill="#C93632" stroke={INK} strokeWidth="1.4" />
              <path d="M -5.4 -18 Q -2.6 -19.6 -1.2 -16 Q -4.4 -15 -5.4 -18 Z" fill="#FFFDF8" stroke="#1E1A18" strokeWidth="0.9" />
              <path d="M 5.4 -18 Q 2.6 -19.6 1.2 -16 Q 4.4 -15 5.4 -18 Z" fill="#FFFDF8" stroke="#1E1A18" strokeWidth="0.9" />
            </g>
          )}
        </g>

        {/* ============ 7. WIDE WALNUT TV CONSOLE + TV + SPINNING TURNTABLE ============ */}
        <g>
          <polygon points={ptsStr([p(4.4, 0.01, 5.64), p(1.85, 0.01, 5.64), p(1.85, 0.01, 6.16), p(4.4, 0.01, 6.16)])} fill="rgba(42,28,18,0.22)" />
          {[
            [4.24, 5.72],
            [2.0, 5.72],
          ].map(([lx, lz], i) => {
            const top = p(lx, 0.16, lz);
            const bot = p(lx, 0.01, lz);
            return <line key={i} x1={top.x} y1={top.y} x2={bot.x} y2={bot.y} stroke="#4C3220" strokeWidth="5.5" strokeLinecap="round" />;
          })}
          <polygon points={consoleBox.frontLeft} fill="#9F7248" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points={consoleBox.frontRight} fill="#845B37" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points={consoleBox.top} fill="#6F4A33" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <line x1={p(3.12, 0.18, 5.67).x} y1={p(3.12, 0.18, 5.67).y} x2={p(3.12, 0.58, 5.67).x} y2={p(3.12, 0.58, 5.67).y} stroke={INK} strokeWidth="1.4" />
          <circle cx={p(3.74, 0.38, 5.67).x} cy={p(3.74, 0.38, 5.67).y} r="3.6" fill="#C99B4E" stroke={INK} strokeWidth="1.1" />
          <circle cx={p(2.5, 0.38, 5.67).x} cy={p(2.5, 0.38, 5.67).y} r="3.6" fill="#C99B4E" stroke={INK} strokeWidth="1.1" />

          {/* TV with LIVE Animated Cartoon inside the isometric screen! */}
          <g
            className={`interactive-hotspot ${hovered === 'tv' ? 'is-hovered' : ''}`}
            {...hotspotA11y('tv', 'TV — Live Cartoon, Letterboxd Movies & Bingers Series', () => onSelect('tv'))}
          >
            <polygon points={ptsStr([p(3.48, 0.63, 5.96), p(3.04, 0.63, 5.96), p(3.1, 0.74, 6.02), p(3.42, 0.74, 6.02)])} fill="#2A2725" stroke={INK} strokeWidth="1.4" />
            <polygon
              points={ptsStr([p(4.02, 0.72, 6.0), p(2.52, 0.72, 6.0), p(2.52, 1.6, 6.0), p(4.02, 1.6, 6.0)])}
              fill="#262321"
              stroke={INK}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <g clipPath="url(#tvScreenClip2D)">
              <g transform={tvScreenMatrix}>
                {tvChannel === 'cat-mouse' ? (
                  <>
                    {/* Vintage striped living-room cartoon backdrop in true 24° isometric TV perspective */}
                    <rect x="0" y="0" width="160" height="63" fill="#EAE0C8" />
                    {[0, 16, 32, 48, 64, 80, 96, 112, 128, 144].map((sx) => (
                      <rect key={sx} x={sx} y="0" width="8" height="63" fill="rgba(195,168,125,0.22)" />
                    ))}
                    <rect x="0" y="59" width="160" height="4" fill="#D5C29E" />
                    <rect x="0" y="63" width="160" height="27" fill="#9E6E44" />
                    <line x1="0" y1="74" x2="160" y2="74" stroke="rgba(68,42,20,0.22)" strokeWidth="1" />
                    {/* Red throw cushion */}
                    <ellipse cx="52" cy="74" rx="13" ry="4.5" fill="#B94B39" stroke="#361E16" strokeWidth="1" />
                    {/* Arched mousehole on right baseboard */}
                    <path d="M 131 63 L 131 53 A 7 7 0 0 1 145 53 L 145 63 Z" fill="#2A1B12" stroke="#6B4A2D" strokeWidth="1.2" />
                    {/* Animated dashing brown mouse with cheese + chasing slate-blue cat */}
                    <g transform="translate(80, 68)">
                      <g className="tv2d-chase-mover">
                        {/* Chasing slate-blue cartoon cat */}
                        <path d="M -42 -4 Q -52 -10 -47 -17" fill="none" stroke="#5B738A" strokeWidth="2.6" strokeLinecap="round" />
                        <ellipse cx="-26" cy="-4" rx="14" ry="7.5" fill="#5B738A" stroke="#221914" strokeWidth="1.3" />
                        <ellipse cx="-24" cy="-2" rx="8" ry="4.2" fill="#E8E4DC" />
                        <circle cx="-13" cy="-11" r="6.8" fill="#5B738A" stroke="#221914" strokeWidth="1.3" />
                        <polygon points="-18,-15 -16,-23 -11,-17" fill="#5B738A" stroke="#221914" strokeWidth="1" />
                        <polygon points="-12,-16 -8,-23 -6,-15" fill="#5B738A" stroke="#221914" strokeWidth="1" />
                        <circle cx="-10.5" cy="-12" r="1.9" fill="#FDF3BE" />
                        <circle cx="-10" cy="-12" r="0.8" fill="#1D1714" />
                        {/* Little brown mouse leaping ahead with golden cheese */}
                        <ellipse cx="18" cy="-1" rx="7" ry="4.2" fill="#B87646" stroke="#221914" strokeWidth="1.2" />
                        <circle cx="22" cy="-6" r="3.6" fill="#B87646" stroke="#221914" strokeWidth="1.1" />
                        <circle cx="19" cy="-9.5" r="2.6" fill="#B87646" stroke="#221914" strokeWidth="1" />
                        <polygon points="24,-3 34,-8 33,1" fill="#F6C74D" stroke="#7A5218" strokeWidth="1" />
                      </g>
                    </g>
                    {/* Crisp retro CH 01 badge */}
                    <rect x="131" y="5" width="24" height="10" rx="2.5" fill="rgba(24,18,14,0.72)" />
                    <text x="143" y="12.2" textAnchor="middle" fill="#F5E9D4" fontSize="6" fontFamily="monospace" fontWeight="700">CH 01</text>
                  </>
                ) : (
                  <>
                    {/* Warm dusk skyline + animated swinging Spider-Man in true 24° isometric TV perspective */}
                    <rect x="0" y="0" width="160" height="90" fill="url(#tvDuskSky2D)" />
                    {/* Crescent moon */}
                    <circle cx="28" cy="20" r="8" fill="#F9E5B8" />
                    <circle cx="31.5" cy="18.5" r="7.2" fill="#2A324E" />
                    {/* Silhouette city skyline + glowing golden apartment windows */}
                    {[
                      [4, 48, 22, 42],
                      [28, 56, 20, 34],
                      [50, 44, 24, 46],
                      [76, 52, 22, 38],
                      [100, 40, 26, 50],
                      [128, 50, 28, 40],
                    ].map(([bx, by, bw, bh], bi) => (
                      <g key={bi}>
                        <rect x={bx} y={by} width={bw} height={bh} fill="#1A2134" />
                        <rect x={bx + 4} y={by + 6} width="4" height="5" fill="#F6CA72" opacity="0.9" />
                        <rect x={bx + 12} y={by + 6} width="4" height="5" fill="#F6CA72" opacity="0.7" />
                        <rect x={bx + 4} y={by + 16} width="4" height="5" fill="#F6CA72" opacity="0.75" />
                        <rect x={bx + 12} y={by + 24} width="4" height="5" fill="#F6CA72" opacity="0.85" />
                      </g>
                    ))}
                    {/* Pendulum web-swinging Spider-Man */}
                    <g transform="translate(88, 0)">
                      <g className="tv2d-spidey-pendulum">
                        <line x1="0" y1="0" x2="0" y2="38" stroke="#F7F1E5" strokeWidth="1.6" />
                        <path d="M -5 44 Q -10 52 -3 55 M 5 44 Q 10 52 3 55" fill="none" stroke="#28456E" strokeWidth="2.8" strokeLinecap="round" />
                        <ellipse cx="0" cy="44" rx="5.5" ry="6.5" fill="#C93632" stroke="#1E1816" strokeWidth="1.2" />
                        <circle cx="0" cy="36" r="5.2" fill="#C93632" stroke="#1E1816" strokeWidth="1.2" />
                        <ellipse cx="-2" cy="35.5" rx="1.6" ry="1.1" fill="#FFFDF8" />
                        <ellipse cx="2" cy="35.5" rx="1.6" ry="1.1" fill="#FFFDF8" />
                      </g>
                    </g>
                    {/* Crisp retro CH 02 badge */}
                    <rect x="131" y="5" width="24" height="10" rx="2.5" fill="rgba(24,18,14,0.72)" />
                    <text x="143" y="12.2" textAnchor="middle" fill="#F5E9D4" fontSize="6" fontFamily="monospace" fontWeight="700">CH 02</text>
                  </>
                )}
              </g>
            </g>
            <circle cx={p(3.92, 0.74, 5.98).x} cy={p(3.92, 0.74, 5.98).y} r="2.4" fill="#D25A43" />
          </g>

          {/* Turntable + Leaning Vinyl Sleeves */}
          <g
            className={`interactive-hotspot ${hovered === 'turntable' ? 'is-hovered' : ''}`}
            {...hotspotA11y('turntable', 'Turntable — My Soundtrack', () => onSelect('turntable'))}
          >
            {[
              [4.2, '#9B4F3B'],
              [4.1, '#3B5242'],
              [4.0, '#3B4F6B'],
            ].map(([vx, col], idx) => (
              <polygon
                key={idx}
                points={ptsStr([
                  p(vx as number, 0.63, 5.78),
                  p((vx as number) - 0.06, 0.63, 5.98),
                  p((vx as number) - 0.06, 0.96, 5.98),
                  p(vx as number, 0.96, 5.78),
                ])}
                fill={col as string}
                stroke={INK}
                strokeWidth="1.2"
              />
            ))}

            <g transform={`translate(${turntableCenter.x}, ${turntableCenter.y})`}>
              <polygon points="-36,-2 4,-21 40,-3 0,17" fill="#2A2623" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
              <polygon points="-36,-2 0,17 0,26 -36,7" fill="#1E1B19" stroke={INK} strokeWidth="1.5" />
              <polygon points="0,17 40,-3 40,6 0,26" fill="#3B3531" stroke={INK} strokeWidth="1.5" />
              {/* True flat isometric vinyl platter rotation */}
              <g transform="translate(1, -2) scale(1, 0.5)">
                <g className={isPlayingMusic ? 'mini-vinyl-spin' : ''}>
                  <circle cx="0" cy="0" r="20" fill="#181615" stroke="#4D4742" strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="13.5" fill="none" stroke="#35312E" strokeWidth="1" />
                  <path d="M 5 -15 A 16 16 0 0 1 15 -5" fill="none" stroke="rgba(255,244,224,0.24)" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="0" cy="0" r="6.5" fill="#C9734E" />
                  <line x1="2.2" y1="0" x2="5.4" y2="0" stroke="#F6E6CA" strokeWidth="1.2" strokeLinecap="round" opacity="0.82" />
                  <circle cx="0" cy="0" r="1.5" fill="#F4EAD6" />
                </g>
              </g>
              <path
                d={isPlayingMusic ? 'M 23 -5 L 8 -2' : 'M 23 -5 L 25 4'}
                stroke="#D4C7B2"
                strokeWidth="2.1"
                strokeLinecap="round"
                style={{ transition: 'all 0.36s var(--ease-cozy)' }}
              />
              <circle cx="-19" cy="3" r="2.3" fill={isPlayingMusic ? '#F0A44D' : '#6F4938'} />
              {isPlayingMusic && (
                <g className="music-notes" fill="#E8AE60">
                  <text x="-10" y="-22" fontSize="14">♪</text>
                  <text x="12" y="-32" fontSize="12">♫</text>
                </g>
              )}
            </g>
          </g>
        </g>

        {/* ============ 8. FLOOR LAMP & SIDE TABLE (WIDE OPEN CLEARANCE!) ============ */}
        <g transform={`translate(${p(3.62, 0.24, 5.04).x}, ${p(3.62, 0.24, 5.04).y})`}>
          <ellipse cx="0" cy="24" rx="18" ry="8" fill="rgba(42,28,18,0.2)" />
          <line x1="0" y1="0" x2="0" y2="24" stroke="#6B4A31" strokeWidth="4.2" />
          <ellipse cx="0" cy="-2" rx="21" ry="10.5" fill="#B6875A" stroke={INK} strokeWidth="1.6" />
          <rect x="-10" y="-7" width="12" height="7" rx="1.5" fill="#F2E7D3" stroke={INK} strokeWidth="1" />
          <circle cx="7" cy="-6" r="4" fill="#EFE4D2" stroke={INK} strokeWidth="1.1" />
        </g>
        <FloorFabricLamp x={p(4.46, 0.02, 5.18).x} y={p(4.46, 0.02, 5.18).y} lampGlow={phase.lampGlow} />

        {/* ============ 9. WIDE RUG, VELVET ARMCHAIR, POUF & POTTED PLANT ============ */}
        <g>
          <polygon
            points={ptsStr([p(4.35, 0.01, 4.95), p(1.45, 0.01, 4.95), p(1.45, 0.01, 2.75), p(4.35, 0.01, 2.75)])}
            fill="#894939"
            stroke={INK}
            strokeWidth="1.8"
          />
          <polygon
            points={ptsStr([p(4.18, 0.015, 4.8), p(1.62, 0.015, 4.8), p(1.62, 0.015, 2.9), p(4.18, 0.015, 2.9)])}
            fill="#9B5542"
            stroke="#DFC498"
            strokeWidth="2.2"
            strokeDasharray="6 4"
          />
          <polygon
            points={ptsStr([p(4.14, 0.02, 4.44), p(1.66, 0.02, 4.44), p(1.66, 0.02, 4.24), p(4.14, 0.02, 4.24)])}
            fill="#C79045"
            opacity="0.88"
          />
          <polygon
            points={ptsStr([p(4.14, 0.02, 3.48), p(1.66, 0.02, 3.48), p(1.66, 0.02, 3.28), p(4.14, 0.02, 3.28)])}
            fill="#C79045"
            opacity="0.88"
          />
        </g>

        <FloorBotanicalPlant x={p(4.56, 0.15, 2.9).x} y={p(4.56, 0.15, 2.9).y} mirror />

        <LoungeSeating reverse />

        {/* Foreground Cozy 3D Bed Foot Peek */}
        <g
          className={`interactive-hotspot ${hovered === 'window' ? 'is-hovered' : ''}`}
          {...hotspotA11y('window', 'Flip room back to Window, Bed, and Desk', () => onFlipToSanctuary('window'))}
        >
          <CozyBed reverse />
        </g>

        {/* ============ 10. LILI THE CAT ============ */}
        <LiliCat
          x={liliAnchor.x}
          y={liliAnchor.y}
          scale={1.08}
          action={liliAction}
          isHovered={hovered === 'lili'}
          onClick={() => onSelect('lili')}
          onHover={(h) => onHover(h ? 'lili' : null)}
        />

        {/* ============ 11. OVERHEAD AKARI RICE-PAPER PENDANT LANTERN ============ */}
        <AkariPendantLamp x={lanternPos.x} y={lanternPos.y} lampGlow={phase.lampGlow} />

        {/* ============ 12. SPATIALLY COHERENT ATMOSPHERIC LIGHTING & LOCAL LAMP POOLS ============ */}
        <CinemaAtmosphere2D
          timePhase={timePhase}
          lanternPos={lanternPos}
          floorLampPos={floorLampPos}
          bookcaseLampPos={bookcaseLampPos}
          tvCenter={tvCenter}
        />

        {/* ============ 13. HOVER PAPER TAG ============ */}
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
