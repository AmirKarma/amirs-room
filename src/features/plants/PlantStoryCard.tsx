import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { RoomPlantProfile } from './catalog';
import './plants.css';

interface PlantStoryCardProps {
  plant: RoomPlantProfile;
  align: 'left' | 'right';
  mobilePlacement: 'top' | 'bottom';
  onClose: () => void;
}

export function PlantStoryCard({
  plant,
  align,
  mobilePlacement,
  onClose,
}: PlantStoryCardProps) {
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
      className={`plant-story-card plant-story-card--${align} plant-story-card--m-${mobilePlacement}`}
      aria-label={plant.name}
      role="dialog"
      aria-modal="false"
    >
      <div className="plant-story-card__head">
        <h2 className="plant-story-card__name">
          <span>{plant.name}</span>
          <span className="plant-story-card__fa" lang="fa">{plant.persianName}</span>
        </h2>
        <button
          type="button"
          className="plant-story-card__close"
          onClick={onClose}
          aria-label={`Close ${plant.name}`}
        >
          <X size={15} />
        </button>
      </div>
      <p className="plant-story-card__story">{plant.story}</p>
    </aside>
  );
}
