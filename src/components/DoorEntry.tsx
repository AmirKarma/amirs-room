import React, { useEffect, useRef, useState } from 'react';
import { TIME_PHASES, type TimePhase } from '../lib/frankfurtTime';

interface DoorEntryProps {
  timePhase: TimePhase;
  frankfurtClock: string;
  loadProgress?: number;
  onEnter: () => void;
  onStart?: () => void;
}

export const DoorEntry: React.FC<DoorEntryProps> = ({
  timePhase,
  frankfurtClock,
  loadProgress = 100,
  onEnter,
  onStart,
}) => {
  const [opening, setOpening] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [displayPct, setDisplayPct] = useState(0);
  const phase = TIME_PHASES[timePhase];
  const entryTimer = useRef<number | undefined>(undefined);
  const safetyTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => {
    window.clearTimeout(entryTimer.current);
    window.clearTimeout(safetyTimer.current);
  }, []);

  const beginOpen = () => {
    if (entryTimer.current !== undefined) return;
    window.clearTimeout(safetyTimer.current);
    setWaiting(false);
    setOpening(true);
    entryTimer.current = window.setTimeout(() => {
      onEnter();
    }, 820);
  };

  // Smoothly climb percentage while the user is waiting for preloading to finish
  useEffect(() => {
    if (!waiting) return;
    setDisplayPct((prev) => Math.max(prev, Math.min(99, Math.round(loadProgress))));
    if (loadProgress >= 100) {
      setDisplayPct(100);
      beginOpen();
      return;
    }
    const tick = window.setInterval(() => {
      setDisplayPct((prev) => {
        const cap = Math.max(Math.round(loadProgress), Math.min(96, prev + 2));
        return prev < cap ? prev + 1 : prev;
      });
    }, 90);
    return () => window.clearInterval(tick);
  }, [waiting, loadProgress]);

  const handleOpen = () => {
    if (entryTimer.current !== undefined) return;
    onStart?.();
    if (loadProgress >= 100) {
      beginOpen();
      return;
    }
    if (waiting) return;
    setDisplayPct(Math.max(8, Math.round(loadProgress)));
    setWaiting(true);
    // Safety fallback so the door can never stay stuck even if WebGL is slow
    safetyTimer.current = window.setTimeout(() => {
      setDisplayPct(100);
      beginOpen();
    }, 6000);
  };

  return (
    <div className={`door-entry ${opening ? 'is-opening' : ''}`}>
      <div className="door-hallway-glow" aria-hidden="true" />

      <div className="door-stage">
        <div className="door-scene">
          {/* Floor contact shadow & diagonal warm golden beam spilling from the ajar doorway */}
          <svg className="door-floor-light" viewBox="0 0 480 135" aria-hidden="true">
            <defs>
              <linearGradient id="doorBeamGrad" x1="0.38" y1="0" x2="0.86" y2="0.92">
                <stop offset="0%" stopColor="#FFE9AF" stopOpacity="0.92" />
                <stop offset="22%" stopColor="#F4BE6A" stopOpacity="0.56" />
                <stop offset="58%" stopColor="#C47E38" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#7C451C" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="doorFloorShadow" cx="48%" cy="20%" r="48%">
                <stop offset="0%" stopColor="#03060C" stopOpacity="0.72" />
                <stop offset="62%" stopColor="#03060C" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#03060C" stopOpacity="0" />
              </radialGradient>
              <filter id="doorBeamBlur" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <ellipse cx="235" cy="22" rx="198" ry="22" fill="url(#doorFloorShadow)" />
            <polygon
              points="296,6 356,6 474,126 324,120"
              fill="url(#doorBeamGrad)"
              filter="url(#doorBeamBlur)"
            />
            <polygon
              points="306,6 346,6 418,86 332,84"
              fill="#FFF2C8"
              opacity="0.44"
              filter="url(#doorBeamBlur)"
            />
          </svg>

          {/* Ornate classical cream doorframe (cornice, corner rosettes, fluted pilasters, plinths) */}
          <svg className="door-casing-svg" viewBox="0 0 360 468" aria-hidden="true">
            <defs>
              <linearGradient id="casingCream" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#CFC2AC" />
                <stop offset="18%" stopColor="#ECE3D2" />
                <stop offset="52%" stopColor="#E1D5BF" />
                <stop offset="85%" stopColor="#EAE0CE" />
                <stop offset="100%" stopColor="#B9AA92" />
              </linearGradient>
              <linearGradient id="casingCornice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F5EEE1" />
                <stop offset="32%" stopColor="#E4D8C3" />
                <stop offset="68%" stopColor="#CBBCA4" />
                <stop offset="100%" stopColor="#9A8A72" />
              </linearGradient>
              <linearGradient id="casingRightWarm" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#F7D89B" />
                <stop offset="22%" stopColor="#ECE1CD" />
                <stop offset="65%" stopColor="#DDD0B9" />
                <stop offset="100%" stopColor="#B5A68E" />
              </linearGradient>
              <linearGradient id="warmInterior" x1="0" y1="0.1" x2="1" y2="0.9">
                <stop offset="0%" stopColor="#F0B55E" />
                <stop offset="38%" stopColor="#FFE7AE" />
                <stop offset="72%" stopColor="#F8C873" />
                <stop offset="100%" stopColor="#D69244" />
              </linearGradient>
              <linearGradient id="jambWarmInner" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#B78344" />
                <stop offset="45%" stopColor="#F5CA7D" />
                <stop offset="100%" stopColor="#FFE9B5" />
              </linearGradient>
            </defs>

            {/* Warm glowing interior doorway opening */}
            <rect x="44" y="48" width="272" height="416" fill="url(#warmInterior)" />
            {/* Inner right jamb bevel bathed in warm room light */}
            <polygon points="300,48 316,48 316,464 300,456" fill="url(#jambWarmInner)" />
            {/* Soft warm floor threshold inside the doorway */}
            <polygon points="266,450 316,456 316,464 266,464" fill="#FCE2A6" opacity="0.92" />
            {/* Soft top shadow under lintel */}
            <rect x="44" y="48" width="272" height="12" fill="#6E4721" opacity="0.36" />

            {/* Left fluted pilaster */}
            <g>
              <rect x="14" y="48" width="30" height="362" fill="url(#casingCream)" stroke="#7A6954" strokeWidth="0.9" />
              <line x1="20" y1="50" x2="20" y2="408" stroke="#A3927A" strokeWidth="1.5" />
              <line x1="21.5" y1="50" x2="21.5" y2="408" stroke="#F6EFE2" strokeWidth="0.9" />
              <line x1="27" y1="50" x2="27" y2="408" stroke="#98876F" strokeWidth="1.7" />
              <line x1="28.6" y1="50" x2="28.6" y2="408" stroke="#F6EFE2" strokeWidth="0.9" />
              <line x1="34" y1="50" x2="34" y2="408" stroke="#A3927A" strokeWidth="1.5" />
              <line x1="35.5" y1="50" x2="35.5" y2="408" stroke="#F6EFE2" strokeWidth="0.9" />
              <line x1="41" y1="48" x2="41" y2="410" stroke="#85745F" strokeWidth="1.1" />
            </g>

            {/* Right fluted pilaster (catching subtle warm interior bounce on its inner edge) */}
            <g>
              <rect x="316" y="48" width="30" height="362" fill="url(#casingRightWarm)" stroke="#7A6954" strokeWidth="0.9" />
              <line x1="319" y1="48" x2="319" y2="410" stroke="#9B835E" strokeWidth="1.1" />
              <line x1="325" y1="50" x2="325" y2="408" stroke="#A3927A" strokeWidth="1.5" />
              <line x1="326.5" y1="50" x2="326.5" y2="408" stroke="#F8F1E3" strokeWidth="0.9" />
              <line x1="332" y1="50" x2="332" y2="408" stroke="#98876F" strokeWidth="1.7" />
              <line x1="333.6" y1="50" x2="333.6" y2="408" stroke="#F6EFE2" strokeWidth="0.9" />
              <line x1="339" y1="50" x2="339" y2="408" stroke="#A3927A" strokeWidth="1.5" />
              <line x1="340.5" y1="50" x2="340.5" y2="408" stroke="#F6EFE2" strokeWidth="0.9" />
            </g>

            {/* Left & Right molded plinth blocks */}
            <g>
              <rect x="11" y="410" width="34" height="5" rx="0.8" fill="#F1E8D8" stroke="#867560" strokeWidth="0.7" />
              <rect x="12" y="415" width="33" height="49" fill="url(#casingCream)" stroke="#7B6A56" strokeWidth="0.8" />
              <rect x="16" y="420" width="24" height="38" fill="none" stroke="#B6A68E" strokeWidth="0.9" />
              <line x1="12" y1="463" x2="45" y2="463" stroke="#6E5D4A" strokeWidth="1.4" />
            </g>
            <g>
              <rect x="315" y="410" width="34" height="5" rx="0.8" fill="#F1E8D8" stroke="#867560" strokeWidth="0.7" />
              <rect x="315" y="415" width="33" height="49" fill="url(#casingRightWarm)" stroke="#7B6A56" strokeWidth="0.8" />
              <rect x="320" y="420" width="24" height="38" fill="none" stroke="#B6A68E" strokeWidth="0.9" />
              <line x1="315" y1="463" x2="348" y2="463" stroke="#6E5D4A" strokeWidth="1.4" />
            </g>

            {/* Top horizontal architrave & stepped crown cornice */}
            <g>
              {/* Overhanging top crown cap */}
              <polygon points="1,4 359,4 354,11 6,11" fill="#F7F0E3" stroke="#8A7A64" strokeWidth="0.8" />
              <polygon points="5,11 355,11 348,20 12,20" fill="url(#casingCornice)" stroke="#786753" strokeWidth="0.85" />
              {/* Deep underside shadow line under crown */}
              <line x1="12" y1="20.5" x2="348" y2="20.5" stroke="#6D5C48" strokeWidth="1.2" />
              {/* Main header frieze (square height matching corner blocks) */}
              <rect x="14" y="21" width="332" height="27" fill="#E3D7C2" stroke="#83725D" strokeWidth="0.85" />
              {/* Horizontal fluted grooves across center lintel */}
              <line x1="44" y1="27" x2="316" y2="27" stroke="#A3927A" strokeWidth="1.2" />
              <line x1="44" y1="28.4" x2="316" y2="28.4" stroke="#F6EFE2" strokeWidth="0.85" />
              <line x1="44" y1="34.5" x2="316" y2="34.5" stroke="#9A8971" strokeWidth="1.3" />
              <line x1="44" y1="36" x2="316" y2="36" stroke="#F6EFE2" strokeWidth="0.85" />
              <line x1="44" y1="42" x2="316" y2="42" stroke="#A3927A" strokeWidth="1.2" />
              <line x1="44" y1="47.5" x2="316" y2="47.5" stroke="#756450" strokeWidth="1.2" />

              {/* Left square corner pyramid rosette block (30x27) */}
              <rect x="14" y="21" width="30" height="27" fill="#E5D9C4" stroke="#84735E" strokeWidth="0.85" />
              <polygon points="18,24 40,24 34,30 24,30" fill="#F6EFE2" stroke="#9B8A73" strokeWidth="0.65" />
              <polygon points="18,24 24,30 24,39 18,45" fill="#DFD2BC" stroke="#9B8A73" strokeWidth="0.65" />
              <polygon points="40,24 40,45 34,39 34,30" fill="#C4B49B" stroke="#9B8A73" strokeWidth="0.65" />
              <polygon points="18,45 24,39 34,39 40,45" fill="#B1A086" stroke="#9B8A73" strokeWidth="0.65" />
              <rect x="24" y="30" width="10" height="9" fill="#EAE0CE" stroke="#9B8A73" strokeWidth="0.65" />

              {/* Right square corner pyramid rosette block (30x27) */}
              <rect x="316" y="21" width="30" height="27" fill="#E5D9C4" stroke="#84735E" strokeWidth="0.85" />
              <polygon points="320,24 342,24 336,30 326,30" fill="#F6EFE2" stroke="#9B8A73" strokeWidth="0.65" />
              <polygon points="320,24 326,30 326,39 320,45" fill="#DFD2BC" stroke="#9B8A73" strokeWidth="0.65" />
              <polygon points="342,24 342,45 336,39 336,30" fill="#C4B49B" stroke="#9B8A73" strokeWidth="0.65" />
              <polygon points="320,45 326,39 336,39 342,45" fill="#B1A086" stroke="#9B8A73" strokeWidth="0.65" />
              <rect x="326" y="30" width="10" height="9" fill="#EAE0CE" stroke="#9B8A73" strokeWidth="0.65" />
            </g>
          </svg>

          {/* 3D Perspective container positioned exactly inside the doorframe opening */}
          <div className="door-opening-aperture">
            {/* Two antique brass barrel hinges mounted on the left jamb */}
            <span className="door-hinge door-hinge-top" aria-hidden="true" />
            <span className="door-hinge door-hinge-bottom" aria-hidden="true" />

            {/* Interactive slightly-ajar 3D Altbau door leaf */}
            <button
              type="button"
              className="door-leaf"
              onClick={handleOpen}
              aria-label="Knock and step inside Amir's room"
            >
              {/* True 3D right thickness edge of the wooden door + brass mortise latch plate */}
              <span className="door-leaf-edge" aria-hidden="true">
                <span className="door-edge-plate">
                  <span className="door-edge-latch" />
                  <span className="door-edge-bolt" />
                </span>
              </span>

              {/* Detailed cream paneled door face, brass plaque, peephole, taped note & brass lever */}
              <svg className="door-leaf-svg" viewBox="0 0 272 422" aria-hidden="true">
                <defs>
                  <linearGradient id="doorWoodFace" x1="0" y1="0" x2="1" y2="0.15">
                    <stop offset="0%" stopColor="#DDD1BC" />
                    <stop offset="14%" stopColor="#ECE3D2" />
                    <stop offset="56%" stopColor="#E6DAC5" />
                    <stop offset="92%" stopColor="#EFE6D6" />
                    <stop offset="100%" stopColor="#F6E9CE" />
                  </linearGradient>
                  <linearGradient id="panelRecess" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#D7C9B2" />
                    <stop offset="28%" stopColor="#E7DCC7" />
                    <stop offset="100%" stopColor="#EFE6D5" />
                  </linearGradient>
                  <linearGradient id="brassPlaqueGrad" x1="0.1" y1="0" x2="0.9" y2="1">
                    <stop offset="0%" stopColor="#E7C983" />
                    <stop offset="32%" stopColor="#C9A255" />
                    <stop offset="68%" stopColor="#B88E40" />
                    <stop offset="100%" stopColor="#946D2A" />
                  </linearGradient>
                  <linearGradient id="brassHardwareGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#E8CA84" />
                    <stop offset="45%" stopColor="#BD9445" />
                    <stop offset="100%" stopColor="#7C5920" />
                  </linearGradient>
                  <linearGradient id="brassLeverGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F2D99B" />
                    <stop offset="45%" stopColor="#C29848" />
                    <stop offset="100%" stopColor="#76531D" />
                  </linearGradient>
                  <linearGradient id="paperNoteGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FBF3DF" />
                    <stop offset="58%" stopColor="#F4E7C9" />
                    <stop offset="100%" stopColor="#EBDAB6" />
                  </linearGradient>
                  <radialGradient id="peepholeLens" cx="38%" cy="35%" r="60%">
                    <stop offset="0%" stopColor="#65594B" />
                    <stop offset="45%" stopColor="#26201A" />
                    <stop offset="100%" stopColor="#0E0B08" />
                  </radialGradient>
                  <filter id="softDrop" x="-15%" y="-15%" width="135%" height="145%">
                    <feDropShadow dx="1.5" dy="3.5" stdDeviation="2.6" floodColor="#2C2014" floodOpacity="0.28" />
                  </filter>
                  <filter id="noteDrop" x="-12%" y="-15%" width="128%" height="148%">
                    <feDropShadow dx="1" dy="4.5" stdDeviation="3.4" floodColor="#2A1F13" floodOpacity="0.26" />
                  </filter>
                </defs>

                {/* Main cream wood slab */}
                <rect x="0" y="0" width="272" height="422" fill="url(#doorWoodFace)" />

                {/* Subtle vertical brushed cream paint wood grain */}
                <g opacity="0.22" stroke="#B7A68E" strokeWidth="0.9">
                  <line x1="16" y1="4" x2="16" y2="418" />
                  <line x1="29" y1="8" x2="29" y2="414" />
                  <line x1="242" y1="6" x2="242" y2="416" />
                  <line x1="256" y1="4" x2="256" y2="418" />
                  <line x1="112" y1="42" x2="112" y2="212" />
                  <line x1="158" y1="262" x2="158" y2="378" />
                </g>

                {/* Crisp outer border & warm right edge rim catchlight */}
                <rect x="0.7" y="0.7" width="270.6" height="420.6" fill="none" stroke="#85745F" strokeWidth="1.4" />
                <line x1="270" y1="1" x2="270" y2="421" stroke="#FFF4D8" strokeWidth="1.6" opacity="0.85" />

                {/* ===== UPPER RECESSED MOLDED PANEL ===== */}
                <g>
                  {/* Outer recessed frame shadow */}
                  <rect x="30" y="28" width="204" height="200" fill="#D5C6AE" stroke="#9B8A72" strokeWidth="1.1" />
                  {/* Inner bevel highlight */}
                  <polyline points="31,227 31,29 233,29" fill="none" stroke="#A6957D" strokeWidth="1.4" />
                  <polyline points="233,29 233,227 31,227" fill="none" stroke="#F8F2E6" strokeWidth="1.6" />
                  {/* Stepped raised molding rail */}
                  <rect x="37" y="35" width="190" height="186" fill="#E8DEC9" stroke="#B5A48C" strokeWidth="1" />
                  <polyline points="38,220 38,36 226,36" fill="none" stroke="#F9F3E7" strokeWidth="1.3" />
                  <polyline points="226,36 226,220 38,220" fill="none" stroke="#B3A289" strokeWidth="1.2" />
                  {/* Deep center panel recess */}
                  <rect x="44" y="42" width="176" height="172" fill="url(#panelRecess)" stroke="#C1B199" strokeWidth="0.9" />
                  <polyline points="45,213 45,43 219,43" fill="none" stroke="#B4A38A" strokeWidth="1.1" />
                  <polyline points="219,43 219,213 45,213" fill="none" stroke="#F7F0E2" strokeWidth="1.1" />
                </g>

                {/* ===== LOWER RECESSED MOLDED PANEL ===== */}
                <g>
                  <rect x="30" y="254" width="204" height="134" fill="#D5C6AE" stroke="#9B8A72" strokeWidth="1.1" />
                  <polyline points="31,387 31,255 233,255" fill="none" stroke="#A6957D" strokeWidth="1.4" />
                  <polyline points="233,255 233,387 31,387" fill="none" stroke="#F8F2E6" strokeWidth="1.6" />
                  <rect x="37" y="261" width="190" height="120" fill="#E8DEC9" stroke="#B5A48C" strokeWidth="1" />
                  <polyline points="38,380 38,262 226,262" fill="none" stroke="#F9F3E7" strokeWidth="1.3" />
                  <polyline points="226,262 226,380 38,380" fill="none" stroke="#B3A289" strokeWidth="1.2" />
                  <rect x="44" y="268" width="176" height="106" fill="url(#panelRecess)" stroke="#C1B199" strokeWidth="0.9" />
                  <polyline points="45,373 45,269 219,269" fill="none" stroke="#B4A38A" strokeWidth="1.1" />
                  <polyline points="219,269 219,373 45,373" fill="none" stroke="#F7F0E2" strokeWidth="1.1" />
                </g>

                {/* ===== ORNATE SCALLOPED ANTIQUE BRASS NAMEPLATE ===== */}
                <g filter="url(#softDrop)">
                  <path
                    d="M 67,58 L 197,58 A 7,7 0 0 0 204,65 L 204,99 A 7,7 0 0 0 197,106 L 67,106 A 7,7 0 0 0 60,99 L 60,65 A 7,7 0 0 0 67,58 Z"
                    fill="url(#brassPlaqueGrad)"
                    stroke="#6B4D1D"
                    strokeWidth="1.3"
                  />
                  {/* Inner engraved brass hairline border */}
                  <path
                    d="M 70,62 L 194,62 A 8,8 0 0 0 200,68 L 200,96 A 8,8 0 0 0 194,102 L 70,102 A 8,8 0 0 0 64,96 L 64,68 A 8,8 0 0 0 70,62 Z"
                    fill="none"
                    stroke="#F4DCA0"
                    strokeWidth="0.8"
                    opacity="0.72"
                  />
                  {/* Left & right brass mounting screws */}
                  <circle cx="68.5" cy="82" r="2.2" fill="#8C6627" stroke="#E8CB85" strokeWidth="0.6" />
                  <line x1="67.2" y1="81.2" x2="69.8" y2="82.8" stroke="#4D3510" strokeWidth="0.7" />
                  <circle cx="195.5" cy="82" r="2.2" fill="#8C6627" stroke="#E8CB85" strokeWidth="0.6" />
                  <line x1="194.2" y1="82.8" x2="196.8" y2="81.2" stroke="#4D3510" strokeWidth="0.7" />
                  {/* Engraved serif lettering */}
                  <text
                    x="132"
                    y="80.5"
                    textAnchor="middle"
                    fill="#34220D"
                    fontFamily="var(--font-serif)"
                    fontWeight="600"
                    fontSize="19"
                    letterSpacing="0.02em"
                  >
                    Amir
                  </text>
                  <text
                    x="132"
                    y="95.5"
                    textAnchor="middle"
                    fill="#3E2A12"
                    fontFamily="var(--font-serif)"
                    fontWeight="500"
                    fontSize="10.2"
                    letterSpacing="0.03em"
                  >
                    3. OG · Frankfurt
                  </text>
                </g>

                {/* ===== BRASS PEEPHOLE (TÜRSPION) ===== */}
                <g filter="url(#softDrop)">
                  <circle cx="132" cy="122" r="7.2" fill="url(#brassHardwareGrad)" stroke="#5F4319" strokeWidth="0.9" />
                  <circle cx="132" cy="122" r="5.1" fill="#8A6427" stroke="#EED392" strokeWidth="0.6" />
                  <circle cx="132" cy="122" r="3.9" fill="url(#peepholeLens)" />
                  <circle cx="130.6" cy="120.5" r="1.05" fill="#FBEAC2" opacity="0.75" />
                </g>

                {/* ===== HANDWRITTEN PAPER NOTE WITH MASKING TAPE ===== */}
                <g transform="rotate(-3.6 136 168)">
                  <g filter="url(#noteDrop)">
                    <rect
                      x="24"
                      y="141"
                      width="222"
                      height="53"
                      rx="1.2"
                      fill="url(#paperNoteGrad)"
                      stroke="#D2C09C"
                      strokeWidth="0.7"
                    />
                  </g>
                  {/* Translucent matte masking tape strip at top center */}
                  <rect
                    x="104"
                    y="134.5"
                    width="58"
                    height="13.5"
                    rx="1"
                    fill="#F5EAD0"
                    fillOpacity="0.68"
                    stroke="#E2D2AF"
                    strokeWidth="0.6"
                  />
                  {/* Handwritten-feel italic serif note text */}
                  <text
                    x="37"
                    y="163.5"
                    fill="#2B2118"
                    fontFamily="var(--font-serif)"
                    fontStyle="italic"
                    fontSize="13.8"
                  >
                    Tea is warm.
                  </text>
                  <text
                    x="37"
                    y="181.5"
                    fill="#2B2118"
                    fontFamily="var(--font-serif)"
                    fontStyle="italic"
                    fontSize="13.8"
                  >
                    Mind Zuckerwatte by the bed.
                  </text>
                </g>

                {/* ===== VINTAGE BRASS LEVER HANDLE & SCALLOPED ESCUTCHEON ===== */}
                <g filter="url(#softDrop)">
                  {/* Scalloped brass backplate */}
                  <path
                    d="M 244,205 C 244,200 250,198 253,198 C 256,198 262,200 262,205 L 261,214 L 262.5,222 L 262.5,244 L 261,252 L 262,260 C 262,265 256,268 253,268 C 250,268 244,265 244,260 L 245,252 L 243.5,244 L 243.5,222 L 245,214 Z"
                    fill="url(#brassHardwareGrad)"
                    stroke="#5B3F16"
                    strokeWidth="1"
                  />
                  {/* Inner plate rim */}
                  <rect
                    x="246.5"
                    y="204"
                    width="13"
                    height="58"
                    rx="6"
                    fill="none"
                    stroke="#F0D594"
                    strokeWidth="0.65"
                    opacity="0.6"
                  />
                  {/* Top & bottom escutcheon pins */}
                  <circle cx="253" cy="204.5" r="1.3" fill="#5A3F16" />
                  <circle cx="253" cy="261.5" r="1.3" fill="#5A3F16" />
                  {/* Classic keyhole cutout */}
                  <circle cx="253" cy="245" r="2.6" fill="#23170A" />
                  <polygon points="251.5,246.8 254.5,246.8 255.2,254.5 250.8,254.5" fill="#23170A" />

                  {/* Brass spindle collar */}
                  <circle cx="253" cy="224" r="5.5" fill="url(#brassHardwareGrad)" stroke="#5E4218" strokeWidth="0.8" />
                  {/* Curved brass lever handle pointing left */}
                  <path
                    d="M 253,220.2 C 246,220.2 238,220.8 231,220.2 C 224,219.6 216,219.8 211.5,222 C 208.5,223.4 208.5,226.4 211.5,227.4 C 216,228.8 224,227.6 232,227.2 C 240,226.8 247,227.6 253,227.6 Z"
                    fill="url(#brassLeverGrad)"
                    stroke="#5D4016"
                    strokeWidth="0.9"
                  />
                  {/* Specular brass highlight along top of lever */}
                  <path
                    d="M 248,221.8 C 238,221.8 224,221.4 214,223.1"
                    fill="none"
                    stroke="#FFF0C4"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.72"
                  />
                </g>
              </svg>
            </button>
          </div>
        </div>

        <div className="door-caption">
          <h1>Welcome to Amir’s Room</h1>
          <p className="door-meta">
            Frankfurt am Main · {frankfurtClock} ({phase.germanLabel})
          </p>
          <button
            type="button"
            className={`door-enter-btn ${waiting ? 'is-waiting' : ''}`}
            onClick={handleOpen}
            aria-busy={waiting || undefined}
          >
            {waiting && (
              <span
                className="door-enter-progress"
                style={{ transform: `scaleX(${Math.max(0.05, Math.min(1, displayPct / 100))})` }}
                aria-hidden="true"
              />
            )}
            <span className="door-enter-label">
              {waiting ? `Preparing room · ${displayPct}%` : 'Knock & step inside'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
