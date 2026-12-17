import { useEffect, useRef } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { PlantKind, RoomPlantProfile } from './catalog';
import './plants.css';

function PlantSprigMark({ kind, accent }: { kind: PlantKind; accent: string }) {
  if (kind === 'ficus') {
    return (
      <svg viewBox="0 0 44 44" className="plant-card__sprig" aria-hidden="true">
        <path
          d="M22 39 C22 29, 21 20, 23 9"
          fill="none"
          stroke="#594838"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M22 27 C13 26, 7 19, 8 11 C15 11, 21 17, 22 27 Z"
          fill={accent}
          opacity="0.92"
        />
        <path
          d="M22 23 C31 21, 37 15, 36 7 C29 7, 23 13, 22 23 Z"
          fill={accent}
        />
        <path
          d="M22 27 C16 21, 12 16, 10 13 M22 23 C28 17, 32 13, 34 9"
          fill="none"
          stroke="#E7EED8"
          strokeWidth="1.05"
          strokeLinecap="round"
          opacity="0.8"
        />
        <path
          d="M23 14 C20 9, 21 5, 24 4 C26 7, 26 11, 23 14 Z"
          fill="#769A5A"
        />
      </svg>
    );
  }

  if (kind === 'pothos') {
    return (
      <svg viewBox="0 0 44 44" className="plant-card__sprig" aria-hidden="true">
        <path
          d="M19 6 C14 14, 15 24, 19 37 M24 7 C30 14, 30 23, 27 33"
          fill="none"
          stroke="#4B6E43"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M16 14 C10 12, 6 16, 11 23 C17 22, 19 17, 16 14 Z"
          fill={accent}
        />
        <path
          d="M28 16 C34 15, 37 19, 32 25 C27 24, 25 19, 28 16 Z"
          fill="#679056"
        />
        <path
          d="M19 28 C14 27, 12 31, 17 37 C22 36, 23 31, 19 28 Z"
          fill="#77A162"
        />
        <path
          d="M27 29 C32 28, 34 32, 29 37 C25 36, 24 31, 27 29 Z"
          fill={accent}
          opacity="0.9"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 44 44" className="plant-card__sprig" aria-hidden="true">
      <path
        d="M22 39 C22 27, 20 17, 16 7 M22 39 C23 28, 27 19, 31 10"
        fill="none"
        stroke="#576F57"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {[
        [17, 28, -32],
        [15, 20, -28],
        [14, 12, -16],
        [27, 27, 30],
        [29, 19, 26],
        [31, 11, 18],
      ].map(([cx, cy, rot], idx) => (
        <ellipse
          key={idx}
          cx={cx}
          cy={cy}
          rx="4.6"
          ry="2.9"
          transform={`rotate(${rot} ${cx} ${cy})`}
          fill={idx % 2 === 0 ? accent : '#7B967F'}
        />
      ))}
    </svg>
  );
}

interface PlantStoryCardProps {
  plant: RoomPlantProfile;
  align: 'left' | 'right';
  rustleNonce: number;
  onRustle: () => void;
  onClose: () => void;
}

export function PlantStoryCard({
  plant,
  align,
  rustleNonce,
  onRustle,
  onClose,
}: PlantStoryCardProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <aside
      className={`plant-story-card plant-story-card--${align}`}
      style={{
        ['--plant-accent' as string]: plant.accent,
        ['--plant-accent-soft' as string]: plant.accentSoft,
      }}
      aria-label={`${plant.name} — ${plant.commonName}`}
      role="dialog"
      aria-modal="false"
    >
      <div className="plant-story-card__header">
        <div
          key={`${plant.id}-${rustleNonce}`}
          className="plant-story-card__emblem"
          aria-hidden="true"
        >
          <PlantSprigMark kind={plant.kind} accent={plant.accent} />
        </div>
        <div className="plant-story-card__titles">
          <p className="plant-story-card__spot">{plant.spot}</p>
          <h2 className="plant-story-card__name">{plant.name}</h2>
          <p className="plant-story-card__species">
            <span>{plant.commonName}</span>
            <em className="plant-story-card__latin">{plant.latinName}</em>
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          className="plant-story-card__close"
          onClick={onClose}
          aria-label={`Close ${plant.name}'s story`}
        >
          <X size={16} />
        </button>
      </div>

      <p className="plant-story-card__story">{plant.story}</p>

      <div className="plant-story-card__footer">
        <p className="plant-story-card__note">{plant.note}</p>
        <button
          type="button"
          className="plant-story-card__rustle"
          onClick={onRustle}
        >
          <Sparkles size={13} aria-hidden="true" />
          <span>Rustle</span>
        </button>
      </div>
    </aside>
  );
}
