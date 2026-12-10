import { useState, type CSSProperties } from 'react';
import { CassetteTape, Heart } from 'lucide-react';
import tapeCatalog from '../../content/favoriteTapes.json';
import './favoriteTapes.css';

export interface FavoriteTape {
  id: string;
  title: string;
  director: string;
  year: number;
  caseColor: string;
  paperColor: string;
  art: string;
  artwork: string;
  poster?: string;
  searchTerms?: string;
  fallbackSearch?: string;
}

const tapes: FavoriteTape[] = tapeCatalog;

function mediaPath(src: string) {
  return `${import.meta.env.BASE_URL}${src.replace(/^\/+/, '')}`;
}

function TapeSpine({ tape, active, onSelect }: {
  tape: FavoriteTape;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`favorite-tape favorite-tape--${tape.art}`}
      style={{ '--tape-case': tape.caseColor, '--tape-paper': tape.paperColor } as CSSProperties}
      aria-pressed={active}
      onClick={onSelect}
    >
      <span className="favorite-tape-grip" aria-hidden="true" />
      <span className="favorite-tape-label">
        <img src={mediaPath(tape.artwork)} alt="" className="favorite-tape-illustration" />
        <span className="favorite-tape-print">
          <strong>{tape.title}</strong>
          <small>{tape.director} · {tape.year}</small>
        </span>
      </span>
      <span className="favorite-tape-mark" aria-hidden="true">VHS</span>
    </button>
  );
}

export function FavoriteTapePoster({ tape }: { tape: FavoriteTape }) {
  const [failedPoster, setFailedPoster] = useState(false);
  const poster = failedPoster ? undefined : tape.poster;
  const src = poster?.startsWith('https://') ? poster : mediaPath(poster ?? tape.artwork);

  return (
    <div className={`tv-tape-preview ${poster ? 'has-poster' : ''}`} data-film={tape.id}>
      <img src={src} alt={poster ? `Film poster for ${tape.title}` : `Illustration for ${tape.title}`}
        onError={() => setFailedPoster(true)} />
    </div>
  );
}

export function FavoriteTapes({ selectedId, onSelect }: {
  selectedId?: string;
  onSelect: (tape: FavoriteTape) => void;
}) {
  return (
    <aside className="favorite-tapes" aria-label="All-Time Favorite Tapes">
      <header className="favorite-tapes-header">
        <h3 className="favorite-tapes-heading mono-stamp">
          <CassetteTape size={24} aria-hidden="true" />
          All-Time Favorite Tapes
        </h3>
        <span className="favorite-tapes-count mono-stamp" aria-label={`${tapes.length} favorite tapes`}>
          {tapes.length} <Heart size={14} aria-hidden="true" />
        </span>
      </header>
      <div className="favorite-tapes-shelf">
        {tapes.map(tape => (
          <TapeSpine key={tape.id} tape={tape} active={tape.id === selectedId}
            onSelect={() => onSelect(tape)} />
        ))}
      </div>
    </aside>
  );
}
