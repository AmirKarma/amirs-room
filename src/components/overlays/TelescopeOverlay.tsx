import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { TimePhase } from '../../lib/frankfurtTime';

export interface CuriosityStar {
  id: string;
  name: string;
  catalog: string;
  x: number;
  y: number;
  size: number;
  color: string;
  question: string;
  reflection: string;
}

interface TelescopeOverlayProps {
  stars: CuriosityStar[];
  timePhase: TimePhase;
  onClose: () => void;
}

const BACKGROUND_STARS = Array.from({ length: 68 }, (_, i) => ({
  x: ((i * 37 + 13) % 94) + 3,
  y: ((i * 53 + 19) % 92) + 4,
  r: (i % 3 === 0 ? 1.6 : 0.9),
  opacity: 0.25 + ((i * 17) % 60) / 100,
}));

export const TelescopeOverlay: React.FC<TelescopeOverlayProps> = ({ stars, timePhase, onClose }) => {
  const [selected, setSelected] = useState<CuriosityStar>(stars[0]);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setPan({ x: -nx * 26, y: -ny * 26 });
  };

  const isDaytime = timePhase === 'morning' || timePhase === 'afternoon';

  return (
    <div className="artifact-backdrop dark-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Telescope — My Curiosity">
      <div className="telescope-layout" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="artifact-close light-close" onClick={onClose} aria-label="Step back from telescope">
          <X size={18} />
          <span>Step back</span>
        </button>

        {/* Circular Matte-Brass Eyepiece */}
        <div
          className={`eyepiece-ring ${isDaytime ? 'sky-day-haze' : 'sky-deep-night'}`}
          onMouseMove={handleMouseMove}
        >
          <div className="eyepiece-glass">
            <div
              className="sky-field"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}
            >
              {/* Delicate faint astronomical reticle */}
              <svg className="reticle-svg" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="32" fill="none" stroke="rgba(235,212,174,0.14)" strokeWidth="0.3" strokeDasharray="1.5 2" />
                <line x1="50" y1="6" x2="50" y2="94" stroke="rgba(235,212,174,0.11)" strokeWidth="0.25" />
                <line x1="6" y1="50" x2="94" y2="50" stroke="rgba(235,212,174,0.11)" strokeWidth="0.25" />
                {/* Subtle constellation lines connecting curiosity points */}
                <polyline
                  points={stars.map((s) => `${s.x},${s.y}`).join(' ')}
                  fill="none"
                  stroke="rgba(238,214,174,0.22)"
                  strokeWidth="0.35"
                  strokeDasharray="1 1.6"
                />
                {BACKGROUND_STARS.map((st, idx) => (
                  <circle
                    key={idx}
                    cx={st.x}
                    cy={st.y}
                    r={st.r * 0.32}
                    fill="#FFF7E5"
                    opacity={isDaytime ? st.opacity * 0.25 : st.opacity}
                  />
                ))}
              </svg>

              {/* Clickable Celestial Curiosity Pins */}
              {stars.map((star) => {
                const active = star.id === selected.id;
                const alignClass = star.x < 34 ? 'align-left' : star.x > 66 ? 'align-right' : '';
                return (
                  <button
                    key={star.id}
                    type="button"
                    className={`celestial-pin ${active ? 'is-active' : ''} ${alignClass}`}
                    style={{
                      left: `${star.x}%`,
                      top: `${star.y}%`,
                      '--star-col': star.color,
                      '--star-scale': star.size,
                    } as React.CSSProperties}
                    onClick={() => setSelected(star)}
                  >
                    <span className="star-core" />
                    <span className="star-ring" />
                    <span className="star-tag">{star.name.split(' (')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <span className="eyepiece-coord mono-stamp">50.1109° N · 8.6821° E · FRANKFURT SKY</span>
        </div>

        {/* Field Notebook Margin Card */}
        <aside className="curiosity-card">
          <div className="curiosity-top">
            <Sparkles size={15} />
            <span className="mono-stamp">MY CURIOSITY · FIELD NOTES</span>
          </div>
          <h2>{selected.name}</h2>
          <p className="curiosity-catalog mono-stamp">{selected.catalog}</p>
          <p className="curiosity-question">{selected.question}</p>
          <p className="curiosity-reflection">{selected.reflection}</p>

          <div className="curiosity-dots" role="tablist" aria-label="Celestial targets">
            {stars.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`curiosity-chip ${s.id === selected.id ? 'is-active' : ''}`}
                onClick={() => setSelected(s)}
              >
                {s.name.split(' (')[0]}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
