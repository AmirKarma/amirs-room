import React, { useId } from 'react';

const INK = '#3A2E26';

/**
 * Reusable individually-shaped, pointed, curved botanical broad leaf (Ficus elastica)
 * with curved central midrib, delicate pinnate lateral veins & soft shading — ZERO ovals!
 */
function BroadBotanicalLeaf({
  x,
  y,
  length,
  width,
  angle,
  bend = 0.14,
  fill,
  veinColor = '#D8E3BE',
  shadeOpacity = 0.16,
}: {
  x: number;
  y: number;
  length: number;
  width: number;
  angle: number;
  bend?: number;
  fill: string;
  veinColor?: string;
  shadeOpacity?: number;
}) {
  const hw = width * 0.5;
  const tipX = length;
  const tipY = length * bend;
  const midX = length * 0.52;
  const midY = length * bend * 0.42;

  // Pointed botanical blade contour curving organically from petiole base (0,0) to acuminate tip
  const bladePath = `
    M 0 0
    C ${length * 0.22} ${-hw * 1.15 + midY * 0.2}, ${length * 0.68} ${-hw * 1.05 + midY * 0.8}, ${tipX} ${tipY}
    C ${length * 0.7} ${hw * 0.98 + midY * 1.1}, ${length * 0.24} ${hw * 1.08 + midY * 0.4}, 0 0 Z
  `;
  // Shaded lower half of the folded leaf blade (gives instant 3D botanical cupping!)
  const lowerHalfPath = `
    M 0 0
    Q ${midX} ${midY}, ${tipX} ${tipY}
    C ${length * 0.7} ${hw * 0.98 + midY * 1.1}, ${length * 0.24} ${hw * 1.08 + midY * 0.4}, 0 0 Z
  `;

  return (
    <g transform={`translate(${x}, ${y}) rotate(${angle})`}>
      <path d={bladePath} fill={fill} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <path d={lowerHalfPath} fill="#1F331C" opacity={shadeOpacity} />
      {/* Curved central midrib */}
      <path
        d={`M 1.5 0 Q ${midX} ${midY}, ${tipX * 0.92} ${tipY * 0.92}`}
        fill="none"
        stroke={veinColor}
        strokeWidth="1.05"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Delicate pinnate lateral veins curving gently toward the leaf margins */}
      {[0.28, 0.5, 0.72].map((t, idx) => {
        const vx = length * t;
        const vy = midY * (t / 0.52) * 0.82;
        const span = hw * (idx === 1 ? 0.72 : 0.54);
        return (
          <path
            key={idx}
            d={`M ${vx} ${vy} Q ${vx + length * 0.08} ${vy - span * 0.55}, ${vx + length * 0.14} ${vy - span}
                M ${vx} ${vy} Q ${vx + length * 0.08} ${vy + span * 0.55}, ${vx + length * 0.14} ${vy + span}`}
            fill="none"
            stroke={veinColor}
            strokeWidth="0.65"
            strokeLinecap="round"
            opacity="0.46"
          />
        );
      })}
    </g>
  );
}

/**
 * Individually shaped heart-shaped (cordate) Pothos leaf with pointed drip-tip & center vein
 */
function HeartPothosLeaf({
  x,
  y,
  size,
  angle,
  fill,
  vein = '#DAE6BE',
}: {
  x: number;
  y: number;
  size: number;
  angle: number;
  fill: string;
  vein?: string;
}) {
  const s = size;
  const d = `
    M 0 0
    C ${-s * 0.58} ${-s * 0.28}, ${-s * 0.92} ${s * 0.32}, 0 ${s * 1.18}
    C ${s * 0.92} ${s * 0.32}, ${s * 0.58} ${-s * 0.28}, 0 0 Z
  `;
  const halfShade = `
    M 0 0
    L 0 ${s * 1.15}
    C ${s * 0.88} ${s * 0.32}, ${s * 0.54} ${-s * 0.26}, 0 0 Z
  `;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${angle})`}>
      <path d={d} fill={fill} stroke={INK} strokeWidth="0.95" strokeLinejoin="round" />
      <path d={halfShade} fill="#1E331B" opacity="0.14" />
      <path d={`M 0 ${s * 0.08} Q ${-s * 0.04} ${s * 0.55}, 0 ${s * 1.04}`} fill="none" stroke={vein} strokeWidth="0.75" opacity="0.65" />
    </g>
  );
}

// ============================================================================
// 1. HERO FLOOR PLANT — BOTANICAL FICUS ELASTICA IN WEATHERED TERRACOTTA POT
// ============================================================================
export const FloorBotanicalPlant: React.FC<{ x: number; y: number; mirror?: boolean }> = ({
  x,
  y,
  mirror = false,
}) => {
  const id = useId();
  const url = (k: string) => `url(#${id}-${k})`;

  return (
    <g transform={`translate(${x}, ${y}) ${mirror ? 'scale(-1 1)' : ''}`} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}-pot`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor="#C47354" />
          <stop offset="46%" stopColor="#AE5E42" />
          <stop offset="86%" stopColor="#8F4831" />
          <stop offset="100%" stopColor="#7C3C28" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#CF8060" />
          <stop offset="55%" stopColor="#B8684A" />
          <stop offset="100%" stopColor="#944D35" />
        </linearGradient>
        <linearGradient id={`${id}-leaf-deep`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#355331" />
          <stop offset="100%" stopColor="#4A6E42" />
        </linearGradient>
        <linearGradient id={`${id}-leaf-mid`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#466A3E" />
          <stop offset="100%" stopColor="#638B52" />
        </linearGradient>
        <linearGradient id={`${id}-leaf-sun`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0%" stopColor="#5C824B" />
          <stop offset="100%" stopColor="#7DA25E" />
        </linearGradient>
        <linearGradient id={`${id}-leaf-young`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor="#729653" />
          <stop offset="100%" stopColor="#95B56C" />
        </linearGradient>
      </defs>

      {/* Soft grounded floor contact shadows */}
      <ellipse cx="1" cy="17" rx="25" ry="11.5" fill="#2A1B11" opacity="0.16" />
      <ellipse cx="0" cy="15.5" rx="18" ry="8" fill="#23150C" opacity="0.22" />

      {/* Low terracotta drainage saucer */}
      <path
        d="M -16 11 L -14 15.5 C -6 19.5, 6 19.5, 14 15.5 L 16 11 C 7 15, -7 15, -16 11 Z"
        fill="#954D35"
        stroke={INK}
        strokeWidth="1.3"
      />

      {/* Tapered handmade terracotta pot body */}
      <path
        d="M -15.5 -6 L -12 13.5 C -5 17.2, 5 17.2, 12 13.5 L 15.5 -6 Z"
        fill={url('pot')}
        stroke={INK}
        strokeWidth="1.5"
      />
      {/* Subtle wheel-thrown clay texture lines & pale mineral patina */}
      <path
        d="M -13.5 2 Q 0 5.5, 13.5 2 M -12.8 8 Q 0 11.2, 12.8 8"
        fill="none"
        stroke="#DFC4AE"
        strokeWidth="0.85"
        opacity="0.32"
      />
      {/* Crisp shadow tucked directly underneath the overhanging rolled clay rim */}
      <path d="M -15.6 -5.5 Q 0 -1.5, 15.6 -5.5 L 15.2 -2.5 Q 0 1.4, -15.2 -2.5 Z" fill="#5E2B1A" opacity="0.32" />

      {/* Distinct overhanging rolled terracotta collar rim */}
      <path
        d="M -18 -11.5 L -17 -5.5 C -7 -1.8, 7 -1.8, 17 -5.5 L 18 -11.5 Z"
        fill={url('rim')}
        stroke={INK}
        strokeWidth="1.45"
      />
      <ellipse cx="0" cy="-11.5" rx="18" ry="6.8" fill="#C9795A" stroke={INK} strokeWidth="1.45" />

      {/* Visible recessed dark organic potting soil with subtle bark & perlite flecks */}
      <ellipse cx="0" cy="-11" rx="14.2" ry="4.9" fill="#413025" stroke="#2D2018" strokeWidth="0.8" />
      <g opacity="0.65">
        <circle cx="-5.5" cy="-10.5" r="1.1" fill="#5D4636" />
        <circle cx="4.5" cy="-11.8" r="1.2" fill="#5A4333" />
        <circle cx="7.5" cy="-9.8" r="0.9" fill="#C6B7A4" />
        <circle cx="-2.2" cy="-12.4" r="0.8" fill="#C4B49F" />
        <circle cx="1.8" cy="-9.5" r="1.1" fill="#2F2119" />
      </g>

      {/* ============ ORGANIC BRANCHING STEMS & LAYERED BOTANICAL LEAVES ============ */}
      <g className="plant-sway">
        {/* Back layer — deep shaded leaves adding natural canopy depth */}
        <path
          d="M -1 -11 Q -8 -28 -18 -40 M 1 -11 Q 8 -30 16 -44"
          fill="none"
          stroke="#445E3C"
          strokeWidth="2.1"
        />
        <BroadBotanicalLeaf x={-16} y={-39} length={27} width={14.5} angle={-152} bend={-0.18} fill={url('leaf-deep')} shadeOpacity={0.22} />
        <BroadBotanicalLeaf x={14} y={-43} length={26} width={14} angle={-34} bend={0.18} fill={url('leaf-deep')} shadeOpacity={0.2} />
        <BroadBotanicalLeaf x={-3} y={-50} length={25} width={13.5} angle={-122} bend={-0.14} fill={url('leaf-deep')} shadeOpacity={0.2} />

        {/* Organic curving main woody-to-green branching stems */}
        <path
          d="M -1 -10 Q -4 -30 -1 -52 Q 2 -64 3 -73"
          fill="none"
          stroke="#594A39"
          strokeWidth="2.9"
        />
        <path
          d="M -2 -20 Q -12 -32 -22 -36 M 0 -24 Q 11 -36 22 -42 M -1 -38 Q -11 -48 -18 -56 M 1 -44 Q 10 -53 18 -60"
          fill="none"
          stroke="#4E6F44"
          strokeWidth="2.0"
        />

        {/* Lower & mid canopy — naturally arching, asymmetric pointed leaves */}
        <BroadBotanicalLeaf x={-11} y={-28} length={29} width={15.5} angle={158} bend={-0.22} fill={url('leaf-mid')} shadeOpacity={0.18} />
        <BroadBotanicalLeaf x={10} y={-31} length={29} width={15.5} angle={24} bend={0.22} fill={url('leaf-mid')} shadeOpacity={0.18} />
        <BroadBotanicalLeaf x={-21} y={-36} length={32} width={16.5} angle={-166} bend={-0.18} fill={url('leaf-mid')} shadeOpacity={0.16} />
        <BroadBotanicalLeaf x={20} y={-41} length={31} width={16} angle={-12} bend={0.2} fill={url('leaf-sun')} shadeOpacity={0.14} />

        {/* Upper canopy — catching soft room daylight */}
        <BroadBotanicalLeaf x={-17} y={-55} length={28} width={15} angle={-144} bend={-0.16} fill={url('leaf-sun')} shadeOpacity={0.14} />
        <BroadBotanicalLeaf x={16} y={-58} length={27} width={14.5} angle={-46} bend={0.15} fill={url('leaf-sun')} shadeOpacity={0.14} />
        <BroadBotanicalLeaf x={-2} y={-56} length={26} width={14} angle={-105} bend={-0.1} fill={url('leaf-mid')} shadeOpacity={0.15} />
        <BroadBotanicalLeaf x={2} y={-62} length={24} width={13} angle={-68} bend={0.12} fill={url('leaf-sun')} shadeOpacity={0.13} />

        {/* Tender young leaf unfurling at the crown apex */}
        <BroadBotanicalLeaf x={2} y={-71} length={19} width={9.5} angle={-84} bend={0.08} fill={url('leaf-young')} veinColor="#EDF3CE" shadeOpacity={0.1} />

        {/* Front overlapping lower-center leaf draping subtly over the pot rim */}
        <BroadBotanicalLeaf x={-3} y={-24} length={23} width={13} angle={112} bend={-0.14} fill={url('leaf-sun')} shadeOpacity={0.14} />
      </g>
    </g>
  );
};

// ============================================================================
// 2. TRAILING SHELF POTHOS (ON FLOATING SHELF ABOVE TV IN CINEMA VIEW)
// ============================================================================
export const ShelfPothosPlant: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const id = useId();
  return (
    <g transform={`translate(${x}, ${y})`} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}-spot`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor="#C47455" />
          <stop offset="60%" stopColor="#A95C41" />
          <stop offset="100%" stopColor="#85422C" />
        </linearGradient>
      </defs>

      {/* Soft contact shadow on oak shelf */}
      <ellipse cx="0" cy="7.5" rx="9" ry="3.2" fill="#2A1B11" opacity="0.24" />

      {/* Miniature weathered terracotta pot with rolled rim & visible dark soil */}
      <path d="M -7 -5 L -5.5 6.2 C -2 8.2, 2 8.2, 5.5 6.2 L 7 -5 Z" fill={`url(#${id}-spot)`} stroke={INK} strokeWidth="1.25" />
      <path d="M -8 -8 L -7.4 -4.5 C -3 -2.8, 3 -2.8, 7.4 -4.5 L 8 -8 Z" fill="#BC6C4D" stroke={INK} strokeWidth="1.2" />
      <ellipse cx="0" cy="-8" rx="8" ry="3" fill="#C97959" stroke={INK} strokeWidth="1.2" />
      <ellipse cx="0" cy="-7.8" rx="5.8" ry="2" fill="#3F2E23" />

      {/* Upright crown heart-leaves above the soil */}
      <HeartPothosLeaf x={-4} y={-8} size={8} angle={-138} fill="#5C844E" />
      <HeartPothosLeaf x={4} y={-8.5} size={8.5} angle={134} fill="#4D7344" />
      <HeartPothosLeaf x={0} y={-9.5} size={7.5} angle={176} fill="#6F975C" />

      {/* 3 organic cascading vines of staggered lengths */}
      <path
        d="M -3.5 -6 Q -12 8 -14 23 Q -15 35 -11 46
           M 3.5 -6 Q 10 9 11 24 Q 10 34 7 41
           M -0.5 -5.5 Q -2 8 1 20 Q 2 27 0 31"
        fill="none"
        stroke="#4B6E43"
        strokeWidth="1.65"
      />

      {/* Individually angled heart-shaped pothos leaves along each trailing vine */}
      <HeartPothosLeaf x={-9} y={5} size={9} angle={32} fill="#5E8750" />
      <HeartPothosLeaf x={-14} y={18} size={8.5} angle={-18} fill="#4A6F41" />
      <HeartPothosLeaf x={-13} y={31} size={7.8} angle={24} fill="#6D965B" />
      <HeartPothosLeaf x={-11} y={42} size={6.5} angle={-10} fill="#7AA265" />

      <HeartPothosLeaf x={8} y={6} size={8.8} angle={-28} fill="#4F7645" />
      <HeartPothosLeaf x={11} y={19} size={8.2} angle={20} fill="#648D54" />
      <HeartPothosLeaf x={9} y={31} size={7.2} angle={-22} fill="#567E4A" />
      <HeartPothosLeaf x={7} y={39} size={6.2} angle={12} fill="#769E62" />

      <HeartPothosLeaf x={-1} y={9} size={8} angle={14} fill="#6B9459" />
      <HeartPothosLeaf x={1} y={23} size={7} angle={-16} fill="#537A48" />
    </g>
  );
};

// ============================================================================
// 3. WINDOW SILL TERRACOTTA BUD VASE WITH EUCALYPTUS / OLIVE SPRIGS
// ============================================================================
export const SillEucalyptusVase: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const id = useId();
  return (
    <g transform={`translate(${x}, ${y})`} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}-vase`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor="#C47455" />
          <stop offset="55%" stopColor="#AA5C41" />
          <stop offset="100%" stopColor="#84412B" />
        </linearGradient>
      </defs>

      {/* Soft contact shadow on oak windowsill */}
      <ellipse cx="0" cy="3.5" rx="8.5" ry="3.2" fill="#2A1B11" opacity="0.22" />

      {/* 3 arching eucalyptus stems with delicate staggered silvery-sage leaves */}
      <path
        d="M -1.5 -13 Q -7 -23 -14 -29 M 1 -13 Q 7 -25 13 -31 M 0 -13 Q 1 -26 2 -36"
        fill="none"
        stroke="#597254"
        strokeWidth="1.35"
      />
      {[
        [-6, -20, -145, 7],
        [-10, -25, -110, 6.5],
        [-13, -29, -148, 5.5],
        [5, -21, -35, 7],
        [9, -27, -65, 6.5],
        [12.5, -31, -32, 5.5],
        [0, -22, -130, 6.5],
        [1.5, -28, -50, 6.5],
        [2, -35, -86, 6],
      ].map(([lx, ly, ang, len], idx) => (
        <BroadBotanicalLeaf
          key={idx}
          x={lx}
          y={ly}
          length={len}
          width={len * 0.54}
          angle={ang}
          bend={0.08}
          fill={idx % 2 === 0 ? '#6A846B' : '#7D977C'}
          veinColor="#D6E4D4"
          shadeOpacity={0.12}
        />
      ))}

      {/* Handcrafted rounded terracotta bud vase with flared rim */}
      <path
        d="M -4 -13.5 C -4.5 -10, -8.5 -6, -7.5 -1 C -6.5 3.5, 6.5 3.5, 7.5 -1 C 8.5 -6, 4.5 -10, 4 -13.5 Z"
        fill={`url(#${id}-vase)`}
        stroke={INK}
        strokeWidth="1.25"
      />
      <ellipse cx="0" cy="-13.5" rx="4.6" ry="1.8" fill="#C97B5B" stroke={INK} strokeWidth="1.15" />
      <ellipse cx="0" cy="-13.5" rx="2.8" ry="1" fill="#462A1F" />
    </g>
  );
};
