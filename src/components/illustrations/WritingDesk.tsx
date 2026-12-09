import React, { useId } from 'react';
import { isoA, isoBoxFaces, ptsStr } from '../../lib/iso';
import { DeskFabricLamp } from './LightingFixtures';

const INK = '#3A2E26';

/**
 * Handcrafted Lived-In Writing Desk & Personal Objects (2D Editorial Gouache — Sanctuary View)
 *
 * Mirrors writingDesk3d.ts 1-to-1 in isometric projection (isoA):
 *  - Multi-plank solid European oak desk (chamfered top, natural wood grain & plank seams,
 *    recessed apron + 2 slim drawers with brass bar pulls, splayed tapered legs with brass ferrules & stretchers)
 *  - Stitched charcoal-taupe wool felt desk blotter mat
 *  - Refined studio monitor (slim bezel, sculpted aluminum L-stand, isometric warm personal desktop screen)
 *    + compact minimalist keyboard with terracotta Esc accent
 *  - Signature open indigo-linen diary (visible stacked paper page edges, arched open cream pages with
 *    German/English & RTL Persian script, draped fishtail terracotta ribbon bookmark, brass fountain pen)
 *  - Handcrafted speckled stoneware coffee mug on cork coaster (realistic hollow rim thickness,
 *    raw clay foot, sculpted D-handle, dark coffee surface & animated rising steam)
 *  - Intimate left-side details: wheel-thrown terracotta pen cup with pencils, leaning Mainufer Polaroid
 *    in tiny brass stand, and stack of 2 pocket poetry books
 *  - Preserves DeskFabricLamp at exact (2.22, 0.78, 0.18)
 */
export const WritingDesk: React.FC<{ lampGlow: number }> = ({ lampGlow }) => {
  const uid = useId();
  const p = isoA;

  // Desk structural faces (exact footprint x: 1.00..2.38, z: 0.06..0.74, top y = 0.78)
  const deskTop = isoBoxFaces(p, 1.0, 0.748, 0.06, 2.38, 0.78, 0.74);
  const apron = isoBoxFaces(p, 1.06, 0.642, 0.11, 2.32, 0.748, 0.722);

  // Monitor isometric screen corners (facing +Z, mounted cleanly at x: 1.25..1.83, y: 0.94..1.26, z: 0.19)
  const monTL = p(1.26, 1.255, 0.2);
  const monTR = p(1.82, 1.255, 0.2);
  const monBR = p(1.82, 0.94, 0.2);
  const monBL = p(1.26, 0.94, 0.2);
  const screenMatrix = `matrix(${((monTR.x - monTL.x) / 160).toFixed(4)} ${((monTR.y - monTL.y) / 160).toFixed(4)} ${((monBL.x - monTL.x) / 92).toFixed(4)} ${((monBL.y - monTL.y) / 92).toFixed(4)} ${monTL.x} ${monTL.y})`;

  // Left pocket poetry book stack (2 tilted volumes at x ~ 1.15, z ~ 0.50)
  const bookBot = isoBoxFaces(p, 1.06, 0.78, 0.4, 1.21, 0.806, 0.6);
  const bookTop = isoBoxFaces(p, 1.075, 0.806, 0.415, 1.205, 0.828, 0.595);

  // Helper for tapered leg polygon with brass foot ferrule
  const renderLeg = (lx: number, lz: number, splayX: number, splayZ: number, key: string) => {
    const top = p(lx, 0.7, lz);
    const mid = p(lx + splayX * 0.88, 0.08, lz + splayZ * 0.88);
    const bot = p(lx + splayX, 0.01, lz + splayZ);
    return (
      <g key={key}>
        <line x1={top.x} y1={top.y} x2={mid.x} y2={mid.y} stroke={INK} strokeWidth="7.4" strokeLinecap="round" />
        <line x1={top.x} y1={top.y} x2={mid.x} y2={mid.y} stroke="#9E7148" strokeWidth="5.2" strokeLinecap="round" />
        <line x1={top.x - 1} y1={top.y} x2={mid.x - 0.6} y2={mid.y} stroke="#C69666" strokeWidth="1.4" opacity="0.65" />
        {/* Warm brushed-brass foot ferrule */}
        <line x1={mid.x} y1={mid.y} x2={bot.x} y2={bot.y} stroke={INK} strokeWidth="6.2" strokeLinecap="round" />
        <line x1={mid.x} y1={mid.y} x2={bot.x} y2={bot.y} stroke="#CCA058" strokeWidth="4.2" strokeLinecap="round" />
      </g>
    );
  };

  // Coordinates of key desktop personal objects
  const penCupPos = p(1.11, 0.78, 0.2);
  const polaroidPos = p(1.22, 0.78, 0.25);
  const mugPos = p(1.91, 0.78, 0.29);
  const diaryPos = p(2.06, 0.78, 0.53);

  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-oak-top`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor="#D4A777" />
          <stop offset="48%" stopColor="#C89968" />
          <stop offset="100%" stopColor="#B88757" />
        </linearGradient>
        <linearGradient id={`${uid}-screen-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2F3B4D" />
          <stop offset="56%" stopColor="#5B5C66" />
          <stop offset="86%" stopColor="#B07D5D" />
          <stop offset="100%" stopColor="#DAA87B" />
        </linearGradient>
        <linearGradient id={`${uid}-mug-glaze`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5ECE0" />
          <stop offset="72%" stopColor="#E9DCC6" />
          <stop offset="76%" stopColor="#B87A56" />
          <stop offset="100%" stopColor="#9B6141" />
        </linearGradient>
        <clipPath id={`${uid}-top-clip`}>
          <polygon points={deskTop.top} />
        </clipPath>
        <clipPath id={`${uid}-screen-clip`}>
          <polygon points={ptsStr([monTL, monTR, monBR, monBL])} />
        </clipPath>
      </defs>

      {/* ============ 1. FLOOR SHADOW, SPLAYED LEGS, STRETCHERS & UNDER-DESK DRAWERS ============ */}
      <polygon
        points={ptsStr([p(0.96, 0.01, 0.06), p(2.42, 0.01, 0.06), p(2.42, 0.01, 0.78), p(0.96, 0.01, 0.78)])}
        fill="rgba(42, 28, 18, 0.2)"
      />

      {/* Rear legs + left/right oak side stretchers */}
      {renderLeg(1.08, 0.14, -0.04, -0.03, 'leg-bl')}
      {renderLeg(2.3, 0.14, 0.04, -0.03, 'leg-br')}

      {/* Slim side stretchers connecting rear & front legs */}
      <line
        x1={p(1.05, 0.24, 0.12).x}
        y1={p(1.05, 0.24, 0.12).y}
        x2={p(1.05, 0.24, 0.68).x}
        y2={p(1.05, 0.24, 0.68).y}
        stroke="#8B603A"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <line
        x1={p(2.33, 0.24, 0.12).x}
        y1={p(2.33, 0.24, 0.12).y}
        x2={p(2.33, 0.24, 0.68).x}
        y2={p(2.33, 0.24, 0.68).y}
        stroke="#7E5532"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Recessed oak apron & 2 slim front writing drawers with brushed-brass bar pulls */}
      <polygon points={apron.frontLeft} fill="#8E623C" stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
      <polygon points={apron.frontRight} fill="#A3744A" stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />

      {/* Two recessed drawer faces on the front-left (+Z) apron plane */}
      {[
        [1.09, 1.66],
        [1.72, 2.29],
      ].map(([dx0, dx1], idx) => {
        const dFace = [
          p(dx0, 0.652, 0.724),
          p(dx1, 0.652, 0.724),
          p(dx1, 0.732, 0.724),
          p(dx0, 0.732, 0.724),
        ];
        const midX = (dx0 + dx1) / 2;
        const pL = p(midX - 0.055, 0.692, 0.732);
        const pR = p(midX + 0.055, 0.692, 0.732);
        return (
          <g key={idx}>
            <polygon points={ptsStr(dFace)} fill="#AE7E52" stroke="#5A3D24" strokeWidth="1.2" strokeLinejoin="round" />
            <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y} stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <line x1={pL.x} y1={pL.y} x2={pR.x} y2={pR.y} stroke="#D8AE62" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      })}

      {/* Front splayed legs */}
      {renderLeg(1.08, 0.66, -0.04, 0.03, 'leg-fl')}
      {renderLeg(2.3, 0.66, 0.04, 0.03, 'leg-fr')}

      {/* ============ 2. MULTI-PLANK SOLID EUROPEAN OAK TABLETOP WITH CHAMFERED BEVEL ============ */}
      <polygon points={deskTop.frontLeft} fill="#9D6E44" stroke={INK} strokeWidth="1.55" strokeLinejoin="round" />
      <polygon points={deskTop.frontRight} fill="#B38355" stroke={INK} strokeWidth="1.55" strokeLinejoin="round" />
      <polygon points={deskTop.top} fill={`url(#${uid}-oak-top)`} stroke={INK} strokeWidth="1.75" strokeLinejoin="round" />

      {/* Clipped natural oak multi-plank joinery seams, wood grain & soft sunlit lip bevel */}
      <g clipPath={`url(#${uid}-top-clip)`}>
        {/* 4 solid joined oak boards along X */}
        {[0.23, 0.4, 0.57].map((pz, idx) => {
          const a = p(1.0, 0.78, pz);
          const b = p(2.38, 0.78, pz);
          return <line key={idx} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#7B5230" strokeWidth="0.95" opacity="0.42" />;
        })}
        {/* Subtle organic oak wood grain streaks */}
        {[0.14, 0.31, 0.49, 0.65].map((gz, idx) => {
          const a = p(1.04, 0.78, gz);
          const m = p(1.68, 0.78, gz + (idx % 2 === 0 ? 0.025 : -0.02));
          const b = p(2.34, 0.78, gz);
          return (
            <path
              key={idx}
              d={`M ${a.x} ${a.y} Q ${m.x} ${m.y} ${b.x} ${b.y}`}
              fill="none"
              stroke="#8B5E36"
              strokeWidth="0.85"
              opacity="0.24"
            />
          );
        })}
        {/* Subtle sunlit highlight along the front beveled rim */}
        <line
          x1={p(1.01, 0.78, 0.735).x}
          y1={p(1.01, 0.78, 0.735).y}
          x2={p(2.37, 0.78, 0.735).x}
          y2={p(2.37, 0.78, 0.735).y}
          stroke="#F5DFBA"
          strokeWidth="1.35"
          opacity="0.52"
        />
      </g>

      {/* ============ 3. STITCHED CHARCOAL-TAUPE WOOL FELT DESK BLOTTER MAT ============ */}
      <polygon
        points={ptsStr([p(1.28, 0.783, 0.28), p(1.82, 0.783, 0.28), p(1.82, 0.783, 0.62), p(1.28, 0.783, 0.62)])}
        fill="#575049"
        stroke={INK}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <polygon
        points={ptsStr([p(1.305, 0.784, 0.302), p(1.795, 0.784, 0.302), p(1.795, 0.784, 0.598), p(1.305, 0.784, 0.598)])}
        fill="none"
        stroke="#C4B094"
        strokeWidth="0.85"
        strokeDasharray="3.5 2.5"
        opacity="0.58"
      />

      {/* ============ 4. LEFT PERSONAL DETAILS: POLAROID, TERRACOTTA PEN CUP & POCKET BOOKS ============ */}

      {/* 4a. Leaning Mainufer Sunset Polaroid Print in Mini Brass Clip Stand */}
      <g transform={`translate(${polaroidPos.x}, ${polaroidPos.y})`}>
        <ellipse cx="0" cy="1.5" rx="5.5" ry="2.4" fill="rgba(42, 28, 18, 0.2)" />
        <g transform="rotate(6)">
          <rect x="-5.5" y="-14.5" width="11" height="13.5" rx="1" fill="#F8F2E6" stroke={INK} strokeWidth="1" />
          <rect x="-4.1" y="-13.1" width="8.2" height="8.4" fill="#B87A5B" />
          <rect x="-4.1" y="-13.1" width="8.2" height="4.2" fill="#465C74" />
          <rect x="-4.1" y="-6.6" width="8.2" height="2" fill="#2A2A35" />
          <line x1="-2.8" y1="-2.7" x2="2.6" y2="-2.5" stroke="#857564" strokeWidth="0.7" />
        </g>
        {/* Tiny brushed-brass stand clip at base */}
        <rect x="-2.4" y="-1.6" width="4.8" height="2.4" rx="0.8" fill="#CCA058" stroke={INK} strokeWidth="0.8" />
      </g>

      {/* 4b. Wheel-Thrown Terracotta Ceramic Pen Cup + Pencils & Fineliner */}
      <g transform={`translate(${penCupPos.x}, ${penCupPos.y})`}>
        <ellipse cx="0.6" cy="2" rx="6.6" ry="3" fill="rgba(42, 28, 18, 0.22)" />
        {/* Tilted cedar pencil + eraser, forest fineliner & dark pen rising from cup */}
        <line x1="-2" y1="-8" x2="-5.4" y2="-18.5" stroke="#D5A349" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="-5.6" cy="-19.1" r="1.1" fill="#D78E81" />
        <line x1="1.6" y1="-8" x2="4.6" y2="-17.8" stroke="#395543" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="0.2" y1="-8" x2="0.8" y2="-16.8" stroke="#2D2A28" strokeWidth="1.5" strokeLinecap="round" />
        {/* Wheel-thrown terracotta clay cup body */}
        <path
          d="M -4.8 0.5 C -5.8 -3.5, -5.6 -8.5, -4.9 -11.5 L 4.9 -11.5 C 5.6 -8.5, 5.8 -3.5, 4.8 0.5 Q 0 2.6, -4.8 0.5 Z"
          fill="#AE6348"
          stroke={INK}
          strokeWidth="1.15"
        />
        <ellipse cx="0" cy="-11.5" rx="4.9" ry="2.1" fill="#7D432E" stroke={INK} strokeWidth="1" />
        <path d="M -3 -8.5 Q 0 -7.4, 3 -8.5" fill="none" stroke="#C77D60" strokeWidth="0.7" opacity="0.65" />
      </g>

      {/* 4c. Small Stack of Two Well-Loved Pocket Poetry Books */}
      <g>
        {/* Bottom forest-green pocket paperback */}
        <polygon points={bookBot.frontLeft} fill="#EFE2C8" stroke={INK} strokeWidth="1" />
        <polygon points={bookBot.frontRight} fill="#2F4639" stroke={INK} strokeWidth="1.1" />
        <polygon points={bookBot.top} fill="#3E5949" stroke={INK} strokeWidth="1.15" strokeLinejoin="round" />
        {/* Top ochre pocket poetry volume */}
        <polygon points={bookTop.frontLeft} fill="#F2E6CE" stroke={INK} strokeWidth="1" />
        <polygon points={bookTop.frontRight} fill="#AD7634" stroke={INK} strokeWidth="1.1" />
        <polygon points={bookTop.top} fill="#CE9347" stroke={INK} strokeWidth="1.15" strokeLinejoin="round" />
        {/* Subtle title band on top cover */}
        <line
          x1={p(1.11, 0.829, 0.47).x}
          y1={p(1.11, 0.829, 0.47).y}
          x2={p(1.17, 0.829, 0.47).x}
          y2={p(1.17, 0.829, 0.47).y}
          stroke="#F7EBD5"
          strokeWidth="1.5"
          opacity="0.78"
        />
      </g>

      {/* ============ 5. REFINED STUDIO MONITOR + SCULPTED STAND + COMPACT KEYBOARD ============ */}
      {/* Sculpted brushed-aluminum weighted foot & angled stand column */}
      <polygon
        points={ptsStr([p(1.43, 0.784, 0.14), p(1.65, 0.784, 0.14), p(1.65, 0.784, 0.27), p(1.43, 0.784, 0.27)])}
        fill="#B6AEA4"
        stroke={INK}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <polygon
        points={ptsStr([p(1.51, 0.79, 0.18), p(1.57, 0.79, 0.18), p(1.57, 0.96, 0.18), p(1.51, 0.96, 0.18)])}
        fill="#A49C92"
        stroke={INK}
        strokeWidth="1.2"
      />

      {/* Slim-bezel anodized charcoal display housing + metallic chin bar */}
      <polygon
        points={ptsStr([p(1.24, 1.27, 0.195), p(1.84, 1.27, 0.195), p(1.84, 0.915, 0.195), p(1.24, 0.915, 0.195)])}
        fill="#2A2725"
        stroke={INK}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <polygon
        points={ptsStr([p(1.245, 0.94, 0.198), p(1.835, 0.94, 0.198), p(1.835, 0.918, 0.198), p(1.245, 0.918, 0.198)])}
        fill="#ADA69C"
        stroke={INK}
        strokeWidth="0.9"
      />

      {/* Cozy Personal Desktop Screen mapped into exact isometric perspective */}
      <g clipPath={`url(#${uid}-screen-clip)`}>
        <g transform={screenMatrix}>
          <rect x="0" y="0" width="160" height="92" fill={`url(#${uid}-screen-sky)`} />
          {/* Subtle top bar */}
          <rect x="0" y="0" width="160" height="6" fill="rgba(26,28,34,0.55)" />
          {/* Open warm cream writing notes window */}
          <rect x="11" y="12" width="76" height="62" rx="2" fill="#F8F1E3" />
          <rect x="11" y="12" width="76" height="7" fill="#E8DDCA" />
          <circle cx="15.5" cy="15.5" r="1.2" fill="#C96D55" />
          <circle cx="19.5" cy="15.5" r="1.2" fill="#D6A44E" />
          <circle cx="23.5" cy="15.5" r="1.2" fill="#6E8F6B" />
          <rect x="17" y="24" width="32" height="2.6" fill="#3B3028" />
          {[31, 37, 43, 49, 55, 61].map((ly, i) => (
            <rect key={i} x="17" y={ly} width={i === 3 ? 38 : 56 - (i % 2) * 8} height="1.7" fill="#9A8978" />
          ))}
          {/* Secondary warm photo preview card */}
          <rect x="95" y="18" width="54" height="48" rx="2" fill="#252321" />
          <rect x="98" y="21" width="48" height="34" fill="#C8865D" />
          <rect x="98" y="21" width="48" height="18" fill="#41586E" />
          <rect x="103" y="40" width="9" height="15" fill="#26252B" />
          <rect x="114" y="34" width="11" height="21" fill="#26252B" />
          <rect x="128" y="42" width="13" height="13" fill="#26252B" />
          {/* Minimal dock */}
          <rect x="56" y="82" width="48" height="6" rx="2" fill="rgba(26,24,22,0.58)" />
        </g>
        {/* Soft warm night sheen over screen when room darkens */}
        <polygon
          points={ptsStr([monTL, monTR, monBR, monBL])}
          fill="#FFE8C2"
          opacity={0.04 + lampGlow * 0.14}
        />
      </g>
      {/* Tiny warm power LED dot */}
      <circle cx={p(1.8, 0.928, 0.2).x} cy={p(1.8, 0.928, 0.2).y} r="1.2" fill="#E8BC74" />

      {/* Compact Low-Profile Minimalist Keyboard on the Wool Felt Mat */}
      <g>
        <polygon
          points={ptsStr([p(1.38, 0.79, 0.41), p(1.7, 0.79, 0.41), p(1.7, 0.786, 0.525), p(1.38, 0.786, 0.525)])}
          fill="#B6AEA3"
          stroke={INK}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Crisp keycap rows */}
        {[0.43, 0.456, 0.482, 0.506].map((kz, row) => {
          const a = p(1.405, 0.793, kz);
          const b = p(1.675, 0.793, kz);
          return (
            <line
              key={row}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#F3EBDD"
              strokeWidth="2.1"
              strokeDasharray={row === 3 ? '5 2 14 2 5' : '3.2 1.6'}
            />
          );
        })}
        {/* Terracotta Esc accent key on top-left corner */}
        <circle cx={p(1.41, 0.794, 0.428).x} cy={p(1.41, 0.794, 0.428).y} r="1.5" fill="#B85C43" />
      </g>

      {/* ============ 6. HANDCRAFTED STONEWARE COFFEE MUG + CORK COASTER + HANDLE + STEAM ============ */}
      <g transform={`translate(${mugPos.x}, ${mugPos.y})`}>
        {/* Soft contact shadow + round woven cork coaster */}
        <ellipse cx="0.8" cy="2.2" rx="7.8" ry="3.7" fill="rgba(42, 28, 18, 0.22)" />
        <ellipse cx="0" cy="1" rx="7.1" ry="3.3" fill="#A2794E" stroke={INK} strokeWidth="1" />
        <ellipse cx="0" cy="0.3" rx="6.5" ry="2.8" fill="#B58B5E" />

        {/* Sculpted ceramic D-handle (angled cleanly right!) */}
        <path
          d="M 4.6 -8.8 C 9.4 -9.2, 9.8 -3.4, 4.6 -2.6"
          fill="none"
          stroke={INK}
          strokeWidth="3.3"
          strokeLinecap="round"
        />
        <path
          d="M 4.6 -8.8 C 9.4 -9.2, 9.8 -3.4, 4.6 -2.6"
          fill="none"
          stroke="#EFE4D1"
          strokeWidth="1.75"
          strokeLinecap="round"
        />

        {/* Speckled stoneware cup body with raw terracotta unglazed clay foot */}
        <path
          d="M -5.4 -10.8 C -6 -6.5, -5.8 -2.2, -4.8 0.2 Q 0 2.4, 4.8 0.2 C 5.8 -2.2, 6 -6.5, 5.4 -10.8 Z"
          fill={`url(#${uid}-mug-glaze)`}
          stroke={INK}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Delicate ceramic speckles */}
        <g fill="#7A5A3E" opacity="0.48">
          <circle cx="-2.4" cy="-6.8" r="0.55" />
          <circle cx="1.8" cy="-5.2" r="0.5" />
          <circle cx="-0.4" cy="-3.6" r="0.55" />
          <circle cx="2.8" cy="-8.2" r="0.45" />
        </g>

        {/* Realistic thick ceramic drinking rim + hollow inner dark coffee/chai pool */}
        <ellipse cx="0" cy="-10.8" rx="5.5" ry="2.4" fill="#F6EFE2" stroke={INK} strokeWidth="1.1" />
        <ellipse cx="0" cy="-10.5" rx="4.1" ry="1.65" fill="#462616" />
        <path d="M -2.2 -10.7 Q 0 -11.4, 2.2 -10.7" fill="none" stroke="#85583B" strokeWidth="0.65" opacity="0.6" />

        {/* Subtle gently rising staggered coffee steam wisps */}
        <path
          className="tea-steam"
          d="M -1.8 -13.2 Q 1.6 -18.5 -1.4 -24.2"
          fill="none"
          stroke="#FFF9EE"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          className="tea-steam"
          style={{ animationDelay: '3.2s' }}
          d="M 1.9 -12.6 Q 5.1 -17.6 1.7 -23.0"
          fill="none"
          stroke="#FFF9EE"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </g>

      {/* ============ 7. SIGNATURE OPEN INDIGO-LINEN DIARY + STACKED PAPER EDGES + SILK RIBBON + BRASS PEN ============ */}
      <g transform={`translate(${diaryPos.x}, ${diaryPos.y})`}>
        {/* Soft grounding desk shadow */}
        <polygon points="-28,1 3,-15 31,1 0,16" fill="rgba(42, 28, 18, 0.22)" />

        {/* Textured Indigo-Slate Linen Hardcover Board (visible overhang) */}
        <polygon points="-27,-1 3,-16 30,-1 0,14" fill="#2E435A" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        {/* Fine hardcover thickness edge along bottom sides */}
        <polygon points="-27,-1 0,14 0,16.5 -27,1.5" fill="#223346" stroke={INK} strokeWidth="1.1" />
        <polygon points="0,14 30,-1 30,1.5 0,16.5" fill="#3A526D" stroke={INK} strokeWidth="1.1" />

        {/* Visible Thick Stacked Cream Paper Edges (left & right page blocks with horizontal sheet striations!) */}
        <polygon points="-23.5,-2.5 -1,10 -1,13 -23.5,0.5" fill="#E9DBC0" stroke={INK} strokeWidth="0.95" />
        <polygon points="-1,10 25.5,-2.8 25.5,0.2 -1,13" fill="#DFCEA9" stroke={INK} strokeWidth="0.95" />
        <line x1="-22" y1="-0.8" x2="-2.2" y2="10.4" stroke="#B6A385" strokeWidth="0.65" />
        <line x1="0.8" y1="10.4" x2="24" y2="-0.8" stroke="#A69374" strokeWidth="0.65" />

        {/* Naturally Arched Open Left & Right Cream Laid-Paper Spread */}
        <path
          d="M -23.5 -2.5 C -17 -9.5, -8 -12.5, 2.5 -14 C -2 -7.5, -1.5 -1, -1 10 C -9.5 6.5, -17.5 2.5, -23.5 -2.5 Z"
          fill="#FCF5E6"
          stroke={INK}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          d="M 2.5 -14 C 12 -11, 20.5 -7.5, 25.5 -2.8 C 17.5 2, 9 6.5, -1 10 C -1.5 -1, -2 -7.5, 2.5 -14 Z"
          fill="#F7EEDB"
          stroke={INK}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* Soft center spine gutter shadow */}
        <path d="M 2.5 -14 Q -0.5 -2, -1 10" fill="none" stroke="#B29D80" strokeWidth="1.8" opacity="0.65" />

        {/* Delicate German/English script lines on left page + flowing Persian RTL lines on right page */}
        <g stroke="#6D5E50" strokeWidth="0.85" strokeLinecap="round" opacity="0.72">
          <path d="M -16 -3.8 L -6.5 -8.5 M -13.5 -1.4 L -4.2 -6 M -10.8 1 L -3.5 -2.6" />
          <path d="M 4.5 -8.8 L 14 -4.6 M 3.2 -5.8 L 15.5 -0.8 M 2.5 -2.8 L 12 1" />
        </g>
        {/* Subtle terracotta header date flourish */}
        <line x1="-15.5" y1="-6.4" x2="-10.5" y2="-8.8" stroke="#A65A42" strokeWidth="1.1" strokeLinecap="round" opacity="0.82" />
        <line x1="10.5" y1="-8.2" x2="15.8" y2="-5.8" stroke="#A65A42" strokeWidth="1.1" strokeLinecap="round" opacity="0.82" />

        {/* Draped Terracotta-Silk Ribbon Bookmark cascading from spine gutter over front edge with fishtail notch */}
        <path
          d="M -0.4 3.5 C -0.2 9, 1.5 13.5, 4.2 21.8 L 7.4 17.8 L 9.8 22.2 C 7.6 14.5, 5.2 9.5, 3.2 4.2 Z"
          fill="#BA553D"
          stroke={INK}
          strokeWidth="0.95"
          strokeLinejoin="round"
        />

        {/* Brushed-brass fountain pen resting diagonally beside the open notebook */}
        <g transform="translate(21, 9) rotate(-32)">
          <line x1="-9" y1="0.8" x2="9" y2="0.8" stroke="rgba(42, 28, 18, 0.24)" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="-9" y1="0" x2="5.5" y2="0" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="-9" y1="0" x2="5.5" y2="0" stroke="#D4AA5E" strokeWidth="1.9" strokeLinecap="round" />
          <line x1="5.5" y1="0" x2="8.8" y2="0" stroke="#2D2926" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="9.6" cy="0" r="0.8" fill="#E3BE72" />
        </g>
      </g>

      {/* ============ 8. EXISTING REFINED CERAMIC & PLEATED-LINEN DESK LAMP ============ */}
      <DeskFabricLamp x={p(2.22, 0.78, 0.18).x} y={p(2.22, 0.78, 0.18).y} lampGlow={lampGlow} />
    </g>
  );
};
