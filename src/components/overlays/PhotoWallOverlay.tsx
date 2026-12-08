import React, { useState } from 'react';
import { RotateCw, X } from 'lucide-react';
import { PhotoArt } from '../illustrations/PhotoArt';

export interface PhotoMemory {
  id: string;
  title: string;
  location: string;
  date: string;
  caption: string;
  backNote: string;
  format: 'polaroid' | '35mm';
  rotation: number;
  tape: 'top-left' | 'top-right' | 'pin' | 'masking';
  scene: string;
  imageUrl?: string;
}

interface PhotoWallOverlayProps {
  photos: PhotoMemory[];
  onClose: () => void;
}

export const PhotoWallOverlay: React.FC<PhotoWallOverlayProps> = ({ photos, onClose }) => {
  const [focused, setFocused] = useState<PhotoMemory | null>(null);
  const [flipped, setFlipped] = useState(false);

  const openPhoto = (photo: PhotoMemory) => {
    setFocused(photo);
    setFlipped(false);
  };

  return (
    <div className="artifact-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="My Memories — Photo Wall">
      <div className="photowall-board" onClick={(e) => e.stopPropagation()}>
        <div className="photowall-header">
          <div>
            <span className="mono-stamp">CHIMNEY BREAST GALLERY · MY MEMORIES</span>
            <h2>Pinned to the Plaster Wall</h2>
          </div>
          <button type="button" className="artifact-close inline-close" onClick={onClose} aria-label="Close photo wall">
            <X size={18} />
            <span>Step back</span>
          </button>
        </div>

        <p className="photowall-sub">
          Click any print to lift it off the wall and flip it over for the note written on the back.
        </p>

        {/* Organically pinned prints + a tucked vintage Frankfurt tram stub */}
        <div className="pinboard-canvas">
          {photos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              className={`pinned-print format-${photo.format}`}
              style={{ transform: `rotate(${photo.rotation}deg)` }}
              onClick={() => openPhoto(photo)}
            >
              <span className={`print-fastener fastener-${photo.tape}`} aria-hidden="true" />
              <div className="print-image-wrap">
                <PhotoArt scene={photo.scene} imageUrl={photo.imageUrl} alt={photo.title} />
              </div>
              <span className="print-caption-front">
                <strong>{photo.title}</strong>
                <span>{photo.date}</span>
              </span>
            </button>
          ))}

          {/* Charming non-clickable analog ephemera: Frankfurt U-Bahn/Tram ticket stub */}
          <div className="tram-stub" aria-hidden="true">
            <span className="stub-top">RMV · FRANKFURT (MAIN)</span>
            <span className="stub-mid">EINZELFAHRKARTE · PREISSTUFE 3</span>
            <span className="stub-bot">NORDEND ↔ MAINUFER · 18:14</span>
          </div>
        </div>

        {/* Lifted print viewer with physical 3D back-of-photo flip */}
        {focused && (
          <div className="lifted-photo-scrim" onClick={() => setFocused(null)}>
            <div className="lifted-photo-stage" onClick={(e) => e.stopPropagation()}>
              <div className={`flip-card ${flipped ? 'is-flipped' : ''}`}>
                {/* Front of photographic paper */}
                <div className="flip-face flip-front">
                  <div className="lifted-img-box">
                    <PhotoArt scene={focused.scene} imageUrl={focused.imageUrl} alt={focused.title} />
                  </div>
                  <div className="lifted-front-meta">
                    <h3>{focused.title}</h3>
                    <p>{focused.caption}</p>
                    <span className="mono-stamp">
                      {focused.location} · {focused.date}
                    </span>
                  </div>
                </div>

                {/* Back of matte photographic paper with handwritten note */}
                <div className="flip-face flip-back">
                  <span className="photo-paper-watermark">KODAK PORTRA 400 · FRANKFURT ARCHIVE</span>
                  <div className="back-note-body">
                    <span className="mono-stamp">
                      {focused.location} — {focused.date}
                    </span>
                    <h3>{focused.title}</h3>
                    <p className="handwritten-note">“{focused.backNote}”</p>
                  </div>
                  <span className="back-stamp">— Amir</span>
                </div>
              </div>

              <div className="lifted-actions">
                <button type="button" className="tactile-btn" onClick={() => setFlipped((f) => !f)}>
                  <RotateCw size={15} />
                  <span>{flipped ? 'Turn to photo' : 'Turn photo over'}</span>
                </button>
                <button type="button" className="tactile-btn ghost" onClick={() => setFocused(null)}>
                  Pin back on wall
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
