import React from 'react';

export type LiliAction = 'idle' | 'pet' | 'feed' | 'play' | 'laser' | 'trick';

interface LiliCatProps {
  x: number;
  y: number;
  scale?: number;
  action: LiliAction;
  facingLeft?: boolean;
  isHovered?: boolean;
  onClick: () => void;
  onHover?: (hovered: boolean) => void;
}

/**
 * Lili the Cat — adorable storybook cream-ginger & cocoa calico companion
 * Hand-drawn rounded silhouette, gentle breathing, blinking/happy squint, tail sway,
 * plus interactive treat bowl, yarn play, and warm floating hearts.
 */
export const LiliCat: React.FC<LiliCatProps> = ({
  x,
  y,
  scale = 1,
  action,
  facingLeft = false,
  isHovered = false,
  onClick,
  onHover,
}) => {
  const isHappy = action === 'pet';
  const isEating = action === 'feed';
  const isPlaying = action === 'play';

  return (
    <g
      className={`interactive-hotspot lili-group ${isHovered ? 'is-hovered' : ''}`}
      transform={`translate(${x}, ${y}) scale(${facingLeft ? -scale : scale}, ${scale})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      onFocus={() => onHover?.(true)}
      onBlur={() => onHover?.(false)}
      role="button"
      tabIndex={0}
      aria-label="Lili the cat — click to pet, feed, or play"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
    >
      {/* Soft contact shadow beneath Lili */}
      <ellipse cx="0" cy="14" rx="28" ry="11" fill="rgba(42,26,18,0.28)" />

      {/* Animated cozy curled tail */}
      <path
        className={`lili-tail ${isPlaying ? 'lili-tail-excited' : ''}`}
        d="M -20 8 C -36 10, -40 -6, -28 -11 C -22 -13, -18 -6, -24 -2"
        fill="none"
        stroke="#C77B46"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        className={`lili-tail ${isPlaying ? 'lili-tail-excited' : ''}`}
        d="M -20 8 C -36 10, -40 -6, -28 -11 C -22 -13, -18 -6, -24 -2"
        fill="none"
        stroke="#3A2B23"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="1 0"
        opacity="0.7"
      />

      {/* Breathing body loaf */}
      <g className={isHappy ? 'lili-purr' : 'lili-breathe'}>
        {/* Main plump warm cream body */}
        <path
          d="M -22 10 C -26 -4, -14 -15, 2 -14 C 17 -13, 25 -2, 22 10 C 19 16, -18 16, -22 10 Z"
          fill="#F6EADF"
          stroke="#3A2B23"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Cozy ginger & cocoa calico patches on back */}
        <path
          d="M -17 4 C -16 -6, -6 -12, 4 -11 C 2 -4, -3 2, -13 6 Z"
          fill="#D4844C"
          opacity="0.92"
        />
        <path
          d="M -20 9 C -21 2, -14 -2, -8 1 C -9 6, -14 11, -20 9 Z"
          fill="#5C4438"
          opacity="0.88"
        />

        {/* Little tucked cream paws */}
        <ellipse cx="10" cy="12" rx="5.5" ry="3.5" fill="#FFF9F2" stroke="#3A2B23" strokeWidth="1.4" />
        <ellipse cx="18" cy="11" rx="5" ry="3.2" fill="#FFF9F2" stroke="#3A2B23" strokeWidth="1.4" />

        {/* Head — tilts down when eating, perks up when playing */}
        <g
          transform={
            isEating
              ? 'translate(18, -3) rotate(16)'
              : isPlaying
                ? 'translate(16, -16) rotate(-10)'
                : 'translate(15, -13)'
          }
          style={{ transition: 'transform 0.45s cubic-bezier(0.34, 1.4, 0.64, 1)' }}
        >
          {/* Left & Right pointy ears */}
          <path d="M -11 -7 L -13 -21 L -2 -13 Z" fill="#D4844C" stroke="#3A2B23" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M -10 -10 L -11 -17 L -5 -13 Z" fill="#F0B9B0" />
          <path d="M 3 -13 L 12 -21 L 12 -6 Z" fill="#5C4438" stroke="#3A2B23" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M 5 -12 L 10 -17 L 10 -9 Z" fill="#F0B9B0" />

          {/* Round fluffy head */}
          <ellipse cx="0" cy="-2" rx="14" ry="12" fill="#F8EFE6" stroke="#3A2B23" strokeWidth="1.8" />
          {/* Cute forehead ginger patch */}
          <path d="M -12 -5 C -9 -13, -1 -14, 3 -9 C -2 -6, -7 -5, -12 -5 Z" fill="#D4844C" opacity="0.9" />

          {/* Eyes: happy arcs when petted/eating, wide playful eyes when playing, gentle blink on idle */}
          {isHappy || isEating ? (
            <>
              <path d="M -7 -2 Q -4.5 -5.5 -2 -2" fill="none" stroke="#2F231C" strokeWidth="1.9" strokeLinecap="round" />
              <path d="M 3 -2 Q 5.5 -5.5 8 -2" fill="none" stroke="#2F231C" strokeWidth="1.9" strokeLinecap="round" />
            </>
          ) : isPlaying ? (
            <>
              <circle cx="-4.5" cy="-2.5" r="3" fill="#2A2019" />
              <circle cx="-5.5" cy="-3.5" r="1.1" fill="#FFFDF8" />
              <circle cx="5.5" cy="-2.5" r="3" fill="#2A2019" />
              <circle cx="4.5" cy="-3.5" r="1.1" fill="#FFFDF8" />
            </>
          ) : (
            <g className="lili-blink">
              <circle cx="-4.5" cy="-2" r="2.2" fill="#3B5342" />
              <circle cx="-4.5" cy="-2" r="1.2" fill="#211A15" />
              <circle cx="-5.2" cy="-2.8" r="0.65" fill="#FFFDF8" />
              <circle cx="5.5" cy="-2" r="2.2" fill="#3B5342" />
              <circle cx="5.5" cy="-2" r="1.2" fill="#211A15" />
              <circle cx="4.8" cy="-2.8" r="0.65" fill="#FFFDF8" />
            </g>
          )}

          {/* Tiny pink nose & cozy smile */}
          <polygon points="0.5,0 -1.3,2 2.3,2" fill="#E4968E" />
          <path d="M -2.5 3.5 Q 0.5 5.4 3.5 3.5" fill="none" stroke="#3A2B23" strokeWidth="1.2" strokeLinecap="round" />

          {/* Rosy cheeks when petted */}
          {isHappy && (
            <>
              <ellipse cx="-8.5" cy="1.5" rx="2.6" ry="1.5" fill="#E69B8C" opacity="0.55" />
              <ellipse cx="9.5" cy="1.5" rx="2.6" ry="1.5" fill="#E69B8C" opacity="0.55" />
            </>
          )}

          {/* Delicate whiskers */}
          <path d="M -11 1 L -18 0 M -11 3.5 L -17 4.5" stroke="#5A4B41" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
          <path d="M 12 1 L 19 0 M 12 3.5 L 18 4.5" stroke="#5A4B41" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
        </g>
      </g>

      {/* Action visuals: Floating warm hearts when petted */}
      {isHappy && (
        <g className="lili-hearts">
          <path
            d="M 14 -34 C 14 -37, 10 -37, 10 -34 C 10 -31.5, 14 -29, 14 -29 C 14 -29, 18 -31.5, 18 -34 C 18 -37, 14 -37, 14 -34 Z"
            fill="#C86852"
          />
          <path
            d="M 27 -44 C 27 -46, 24 -46, 24 -44 C 24 -42, 27 -40, 27 -40 C 27 -40, 30 -42, 30 -44 C 30 -46, 27 -46, 27 -44 Z"
            fill="#DC8F62"
            opacity="0.88"
          />
        </g>
      )}

      {/* Terracotta treat bowl when feeding */}
      {isEating && (
        <g transform="translate(36, 11)">
          <ellipse cx="0" cy="4" rx="11" ry="4.5" fill="rgba(40,25,18,0.22)" />
          <path d="M -9 -1 L -7 5 C -4 7, 4 7, 7 5 L 9 -1 Z" fill="#A85C42" stroke="#3A2B23" strokeWidth="1.4" />
          <ellipse cx="0" cy="-1" rx="9" ry="3.2" fill="#E3C7A6" stroke="#3A2B23" strokeWidth="1.3" />
          <circle cx="-2.5" cy="-1.2" r="1.5" fill="#7D4931" />
          <circle cx="1.8" cy="-0.8" r="1.4" fill="#6B3D28" />
          <circle cx="0" cy="-2.2" r="1.3" fill="#8C553B" />
        </g>
      )}

      {/* Playful ochre yarn ball when playing */}
      {isPlaying && (
        <g className="lili-yarn" transform="translate(37, 3)">
          <path d="M -4 4 C -12 8, -14 2, -20 7" fill="none" stroke="#C88E40" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="0" cy="0" r="8" fill="#D29A48" stroke="#3A2B23" strokeWidth="1.5" />
          <path d="M -5 -4 Q 0 1 6 -3 M -6 2 Q 0 -2 5 4 M -2 -6 Q 2 0 -2 6" fill="none" stroke="#9B6A26" strokeWidth="1.1" />
        </g>
      )}
    </g>
  );
};
