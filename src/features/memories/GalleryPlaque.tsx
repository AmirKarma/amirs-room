import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryPrint } from './types';
import './gallery.css';

export function GalleryPlaque({ print, visible, select, back }: {
  print?: GalleryPrint;
  visible: boolean;
  select: (slot: number) => void;
  back: () => void;
}) {
  const [story, setStory] = useState(false);
  const metaLine = print ? [print.date, print.location].filter(Boolean).join(' · ') : '';

  return (
    <aside
      className={`gallery-plaque ${print ? 'gallery-plaque--print' : 'gallery-plaque--wall'} ${visible ? 'gallery-plaque--visible' : ''}`}
      aria-label="Gallery wall"
      inert={!visible}
    >
      {print ? (
        <>
          <div className="gallery-plaque__top">
            <p className="gallery-plaque__label">Memories · {print.slot + 1} / 6</p>
            <button type="button" className="gallery-plaque__close" onClick={back} aria-label="Back to gallery wall">
              <X size={14} />
              <span>All frames</span>
            </button>
          </div>
          <h2>{print.title}</h2>
          {metaLine && <p className="gallery-plaque__meta">{metaLine}</p>}
          {story && print.story && <p className="gallery-plaque__story">{print.story}</p>}
          <div className="gallery-plaque__nav">
            <button
              type="button"
              className="gallery-plaque__step"
              onClick={() => select((print.slot + 5) % 6)}
              aria-label="Previous photograph"
            >
              <ChevronLeft size={16} />
              <span>Prev</span>
            </button>

            {print.story ? (
              <button
                type="button"
                className="gallery-plaque__story-btn"
                aria-pressed={story}
                onClick={() => setStory((value) => !value)}
              >
                {story ? 'Label' : 'Note'}
              </button>
            ) : (
              <div className="gallery-plaque__dots" aria-label="Jump to photograph">
                {Array.from({ length: 6 }, (_, slot) => (
                  <button
                    key={slot}
                    type="button"
                    className={`gallery-plaque__dot ${slot === print.slot ? 'is-active' : ''}`}
                    aria-label={`View frame ${slot + 1}`}
                    aria-current={slot === print.slot ? 'true' : undefined}
                    onClick={() => select(slot)}
                  />
                ))}
              </div>
            )}

            <button
              type="button"
              className="gallery-plaque__step"
              onClick={() => select((print.slot + 1) % 6)}
              aria-label="Next photograph"
            >
              <span>Next</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="gallery-plaque__top">
            <div>
              <p className="gallery-plaque__label">Photo Wall · 6 Prints</p>
              <h2>Memories</h2>
            </div>
            <button type="button" className="gallery-plaque__close" onClick={back} aria-label="Step back to room">
              <X size={14} />
              <span>Step back</span>
            </button>
          </div>
          <div className="gallery-plaque__slots" role="group" aria-label="Choose a frame">
            {Array.from({ length: 6 }, (_, slot) => (
              <button
                key={slot}
                type="button"
                className="gallery-plaque__slot-btn"
                aria-label={`View frame ${slot + 1}`}
                onClick={() => select(slot)}
              >
                {slot + 1}
              </button>
            ))}
          </div>
        </>
      )}
    </aside>
  );
}
