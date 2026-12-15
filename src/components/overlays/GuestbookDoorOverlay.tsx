import React, { useEffect, useState } from 'react';
import { DoorOpen, Mail, Send, UserRound } from 'lucide-react';
import {
  fetchGuestbookNotes,
  formatGuestbookDate,
  submitGuestbookNote,
  type GuestbookNote,
} from '../../features/guestbook/guestbookApi';
import { StepBackButton } from '../ui/RoomControls';

interface GuestbookDoorOverlayProps {
  onClose: () => void;
  onStepOutside: () => void;
}

const ROOM_LANGUAGES = ['Persian', 'Deutsch', 'English'] as const;

export const GuestbookDoorOverlay: React.FC<GuestbookDoorOverlayProps> = ({ onClose, onStepOutside }) => {
  const [notes, setNotes] = useState<GuestbookNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [from, setFrom] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    void fetchGuestbookNotes().then(({ notes: loaded }) => {
      if (!active) return;
      setNotes(loaded);
      setLoadingNotes(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const { note } = await submitGuestbookNote(from, message);
      setNotes((prev) => [note, ...prev.filter((item) => item.id !== note.id)].slice(0, 24));
      setFrom('');
      setMessage('');
      setFeedback({ kind: 'ok', text: 'Your note slid right under the door.' });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: error instanceof Error ? error.message : 'Could not send your note right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="artifact-backdrop postcard-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Room Door — About and Guestbook"
    >
      <StepBackButton onClick={(event) => { event.stopPropagation(); onClose(); }} />

      <div className="postcard-modal" onClick={(e) => e.stopPropagation()}>
        <div className="postcard-grid">
          <div className="postcard-left">
            <h2>Hi, I’m Amir.</h2>
            <p className="postcard-bio">
              Thanks for stepping into my real room instead of a glossy résumé page. Everything here—from the
              chimney breast and tall window to the turntable and Zuckerwatte’s blanket—is mapped to the real room
              I actually live in.
            </p>

            <div className="postcard-langs">
              <strong className="postcard-langs-label">Languages spoken in this room:</strong>
              <div className="postcard-lang-pills" aria-label="Languages spoken">
                {ROOM_LANGUAGES.map((lang) => (
                  <span key={lang} className="postcard-lang-pill">
                    {lang}
                  </span>
                ))}
              </div>
            </div>

            <button type="button" className="tactile-btn ghost postcard-hallway-btn" onClick={onStepOutside}>
              <DoorOpen size={16} aria-hidden="true" />
              <span>Step back out to the hallway door</span>
            </button>
          </div>

          <div className="postcard-divider" aria-hidden="true" />

          <div className="postcard-right">
            <div className="postcard-section-head">
              <Mail size={14} aria-hidden="true" />
              <span className="mono-stamp">SLIP A NOTE UNDER THE DOOR</span>
            </div>

            <form className="postcard-form" onSubmit={handleSubmit}>
              <div className="postcard-input-wrap">
                <UserRound size={15} className="postcard-input-icon" aria-hidden="true" />
                <input
                  name="visitor-from"
                  type="text"
                  placeholder="Your name / city"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  maxLength={48}
                  disabled={submitting}
                />
              </div>
              <textarea
                name="visitor-message"
                placeholder="Leave a short note, song recommendation, or wave at Zuckerwatte…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                maxLength={220}
                disabled={submitting}
              />
              <button type="submit" className="tactile-btn postcard-submit-btn" disabled={submitting || !message.trim()}>
                <Send size={15} aria-hidden="true" />
                <span>{submitting ? 'Sliding under door…' : 'Slide under door'}</span>
              </button>
              {feedback && (
                <p
                  className={`postcard-feedback ${feedback.kind === 'err' ? 'is-error' : ''}`}
                  role={feedback.kind === 'err' ? 'alert' : 'status'}
                >
                  {feedback.text}
                </p>
              )}
            </form>

            <div className="postcard-notes-list">
              {loadingNotes ? (
                <p className="postcard-notes-empty">Checking under the door…</p>
              ) : notes.length === 0 ? (
                <p className="postcard-notes-empty">Be the first to slip a note under the door.</p>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="mini-note">
                    <p>“{n.message}”</p>
                    <span>
                      — {n.author} · {formatGuestbookDate(n.created_at)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
