import React, { useId } from 'react';
import { isoA, isoB, isoBoxFaces, ptsStr, type Pt } from '../../lib/iso';

interface CozyBedProps {
  reverse?: boolean;
}

const INK = '#3A2E26';

/** Helper to turn an array of projected room points into a smooth SVG polyline/polygon path */
function polyPath(pts: Pt[]): string {
  if (pts.length === 0) return '';
  return `M ${pts[0].x} ${pts[0].y} ` + pts.slice(1).map((pt) => `L ${pt.x} ${pt.y}`).join(' ') + ' Z';
}

/** Handcrafted pinched-corner pillow (organic silhouette, stitched flange seam, compression dimple & contact shadow) */
function HandcraftedPillow({
  cx,
  cy,
  rx,
  ry,
  rot,
  fillUrl,
  shadeUrl,
  seamStroke,
  creaseStroke,
  shadowOffsetY = 7,
  dimpleShiftX = 0,
}: {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
  fillUrl: string;
  shadeUrl: string;
  seamStroke: string;
  creaseStroke: string;
  shadowOffsetY?: number;
  dimpleShiftX?: number;
}) {
  // Pinched pillow "ears" at the 4 diagonal corners + plump convex sides
  const outer = `
    M ${-rx * 0.88} ${-ry * 0.72}
    Q 0 ${-ry * 1.06}, ${rx * 0.9} ${-ry * 0.68}
    Q ${rx * 1.12} ${-ry * 0.08}, ${rx * 0.88} ${ry * 0.72}
    Q 0 ${ry * 1.04}, ${-rx * 0.9} ${ry * 0.68}
    Q ${-rx * 1.1} ${ry * 0.06}, ${-rx * 0.88} ${-ry * 0.72} Z
  `;
  const innerFlange = `
    M ${-rx * 0.76} ${-ry * 0.57}
    Q 0 ${-ry * 0.88}, ${rx * 0.78} ${-ry * 0.54}
    Q ${rx * 0.94} ${-ry * 0.05}, ${rx * 0.76} ${ry * 0.57}
    Q 0 ${ry * 0.86}, ${-rx * 0.78} ${ry * 0.54}
    Q ${-rx * 0.94} ${ry * 0.05}, ${-rx * 0.76} ${-ry * 0.57} Z
  `;

  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${rot})`}>
      {/* Soft contact shadow beneath pillow onto mattress / duvet */}
      <ellipse cx={2} cy={shadowOffsetY} rx={rx * 0.96} ry={ry * 0.84} fill="#362418" opacity="0.2" />
      <ellipse cx={0} cy={shadowOffsetY * 0.6} rx={rx * 0.84} ry={ry * 0.66} fill="#362418" opacity="0.16" />

      {/* Main sculpted pillow cushion body */}
      <path d={outer} fill={fillUrl} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />

      {/* Soft compression dent shading */}
      <ellipse cx={dimpleShiftX} cy={ry * 0.06} rx={rx * 0.58} ry={ry * 0.52} fill={shadeUrl} opacity="0.88" />

      {/* Subtle stitched Oxford flange & piped seam */}
      <path
        d={innerFlange}
        fill="none"
        stroke={seamStroke}
        strokeWidth="1.05"
        strokeDasharray="3.2 2.4"
        opacity="0.72"
      />

      {/* Delicate fabric compression creases radiating from pinched corners toward center */}
      <path
        d={`M ${-rx * 0.68} ${-ry * 0.44} Q ${-rx * 0.25 + dimpleShiftX} ${-ry * 0.12}, ${dimpleShiftX - 3} ${ry * 0.08}
            M ${rx * 0.66} ${-ry * 0.42} Q ${rx * 0.28 + dimpleShiftX} ${-ry * 0.08}, ${dimpleShiftX + 4} ${ry * 0.1}
            M ${-rx * 0.62} ${ry * 0.42} Q ${-rx * 0.24 + dimpleShiftX} ${ry * 0.22}, ${dimpleShiftX - 2} ${ry * 0.12}`}
        fill="none"
        stroke={creaseStroke}
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.48"
      />
    </g>
  );
}

export const CozyBed: React.FC<CozyBedProps> = ({ reverse = false }) => {
  const id = useId();
  const url = (k: string) => `url(#${id}-${k})`;

  if (reverse) {
    // =========================================================================
    // 2D CINEMA VIEW (180° ROTATED — COZY BED FOOT PEEK ON LEFT SIDE)
    // Exact same bed: warm oak legs & grained rails, cream linen duvet, draped terracotta throw!
    // =========================================================================
    const p = isoB;
    const rail = isoBoxFaces(p, 3.98, 0.14, 0.74, 5.58, 0.3, 2.38, true);

    return (
      <g strokeLinejoin="round" strokeLinecap="round">
        <defs>
          <linearGradient id={`${id}-rev-oak`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C19263" />
            <stop offset="100%" stopColor="#94673F" />
          </linearGradient>
          <linearGradient id={`${id}-rev-duvet`} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#F4ECE0" />
            <stop offset="55%" stopColor="#E6DAC5" />
            <stop offset="100%" stopColor="#D3C4AC" />
          </linearGradient>
          <linearGradient id={`${id}-rev-throw`} x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#B85F47" />
            <stop offset="55%" stopColor="#9E4C37" />
            <stop offset="100%" stopColor="#7E3826" />
          </linearGradient>
          <linearGradient id={`${id}-rev-drape`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8F4330" />
            <stop offset="65%" stopColor="#773424" />
            <stop offset="100%" stopColor="#652B1D" />
          </linearGradient>
        </defs>

        {/* Soft floor contact shadow beneath raised oak frame */}
        <polygon
          points={ptsStr([p(5.62, 0.01, 2.42), p(3.94, 0.01, 2.42), p(3.94, 0.01, 0.72), p(5.62, 0.01, 0.72)])}
          fill="#2B1C12"
          opacity="0.22"
        />

        {/* Tapered solid oak legs lifting the frame off the oak floor */}
        {[
          [4.04, 2.32],
          [5.52, 2.32],
          [4.04, 0.82],
        ].map(([lx, lz], idx) => {
          const top = p(lx, 0.16, lz);
          const bot = p(lx, 0.01, lz);
          return (
            <line
              key={idx}
              x1={top.x}
              y1={top.y}
              x2={bot.x}
              y2={bot.y}
              stroke="#7A5231"
              strokeWidth="6"
              strokeLinecap="round"
            />
          );
        })}

        {/* Mitered oak frame rails with subtle horizontal wood grain */}
        <polygon points={rail.frontLeft} fill={url('rev-oak')} stroke={INK} strokeWidth="1.5" />
        <polygon points={rail.frontRight} fill="#8A5E39" stroke={INK} strokeWidth="1.5" />
        <line
          x1={p(5.52, 0.22, 2.38).x}
          y1={p(5.52, 0.22, 2.38).y}
          x2={p(4.04, 0.22, 2.38).x}
          y2={p(4.04, 0.22, 2.38).y}
          stroke="#6E4728"
          strokeWidth="0.9"
          opacity="0.38"
        />
        <line
          x1={p(3.98, 0.22, 2.32).x}
          y1={p(3.98, 0.22, 2.32).y}
          x2={p(3.98, 0.22, 0.84).x}
          y2={p(3.98, 0.22, 0.84).y}
          stroke="#5C3A20"
          strokeWidth="0.9"
          opacity="0.35"
        />

        {/* Solid recessed cream mattress inside the oak frame */}
        {(() => {
          const revMattress = isoBoxFaces(p, 4.02, 0.28, 0.78, 5.54, 0.46, 2.34, true);
          return (
            <>
              <polygon points={revMattress.frontLeft} fill="#DFD3BF" stroke={INK} strokeWidth="1.25" />
              <polygon points={revMattress.frontRight} fill="#CFC0A8" stroke={INK} strokeWidth="1.25" />
            </>
          );
        })()}

        {/* Sculpted organic cream linen duvet + side overhang skirts */}
        <path
          d={`M ${p(5.58, 0.48, 0.76).x} ${p(5.58, 0.48, 0.76).y}
              L ${p(3.96, 0.5, 0.78).x} ${p(3.96, 0.5, 0.78).y}
              L ${p(3.96, 0.32, 0.78).x} ${p(3.96, 0.32, 0.78).y}
              Q ${p(4.78, 0.3, 0.76).x} ${p(4.78, 0.3, 0.76).y}, ${p(5.58, 0.33, 0.76).x} ${p(5.58, 0.33, 0.76).y} Z`}
          fill="#D7C8B0"
          stroke={INK}
          strokeWidth="1.35"
        />
        <path
          d={`M ${p(3.96, 0.5, 0.78).x} ${p(3.96, 0.5, 0.78).y}
              L ${p(3.95, 0.47, 1.56).x} ${p(3.95, 0.47, 1.56).y}
              L ${p(3.94, 0.31, 1.58).x} ${p(3.94, 0.31, 1.58).y}
              Q ${p(3.94, 0.3, 1.18).x} ${p(3.94, 0.3, 1.18).y}, ${p(3.96, 0.32, 0.78).x} ${p(3.96, 0.32, 0.78).y} Z`}
          fill="#C9B89E"
          stroke={INK}
          strokeWidth="1.35"
        />
        <path
          d={`M ${p(5.58, 0.48, 0.76).x} ${p(5.58, 0.48, 0.76).y}
              Q ${p(4.78, 0.61, 0.74).x} ${p(4.78, 0.61, 0.74).y}, ${p(3.96, 0.5, 0.78).x} ${p(3.96, 0.5, 0.78).y}
              L ${p(3.95, 0.46, 2.35).x} ${p(3.95, 0.46, 2.35).y}
              Q ${p(4.78, 0.5, 2.41).x} ${p(4.78, 0.5, 2.41).y}, ${p(5.59, 0.42, 2.36).x} ${p(5.59, 0.42, 2.36).y} Z`}
          fill={url('rev-duvet')}
          stroke={INK}
          strokeWidth="1.6"
        />
        {/* Soft duvet rumple fold lines */}
        <path
          d={`M ${p(5.26, 0.52, 1.1).x} ${p(5.26, 0.52, 1.1).y}
              Q ${p(4.65, 0.58, 1.24).x} ${p(4.65, 0.58, 1.24).y}, ${p(4.12, 0.52, 1.38).x} ${p(4.12, 0.52, 1.38).y}`}
          fill="none"
          stroke="#B5A48C"
          strokeWidth="1.25"
          opacity="0.6"
        />

        {/* Soft contact shadow beneath draped terracotta blanket */}
        <path
          d={`M ${p(5.56, 0.49, 1.56).x} ${p(5.56, 0.49, 1.56).y}
              Q ${p(4.78, 0.58, 1.52).x} ${p(4.78, 0.58, 1.52).y}, ${p(3.96, 0.49, 1.58).x} ${p(3.96, 0.49, 1.58).y}
              L ${p(3.95, 0.21, 1.62).x} ${p(3.95, 0.21, 1.62).y}
              L ${p(3.95, 0.16, 2.28).x} ${p(3.95, 0.16, 2.28).y}
              L ${p(5.56, 0.38, 2.3).x} ${p(5.56, 0.38, 2.3).y} Z`}
          fill="#3A2218"
          opacity="0.18"
        />

        {/* Naturally draped terracotta throw — top cloth sheet */}
        <path
          d={`M ${p(5.59, 0.5, 1.63).x} ${p(5.59, 0.5, 1.63).y}
              Q ${p(4.78, 0.6, 1.57).x} ${p(4.78, 0.6, 1.57).y}, ${p(3.96, 0.52, 1.54).x} ${p(3.96, 0.52, 1.54).y}
              L ${p(3.95, 0.47, 2.27).x} ${p(3.95, 0.47, 2.27).y}
              Q ${p(4.78, 0.51, 2.36).x} ${p(4.78, 0.51, 2.36).y}, ${p(5.59, 0.43, 2.31).x} ${p(5.59, 0.43, 2.31).y} Z`}
          fill={url('rev-throw')}
          stroke={INK}
          strokeWidth="1.55"
        />
        {/* Flowing pleated cloth drape hanging over the visible left side rail */}
        <path
          d={`M ${p(3.96, 0.52, 1.54).x} ${p(3.96, 0.52, 1.54).y}
              L ${p(3.95, 0.47, 2.27).x} ${p(3.95, 0.47, 2.27).y}
              Q ${p(3.94, 0.3, 2.28).x} ${p(3.94, 0.3, 2.28).y}, ${p(3.93, 0.19, 2.24).x} ${p(3.93, 0.19, 2.24).y}
              Q ${p(3.94, 0.24, 2.08).x} ${p(3.94, 0.24, 2.08).y}, ${p(3.93, 0.18, 1.92).x} ${p(3.93, 0.18, 1.92).y}
              Q ${p(3.94, 0.25, 1.74).x} ${p(3.94, 0.25, 1.74).y}, ${p(3.94, 0.22, 1.56).x} ${p(3.94, 0.22, 1.56).y} Z`}
          fill={url('rev-drape')}
          stroke={INK}
          strokeWidth="1.45"
        />
        {/* Subtle oatmeal-cream woven stripe & pleat shadows */}
        <path
          d={`M ${p(5.46, 0.5, 1.88).x} ${p(5.46, 0.5, 1.88).y}
              Q ${p(4.78, 0.58, 1.86).x} ${p(4.78, 0.58, 1.86).y}, ${p(4.04, 0.52, 1.83).x} ${p(4.04, 0.52, 1.83).y}`}
          fill="none"
          stroke="#DFC8AC"
          strokeWidth="1.3"
          strokeDasharray="4 3"
          opacity="0.62"
        />
        <path
          d={`M ${p(3.95, 0.48, 1.78).x} ${p(3.95, 0.48, 1.78).y} L ${p(3.94, 0.23, 1.76).x} ${p(3.94, 0.23, 1.76).y}
              M ${p(3.95, 0.48, 2.04).x} ${p(3.95, 0.48, 2.04).y} L ${p(3.94, 0.21, 2.04).x} ${p(3.94, 0.21, 2.04).y}`}
          fill="none"
          stroke="#572417"
          strokeWidth="1.2"
          opacity="0.55"
        />
      </g>
    );
  }

  // ===========================================================================
  // 2D SANCTUARY VIEW — HERO HANDCRAFTED ALTBAU OAK BED & SCULPTED TEXTILES
  // Exact footprint: x 3.98..5.58, z 0.10..2.38 (preserving Lili & bedside ledge!)
  // ===========================================================================
  const p = isoA;

  // Bed wooden frame rails & headboard boxes (y: 0.14..0.30, raised on 4 tapered oak legs!)
  const frameBox = isoBoxFaces(p, 3.98, 0.14, 0.14, 5.58, 0.3, 2.38);
  const hbBox = isoBoxFaces(p, 3.96, 0.14, 0.08, 5.6, 1.0, 0.16);
  const hbCap = isoBoxFaces(p, 3.94, 0.985, 0.065, 5.62, 1.03, 0.175);
  const mattressBox = isoBoxFaces(p, 4.02, 0.28, 0.18, 5.54, 0.46, 2.34);

  // Pillow anchor centers matching the exact 3D sculpted layout
  const pilLPos = p(4.38, 0.67, 0.42);
  const pilRPos = p(5.12, 0.67, 0.47);
  const pilOchrePos = p(4.84, 0.71, 0.7);

  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        {/* Warm solid-oak wood gradients */}
        <linearGradient id={`${id}-oak-front`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#B8885A" />
          <stop offset="50%" stopColor="#A5754A" />
          <stop offset="100%" stopColor="#8F633C" />
        </linearGradient>
        <linearGradient id={`${id}-oak-side`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#946840" />
          <stop offset="100%" stopColor="#77502E" />
        </linearGradient>
        <linearGradient id={`${id}-oak-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D2A576" />
          <stop offset="100%" stopColor="#B8885A" />
        </linearGradient>

        {/* Cream linen fitted sheet & puffy duvet gradients */}
        <linearGradient id={`${id}-sheet`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5EEE1" />
          <stop offset="60%" stopColor="#EAE0CD" />
          <stop offset="100%" stopColor="#D8CBB4" />
        </linearGradient>
        <linearGradient id={`${id}-duvet-main`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#F4ECE0" />
          <stop offset="46%" stopColor="#E9DEC9" />
          <stop offset="85%" stopColor="#D8C9B0" />
          <stop offset="100%" stopColor="#C8B79C" />
        </linearGradient>
        <linearGradient id={`${id}-duvet-cuff`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#FAF4E9" />
          <stop offset="65%" stopColor="#EFE6D5" />
          <stop offset="100%" stopColor="#DDD0BA" />
        </linearGradient>
        <linearGradient id={`${id}-duvet-skirt`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DDD0B9" />
          <stop offset="100%" stopColor="#C2B196" />
        </linearGradient>

        {/* Pinched pillow gradients & soft center compression dents */}
        <linearGradient id={`${id}-pil-cream`} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor="#FAF5EA" />
          <stop offset="55%" stopColor="#EFE6D6" />
          <stop offset="100%" stopColor="#D7C9B3" />
        </linearGradient>
        <radialGradient id={`${id}-pil-dent`} cx="50%" cy="54%" r="55%">
          <stop offset="0%" stopColor="#BFAEA0" stopOpacity="0.46" />
          <stop offset="55%" stopColor="#CBBBA8" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FAF4E8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-pil-ochre`} x1="0.1" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#DCA253" />
          <stop offset="52%" stopColor="#C6893B" />
          <stop offset="100%" stopColor="#9E6726" />
        </linearGradient>
        <radialGradient id={`${id}-ochre-dent`} cx="48%" cy="54%" r="55%">
          <stop offset="0%" stopColor="#7C4C18" stopOpacity="0.44" />
          <stop offset="55%" stopColor="#945D20" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#DCA253" stopOpacity="0" />
        </radialGradient>

        {/* Terracotta woven wool-linen throw gradients */}
        <linearGradient id={`${id}-throw-top`} x1="0.1" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#BB634B" />
          <stop offset="48%" stopColor="#A44F39" />
          <stop offset="88%" stopColor="#8C3F2C" />
          <stop offset="100%" stopColor="#7B3524" />
        </linearGradient>
        <linearGradient id={`${id}-throw-drape`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#9A4834" />
          <stop offset="55%" stopColor="#823927" />
          <stop offset="100%" stopColor="#6D2E1F" />
        </linearGradient>

        <clipPath id={`${id}-hb-clip`}>
          <polygon points={hbBox.frontLeft} />
        </clipPath>
        <clipPath id={`${id}-rail-clip`}>
          <polygon points={frameBox.frontLeft} />
        </clipPath>
      </defs>

      {/* ============ 1. SOFT GROUND SHADOW UNDER RAISED WOOD FRAME ============ */}
      <polygon
        points={ptsStr([p(3.9, 0.01, 0.14), p(5.62, 0.01, 0.14), p(5.62, 0.01, 2.44), p(3.9, 0.01, 2.44)])}
        fill="#2C1C12"
        opacity="0.21"
      />
      <polygon
        points={ptsStr([p(3.96, 0.01, 0.2), p(5.56, 0.01, 0.2), p(5.56, 0.01, 2.38), p(3.96, 0.01, 2.38)])}
        fill="#24160D"
        opacity="0.16"
      />

      {/* ============ 2. HANDCRAFTED SOLID-OAK BED FRAME & PANELED HEADBOARD ============ */}
      {/* 4 tapered solid-oak legs lifting the frame gently off the floorboards */}
      {[
        [4.04, 0.18],
        [4.04, 2.32],
        [5.52, 2.32],
      ].map(([lx, lz], i) => {
        const top = p(lx, 0.16, lz);
        const bot = p(lx, 0.015, lz);
        return (
          <g key={i}>
            <ellipse cx={bot.x} cy={bot.y + 1.5} rx="6" ry="2.8" fill="#2A1B10" opacity="0.28" />
            <path
              d={`M ${top.x - 3.8} ${top.y} L ${top.x + 3.8} ${top.y} L ${bot.x + 2.6} ${bot.y} L ${bot.x - 2.6} ${bot.y} Z`}
              fill="#8D613B"
              stroke={INK}
              strokeWidth="1.25"
            />
          </g>
        );
      })}

      {/* Paneled solid-oak headboard with horizontal planks, dark reveal grooves & subtle grain */}
      <polygon points={hbBox.frontLeft} fill={url('oak-front')} stroke={INK} strokeWidth="1.65" />
      <polygon points={hbBox.frontRight} fill={url('oak-side')} stroke={INK} strokeWidth="1.65" />

      {/* Horizontal tongue-and-groove bevel shadow grooves + wood grain on headboard face */}
      <g clipPath={url('hb-clip')}>
        {[0.54, 0.76].map((hy, idx) => {
          const a = p(4.04, hy, 0.16);
          const b = p(5.52, hy, 0.16);
          return (
            <g key={idx}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#5F3D22" strokeWidth="1.5" opacity="0.72" />
              <line x1={a.x} y1={a.y + 1.4} x2={b.x} y2={b.y + 1.4} stroke="#DEB78B" strokeWidth="0.9" opacity="0.42" />
            </g>
          );
        })}
        {/* Subtle horizontal wood grain streaks */}
        {[0.38, 0.46, 0.62, 0.69, 0.84, 0.91].map((gy, idx) => {
          const a = p(4.02, gy, 0.16);
          const m = p(4.78, gy + (idx % 2 === 0 ? 0.012 : -0.01), 0.16);
          const b = p(5.54, gy, 0.16);
          return (
            <path
              key={idx}
              d={`M ${a.x} ${a.y} Q ${m.x} ${m.y}, ${b.x} ${b.y}`}
              fill="none"
              stroke="#6B4526"
              strokeWidth="0.85"
              opacity="0.28"
            />
          );
        })}
        {/* Left & right solid vertical corner stiles */}
        <line
          x1={p(4.05, 0.14, 0.16).x}
          y1={p(4.05, 0.14, 0.16).y}
          x2={p(4.05, 0.99, 0.16).x}
          y2={p(4.05, 0.99, 0.16).y}
          stroke="#5C3B20"
          strokeWidth="1.3"
          opacity="0.55"
        />
        <line
          x1={p(5.51, 0.14, 0.16).x}
          y1={p(5.51, 0.14, 0.16).y}
          x2={p(5.51, 0.99, 0.16).x}
          y2={p(5.51, 0.99, 0.16).y}
          stroke="#5C3B20"
          strokeWidth="1.3"
          opacity="0.55"
        />
      </g>

      {/* Overhanging chamfered solid-oak headboard top cap molding */}
      <polygon points={hbCap.frontLeft} fill="#B08154" stroke={INK} strokeWidth="1.4" />
      <polygon points={hbCap.frontRight} fill="#8C613A" stroke={INK} strokeWidth="1.4" />
      <polygon points={hbCap.top} fill={url('oak-top')} stroke={INK} strokeWidth="1.5" />

      {/* Mitered solid-oak side & foot rails (y: 0.14..0.30) */}
      <polygon points={frameBox.frontLeft} fill={url('oak-front')} stroke={INK} strokeWidth="1.65" />
      <polygon points={frameBox.frontRight} fill={url('oak-side')} stroke={INK} strokeWidth="1.65" />
      <g clipPath={url('rail-clip')}>
        {[0.19, 0.25].map((ry, idx) => {
          const a = p(4.0, ry, 2.38);
          const m = p(4.78, ry + (idx === 0 ? 0.008 : -0.008), 2.38);
          const b = p(5.56, ry, 2.38);
          return (
            <path
              key={idx}
              d={`M ${a.x} ${a.y} Q ${m.x} ${m.y}, ${b.x} ${b.y}`}
              fill="none"
              stroke="#684325"
              strokeWidth="0.9"
              opacity="0.34"
            />
          );
        })}
        {/* Subtle mitered corner post accent */}
        <line
          x1={p(4.05, 0.14, 2.38).x}
          y1={p(4.05, 0.14, 2.38).y}
          x2={p(4.05, 0.3, 2.38).x}
          y2={p(4.05, 0.3, 2.38).y}
          stroke="#5C3B20"
          strokeWidth="1.2"
          opacity="0.5"
        />
      </g>
      {/* Subtle grain line along the right-facing rail */}
      <line
        x1={p(5.58, 0.22, 0.22).x}
        y1={p(5.58, 0.22, 0.22).y}
        x2={p(5.58, 0.22, 2.32).x}
        y2={p(5.58, 0.22, 2.32).y}
        stroke="#5B391E"
        strokeWidth="0.9"
        opacity="0.35"
      />

      {/* ============ 3. RECESSED CREAM MATTRESS & FITTED LINEN SHEET ============ */}
      <polygon points={mattressBox.frontLeft} fill="#DFD3BF" stroke={INK} strokeWidth="1.35" />
      <polygon points={mattressBox.frontRight} fill="#CFC0A8" stroke={INK} strokeWidth="1.35" />
      <polygon points={mattressBox.top} fill={url('sheet')} stroke={INK} strokeWidth="1.45" />
      {/* Subtle perimeter piping welt seam on fitted cream mattress sheet */}
      <path
        d={`M ${p(4.02, 0.45, 0.2).x} ${p(4.02, 0.45, 0.2).y}
            L ${p(4.02, 0.45, 2.32).x} ${p(4.02, 0.45, 2.32).y}
            L ${p(5.54, 0.45, 2.32).x} ${p(5.54, 0.45, 2.32).y}`}
        fill="none"
        stroke="#B8A78E"
        strokeWidth="1.05"
        strokeDasharray="3.5 2.5"
        opacity="0.65"
      />
      {/* Soft contact shadow from headboard onto top edge of mattress */}
      <polygon
        points={ptsStr([p(4.02, 0.46, 0.18), p(5.54, 0.46, 0.18), p(5.54, 0.46, 0.38), p(4.02, 0.46, 0.38)])}
        fill="#4A3524"
        opacity="0.14"
      />

      {/* ============ 4. SCULPTED ORGANIC CREAM LINEN DUVET + TURNED-BACK CUFF ============ */}
      {/* Soft contact shadow where duvet overhangs onto foot & side rails */}
      <path
        d={`M ${p(3.94, 0.31, 0.84).x} ${p(3.94, 0.31, 0.84).y}
            L ${p(3.94, 0.31, 2.39).x} ${p(3.94, 0.31, 2.39).y}
            L ${p(5.58, 0.3, 2.39).x} ${p(5.58, 0.3, 2.39).y}
            L ${p(5.58, 0.39, 2.35).x} ${p(5.58, 0.39, 2.35).y}
            L ${p(3.98, 0.42, 2.35).x} ${p(3.98, 0.42, 2.35).y} Z`}
        fill="#3A2618"
        opacity="0.18"
      />

      {/* Hanging cream duvet foot skirt with soft wavy cloth hem */}
      <path
        d={`M ${p(3.96, 0.49, 2.37).x} ${p(3.96, 0.49, 2.37).y}
            Q ${p(4.42, 0.53, 2.4).x} ${p(4.42, 0.53, 2.4).y}, ${p(4.82, 0.51, 2.41).x} ${p(4.82, 0.51, 2.41).y}
            Q ${p(5.24, 0.49, 2.4).x} ${p(5.24, 0.49, 2.4).y}, ${p(5.59, 0.47, 2.37).x} ${p(5.59, 0.47, 2.37).y}
            L ${p(5.59, 0.32, 2.39).x} ${p(5.59, 0.32, 2.39).y}
            Q ${p(5.18, 0.3, 2.41).x} ${p(5.18, 0.3, 2.41).y}, ${p(4.78, 0.33, 2.41).x} ${p(4.78, 0.33, 2.41).y}
            Q ${p(4.36, 0.31, 2.4).x} ${p(4.36, 0.31, 2.4).y}, ${p(3.95, 0.34, 2.38).x} ${p(3.95, 0.34, 2.38).y} Z`}
        fill={url('duvet-skirt')}
        stroke={INK}
        strokeWidth="1.45"
      />

      {/* Hanging cream duvet right-facing side skirt (visible hero side in isoA!) */}
      <path
        d={`M ${p(5.58, 0.55, 0.82).x} ${p(5.58, 0.55, 0.82).y}
            L ${p(5.59, 0.47, 2.37).x} ${p(5.59, 0.47, 2.37).y}
            L ${p(5.6, 0.31, 2.38).x} ${p(5.6, 0.31, 2.38).y}
            Q ${p(5.6, 0.29, 1.98).x} ${p(5.6, 0.29, 1.98).y}, ${p(5.6, 0.32, 1.62).x} ${p(5.6, 0.32, 1.62).y}
            Q ${p(5.6, 0.3, 1.24).x} ${p(5.6, 0.3, 1.24).y}, ${p(5.59, 0.35, 0.84).x} ${p(5.59, 0.35, 0.84).y} Z`}
        fill={url('duvet-skirt')}
        stroke={INK}
        strokeWidth="1.45"
      />
      {/* Subtle vertical cloth fold shadows on hanging right cream duvet skirt */}
      <path
        d={`M ${p(5.59, 0.52, 1.14).x} ${p(5.59, 0.52, 1.14).y} L ${p(5.6, 0.32, 1.14).x} ${p(5.6, 0.32, 1.14).y}
            M ${p(5.59, 0.51, 1.44).x} ${p(5.59, 0.51, 1.44).y} L ${p(5.6, 0.31, 1.44).x} ${p(5.6, 0.31, 1.44).y}`}
        fill="none"
        stroke="#B3A085"
        strokeWidth="1.15"
        opacity="0.58"
      />

      {/* Hanging cream duvet left room-facing skirt (visible above terracotta throw) */}
      <path
        d={`M ${p(3.96, 0.56, 0.84).x} ${p(3.96, 0.56, 0.84).y}
            L ${p(3.95, 0.53, 1.62).x} ${p(3.95, 0.53, 1.62).y}
            L ${p(3.94, 0.33, 1.64).x} ${p(3.94, 0.33, 1.64).y}
            Q ${p(3.94, 0.31, 1.24).x} ${p(3.94, 0.31, 1.24).y}, ${p(3.95, 0.36, 0.86).x} ${p(3.95, 0.36, 0.86).y} Z`}
        fill={url('duvet-skirt')}
        stroke={INK}
        strokeWidth="1.4"
      />

      {/* Main lofty cream linen duvet surface */}
      <path
        d={`M ${p(3.96, 0.56, 0.84).x} ${p(3.96, 0.56, 0.84).y}
            Q ${p(4.42, 0.67, 0.74).x} ${p(4.42, 0.67, 0.74).y}, ${p(4.84, 0.68, 0.79).x} ${p(4.84, 0.68, 0.79).y}
            Q ${p(5.26, 0.64, 0.83).x} ${p(5.26, 0.64, 0.83).y}, ${p(5.58, 0.55, 0.82).x} ${p(5.58, 0.55, 0.82).y}
            L ${p(5.59, 0.47, 2.37).x} ${p(5.59, 0.47, 2.37).y}
            Q ${p(4.82, 0.52, 2.41).x} ${p(4.82, 0.52, 2.41).y}, ${p(3.96, 0.49, 2.37).x} ${p(3.96, 0.49, 2.37).y} Z`}
        fill={url('duvet-main')}
        stroke={INK}
        strokeWidth="1.65"
      />

      {/* Organic diagonal duvet creases & soft shaded cloth valleys */}
      <path
        d={`M ${p(4.18, 0.6, 1.18).x} ${p(4.18, 0.6, 1.18).y}
            Q ${p(4.62, 0.65, 1.32).x} ${p(4.62, 0.65, 1.32).y}, ${p(5.16, 0.6, 1.48).x} ${p(5.16, 0.6, 1.48).y}
            M ${p(4.06, 0.56, 1.34).x} ${p(4.06, 0.56, 1.34).y}
            Q ${p(4.42, 0.62, 1.45).x} ${p(4.42, 0.62, 1.45).y}, ${p(4.78, 0.63, 1.54).x} ${p(4.78, 0.63, 1.54).y}
            M ${p(4.84, 0.64, 1.14).x} ${p(4.84, 0.64, 1.14).y}
            Q ${p(5.18, 0.61, 1.26).x} ${p(5.18, 0.61, 1.26).y}, ${p(5.48, 0.55, 1.38).x} ${p(5.48, 0.55, 1.38).y}`}
        fill="none"
        stroke="#B9A78E"
        strokeWidth="1.25"
        opacity="0.65"
      />
      {/* Soft luminous fold-crest highlights beside the creases */}
      <path
        d={`M ${p(4.2, 0.62, 1.15).x} ${p(4.2, 0.62, 1.15).y}
            Q ${p(4.64, 0.67, 1.29).x} ${p(4.64, 0.67, 1.29).y}, ${p(5.14, 0.62, 1.44).x} ${p(5.14, 0.62, 1.44).y}`}
        fill="none"
        stroke="#FCF7EE"
        strokeWidth="1.4"
        opacity="0.58"
      />

      {/* Soft dark contact shadow tucked directly beneath the turned-back top duvet cuff */}
      <path
        d={`M ${p(3.98, 0.58, 1.12).x} ${p(3.98, 0.58, 1.12).y}
            Q ${p(4.44, 0.68, 1.07).x} ${p(4.44, 0.68, 1.07).y}, ${p(4.86, 0.7, 1.13).x} ${p(4.86, 0.7, 1.13).y}
            Q ${p(5.26, 0.66, 1.16).x} ${p(5.26, 0.66, 1.16).y}, ${p(5.56, 0.57, 1.13).x} ${p(5.56, 0.57, 1.13).y}
            L ${p(5.55, 0.56, 1.23).x} ${p(5.55, 0.56, 1.23).y}
            Q ${p(4.82, 0.67, 1.22).x} ${p(4.82, 0.67, 1.22).y}, ${p(3.99, 0.56, 1.21).x} ${p(3.99, 0.56, 1.21).y} Z`}
        fill="#4E3A28"
        opacity="0.16"
      />

      {/* Softly rolled turned-back cream linen cuff (asymmetric casual wave!) */}
      <path
        d={`M ${p(3.96, 0.57, 0.83).x} ${p(3.96, 0.57, 0.83).y}
            Q ${p(4.42, 0.7, 0.75).x} ${p(4.42, 0.7, 0.75).y}, ${p(4.84, 0.71, 0.81).x} ${p(4.84, 0.71, 0.81).y}
            Q ${p(5.26, 0.67, 0.84).x} ${p(5.26, 0.67, 0.84).y}, ${p(5.57, 0.56, 0.82).x} ${p(5.57, 0.56, 0.82).y}
            L ${p(5.56, 0.58, 1.12).x} ${p(5.56, 0.58, 1.12).y}
            Q ${p(5.22, 0.67, 1.14).x} ${p(5.22, 0.67, 1.14).y}, ${p(4.82, 0.7, 1.1).x} ${p(4.82, 0.7, 1.1).y}
            Q ${p(4.38, 0.67, 1.05).x} ${p(4.38, 0.67, 1.05).y}, ${p(3.98, 0.58, 1.11).x} ${p(3.98, 0.58, 1.11).y} Z`}
        fill={url('duvet-cuff')}
        stroke={INK}
        strokeWidth="1.45"
      />
      {/* Delicate cuff topstitch seam */}
      <path
        d={`M ${p(4.04, 0.6, 1.06).x} ${p(4.04, 0.6, 1.06).y}
            Q ${p(4.8, 0.69, 1.04).x} ${p(4.8, 0.69, 1.04).y}, ${p(5.48, 0.59, 1.07).x} ${p(5.48, 0.59, 1.07).y}`}
        fill="none"
        stroke="#C5B49A"
        strokeWidth="1"
        strokeDasharray="3 2.5"
        opacity="0.7"
      />

      {/* ============ 5. NATURALLY DRAPED TERRACOTTA BLANKET (TRUE FABRIC!) ============ */}
      {/* Soft contact shadow directly underneath the terracotta blanket on cream duvet & right drape */}
      <path
        d={`M ${p(3.94, 0.56, 1.52).x} ${p(3.94, 0.56, 1.52).y}
            Q ${p(4.78, 0.66, 1.56).x} ${p(4.78, 0.66, 1.56).y}, ${p(5.6, 0.54, 1.62).x} ${p(5.6, 0.54, 1.62).y}
            L ${p(5.63, 0.2, 1.66).x} ${p(5.63, 0.2, 1.66).y}
            L ${p(5.63, 0.16, 2.34).x} ${p(5.63, 0.16, 2.34).y}
            L ${p(3.91, 0.16, 2.31).x} ${p(3.91, 0.16, 2.31).y}
            L ${p(3.91, 0.22, 1.54).x} ${p(3.91, 0.22, 1.54).y} Z`}
        fill="#3A2116"
        opacity="0.22"
      />

      {/* Hanging room-facing left cloth drape */}
      <path
        d={`M ${p(3.95, 0.55, 1.55).x} ${p(3.95, 0.55, 1.55).y}
            L ${p(3.95, 0.49, 2.26).x} ${p(3.95, 0.49, 2.26).y}
            Q ${p(3.92, 0.34, 2.31).x} ${p(3.92, 0.34, 2.31).y}, ${p(3.91, 0.2, 2.27).x} ${p(3.91, 0.2, 2.27).y}
            Q ${p(3.93, 0.24, 2.13).x} ${p(3.93, 0.24, 2.13).y}, ${p(3.91, 0.18, 2.01).x} ${p(3.91, 0.18, 2.01).y}
            Q ${p(3.94, 0.25, 1.88).x} ${p(3.94, 0.25, 1.88).y}, ${p(3.91, 0.2, 1.74).x} ${p(3.91, 0.2, 1.74).y}
            Q ${p(3.94, 0.26, 1.63).x} ${p(3.94, 0.26, 1.63).y}, ${p(3.93, 0.24, 1.55).x} ${p(3.93, 0.24, 1.55).y} Z`}
        fill={url('throw-drape')}
        stroke={INK}
        strokeWidth="1.5"
      />

      {/* HERO VISIBLE RIGHT-SIDE HANGING CLOTH DRAPE — flowing gravity pleats & woven fringe! */}
      <path
        d={`M ${p(5.59, 0.53, 1.65).x} ${p(5.59, 0.53, 1.65).y}
            L ${p(5.59, 0.45, 2.31).x} ${p(5.59, 0.45, 2.31).y}
            Q ${p(5.63, 0.31, 2.34).x} ${p(5.63, 0.31, 2.34).y}, ${p(5.63, 0.19, 2.29).x} ${p(5.63, 0.19, 2.29).y}
            Q ${p(5.61, 0.24, 2.17).x} ${p(5.61, 0.24, 2.17).y}, ${p(5.64, 0.17, 2.05).x} ${p(5.64, 0.17, 2.05).y}
            Q ${p(5.61, 0.24, 1.92).x} ${p(5.61, 0.24, 1.92).y}, ${p(5.64, 0.19, 1.8).x} ${p(5.64, 0.19, 1.8).y}
            Q ${p(5.61, 0.26, 1.71).x} ${p(5.61, 0.26, 1.71).y}, ${p(5.61, 0.24, 1.64).x} ${p(5.61, 0.24, 1.64).y} Z`}
        fill={url('throw-drape')}
        stroke={INK}
        strokeWidth="1.5"
      />
      {/* Sculptural shaded pleat troughs & sunlit ridges on the visible right hanging drape */}
      <path
        d={`M ${p(5.6, 0.5, 1.81).x} ${p(5.6, 0.5, 1.81).y} Q ${p(5.63, 0.35, 1.82).x} ${p(5.63, 0.35, 1.82).y}, ${p(5.64, 0.19, 1.8).x} ${p(5.64, 0.19, 1.8).y}
            M ${p(5.6, 0.48, 2.04).x} ${p(5.6, 0.48, 2.04).y} Q ${p(5.63, 0.33, 2.07).x} ${p(5.63, 0.33, 2.07).y}, ${p(5.64, 0.17, 2.05).x} ${p(5.64, 0.17, 2.05).y}
            M ${p(5.6, 0.47, 2.21).x} ${p(5.6, 0.47, 2.21).y} Q ${p(5.62, 0.33, 2.24).x} ${p(5.62, 0.33, 2.24).y}, ${p(5.62, 0.21, 2.22).x} ${p(5.62, 0.21, 2.22).y}`}
        fill="none"
        stroke="#572417"
        strokeWidth="1.45"
        opacity="0.65"
      />
      <path
        d={`M ${p(5.6, 0.49, 1.92).x} ${p(5.6, 0.49, 1.92).y} Q ${p(5.62, 0.35, 1.93).x} ${p(5.62, 0.35, 1.93).y}, ${p(5.61, 0.24, 1.92).x} ${p(5.61, 0.24, 1.92).y}
            M ${p(5.6, 0.47, 2.15).x} ${p(5.6, 0.47, 2.15).y} Q ${p(5.62, 0.34, 2.16).x} ${p(5.62, 0.34, 2.16).y}, ${p(5.61, 0.24, 2.17).x} ${p(5.61, 0.24, 2.17).y}`}
        fill="none"
        stroke="#C46B52"
        strokeWidth="1.2"
        opacity="0.52"
      />
      {/* Delicate short oatmeal-cream woven fringe tassels along the visible right hanging hem */}
      <path
        d={`M ${p(5.63, 0.19, 2.29).x} ${p(5.63, 0.19, 2.29).y}
            Q ${p(5.61, 0.24, 2.17).x} ${p(5.61, 0.24, 2.17).y}, ${p(5.64, 0.17, 2.05).x} ${p(5.64, 0.17, 2.05).y}
            Q ${p(5.61, 0.24, 1.92).x} ${p(5.61, 0.24, 1.92).y}, ${p(5.64, 0.19, 1.8).x} ${p(5.64, 0.19, 1.8).y}
            Q ${p(5.61, 0.26, 1.71).x} ${p(5.61, 0.26, 1.71).y}, ${p(5.61, 0.24, 1.64).x} ${p(5.61, 0.24, 1.64).y}`}
        fill="none"
        stroke="#DFC6A6"
        strokeWidth="2.1"
        strokeDasharray="1.6 2.8"
        opacity="0.78"
      />

      {/* Shaded vertical pleat troughs & sunlit ridges in the hanging terracotta drape */}
      <path
        d={`M ${p(3.95, 0.53, 1.73).x} ${p(3.95, 0.53, 1.73).y} Q ${p(3.92, 0.36, 1.75).x} ${p(3.92, 0.36, 1.75).y}, ${p(3.91, 0.21, 1.74).x} ${p(3.91, 0.21, 1.74).y}
            M ${p(3.95, 0.52, 1.99).x} ${p(3.95, 0.52, 1.99).y} Q ${p(3.92, 0.34, 2.02).x} ${p(3.92, 0.34, 2.02).y}, ${p(3.91, 0.19, 2.01).x} ${p(3.91, 0.19, 2.01).y}
            M ${p(3.95, 0.5, 2.18).x} ${p(3.95, 0.5, 2.18).y} Q ${p(3.92, 0.34, 2.21).x} ${p(3.92, 0.34, 2.21).y}, ${p(3.91, 0.21, 2.21).x} ${p(3.91, 0.21, 2.21).y}`}
        fill="none"
        stroke="#572417"
        strokeWidth="1.4"
        opacity="0.62"
      />
      {/* Delicate short woven fringe tassels along hanging lower hem */}
      <path
        d={`M ${p(3.91, 0.2, 2.27).x} ${p(3.91, 0.2, 2.27).y}
            Q ${p(3.93, 0.24, 2.13).x} ${p(3.93, 0.24, 2.13).y}, ${p(3.91, 0.18, 2.01).x} ${p(3.91, 0.18, 2.01).y}
            Q ${p(3.94, 0.25, 1.88).x} ${p(3.94, 0.25, 1.88).y}, ${p(3.91, 0.2, 1.74).x} ${p(3.91, 0.2, 1.74).y}
            Q ${p(3.94, 0.26, 1.63).x} ${p(3.94, 0.26, 1.63).y}, ${p(3.93, 0.24, 1.55).x} ${p(3.93, 0.24, 1.55).y}`}
        fill="none"
        stroke="#DFC6A6"
        strokeWidth="2.1"
        strokeDasharray="1.6 3.0"
        opacity="0.72"
      />

      {/* Main draped terracotta blanket sheet across the lower third of the cream duvet */}
      <path
        d={`M ${p(3.95, 0.55, 1.55).x} ${p(3.95, 0.55, 1.55).y}
            Q ${p(4.42, 0.65, 1.55).x} ${p(4.42, 0.65, 1.55).y}, ${p(4.84, 0.67, 1.61).x} ${p(4.84, 0.67, 1.61).y}
            Q ${p(5.26, 0.63, 1.65).x} ${p(5.26, 0.63, 1.65).y}, ${p(5.59, 0.53, 1.65).x} ${p(5.59, 0.53, 1.65).y}
            L ${p(5.59, 0.45, 2.31).x} ${p(5.59, 0.45, 2.31).y}
            Q ${p(5.16, 0.49, 2.36).x} ${p(5.16, 0.49, 2.36).y}, ${p(4.78, 0.5, 2.34).x} ${p(4.78, 0.5, 2.34).y}
            Q ${p(4.36, 0.49, 2.32).x} ${p(4.36, 0.49, 2.32).y}, ${p(3.95, 0.49, 2.26).x} ${p(3.95, 0.49, 2.26).y} Z`}
        fill={url('throw-top')}
        stroke={INK}
        strokeWidth="1.55"
      />

      {/* Organic cloth ripples & subtle sunlit/shaded fold contours across the terracotta throw */}
      <path
        d={`M ${p(4.06, 0.57, 1.75).x} ${p(4.06, 0.57, 1.75).y}
            Q ${p(4.56, 0.65, 1.78).x} ${p(4.56, 0.65, 1.78).y}, ${p(5.06, 0.63, 1.86).x} ${p(5.06, 0.63, 1.86).y}
            Q ${p(5.36, 0.58, 1.9).x} ${p(5.36, 0.58, 1.9).y}, ${p(5.54, 0.52, 1.92).x} ${p(5.54, 0.52, 1.92).y}`}
        fill="none"
        stroke="#C97358"
        strokeWidth="1.6"
        opacity="0.58"
      />
      <path
        d={`M ${p(4.05, 0.56, 1.8).x} ${p(4.05, 0.56, 1.8).y}
            Q ${p(4.56, 0.63, 1.83).x} ${p(4.56, 0.63, 1.83).y}, ${p(5.08, 0.61, 1.92).x} ${p(5.08, 0.61, 1.92).y}
            Q ${p(5.36, 0.56, 1.95).x} ${p(5.36, 0.56, 1.95).y}, ${p(5.54, 0.5, 1.97).x} ${p(5.54, 0.5, 1.97).y}`}
        fill="none"
        stroke="#6B2C1E"
        strokeWidth="1.35"
        opacity="0.52"
      />
      {/* Subtle oatmeal-cream woven border accent stripe (matches 3D woven throw!) */}
      <path
        d={`M ${p(4.04, 0.54, 2.08).x} ${p(4.04, 0.54, 2.08).y}
            Q ${p(4.78, 0.59, 2.13).x} ${p(4.78, 0.59, 2.13).y}, ${p(5.5, 0.5, 2.16).x} ${p(5.5, 0.5, 2.16).y}`}
        fill="none"
        stroke="#E4CBB0"
        strokeWidth="1.35"
        strokeDasharray="4.5 3"
        opacity="0.58"
      />
      {/* Soft front-lip turn-under edge shading */}
      <path
        d={polyPath([
          p(3.95, 0.49, 2.26),
          p(4.78, 0.5, 2.34),
          p(5.59, 0.45, 2.31),
          p(5.58, 0.41, 2.33),
          p(4.78, 0.46, 2.36),
          p(3.95, 0.45, 2.28),
        ])}
        fill="#6D2E1F"
        opacity="0.45"
      />

      {/* ============ 6. 3 HANDCRAFTED PINCHED-CORNER PILLOWS WITH SEAMS & COMPRESSION ============ */}
      <HandcraftedPillow
        cx={pilLPos.x}
        cy={pilLPos.y}
        rx={35}
        ry={18}
        rot={23}
        fillUrl={url('pil-cream')}
        shadeUrl={url('pil-dent')}
        seamStroke="#B7A58C"
        creaseStroke="#9B876D"
        shadowOffsetY={7}
        dimpleShiftX={3}
      />
      <HandcraftedPillow
        cx={pilRPos.x}
        cy={pilRPos.y}
        rx={35}
        ry={18.5}
        rot={20}
        fillUrl={url('pil-cream')}
        shadeUrl={url('pil-dent')}
        seamStroke="#B7A58C"
        creaseStroke="#9B876D"
        shadowOffsetY={7}
        dimpleShiftX={-4}
      />
      <HandcraftedPillow
        cx={pilOchrePos.x}
        cy={pilOchrePos.y}
        rx={24.5}
        ry={14.5}
        rot={17}
        fillUrl={url('pil-ochre')}
        shadeUrl={url('ochre-dent')}
        seamStroke="#8C591E"
        creaseStroke="#784915"
        shadowOffsetY={6}
        dimpleShiftX={-1}
      />
    </g>
  );
};
