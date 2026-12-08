import React from 'react';

interface PhotoArtProps {
  scene: string;
  imageUrl?: string;
  alt: string;
}

/**
 * Handcrafted editorial print vignettes for the Photo Wall.
 * Drop real photos into /public/photos/ and set `imageUrl` in src/content/photos.json
 * to replace any vignette automatically.
 */
export const PhotoArt: React.FC<PhotoArtProps> = ({ scene, imageUrl, alt }) => {
  if (imageUrl) {
    return <img src={imageUrl} alt={alt} className="photo-real-img" loading="lazy" />;
  }

  switch (scene) {
    case 'mainufer':
      return (
        <svg viewBox="0 0 240 180" className="photo-art-svg" aria-label={alt}>
          <defs>
            <linearGradient id="p-main-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#354663" />
              <stop offset="56%" stopColor="#A96C58" />
              <stop offset="100%" stopColor="#E6B27C" />
            </linearGradient>
          </defs>
          <rect width="240" height="180" fill="url(#p-main-sky)" />
          {/* Frankfurt skyline silhouette */}
          <g fill="#2B3242" opacity="0.88">
            <rect x="24" y="64" width="16" height="58" />
            <rect x="46" y="42" width="18" height="80" />
            <polygon points="55,24 46,42 64,42" />
            <rect x="72" y="54" width="22" height="68" />
            <rect x="102" y="34" width="16" height="88" />
            <rect x="128" y="60" width="20" height="62" />
            <rect x="158" y="48" width="17" height="74" />
            <rect x="184" y="70" width="24" height="52" />
          </g>
          {/* Warm tiny lit tower windows */}
          <g fill="#F8D28B" opacity="0.85">
            <rect x="52" y="52" width="3" height="3" />
            <rect x="57" y="64" width="3" height="3" />
            <rect x="107" y="44" width="4" height="3" />
            <rect x="107" y="58" width="4" height="3" />
            <rect x="163" y="58" width="3" height="3" />
            <rect x="80" y="70" width="4" height="3" />
          </g>
          {/* Main river reflection */}
          <rect x="0" y="122" width="240" height="58" fill="#2A3346" />
          <g stroke="#E6B27C" strokeWidth="2" strokeLinecap="round" opacity="0.55">
            <line x1="42" y1="132" x2="74" y2="132" />
            <line x1="94" y1="142" x2="132" y2="142" />
            <line x1="150" y1="136" x2="188" y2="136" />
            <line x1="60" y1="156" x2="112" y2="156" />
          </g>
          {/* Autumn trees along Mainufer */}
          <circle cx="18" cy="116" r="24" fill="#5D3A2A" />
          <circle cx="222" cy="114" r="26" fill="#46352C" />
        </svg>
      );

    case 'alborz':
      return (
        <svg viewBox="0 0 240 180" className="photo-art-svg" aria-label={alt}>
          <defs>
            <linearGradient id="p-alb-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9DB2C9" />
              <stop offset="55%" stopColor="#DFB4A3" />
              <stop offset="100%" stopColor="#F5DEC4" />
            </linearGradient>
          </defs>
          <rect width="240" height="180" fill="url(#p-alb-sky)" />
          {/* Snow-dusted Alborz peaks */}
          <path d="M 0 128 L 48 64 L 96 102 L 146 46 L 194 86 L 240 60 L 240 180 L 0 180 Z" fill="#6F7487" />
          <path d="M 48 64 L 66 86 L 46 84 L 34 92 Z" fill="#F9EFE5" opacity="0.9" />
          <path d="M 146 46 L 170 76 L 148 70 L 130 82 Z" fill="#FFF4E8" opacity="0.92" />
          <path d="M 0 138 Q 80 126 160 136 T 240 132 L 240 180 L 0 180 Z" fill="#4A4441" />
          {/* Rooftop parapet & tea glass */}
          <rect x="0" y="150" width="240" height="30" fill="#8C6E58" />
          <rect x="172" y="132" width="14" height="18" rx="3" fill="#B55B3D" stroke="#3B2A22" strokeWidth="1.4" />
          <path d="M 178 128 Q 182 121 177 115" fill="none" stroke="#FFF4E4" strokeWidth="1.5" opacity="0.7" />
        </svg>
      );

    case 'lili-nap':
      return (
        <svg viewBox="0 0 240 180" className="photo-art-svg" aria-label={alt}>
          <rect width="240" height="180" fill="#9E6E4A" />
          {/* Wood floorboards */}
          <g stroke="#7A5235" strokeWidth="1.5" opacity="0.55">
            <line x1="0" y1="36" x2="240" y2="36" />
            <line x1="0" y1="74" x2="240" y2="74" />
            <line x1="0" y1="112" x2="240" y2="112" />
            <line x1="0" y1="148" x2="240" y2="148" />
          </g>
          {/* Warm window sun patch */}
          <polygon points="48,18 206,36 186,158 28,136" fill="#FCE7BC" opacity="0.52" />
          {/* Corner of rust rug */}
          <polygon points="0,95 96,108 78,180 0,180" fill="#8B4837" />
          <line x1="8" y1="116" x2="88" y2="127" stroke="#C89347" strokeWidth="6" />
          {/* Curled-up sleeping Lili */}
          <ellipse cx="122" cy="100" rx="40" ry="26" fill="#F5E9DC" stroke="#3B2B22" strokeWidth="2.2" />
          <path d="M 96 90 C 104 75, 132 76, 144 92 C 128 96, 110 99, 96 90 Z" fill="#D4844C" />
          <circle cx="144" cy="98" r="15" fill="#F8EFE6" stroke="#3B2B22" strokeWidth="2" />
          <path d="M 136 98 Q 140 95 143 98 M 147 98 Q 150 95 153 98" fill="none" stroke="#3B2B22" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'bridge':
      return (
        <svg viewBox="0 0 240 180" className="photo-art-svg" aria-label={alt}>
          <rect width="240" height="180" fill="#C6CFD4" />
          <path d="M 0 88 Q 70 46 150 74 T 240 62 L 240 124 L 0 124 Z" fill="#6F8073" />
          {/* Red sandstone arches */}
          <path
            d="M 0 104 L 240 104 L 240 144 L 210 144 A 24 24 0 0 0 162 144 L 136 144 A 24 24 0 0 0 88 144 L 62 144 A 24 24 0 0 0 14 144 L 0 144 Z"
            fill="#A65E4E"
            stroke="#59322A"
            strokeWidth="1.5"
          />
          {/* Bridge twin gate towers */}
          <rect x="26" y="64" width="24" height="40" fill="#EFE8DC" stroke="#5A4B40" strokeWidth="1.4" />
          <polygon points="24,64 38,44 52,64" fill="#46525C" />
          {/* Misty river */}
          <rect x="0" y="138" width="240" height="42" fill="#81949E" />
          <ellipse cx="120" cy="110" rx="130" ry="18" fill="#EBF0F2" opacity="0.38" />
        </svg>
      );

    case 'flohmarkt':
      return (
        <svg viewBox="0 0 240 180" className="photo-art-svg" aria-label={alt}>
          <rect width="240" height="180" fill="#E6DAC6" />
          {/* Wooden crate & leaning vinyl sleeves */}
          <rect x="26" y="42" width="66" height="66" rx="2" fill="#3B5242" transform="rotate(-7 59 75)" stroke="#2A211C" strokeWidth="1.5" />
          <circle cx="59" cy="75" r="18" fill="#DFB26A" opacity="0.85" />
          <rect x="86" y="34" width="68" height="68" rx="2" fill="#9A4E3B" transform="rotate(4 120 68)" stroke="#2A211C" strokeWidth="1.5" />
          <circle cx="120" cy="68" r="21" fill="#F0E3CE" opacity="0.85" />
          <rect x="148" y="44" width="64" height="64" rx="2" fill="#3B4F6B" transform="rotate(-3 180 76)" stroke="#2A211C" strokeWidth="1.5" />
          {/* Front wooden crate slats */}
          <rect x="18" y="96" width="204" height="68" rx="4" fill="#AE8254" stroke="#4D3520" strokeWidth="2" />
          <line x1="18" y1="120" x2="222" y2="120" stroke="#6B4A2B" strokeWidth="2" />
          <line x1="18" y1="142" x2="222" y2="142" stroke="#6B4A2B" strokeWidth="2" />
          {/* Little 6€ paper sticker */}
          <circle cx="192" cy="112" r="12" fill="#F7EBD5" stroke="#5A4533" strokeWidth="1" />
          <text x="192" y="116" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#3A2B22">6€</text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 240 180" className="photo-art-svg" aria-label={alt}>
          <rect width="240" height="180" fill="#232E44" />
          {/* Opposite Altbau snowy roofs */}
          <polygon points="0,84 62,48 126,84 190,52 240,80 240,180 0,180" fill="#3A4050" />
          <path d="M 0 84 L 62 48 L 126 84 L 190 52 L 240 80" fill="none" stroke="#EDF2F7" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Warm lit advent windows */}
          <rect x="38" y="98" width="22" height="32" rx="2" fill="#F1BD6E" />
          <rect x="92" y="102" width="22" height="30" rx="2" fill="#E39D52" opacity="0.85" />
          <rect x="166" y="94" width="24" height="34" rx="2" fill="#F6CB7F" />
          {/* Falling snow */}
          <g fill="#FFFFFF" opacity="0.85">
            <circle cx="30" cy="28" r="2.2" />
            <circle cx="88" cy="22" r="1.8" />
            <circle cx="144" cy="34" r="2.4" />
            <circle cx="204" cy="26" r="2" />
            <circle cx="122" cy="70" r="1.6" />
            <circle cx="64" cy="144" r="2" />
            <circle cx="182" cy="148" r="1.8" />
          </g>
        </svg>
      );
  }
};
