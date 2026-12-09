import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CassetteTape, Heart } from 'lucide-react';
import { usePageVisible } from '../../lib/motionPrefs';
import tapeCatalog from '../../content/favoriteTapes.json';
import './favoriteTapes.css';

export type TapeClip = { type: 'gif' | 'video'; src: string };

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
  previews?: TapeClip[];
}

const configuredTapes: Array<Omit<FavoriteTape, 'previews'> & {
  previews?: { type: string; src: string }[];
}> = tapeCatalog;

const tapes: FavoriteTape[] = configuredTapes.map(tape => ({
  ...tape,
  previews: tape.previews?.filter((clip): clip is TapeClip => clip.type === 'video' || clip.type === 'gif'),
}));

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

export function FavoriteTapePreview({ tape, clip, onClipShown }: {
  tape: FavoriteTape;
  clip?: TapeClip;
  onClipShown: (src: string) => void;
}) {
  const pageVisible = usePageVisible();
  const [failedClip, setFailedClip] = useState(false);
  const [failedPoster, setFailedPoster] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const activeClip = pageVisible && !failedClip ? clip : undefined;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeClip) return;
    video.src = mediaPath(activeClip.src);
    return () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [activeClip]);

  return (
    <div className="tv-tape-preview" data-film={tape.id}>
      <img src={mediaPath(!failedPoster && tape.poster ? tape.poster : tape.artwork)} alt=""
        onError={() => setFailedPoster(true)} />
      {activeClip?.type === 'gif' && (
        <img src={mediaPath(activeClip.src)} alt=""
          onLoad={() => onClipShown(activeClip.src)} onError={() => setFailedClip(true)} />
      )}
      {activeClip?.type === 'video' && (
        <video ref={videoRef} autoPlay muted loop playsInline
          onPlaying={() => { setLoaded(true); onClipShown(activeClip.src); }} className={loaded ? 'is-playing' : undefined}
          onError={() => setFailedClip(true)} />
      )}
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
