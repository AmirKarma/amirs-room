import React, { useId } from 'react';
import {
  CHAMFER_Z,
  CHIMNEY_W,
  CHIMNEY_Z,
  DUCT_X,
  DUCT_Z,
  isoA,
  isoB,
  ptsStr,
  ROOM_D,
  ROOM_H,
  ROOM_W,
} from '../../lib/iso';
import { TIME_PHASES, type TimePhase } from '../../lib/frankfurtTime';

// ============================================================================
// 1. SANCTUARY VIEW — SOFT FURNITURE CONTACT SHADOWS & WALL-FLOOR AO (2D)
// ============================================================================
export const SanctuaryContactShadows2D: React.FC = () => {
  const uid = useId();
  const p = isoA;
  const W = ROOM_W;
  const CW = CHIMNEY_W;
  const CZ = CHIMNEY_Z;

  // Key furniture ground centers
  const bedCenter = p(4.76, 0.01, 1.28);
  const deskCenter = p(1.69, 0.01, 0.44);
  const chairCenter = p(1.66, 0.01, 1.24);
  const telescopeCenter = p(3.16, 0.01, 1.16);
  const armchairCenter = p(2.15, 0.02, 4.24);
  const poufCenter = p(3.56, 0.02, 3.76);
  const plantCenter = p(4.56, 0.02, 2.92);
  const turntableCenter = p(2.28, 0.02, 5.78);
  const rugCenter = p(2.9, 0.01, 3.86);

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <radialGradient id={`${uid}-soft-sh`}>
          <stop offset="0%" stopColor="#26170E" stopOpacity="0.34" />
          <stop offset="52%" stopColor="#2A1A10" stopOpacity="0.16" />
          <stop offset="82%" stopColor="#2E1D12" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#2E1D12" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-ao-far`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0%" stopColor="#2C1D13" stopOpacity="0.2" />
          <stop offset="45%" stopColor="#2C1D13" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#2C1D13" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-ao-left`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#2C1D13" stopOpacity="0.22" />
          <stop offset="45%" stopColor="#2C1D13" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#2C1D13" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Subtle architectural floor-to-wall ambient occlusion along far & chimney baseboards */}
      <polygon
        points={ptsStr([p(CW, 0.01, 0), p(W, 0.01, 0), p(W, 0.01, 0.42), p(CW, 0.01, 0.42)])}
        fill={`url(#${uid}-ao-far)`}
      />
      <polygon
        points={ptsStr([p(CW, 0.01, 0), p(CW + 0.4, 0.01, 0), p(CW + 0.4, 0.01, CZ), p(CW, 0.01, CZ)])}
        fill={`url(#${uid}-ao-left)`}
      />

      {/* Feathered soft furniture floor contact shadows */}
      <ellipse cx={bedCenter.x} cy={bedCenter.y + 8} rx="135" ry="64" fill={`url(#${uid}-soft-sh)`} />
      <ellipse cx={deskCenter.x} cy={deskCenter.y + 6} rx="86" ry="38" fill={`url(#${uid}-soft-sh)`} />
      <ellipse cx={chairCenter.x} cy={chairCenter.y + 5} rx="25" ry="11" fill={`url(#${uid}-soft-sh)`} />
      <ellipse cx={telescopeCenter.x} cy={telescopeCenter.y + 5} rx="26" ry="12" fill={`url(#${uid}-soft-sh)`} />
      <ellipse cx={rugCenter.x} cy={rugCenter.y + 6} rx="225" ry="96" fill={`url(#${uid}-soft-sh)`} opacity="0.45" />
      <ellipse cx={armchairCenter.x} cy={armchairCenter.y + 8} rx="52" ry="26" fill={`url(#${uid}-soft-sh)`} />
      <ellipse cx={poufCenter.x} cy={poufCenter.y + 6} rx="34" ry="17" fill={`url(#${uid}-soft-sh)`} />
      <ellipse cx={plantCenter.x} cy={plantCenter.y + 8} rx="32" ry="15" fill={`url(#${uid}-soft-sh)`} />
      <ellipse cx={turntableCenter.x} cy={turntableCenter.y + 10} rx="46" ry="19" fill={`url(#${uid}-soft-sh)`} />
    </g>
  );
};

// ============================================================================
// 2. SANCTUARY VIEW — SPATIALLY COHERENT ATMOSPHERE & LOCAL LAMP POOLS (2D)
//    Zero harsh diagonal beam polygons! Complete room interior boundary!
// ============================================================================
export const SanctuaryAtmosphere2D: React.FC<{
  timePhase: TimePhase;
  lanternPos: { x: number; y: number };
  deskLampPos: { x: number; y: number };
  sconcePos: { x: number; y: number };
  candleCenter: { x: number; y: number };
}> = ({ timePhase, lanternPos, deskLampPos, sconcePos, candleCenter }) => {
  const uid = useId();
  const phase = TIME_PHASES[timePhase];
  const p = isoA;
  const W = ROOM_W;
  const D = ROOM_D;
  const H = ROOM_H;
  const CW = CHIMNEY_W;
  const CZ = CHIMNEY_Z;
  const CHZ = CHAMFER_Z;
  const capT = 0.14;
  const slabDrop = 26;

  // Complete, geometrically exact room interior silhouette (fixes the old diagonal cut across the bed!)
  const roomOutline = ptsStr([
    p(CW, H, 0),
    p(W, H, 0),
    p(W, 0, 0),
    p(W, 0, DUCT_Z),
    p(DUCT_X, 0, DUCT_Z),
    p(DUCT_X, 0, D),
    p(0, 0, D),
    p(0, H, D),
    p(0, H, CHZ),
    p(CW, H, CZ),
  ]);

  // Full outer diorama silhouette (includes wall caps + front floor slab skirts so Twilight/Midnight dims seamlessly!)
  const dioramaOuterOutline = ptsStr([
    p(CW - capT, H, -capT),
    p(W, H, -capT),
    p(W, H, 0),
    p(W, 0, 0),
    { x: p(W, 0, 0).x, y: p(W, 0, 0).y + slabDrop },
    { x: p(W, 0, DUCT_Z).x, y: p(W, 0, DUCT_Z).y + slabDrop },
    { x: p(DUCT_X, 0, DUCT_Z).x, y: p(DUCT_X, 0, DUCT_Z).y + slabDrop },
    { x: p(DUCT_X, 0, D).x, y: p(DUCT_X, 0, D).y + slabDrop },
    { x: p(0, 0, D).x, y: p(0, 0, D).y + slabDrop },
    p(0, 0, D),
    p(0, H, D),
    p(-capT, H, D),
    p(-capT, H, CHZ - 0.05),
    p(CW - capT, H, CZ - 0.05),
  ]);

  // Floor-only polygon for soft diffused window-light floor spill
  const floorOutline = ptsStr([
    p(CW, 0, 0),
    p(W, 0, 0),
    p(W, 0, DUCT_Z),
    p(DUCT_X, 0, DUCT_Z),
    p(DUCT_X, 0, D),
    p(0, 0, D),
    p(0, 0, CHZ),
    p(CW, 0, CZ),
  ]);

  // Anchors for spatially grounded surface bounce pools
  const winSpillCenter = p(3.15, 0.02, 1.38);
  const winAmbientCenter = p(2.98, 1.85, 0.15);
  const lanternFloorPool = p(2.96, 0.02, 3.25);
  const deskSurfacePool = p(2.04, 0.82, 0.44);
  const sconceWallPool = p(CW + 0.08, 2.08, 3.5);

  const isMorning = timePhase === 'morning';
  const isAfternoon = timePhase === 'afternoon';
  const isTwilight = timePhase === 'twilight';

  // Spatially graded room atmosphere colors (lighter near window, deeper toward hallway)
  const washNearWin = isMorning
    ? '#FFECC2'
    : isAfternoon
      ? '#F8FBFE'
      : isTwilight
        ? '#4C588E'
        : '#1E2D52';
  const washDeepCorner = isMorning
    ? '#C9CED6'
    : isAfternoon
      ? '#D6DCE3'
      : isTwilight
        ? '#262C4E'
        : '#10182C';
  const washOpacity = isMorning ? 0.16 : isAfternoon ? 0.05 : isTwilight ? 0.42 : 0.56;

  // Soft diffused window floor spill color & strength (unmistakable soft golden morning vs crisp neutral afternoon!)
  const floorSpillColor = isMorning
    ? '#FFDF9E'
    : isAfternoon
      ? '#FFFDF8'
      : isTwilight
        ? '#8B9AE0'
        : '#5D80C4';
  const floorSpillOpacity = isMorning ? 0.58 : isAfternoon ? 0.22 : isTwilight ? 0.22 : 0.16;

  // Lamp local illumination factors (very subtle in daylight, sculptural & warm in Twilight/Midnight)
  const lampStrength = isMorning ? 0.08 : isAfternoon ? 0.05 : isTwilight ? 0.82 : 1.0;

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <clipPath id={`${uid}-room-clip`}>
          <polygon points={roomOutline} />
        </clipPath>
        <clipPath id={`${uid}-floor-clip`}>
          <polygon points={floorOutline} />
        </clipPath>

        {/* Spatially coherent directional atmosphere wash (window right -> deep entryway left) */}
        <linearGradient id={`${uid}-spatial-wash`} x1="0.78" y1="0.18" x2="0.06" y2="0.86">
          <stop offset="0%" stopColor={washNearWin} />
          <stop offset="54%" stopColor={phase.roomWash} />
          <stop offset="100%" stopColor={washDeepCorner} />
        </linearGradient>

        {/* Feathered natural window light spill over floor & nearby furniture (ZERO sharp edges!) */}
        <radialGradient id={`${uid}-win-floor-spill`} cx="50%" cy="44%" r="55%">
          <stop offset="0%" stopColor={floorSpillColor} stopOpacity="0.82" />
          <stop offset="46%" stopColor={floorSpillColor} stopOpacity="0.34" />
          <stop offset="78%" stopColor={floorSpillColor} stopOpacity="0.08" />
          <stop offset="100%" stopColor={floorSpillColor} stopOpacity="0" />
        </radialGradient>

        {/* Soft sky/twilight/moonlight bloom around the window frame itself */}
        <radialGradient id={`${uid}-win-air-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={floorSpillColor} stopOpacity="0.46" />
          <stop offset="58%" stopColor={floorSpillColor} stopOpacity="0.14" />
          <stop offset="100%" stopColor={floorSpillColor} stopOpacity="0" />
        </radialGradient>

        {/* Subtle inner room-corner vertical architectural shade */}
        <linearGradient id={`${uid}-corner-shade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1E1816" stopOpacity="0" />
          <stop offset="50%" stopColor="#1E1816" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#1E1816" stopOpacity="0" />
        </linearGradient>

        {/* Clean warm tungsten lamp gradients (ivory-gold heart -> soft amber falloff -> transparent) */}
        <radialGradient id={`${uid}-lantern-pool`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF2CE" stopOpacity="0.72" />
          <stop offset="34%" stopColor="#F5C072" stopOpacity="0.34" />
          <stop offset="70%" stopColor="#DF9548" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#DF9548" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-lamp-local`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFECC2" stopOpacity="0.82" />
          <stop offset="40%" stopColor="#F2B968" stopOpacity="0.32" />
          <stop offset="76%" stopColor="#DC8E42" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#DC8E42" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-surface-pool`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE6B2" stopOpacity="0.54" />
          <stop offset="55%" stopColor="#EBA958" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#EBA958" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-candle-pool`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE09C" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#F2A444" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#E58B2E" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 1. Spatially coherent directional time-of-day wash over FULL diorama including wall caps & floor skirts */}
      <polygon
        points={dioramaOuterOutline}
        fill={`url(#${uid}-spatial-wash)`}
        opacity={washOpacity}
        style={{ mixBlendMode: 'multiply', transition: 'opacity 1s ease' }}
      />

      {/* 2. Interior-clipped corner crease, soft window light spills & sculpted local lamp pools */}
      <g clipPath={`url(#${uid}-room-clip)`}>
        <rect
          x={p(CW, H, 0).x - 28}
          y={p(CW, H, 0).y}
          width="56"
          height={p(CW, 0, 0).y - p(CW, H, 0).y}
          fill={`url(#${uid}-corner-shade)`}
        />

        {/* 3. Soft diffused window light spill onto floorboards & nearby furniture (replaces harsh trapezoid!) */}
        <g clipPath={`url(#${uid}-floor-clip)`} opacity={floorSpillOpacity} style={{ mixBlendMode: 'screen', transition: 'opacity 1s ease' }}>
          <ellipse
            cx={winSpillCenter.x}
            cy={winSpillCenter.y}
            rx="288"
            ry="146"
            transform={`rotate(-16 ${winSpillCenter.x} ${winSpillCenter.y})`}
            fill={`url(#${uid}-win-floor-spill)`}
          />
        </g>

        {/* Soft atmospheric glow diffusing gently around the window opening itself */}
        <ellipse
          cx={winAmbientCenter.x}
          cy={winAmbientCenter.y}
          rx="195"
          ry="142"
          fill={`url(#${uid}-win-air-glow)`}
          opacity={isMorning ? 0.64 : isAfternoon ? 0.32 : isTwilight ? 0.52 : 0.36}
          style={{ mixBlendMode: 'screen', transition: 'opacity 1s ease' }}
        />

        {/* Subtle sunlit drifting dust motes during Morning & Afternoon only */}
        {(isMorning || isAfternoon) && (
          <g className="dust-motes" fill="#FFF8E6" opacity={isMorning ? 0.62 : 0.42}>
            <circle cx="716" cy="306" r="1.8" />
            <circle cx="672" cy="356" r="1.4" />
            <circle cx="754" cy="388" r="1.9" />
            <circle cx="642" cy="418" r="1.3" />
            <circle cx="718" cy="452" r="1.6" />
          </g>
        )}

        {/* 4. Sculpted Local Illumination Pools Around Lamps & Candles (clipped cleanly to room!) */}
        <g opacity={lampStrength} style={{ mixBlendMode: 'screen', transition: 'opacity 1s ease' }}>
          {/* Warm surface-hugging pools projected onto floor, oak desk & chimney plaster wall */}
          <ellipse cx={lanternFloorPool.x} cy={lanternFloorPool.y} rx="185" ry="92" fill={`url(#${uid}-surface-pool)`} opacity="0.65" />
          <ellipse cx={deskSurfacePool.x} cy={deskSurfacePool.y} rx="92" ry="48" fill={`url(#${uid}-surface-pool)`} opacity="0.88" />
          <ellipse cx={sconceWallPool.x} cy={sconceWallPool.y} rx="64" ry="86" fill={`url(#${uid}-surface-pool)`} opacity="0.72" />

          {/* Controlled warm luminous halos centered on each lit fixture */}
          <circle cx={lanternPos.x} cy={lanternPos.y} r="145" fill={`url(#${uid}-lantern-pool)`} />
          <circle cx={deskLampPos.x} cy={deskLampPos.y} r="76" fill={`url(#${uid}-lamp-local)`} />
          <circle cx={sconcePos.x} cy={sconcePos.y + 6} r="66" fill={`url(#${uid}-lamp-local)`} />
          <ellipse cx={candleCenter.x} cy={candleCenter.y} rx="46" ry="34" fill={`url(#${uid}-candle-pool)`} />
        </g>
      </g>
    </g>
  );
};

// ============================================================================
// 3. CINEMA VIEW — SOFT FURNITURE CONTACT SHADOWS & WALL-FLOOR AO (2D)
// ============================================================================
export const CinemaContactShadows2D: React.FC = () => {
  const uid = useId();
  const p = isoB;
  const W = ROOM_W;
  const D = ROOM_D;
  const DUCT_X_V = DUCT_X;
  const DUCT_Z_V = DUCT_Z;

  const wardrobeSh = p(5.26, 0.01, 4.3);
  const consoleSh = p(3.12, 0.01, 5.88);
  const bookcaseSh = p(0.96, 0.01, 5.96);
  const floorLampSh = p(4.46, 0.02, 5.18);
  const armchairSh = p(2.15, 0.02, 4.24);
  const poufSh = p(3.56, 0.02, 3.76);
  const plantSh = p(4.56, 0.02, 2.92);
  const rugSh = p(2.9, 0.01, 3.86);

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <radialGradient id={`${uid}-soft-sh-b`}>
          <stop offset="0%" stopColor="#26170E" stopOpacity="0.34" />
          <stop offset="52%" stopColor="#2A1A10" stopOpacity="0.16" />
          <stop offset="82%" stopColor="#2E1D12" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#2E1D12" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-ao-near`} x1="0.8" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#2C1D13" stopOpacity="0.22" />
          <stop offset="50%" stopColor="#2C1D13" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#2C1D13" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Wall-floor junction AO along near wall & right wall */}
      <polygon
        points={ptsStr([p(DUCT_X_V, 0.01, D), p(0, 0.01, D), p(0, 0.01, D - 0.42), p(DUCT_X_V, 0.01, D - 0.42)])}
        fill={`url(#${uid}-ao-near)`}
      />
      <polygon
        points={ptsStr([p(W, 0.01, DUCT_Z_V), p(W, 0.01, 0), p(W - 0.42, 0.01, 0), p(W - 0.42, 0.01, DUCT_Z_V)])}
        fill={`url(#${uid}-ao-near)`}
      />

      {/* Soft feathered contact shadows beneath every Cinema furniture piece */}
      <ellipse cx={wardrobeSh.x} cy={wardrobeSh.y + 8} rx="122" ry="52" fill={`url(#${uid}-soft-sh-b)`} opacity="0.72" />
      <ellipse cx={consoleSh.x} cy={consoleSh.y + 8} rx="126" ry="42" fill={`url(#${uid}-soft-sh-b)`} />
      <ellipse cx={bookcaseSh.x} cy={bookcaseSh.y + 8} rx="58" ry="26" fill={`url(#${uid}-soft-sh-b)`} />
      <ellipse cx={floorLampSh.x} cy={floorLampSh.y + 4} rx="28" ry="13" fill={`url(#${uid}-soft-sh-b)`} />
      <ellipse cx={rugSh.x} cy={rugSh.y + 6} rx="225" ry="96" fill={`url(#${uid}-soft-sh-b)`} opacity="0.45" />
      <ellipse cx={armchairSh.x} cy={armchairSh.y + 8} rx="52" ry="26" fill={`url(#${uid}-soft-sh-b)`} />
      <ellipse cx={poufSh.x} cy={poufSh.y + 6} rx="34" ry="17" fill={`url(#${uid}-soft-sh-b)`} />
      <ellipse cx={plantSh.x} cy={plantSh.y + 8} rx="32" ry="15" fill={`url(#${uid}-soft-sh-b)`} />
    </g>
  );
};

// ============================================================================
// 4. CINEMA VIEW — SPATIALLY COHERENT ATMOSPHERE & LOCAL LAMP POOLS (2D)
// ============================================================================
export const CinemaAtmosphere2D: React.FC<{
  timePhase: TimePhase;
  lanternPos: { x: number; y: number };
  floorLampPos: { x: number; y: number };
  bookcaseLampPos: { x: number; y: number };
  tvCenter: { x: number; y: number };
}> = ({ timePhase, lanternPos, floorLampPos, bookcaseLampPos, tvCenter }) => {
  const uid = useId();
  const phase = TIME_PHASES[timePhase];
  const p = isoB;
  const W = ROOM_W;
  const D = ROOM_D;
  const H = ROOM_H;
  const CW = CHIMNEY_W;
  const CZ = CHIMNEY_Z;
  const CHZ = CHAMFER_Z;

  // Exact Cinema room interior silhouette (matching the clean cutaway doorway corner!)
  const roomOutline = ptsStr([
    p(W, H, 0),
    p(W, H, DUCT_Z),
    p(DUCT_X, H, DUCT_Z),
    p(DUCT_X, H, D),
    p(0, H, D),
    p(0, 0, D),
    p(0, 0, CHZ),
    p(CW, 0, CZ),
    p(CW, 0, 0),
    p(W, 0, 0),
  ]);

  // Full Cinema outer silhouette including front floor slab skirts so Twilight/Midnight dims seamlessly
  const slabDrop = 26;
  const dioramaOuterOutlineB = ptsStr([
    p(W, H, 0),
    p(W, H, DUCT_Z),
    p(DUCT_X, H, DUCT_Z),
    p(DUCT_X, H, D),
    p(0, H, D),
    p(0, 0, D),
    { x: p(0, 0, D).x, y: p(0, 0, D).y + slabDrop },
    { x: p(0, 0, CHZ).x, y: p(0, 0, CHZ).y + slabDrop },
    { x: p(CW, 0, CZ).x, y: p(CW, 0, CZ).y + slabDrop },
    { x: p(CW, 0, 0).x, y: p(CW, 0, 0).y + slabDrop },
    { x: p(W, 0, 0).x, y: p(W, 0, 0).y + slabDrop },
    p(W, 0, 0),
  ]);

  const floorLampFloorPool = p(4.42, 0.02, 5.05);
  const lanternFloorPool = p(2.96, 0.02, 3.25);
  const tvFloorBounce = p(3.26, 0.45, 5.42);

  const isMorning = timePhase === 'morning';
  const isAfternoon = timePhase === 'afternoon';
  const isTwilight = timePhase === 'twilight';

  // Window is in the foreground-left in Cinema view (z = 0), so daylight/twilight enters from bottom-left!
  const washFrontWin = isMorning
    ? '#FFECC2'
    : isAfternoon
      ? '#F8FBFE'
      : isTwilight
        ? '#4B578C'
        : '#1B294B';
  const washBackCorner = isMorning
    ? '#CCC8C4'
    : isAfternoon
      ? '#D8DDE4'
      : isTwilight
        ? '#262B4C'
        : '#0F172A';
  const washOpacity = isMorning ? 0.16 : isAfternoon ? 0.05 : isTwilight ? 0.42 : 0.56;

  const lampStrength = isMorning ? 0.08 : isAfternoon ? 0.05 : isTwilight ? 0.82 : 1.0;

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <clipPath id={`${uid}-room-clip-b`}>
          <polygon points={roomOutline} />
        </clipPath>
        <linearGradient id={`${uid}-spatial-wash-b`} x1="0.16" y1="0.88" x2="0.86" y2="0.14">
          <stop offset="0%" stopColor={washFrontWin} />
          <stop offset="56%" stopColor={phase.roomWash} />
          <stop offset="100%" stopColor={washBackCorner} />
        </linearGradient>
        <radialGradient id={`${uid}-lantern-pool-b`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF2CE" stopOpacity="0.72" />
          <stop offset="35%" stopColor="#F5C072" stopOpacity="0.32" />
          <stop offset="72%" stopColor="#DF9548" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#DF9548" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-lamp-local-b`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFECC2" stopOpacity="0.82" />
          <stop offset="42%" stopColor="#F2B968" stopOpacity="0.32" />
          <stop offset="76%" stopColor="#DC8E42" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#DC8E42" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-surface-pool-b`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE6B2" stopOpacity="0.54" />
          <stop offset="56%" stopColor="#EBA958" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#EBA958" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-tv-glow-b`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F2CE98" stopOpacity="0.46" />
          <stop offset="52%" stopColor="#8AA8C7" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#8AA8C7" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 1. Spatially coherent directional time-of-day atmosphere over full Cinema diorama */}
      <polygon
        points={dioramaOuterOutlineB}
        fill={`url(#${uid}-spatial-wash-b)`}
        opacity={washOpacity}
        style={{ mixBlendMode: 'multiply', transition: 'opacity 1s ease' }}
      />

      <g clipPath={`url(#${uid}-room-clip-b)`}>

        {/* 2. Sculpted local tungsten pools + soft TV screen reflection */}
        <g opacity={lampStrength} style={{ mixBlendMode: 'screen', transition: 'opacity 1s ease' }}>
          {/* Surface-hugging warm pools on floorboards & rug */}
          <ellipse cx={lanternFloorPool.x} cy={lanternFloorPool.y} rx="180" ry="90" fill={`url(#${uid}-surface-pool-b)`} opacity="0.62" />
          <ellipse cx={floorLampFloorPool.x} cy={floorLampFloorPool.y} rx="115" ry="62" fill={`url(#${uid}-surface-pool-b)`} opacity="0.72" />

          {/* Distinct controlled halos around Akari, Floor Lamp, Bookcase Lamp & TV */}
          <circle cx={lanternPos.x} cy={lanternPos.y} r="145" fill={`url(#${uid}-lantern-pool-b)`} />
          <circle cx={floorLampPos.x} cy={floorLampPos.y} r="112" fill={`url(#${uid}-lamp-local-b)`} />
          <circle cx={bookcaseLampPos.x} cy={bookcaseLampPos.y} r="68" fill={`url(#${uid}-lamp-local-b)`} />
          <ellipse cx={tvCenter.x} cy={tvCenter.y} rx="118" ry="86" fill={`url(#${uid}-tv-glow-b)`} />
          <ellipse cx={tvFloorBounce.x} cy={tvFloorBounce.y} rx="88" ry="38" fill={`url(#${uid}-tv-glow-b)`} opacity="0.58" />
        </g>
      </g>
    </g>
  );
};
