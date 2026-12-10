import React, { useState } from 'react';
import { Send, X } from 'lucide-react';

interface GuestbookDoorOverlayProps {
  onClose: () => void;
  onStepOutside: () => void;
}

interface PostcardNote {
  id: string;
  from: string;
  message: string;
  date: string;
}

const INITIAL_NOTES: PostcardNote[] = [
  {
    id: 'n1',
    from: 'Sara · Berlin',
    message: 'Left my umbrella by your mirror last week — still thinking about that Persian tea.',
    date: 'Nov 2026',
  },
  {
    id: 'n2',
    from: 'Jonas · Nordend',
    message: 'Tell Zuckerwatte I brought treats next time I knock.',
    date: 'Dec 2026',
  },
];

export const GuestbookDoorOverlay: React.FC<GuestbookDoorOverlayProps> = ({ onClose, onStepOutside }) => {
  const [notes, setNotes] = useState<PostcardNote[]>(() => {
    try {
      const saved = localStorage.getItem('amirs-room-postcards');
      return saved ? (JSON.parse(saved) as PostcardNote[]) : INITIAL_NOTES;
    } catch {
      return INITIAL_NOTES;
    }
  });
  const [from, setFrom] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const next: PostcardNote = {
      id: String(Date.now()),
      from: from.trim() || 'A quiet visitor',
      message: message.trim(),
      date: 'Just now',
    };
    const updated = [next, ...notes].slice(0, 8);
    setNotes(updated);
    try {
      localStorage.setItem('amirs-room-postcards', JSON.stringify(updated));
    } catch {
      // ignore
    }
    setFrom('');
    setMessage('');
  };

  return (
    <div className="artifact-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Room Door — About and Guestbook">
      <div className="postcard-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="artifact-close" onClick={onClose} aria-label="Close postcard">
          <X size={18} />
          <span>Back inside</span>
        </button>

        <div className="postcard-grid">
          <div className="postcard-left">
            <span className="mono-stamp">3. OG · FRANKFURT AM MAIN · 15 M²</span>
            <h2>Hi, I’m Amir.</h2>
            <p>
              Thanks for stepping into my real room instead of a glossy résumé page. Everything here—from the
              chimney breast and tall Altbau window to the turntable and Zuckerwatte’s blanket—is mapped to the fifteen
              square meters I actually live in.
            </p>
            <p className="postcard-langs">
              <strong>Languages spoken in this room:</strong>{' '}
              <span lang="fa" dir="rtl">فارسی</span> · Deutsch · English
            </p>
            <button type="button" className="tactile-btn ghost" onClick={onStepOutside}>
              Step back out to the hallway door
            </button>
          </div>

          <div className="postcard-divider" aria-hidden="true" />

          <div className="postcard-right">
            <div className="stamp-box" aria-hidden="true">
              <span>FFM</span>
              <span>15m²</span>
            </div>
            <span className="mono-stamp">SLIP A NOTE UNDER THE DOOR</span>

            <form className="postcard-form" onSubmit={handleSubmit}>
              <input
                name="visitor-from"
                type="text"
                placeholder="Your name / city"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                maxLength={48}
              />
              <textarea
                name="visitor-message"
                placeholder="Leave a short note, song recommendation, or wave at Zuckerwatte…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                maxLength={220}
              />
              <button type="submit" className="tactile-btn">
                <Send size={14} />
                <span>Slide under door</span>
              </button>
            </form>

            <div className="postcard-notes-list">
              {notes.map((n) => (
                <div key={n.id} className="mini-note">
                  <p>“{n.message}”</p>
                  <span>
                    — {n.from} · {n.date}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
