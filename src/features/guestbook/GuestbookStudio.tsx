import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { studioClient } from '../memories/backend';
import type { GuestbookNote } from './guestbookApi';

interface GuestbookStudioProps {
  onCountChange?: (count: number) => void;
}

export function GuestbookStudio({ onCountChange }: GuestbookStudioProps) {
  const [notes, setNotes] = useState<GuestbookNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  const loadNotes = useCallback(async () => {
    if (!studioClient) return;
    setLoading(true);
    setProblem('');
    try {
      const { data, error } = await studioClient
        .from('guestbook_notes')
        .select('id, author, message, created_at')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      const rows = (data ?? []) as GuestbookNote[];
      setNotes(rows);
      onCountChange?.(rows.length);
    } catch {
      setProblem('Could not load guestbook notes. Make sure the guestbook_notes migration is applied.');
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  async function deleteNote(id: string) {
    if (!studioClient || deletingId) return;
    setDeletingId(id);
    setProblem('');
    setNotice('');
    try {
      const { error } = await studioClient.from('guestbook_notes').delete().eq('id', id);
      if (error) throw error;
      setNotes((prev) => {
        const next = prev.filter((item) => item.id !== id);
        onCountChange?.(next.length);
        return next;
      });
      setConfirmId(null);
      setNotice('Note removed from the door.');
    } catch {
      setProblem('Could not delete this note.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="studio-wall" aria-label="Guestbook notes moderation">
      <div className="studio-heading">
        <div>
          <h3>Notes slipped under the door</h3>
          <p className="studio-empty">
            Visitor notes stored in Supabase ({notes.length}). New notes trigger instant Telegram alerts when{' '}
            <code>TELEGRAM_BOT_TOKEN</code> and <code>TELEGRAM_CHAT_ID</code> are set on the{' '}
            <code>guestbook-notify</code> Edge Function.
          </p>
        </div>
        <button type="button" onClick={() => void loadNotes()} disabled={loading}>
          <RefreshCw size={15} />
          <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
        </button>
      </div>

      {notice && <p role="status" className="studio-notice">{notice}</p>}
      {problem && <p role="alert" className="studio-error">{problem}</p>}

      {loading && notes.length === 0 ? (
        <p className="studio-empty">Loading guestbook notes…</p>
      ) : notes.length === 0 ? (
        <p className="studio-empty">No visitor notes stored yet.</p>
      ) : (
        <div className="studio-guestbook-list">
          {notes.map((note) => {
            const stamp = new Date(note.created_at).toLocaleString('en-GB', {
              dateStyle: 'medium',
              timeStyle: 'short',
            });
            const isConfirming = confirmId === note.id;
            const isDeleting = deletingId === note.id;
            return (
              <article key={note.id} className="studio-guestbook-card">
                <div className="studio-guestbook-body">
                  <p className="studio-guestbook-quote">“{note.message}”</p>
                  <p className="studio-guestbook-meta">
                    <strong>{note.author}</strong> · {stamp}
                  </p>
                </div>
                <div className="studio-guestbook-actions">
                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmId(null)}
                      >
                        Keep
                      </button>
                      <button
                        type="button"
                        className="studio-danger"
                        disabled={isDeleting}
                        onClick={() => void deleteNote(note.id)}
                      >
                        {isDeleting ? 'Deleting…' : 'Confirm delete'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="studio-danger"
                      disabled={Boolean(deletingId)}
                      onClick={() => setConfirmId(note.id)}
                    >
                      <Trash2 size={15} />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
