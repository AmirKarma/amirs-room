import { useState } from 'react';
import type { GalleryPrint } from './types';
import './gallery.css';

export function GalleryPlaque({ print, visible, select, back }: {
  print?: GalleryPrint;
  visible: boolean;
  select: (slot: number) => void;
  back: () => void;
}) {
  const [story, setStory] = useState(false);
  return (
    <aside className={`gallery-plaque ${print ? 'gallery-plaque--print' : ''} ${visible ? 'gallery-plaque--visible' : ''}`} aria-label="Gallery wall" inert={!visible}>
      {print ? <>
        <p className="gallery-plaque__label">Memories · {print.slot + 1} / 6</p>
        <h2>{print.title}</h2>
        <p>{[print.date, print.location].filter(Boolean).join(' · ')}</p>
        {story && print.story && <p className="gallery-plaque__story">{print.story}</p>}
        <div className="gallery-plaque__controls">
          <button onClick={() => select((print.slot + 5) % 6)} aria-label="Previous photograph">←</button>
          {print.story && <button aria-pressed={story} onClick={() => setStory(value => !value)}>{story ? 'Show label' : 'Turn over'}</button>}
          <button onClick={() => select((print.slot + 1) % 6)} aria-label="Next photograph">→</button>
        </div>
      </> : <>
        <h2>Memories</h2>
        <div className="gallery-plaque__controls" aria-label="Choose a frame">
          {Array.from({ length: 6 }, (_, slot) => <button key={slot} aria-label={`View frame ${slot + 1}`} onClick={() => select(slot)}>{slot + 1}</button>)}
        </div>
      </>}
      <button className="gallery-plaque__back" onClick={back}>Step back</button>
    </aside>
  );
}
