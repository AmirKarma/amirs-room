import React, { useEffect, useRef, useState } from 'react';
import { TIME_PHASES, type TimePhase } from '../lib/frankfurtTime';

interface DoorEntryProps {
  timePhase: TimePhase;
  frankfurtClock: string;
  onEnter: () => void;
  onStart?: () => void;
}

export const DoorEntry: React.FC<DoorEntryProps> = ({ timePhase, frankfurtClock, onEnter, onStart }) => {
  const [opening, setOpening] = useState(false);
  const phase = TIME_PHASES[timePhase];
  const entryTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(entryTimer.current), []);

  const handleOpen = () => {
    if (entryTimer.current !== undefined) return;
    onStart?.();
    setOpening(true);
    entryTimer.current = window.setTimeout(() => {
      onEnter();
    }, 820);
  };

  return (
    <div className={`door-entry ${opening ? 'is-opening' : ''}`}>
      <div className="door-hallway-glow" aria-hidden="true" />

      <div className="door-stage">
        <div className="door-frame">
          {/* Warm interior glow revealed behind the opening door */}
          <div className="door-inside-warmth" />

          {/* Interactive Altbau paneled cream door */}
          <button
            type="button"
            className="door-leaf"
            onClick={handleOpen}
            aria-label="Knock and step inside Amir's room"
          >
            <span className="door-panel door-panel-top" />
            <span className="door-panel door-panel-bottom" />

            {/* Tiny brushed brass Altbau nameplate */}
            <span className="door-plate">
              <span className="door-plate-name">Amir</span>
              <span className="door-plate-sub">3. OG · Frankfurt</span>
            </span>

            {/* Brass door handle & keyhole */}
            <span className="door-hardware">
              <span className="door-handle" />
              <span className="door-keyhole" />
            </span>

            {/* Tiny welcome note pinned with masking tape */}
            <span className="door-sticky-note">
              <span>Tea is warm.</span>
              <span>Mind Zuckerwatte by the bed.</span>
            </span>
          </button>

          {/* Warm strip of light spilling under the door onto the hallway floorboards */}
          <div className="door-underlight" aria-hidden="true" />
        </div>

        <div className="door-caption">
          <h1>Welcome to Amir’s Room</h1>
          <p className="door-meta">
            15 m² · Altbau · Frankfurt am Main · {frankfurtClock} ({phase.germanLabel})
          </p>
          <button type="button" className="door-enter-btn" onClick={handleOpen}>
            Knock &amp; step inside
          </button>
        </div>
      </div>
    </div>
  );
};
