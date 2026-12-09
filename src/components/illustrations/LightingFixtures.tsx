import React, { useId } from 'react';

const INK = '#3A2E26';

/**
 * 1. JAPANESE AKARI-INSPIRED RICE PAPER PENDANT LAMP (2D Editorial Gouache)
 * Matches the 3D Akari lantern: braided dark linen cord, brass strain-relief nut,
 * turned oak top & bottom collars, scalloped organic kozo-washi rice paper silhouette,
 * delicate curved horizontal bamboo ribs, paper fiber hints, and translucent inner core.
 */
export const AkariPendantLamp: React.FC<{ x: number; y: number; lampGlow: number }> = ({
  x,
  y,
  lampGlow,
}) => {
  const uid = useId();
  const isLit = lampGlow > 0.45;
  const glowRatio = Math.max(0, Math.min(1, (lampGlow - 0.15) / 0.85));

  // Gently scalloped organic Akari silhouette (pillow curves between bamboo ribs!)
  const bodyPath = `
    M -11 -26
    C -20 -25, -27 -20, -30 -14
    C -32.5 -10, -34 -5, -34.2 0
    C -34.4 5.5, -32.8 11, -30 15.5
    C -26.5 21, -19.5 25.2, -10.5 26.2
    L 10.5 26.2
    C 19.5 25.2, 26.5 21, 30 15.5
    C 32.8 11, 34.4 5.5, 34.2 0
    C 34 -5, 32.5 -10, 30 -14
    C 27 -20, 20 -25, 11 -26 Z
  `;

  // 8 concentric gently arched bamboo ribs curving around the 3D lantern form
  const ribs: Array<{ y: number; rx: number; sag: number }> = [
    { y: -20.5, rx: 22.5, sag: 3.4 },
    { y: -14.8, rx: 29.2, sag: 4.5 },
    { y: -8.6, rx: 32.6, sag: 5.2 },
    { y: -2.2, rx: 33.8, sag: 5.5 },
    { y: 4.2, rx: 33.5, sag: 5.4 },
    { y: 10.4, rx: 31.4, sag: 4.9 },
    { y: 16.4, rx: 27.2, sag: 4.2 },
    { y: 21.6, rx: 19.8, sag: 3.2 },
  ];

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        {/* Daylight handmade kozo paper shading */}
        <radialGradient id={`${uid}-washi-day`} cx="44%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="48%" stopColor="#F8F0DF" />
          <stop offset="82%" stopColor="#EADBC2" />
          <stop offset="100%" stopColor="#DAC6A6" />
        </radialGradient>
        {/* Backlit translucent warm core glow when lamps come on */}
        <radialGradient id={`${uid}-washi-lit`} cx="50%" cy="48%" r="58%">
          <stop offset="0%" stopColor="#FFF8D8" stopOpacity="0.98" />
          <stop offset="32%" stopColor="#FFDE93" stopOpacity="0.92" />
          <stop offset="68%" stopColor="#EEA750" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#BA7532" stopOpacity="0.58" />
        </radialGradient>
        <clipPath id={`${uid}-akari-clip`}>
          <path d={bodyPath} />
        </clipPath>
      </defs>

      <g className="lantern-sway">
        {/* Braided dark textile ceiling cord */}
        <line x1="0" y1="-116" x2="0" y2="-29" stroke="#362E28" strokeWidth="1.8" />
        <line
          x1="0"
          y1="-116"
          x2="0"
          y2="-29"
          stroke="#6A5C51"
          strokeWidth="0.7"
          strokeDasharray="2 2.5"
          opacity="0.65"
        />

        {/* Turned oak bottom collar aperture (slightly visible under lantern!) */}
        <ellipse cx="0" cy="26.2" rx="10.8" ry="3.4" fill="#8A613B" stroke={INK} strokeWidth="1.2" />
        <ellipse
          cx="0"
          cy="26.2"
          rx="7.5"
          ry="2.2"
          fill={isLit ? '#F4BE6A' : '#4E3929'}
          opacity={isLit ? 0.85 : 0.72}
        />

        {/* Main handmade washi rice-paper body */}
        <path d={bodyPath} fill={`url(#${uid}-washi-day)`} />

        {/* Subsurface warm translucency overlay driven smoothly by lampGlow */}
        <path d={bodyPath} fill={`url(#${uid}-washi-lit)`} opacity={0.12 + glowRatio * 0.88} />

        {/* Clipped interior details: soft inner bulb aura, kozo paper fibers, panel seams & bamboo ribs */}
        <g clipPath={`url(#${uid}-akari-clip)`}>
          {/* Subtle visible warm frosted bulb silhouette inside the translucent paper */}
          <ellipse
            cx="0"
            cy="-1"
            rx="11"
            ry="12.5"
            fill="#FFFBEA"
            opacity={0.18 + glowRatio * 0.44}
          />

          {/* Two faint vertical handmade paper-panel overlap seams */}
          <path
            d="M -11 -26 Q -14 0 -10.5 26.2 M 12 -26 Q 15 0 11 26.2"
            fill="none"
            stroke={isLit ? '#B97837' : '#C9B596'}
            strokeWidth="1.2"
            opacity="0.34"
          />

          {/* Delicate kozo mulberry paper fiber flecks */}
          <g stroke={isLit ? '#D69B56' : '#C6B394'} strokeWidth="0.65" strokeLinecap="round" opacity="0.42">
            <path d="M -21 -10 l 6 -2 M 13 -13 l 7 2 M -24 5 l 7 1 M 16 8 l 6 -2 M -8 14 l 7 1 M 4 -4 l 5 2" />
            <path d="M -15 1 l 5 -3 M 7 16 l 6 -1 M -18 -18 l 5 1 M 19 -4 l 5 1" />
          </g>

          {/* 8 delicate curved horizontal bamboo ribs — darker silhouetted contrast when backlit! */}
          {ribs.map((rib, idx) => (
            <path
              key={idx}
              d={`M ${-rib.rx} ${rib.y} Q 0 ${rib.y + rib.sag} ${rib.rx} ${rib.y}`}
              fill="none"
              stroke={isLit ? '#8D5828' : '#BAA383'}
              strokeWidth={isLit ? 1.1 : 0.95}
              opacity={isLit ? 0.62 : 0.65}
            />
          ))}

          {/* Subtle cool-warm paper shading crescent along bottom-right curve */}
          <path
            d="M 16 -24 C 31 -14, 34 8, 22 22 C 14 27, 4 27, -4 26.5 C 12 23, 25 13, 27 -2 C 28 -12, 23 -19, 16 -24 Z"
            fill="#6E4E30"
            opacity={0.14 - glowRatio * 0.05}
          />
        </g>

        {/* Crisp hand-inked outer contour */}
        <path d={bodyPath} fill="none" stroke={INK} strokeWidth="1.65" strokeLinejoin="round" />

        {/* Turned warm-oak top collar ring + brushed brass strain-relief nut */}
        <ellipse cx="0" cy="-25.5" rx="11.2" ry="3.7" fill="#A97B4C" stroke={INK} strokeWidth="1.25" />
        <ellipse cx="0" cy="-26.3" rx="7.6" ry="2.2" fill="#C49563" stroke={INK} strokeWidth="0.85" />
        <rect x="-2.8" y="-31.5" width="5.6" height="5.4" rx="1.4" fill="#CCA058" stroke={INK} strokeWidth="1.05" />
      </g>
    </g>
  );
};

/**
 * 2. ELEGANT FLOOR LAMP (2D Editorial Gouache — Cinema View)
 * Stepped dark-walnut & brass circular base, slender brushed-brass column with turned walnut sleeve,
 * delicate hanging brass pull-chain with acorn, and softly contoured oatmeal-linen empire-drum shade.
 */
export const FloorFabricLamp: React.FC<{ x: number; y: number; lampGlow: number }> = ({
  x,
  y,
  lampGlow,
}) => {
  const uid = useId();
  const isLit = lampGlow > 0.45;
  const glowRatio = Math.max(0, Math.min(1, (lampGlow - 0.15) / 0.85));

  // Gracefully curved contoured empire-drum shade (softly convex sides, never a stark straight trapezoid!)
  const shadePath = `
    M -16 -160
    Q -19.5 -144, -24.5 -127
    Q 0 -120.5, 24.5 -127
    Q 19.5 -144, 16 -160
    Q 0 -164.5, -16 -160 Z
  `;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <linearGradient id={`${uid}-fl-shade-day`} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0%" stopColor="#F5ECD9" />
          <stop offset="42%" stopColor="#FAF3E3" />
          <stop offset="78%" stopColor="#E7D8BE" />
          <stop offset="100%" stopColor="#D7C3A4" />
        </linearGradient>
        <radialGradient id={`${uid}-fl-shade-lit`} cx="50%" cy="58%" r="58%">
          <stop offset="0%" stopColor="#FFF5CC" stopOpacity="0.96" />
          <stop offset="48%" stopColor="#F9C56E" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#C98338" stopOpacity="0.56" />
        </radialGradient>
        <linearGradient id={`${uid}-fl-brass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E4BF76" />
          <stop offset="50%" stopColor="#BC8E45" />
          <stop offset="100%" stopColor="#8C652D" />
        </linearGradient>
        <clipPath id={`${uid}-fl-shade-clip`}>
          <path d={shadePath} />
        </clipPath>
      </defs>

      {/* Soft contact shadow on honey-oak floorboards */}
      <ellipse cx="2" cy="3" rx="22" ry="9.5" fill="rgba(42, 28, 18, 0.24)" />

      {/* Stepped dark-walnut weighted circular base + inlaid brushed-brass rim */}
      <ellipse cx="0" cy="0" rx="18" ry="8" fill="#4D3321" stroke={INK} strokeWidth="1.5" />
      <ellipse cx="0" cy="-2.2" rx="17.2" ry="7.2" fill="none" stroke="#CCA058" strokeWidth="1.4" />
      <ellipse cx="0" cy="-3.8" rx="13.5" ry="5.6" fill="#63422B" stroke={INK} strokeWidth="1.2" />
      <ellipse cx="0" cy="-6.2" rx="5.5" ry="2.6" fill="#B88B44" stroke={INK} strokeWidth="1.1" />

      {/* Slender brushed-brass vertical column */}
      <rect x="-2.1" y="-142" width="4.2" height="136" rx="1.6" fill={`url(#${uid}-fl-brass)`} stroke={INK} strokeWidth="1.15" />

      {/* Turned dark-walnut tactile grip sleeve along mid-column */}
      <rect x="-3.4" y="-108" width="6.8" height="27" rx="2.6" fill="#5B3B25" stroke={INK} strokeWidth="1.2" />
      <line x1="-1.2" y1="-106" x2="-1.2" y2="-83" stroke="#855C3E" strokeWidth="1" opacity="0.65" />
      <line x1="-3.4" y1="-108" x2="3.4" y2="-108" stroke="#D2A75E" strokeWidth="1.3" />
      <line x1="-3.4" y1="-81" x2="3.4" y2="-81" stroke="#D2A75E" strokeWidth="1.3" />

      {/* Subtle hanging brushed-brass pull-chain + tiny acorn pull beneath the shade */}
      <line x1="6.5" y1="-126" x2="6.5" y2="-112" stroke="#B68B46" strokeWidth="1.05" strokeDasharray="1.8 1.2" />
      <ellipse cx="6.5" cy="-110.5" rx="1.9" ry="2.7" fill="#D2A75E" stroke={INK} strokeWidth="0.85" />

      {/* Warm visible illuminated underside opening of the shade */}
      <ellipse
        cx="0"
        cy="-127"
        rx="24.2"
        ry="6.6"
        fill={isLit ? '#F9C975' : '#D5BF9B'}
        stroke={INK}
        strokeWidth="1.3"
      />
      <ellipse cx="0" cy="-127.5" rx="15" ry="3.8" fill="#FFF2CA" opacity={0.35 + glowRatio * 0.55} />
      {/* Tiny visible brass socket & warm glowing bulb tucked inside shade opening */}
      <rect x="-2.6" y="-131" width="5.2" height="6" rx="1" fill="#8C652D" stroke={INK} strokeWidth="0.8" />
      <circle cx="0" cy="-131.5" r="3.4" fill="#FFF7D8" opacity={0.6 + glowRatio * 0.4} />

      {/* Main naturally contoured oatmeal-linen fabric shade */}
      <path d={shadePath} fill={`url(#${uid}-fl-shade-day)`} />
      <path d={shadePath} fill={`url(#${uid}-fl-shade-lit)`} opacity={0.1 + glowRatio * 0.88} />

      {/* Clipped woven linen texture, subtle tailored panel seams & rolled top/bottom bindings */}
      <g clipPath={`url(#${uid}-fl-shade-clip)`}>
        {/* Subtle vertical linen panel seam & horizontal slub texture */}
        <path d="M -8 -162 L -11 -123 M 11 -162 L 15 -123" stroke={isLit ? '#A66C32' : '#C2AE90'} strokeWidth="0.85" opacity="0.45" />
        <g stroke={isLit ? '#D1934D' : '#C9B79B'} strokeWidth="0.65" opacity="0.34">
          <line x1="-24" y1="-151" x2="24" y2="-151" />
          <line x1="-24" y1="-143" x2="24" y2="-143" />
          <line x1="-24" y1="-135" x2="24" y2="-135" />
        </g>

        {/* Tailored rolled linen trim bindings along top and bottom rim */}
        <path
          d="M -18 -158.5 Q 0 -163, 18 -158.5"
          fill="none"
          stroke={isLit ? '#8C5828' : '#CBB798'}
          strokeWidth="3.2"
          opacity="0.72"
        />
        <path
          d="M -25 -128.5 Q 0 -122, 25 -128.5"
          fill="none"
          stroke={isLit ? '#8A5626' : '#C4AF8E'}
          strokeWidth="3.4"
          opacity="0.75"
        />
      </g>

      {/* Crisp hand-inked shade border + top elliptical rim + brass finial */}
      <path d={shadePath} fill="none" stroke={INK} strokeWidth="1.65" strokeLinejoin="round" />
      <ellipse cx="0" cy="-160" rx="16" ry="4.4" fill={isLit ? '#F3CE89' : '#E7DAC2'} stroke={INK} strokeWidth="1.35" />
      <circle cx="0" cy="-164.5" r="2.6" fill="#D4AA60" stroke={INK} strokeWidth="1.05" />
    </g>
  );
};

/**
 * 3. REFINED DESK LAMP (2D Editorial Gouache — Sanctuary View)
 * Turned travertine-ceramic amphora base on a brushed-brass foot ring, articulated brass neck
 * with knuckle joint leaning warmly toward the open diary, and tilted knife-pleated warm-linen shade.
 */
export const DeskFabricLamp: React.FC<{ x: number; y: number; lampGlow: number }> = ({
  x,
  y,
  lampGlow,
}) => {
  const uid = useId();
  const isLit = lampGlow > 0.45;
  const glowRatio = Math.max(0, Math.min(1, (lampGlow - 0.15) / 0.85));

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <linearGradient id={`${uid}-dl-ceramic`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor="#E8DCCA" />
          <stop offset="55%" stopColor="#D2BFA6" />
          <stop offset="100%" stopColor="#B39D82" />
        </linearGradient>
        <linearGradient id={`${uid}-dl-shade`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor={isLit ? '#FFE5A6' : '#F8EFE0'} />
          <stop offset="50%" stopColor={isLit ? '#FFC972' : '#EFE2CB'} />
          <stop offset="100%" stopColor={isLit ? '#D89342' : '#D9C6A8'} />
        </linearGradient>
      </defs>

      {/* Soft contact shadow on the oak desk top */}
      <ellipse cx="1" cy="2.5" rx="11.5" ry="5.4" fill="rgba(42, 28, 18, 0.22)" />

      {/* Brushed-brass weighted foot ring */}
      <ellipse cx="0" cy="0.5" rx="9.8" ry="4.6" fill="#C4974D" stroke={INK} strokeWidth="1.3" />

      {/* Turned matte travertine-ceramic amphora base */}
      <path
        d="M -8 -0.5 C -9.2 -5.5, -7.8 -12.5, -4 -16.5 L 4 -16.5 C 7.8 -12.5, 9.2 -5.5, 8 -0.5 Q 0 2.5, -8 -0.5 Z"
        fill={`url(#${uid}-dl-ceramic)`}
        stroke={INK}
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* Ceramic highlight arc */}
      <path d="M -4.8 -3 C -5.4 -7.5, -4.4 -12, -2.5 -14.5" fill="none" stroke="#FAF4E8" strokeWidth="1.15" opacity="0.65" strokeLinecap="round" />

      {/* Brass neck collar */}
      <ellipse cx="0" cy="-17" rx="4.2" ry="1.8" fill="#CCA058" stroke={INK} strokeWidth="1.1" />

      {/* Articulated slender brushed-brass arm leaning gracefully over the open diary */}
      <path
        d="M 0 -18 C -0.8 -28, -2 -34, -5.5 -39.5 L -10 -41.5"
        fill="none"
        stroke="#C5984E"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        d="M 0 -18 C -0.8 -28, -2 -34, -5.5 -39.5 L -10 -41.5"
        fill="none"
        stroke={INK}
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Articulated brass knuckle joint */}
      <circle cx="-5.5" cy="-39.5" r="2.5" fill="#9A7237" stroke={INK} strokeWidth="1" />

      {/* Tilted knife-pleated warm-linen shade */}
      <g transform="translate(-12.5, -35.5) rotate(-14)">
        {/* Glowing warm underside ellipse */}
        <ellipse
          cx="0"
          cy="7.8"
          rx="13.8"
          ry="4.4"
          fill={isLit ? '#FBC972' : '#D5BD98'}
          stroke={INK}
          strokeWidth="1.2"
        />
        <ellipse cx="0" cy="7.5" rx="7.5" ry="2.2" fill="#FFF7D6" opacity={0.45 + glowRatio * 0.55} />

        {/* Pleated linen empire silhouette */}
        <path
          d="M -7.6 -8.5 Q -10.8 -0.5, -13.8 7.6 Q 0 11.4, 13.8 7.6 Q 10.8 -0.5, 7.6 -8.5 Q 0 -10.6, -7.6 -8.5 Z"
          fill={`url(#${uid}-dl-shade)`}
          stroke={INK}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        {/* Delicate knife pleats radiating from top binding to bottom hem */}
        <g stroke={isLit ? '#A2642B' : '#B9A385'} strokeWidth="0.85" opacity="0.65">
          <line x1="-5.2" y1="-8.8" x2="-9.4" y2="8.6" />
          <line x1="-2.6" y1="-9.3" x2="-4.7" y2="9.4" />
          <line x1="0" y1="-9.5" x2="0" y2="9.6" />
          <line x1="2.6" y1="-9.3" x2="4.7" y2="9.4" />
          <line x1="5.2" y1="-8.8" x2="9.4" y2="8.6" />
        </g>

        {/* Rolled top & bottom trim bindings */}
        <path d="M -7.6 -8.2 Q 0 -10.3, 7.6 -8.2" fill="none" stroke={isLit ? '#8D5625' : '#C4AF90'} strokeWidth="1.8" />
        <path d="M -13.4 6.8 Q 0 10.6, 13.4 6.8" fill="none" stroke={isLit ? '#8D5625' : '#C4AF90'} strokeWidth="1.9" />

        {/* Turned brass top cap */}
        <ellipse cx="0" cy="-9.2" rx="4.2" ry="1.6" fill="#CCA058" stroke={INK} strokeWidth="1" />
        <circle cx="0" cy="-11.2" r="1.7" fill="#DDB56C" stroke={INK} strokeWidth="0.85" />
      </g>
    </g>
  );
};

/**
 * 4. WALL BRASS SCONCE ABOVE CHIMNEY BOOKSHELVES (2D Editorial Gouache — Sanctuary View)
 * Flush turned brass wall backplate mounted cleanly on the plaster wall, graceful gooseneck arm,
 * brass socket cup, and mini flared knife-pleated warm-linen fabric shade.
 */
export const WallBrassSconce: React.FC<{ x: number; y: number; lampGlow: number }> = ({
  x,
  y,
  lampGlow,
}) => {
  const uid = useId();
  const isLit = lampGlow > 0.45;
  const glowRatio = Math.max(0, Math.min(1, (lampGlow - 0.15) / 0.85));

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <linearGradient id={`${uid}-sc-shade`} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0%" stopColor={isLit ? '#FFE6A8' : '#F8EFE0'} />
          <stop offset="55%" stopColor={isLit ? '#FCC66D' : '#ECE0C9'} />
          <stop offset="100%" stopColor={isLit ? '#CF8B3C' : '#D5C2A3'} />
        </linearGradient>
      </defs>

      {/* Subtle wall shadow behind backplate */}
      <ellipse cx="-18" cy="-7" rx="4.8" ry="7.2" transform="rotate(-14 -18 -7)" fill="rgba(42, 28, 18, 0.2)" />

      {/* Flush circular brushed-brass wall backplate (foreshortened flush on isometric chimney wall!) */}
      <ellipse
        cx="-19"
        cy="-8"
        rx="4.4"
        ry="6.8"
        transform="rotate(-14 -19 -8)"
        fill="#C79A4F"
        stroke={INK}
        strokeWidth="1.3"
      />
      <ellipse
        cx="-18.4"
        cy="-8"
        rx="2.1"
        ry="3.4"
        transform="rotate(-14 -18.4 -8)"
        fill="#E2BE78"
        stroke={INK}
        strokeWidth="0.8"
      />

      {/* Gracefully arched gooseneck brass arm reaching from plaster wall out above the bookshelves */}
      <path
        d="M -17.5 -7.8 C -10 -7.5, -4 -14, 1.8 -11.5 C 3.6 -10.6, 3.8 -7.8, 3.8 -5.5"
        fill="none"
        stroke="#C5984E"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M -17.5 -7.8 C -10 -7.5, -4 -14, 1.8 -11.5 C 3.6 -10.6, 3.8 -7.8, 3.8 -5.5"
        fill="none"
        stroke={INK}
        strokeWidth="0.85"
        opacity="0.42"
        strokeLinecap="round"
      />

      {/* Brass socket cup */}
      <rect x="1.6" y="-6.8" width="4.4" height="4.2" rx="1.2" fill="#9A7237" stroke={INK} strokeWidth="0.95" />

      {/* Warm underside aperture */}
      <ellipse
        cx="3.8"
        cy="9.2"
        rx="11.2"
        ry="3.5"
        fill={isLit ? '#FBC972' : '#D5BD98'}
        stroke={INK}
        strokeWidth="1.15"
      />
      <ellipse cx="3.8" cy="8.9" rx="6.2" ry="1.9" fill="#FFF7D6" opacity={0.4 + glowRatio * 0.6} />

      {/* Mini flared knife-pleated linen shade */}
      <path
        d="M -2.2 -4.2 Q -6.8 2.4, -7.4 9.2 Q 3.8 12.2, 15 9.2 Q 14.4 2.4, 9.8 -4.2 Q 3.8 -6, -2.2 -4.2 Z"
        fill={`url(#${uid}-sc-shade)`}
        stroke={INK}
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* Pleat lines */}
      <g stroke={isLit ? '#9F6229' : '#B7A284'} strokeWidth="0.8" opacity="0.65">
        <line x1="-0.2" y1="-4.5" x2="-3.6" y2="10.2" />
        <line x1="1.8" y1="-4.9" x2="0.1" y2="10.8" />
        <line x1="3.8" y1="-5" x2="3.8" y2="10.9" />
        <line x1="5.8" y1="-4.9" x2="7.5" y2="10.8" />
        <line x1="7.8" y1="-4.5" x2="11.2" y2="10.2" />
      </g>
      {/* Top & bottom rolled fabric trim */}
      <path d="M -2.2 -4 Q 3.8 -5.8, 9.8 -4" fill="none" stroke={isLit ? '#8C5625' : '#C4AF90'} strokeWidth="1.5" />
      <path d="M -7 8.4 Q 3.8 11.4, 14.6 8.4" fill="none" stroke={isLit ? '#8C5625' : '#C4AF90'} strokeWidth="1.7" />
    </g>
  );
};

/**
 * 5. BOOKCASE ACCENT TABLE LAMP (2D Editorial Gouache — Cinema View)
 * Turned dark-walnut pedestal with brushed-brass collar ring & fluted opal milk-glass dome shade
 * with top brass finial — sits cleanly atop the tall oak bookcase.
 */
export const BookcaseAccentLamp: React.FC<{ x: number; y: number; lampGlow: number }> = ({
  x,
  y,
  lampGlow,
}) => {
  const uid = useId();
  const isLit = lampGlow > 0.45;
  const glowRatio = Math.max(0, Math.min(1, (lampGlow - 0.15) / 0.85));

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <radialGradient id={`${uid}-bl-opal-day`} cx="38%" cy="34%" r="68%">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="55%" stopColor="#F4EBDA" />
          <stop offset="100%" stopColor="#DCD0BA" />
        </radialGradient>
        <radialGradient id={`${uid}-bl-opal-lit`} cx="50%" cy="54%" r="60%">
          <stop offset="0%" stopColor="#FFF9D6" stopOpacity="0.96" />
          <stop offset="52%" stopColor="#FFCE78" stopOpacity="0.84" />
          <stop offset="100%" stopColor="#CE883B" stopOpacity="0.58" />
        </radialGradient>
      </defs>

      {/* Contact shadow on oak bookcase top */}
      <ellipse cx="1" cy="2" rx="10.5" ry="4.4" fill="rgba(42, 28, 18, 0.24)" />

      {/* Turned dark-walnut pedestal foot & slender stem */}
      <ellipse cx="0" cy="0" rx="8.6" ry="3.8" fill="#523523" stroke={INK} strokeWidth="1.25" />
      <path
        d="M -6.2 -1 C -4 -3.2, -3.4 -7.5, -3.4 -10.5 L 3.4 -10.5 C 3.4 -7.5, 4 -3.2, 6.2 -1 Z"
        fill="#66442D"
        stroke={INK}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Brushed-brass neck collar */}
      <ellipse cx="0" cy="-10.5" rx="4.6" ry="1.9" fill="#CCA058" stroke={INK} strokeWidth="1" />

      {/* Fluted opal milk-glass Scandinavian dome shade */}
      <path
        d="M -13.2 -11 C -13.8 -20.5, -8.4 -27.5, 0 -27.5 C 8.4 -27.5, 13.8 -20.5, 13.2 -11 Q 0 -7.2, -13.2 -11 Z"
        fill={`url(#${uid}-bl-opal-day)`}
      />
      <path
        d="M -13.2 -11 C -13.8 -20.5, -8.4 -27.5, 0 -27.5 C 8.4 -27.5, 13.8 -20.5, 13.2 -11 Q 0 -7.2, -13.2 -11 Z"
        fill={`url(#${uid}-bl-opal-lit)`}
        opacity={0.14 + glowRatio * 0.86}
      />
      {/* Delicate vertical milk-glass fluting ribs */}
      <g stroke={isLit ? '#B57A39' : '#C5B8A3'} strokeWidth="0.8" opacity="0.55" fill="none">
        <path d="M -7.5 -10.2 C -7.6 -17.5, -4.6 -24.5, -1.6 -27" />
        <path d="M -3.5 -9.4 C -3.5 -17.5, -1.8 -24.8, -0.5 -27.3" />
        <path d="M 0.5 -9.3 C 0.5 -17.5, 0.3 -25, 0 -27.5" />
        <path d="M 4.5 -9.5 C 4.5 -17.5, 2.6 -24.8, 1 -27.3" />
        <path d="M 8.4 -10.3 C 8.4 -17.5, 5.4 -24.5, 2.2 -27" />
      </g>
      {/* Glass specular gloss highlight */}
      <path d="M -9.2 -15 C -8.6 -20.2, -5.8 -23.5, -3.2 -24.8" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.62" />

      {/* Outer ink border + top brass finial */}
      <path
        d="M -13.2 -11 C -13.8 -20.5, -8.4 -27.5, 0 -27.5 C 8.4 -27.5, 13.8 -20.5, 13.2 -11 Q 0 -7.2, -13.2 -11 Z"
        fill="none"
        stroke={INK}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="0" cy="-28.6" r="1.9" fill="#D2A75E" stroke={INK} strokeWidth="0.95" />
    </g>
  );
};

/**
 * 6. THREE WINDOWSILL BEESWAX PILLAR CANDLES (2D Editorial Gouache — Sanctuary View)
 * Dark-brass saucer coasters, cupped translucent melted wax craters, vertical wax drips,
 * crisp curved dark wicks, and multi-layer gently animated teardrop flames.
 */
export const WindowsillCandles: React.FC<{
  candles: Array<{ x: number; y: number; height: number; width: number; delay: number }>;
  lampGlow: number;
}> = ({ candles, lampGlow }) => {
  const uid = useId();
  const glowRatio = Math.max(0, Math.min(1, (lampGlow - 0.15) / 0.85));

  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-wax-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={glowRatio > 0.4 ? '#FFE29C' : '#FAF0D8'} />
          <stop offset="28%" stopColor={glowRatio > 0.4 ? '#F3C77C' : '#F2E5C9'} />
          <stop offset="100%" stopColor="#DCC9A8" />
        </linearGradient>
        <radialGradient id={`${uid}-flame-halo`}>
          <stop offset="0%" stopColor="#FFE196" stopOpacity="0.88" />
          <stop offset="45%" stopColor="#F5A642" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#F5A642" stopOpacity="0" />
        </radialGradient>
      </defs>

      {candles.map((c, idx) => {
        const hw = c.width / 2;
        const h = c.height;
        const dripH1 = Math.min(h * 0.42, 6 + (idx % 2) * 3.2);
        const dripH2 = Math.min(h * 0.28, 3.8 + ((idx + 1) % 2) * 2.4);

        return (
          <g key={idx} transform={`translate(${c.x}, ${c.y})`}>
            {/* Soft contact shadow + tiny dark-brass drip saucer coaster */}
            <ellipse cx="0.6" cy="2" rx={hw + 3} ry="2.6" fill="rgba(42, 28, 18, 0.22)" />
            <ellipse cx="0" cy="0.8" rx={hw + 2.3} ry="2.2" fill="#8C6735" stroke={INK} strokeWidth="0.95" />
            <ellipse cx="0" cy="0.2" rx={hw + 1.5} ry="1.4" fill="#B58A4A" />

            {/* Beeswax pillar body with gentle organic rim & warm translucent upper third */}
            <path
              d={`M ${-hw} 0 L ${-hw} ${-h + 1.2} Q 0 ${-h - 1.2}, ${hw} ${-h + 1.2} L ${hw} 0 Q 0 1.8, ${-hw} 0 Z`}
              fill={`url(#${uid}-wax-body)`}
              stroke={INK}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />

            {/* Cupped melted top wax crater rim */}
            <ellipse cx="0" cy={-h + 1.1} rx={hw} ry="1.9" fill="#FBF3DF" stroke={INK} strokeWidth="0.9" />
            <ellipse
              cx="0"
              cy={-h + 1.3}
              rx={hw * 0.65}
              ry="1.1"
              fill={glowRatio > 0.4 ? '#FFBE58' : '#E5CCA0'}
            />

            {/* Organic vertical melted wax drips clinging along the pillar */}
            <path
              d={`M ${-hw + 1.4} ${-h + 2.2} L ${-hw + 1.4} ${-h + 2.2 + dripH1} a 1 1 0 0 0 2 0 L ${-hw + 3.4} ${-h + 2.4}`}
              fill="#FAF0D8"
              stroke={INK}
              strokeWidth="0.55"
              opacity="0.9"
            />
            <path
              d={`M ${hw - 2.6} ${-h + 2.2} L ${hw - 2.6} ${-h + 2.2 + dripH2} a 0.85 0.85 0 0 0 1.7 0 L ${hw - 0.9} ${-h + 2.3}`}
              fill="#EFE1C2"
              stroke={INK}
              strokeWidth="0.5"
              opacity="0.85"
            />

            {/* Visible tiny curved dark cotton wick */}
            <path
              d={`M 0 ${-h + 1} Q 0.8 ${-h - 1.2}, 0.3 ${-h - 3}`}
              fill="none"
              stroke="#241B15"
              strokeWidth="1.1"
              strokeLinecap="round"
            />

            {/* Warm ambient flame aura (intensifies softly at twilight/midnight!) */}
            <circle
              cx="0.3"
              cy={-h - 6.8}
              r={7.5 + glowRatio * 5.5}
              fill={`url(#${uid}-flame-halo)`}
              opacity={0.4 + glowRatio * 0.58}
            />

            {/* Gently animated multi-layer teardrop candle flame */}
            <g
              className="candle-flame"
              style={{ animationDelay: `${c.delay}s` }}
            >
              {/* Outer warm amber-gold teardrop */}
              <path
                d={`M 0.3 ${-h - 2.6} C -2.8 ${-h - 4.2}, -2.6 ${-h - 8.4}, 0.3 ${-h - 12.2} C 3.2 ${-h - 8.4}, 3.4 ${-h - 4.2}, 0.3 ${-h - 2.6} Z`}
                fill="#F7A73B"
              />
              {/* Inner hot golden-ivory flame heart */}
              <path
                d={`M 0.3 ${-h - 3.3} C -1.4 ${-h - 4.6}, -1.2 ${-h - 7.5}, 0.3 ${-h - 9.8} C 1.8 ${-h - 7.5}, 2 ${-h - 4.6}, 0.3 ${-h - 3.3} Z`}
                fill="#FFF8D8"
              />
              {/* Tiny subtle cool-blue combustion root right at the wick tip */}
              <ellipse cx="0.3" cy={-h - 3.3} rx="0.9" ry="0.7" fill="#6F98C9" opacity="0.65" />
            </g>
          </g>
        );
      })}
    </g>
  );
};
