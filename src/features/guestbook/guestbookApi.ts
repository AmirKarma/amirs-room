import { galleryClient } from '../memories/backend';

export interface GuestbookNote {
  id: string;
  author: string;
  message: string;
  created_at: string;
}

const LOCAL_STORAGE_KEY = 'amirs-room-postcards';

const FALLBACK_NOTES: GuestbookNote[] = [
  {
    id: 'seed-1',
    author: 'Sara · Berlin',
    message: 'Left my umbrella by your mirror last week — still thinking about that Persian tea.',
    created_at: '2026-11-18T18:30:00.000Z',
  },
  {
    id: 'seed-2',
    author: 'Jonas · Nordend',
    message: 'Tell Zuckerwatte I brought treats next time I knock.',
    created_at: '2026-12-04T15:15:00.000Z',
  },
];

function readLocalNotes(): GuestbookNote[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return FALLBACK_NOTES;
    const parsed = JSON.parse(raw) as Array<Partial<GuestbookNote> & { from?: string; date?: string }>;
    if (!Array.isArray(parsed) || parsed.length === 0) return FALLBACK_NOTES;
    return parsed
      .filter((item) => typeof item?.message === 'string' && item.message.trim().length > 0)
      .map((item, idx) => ({
        id: String(item.id ?? `local-${idx}`),
        author: String(item.author ?? item.from ?? 'A quiet visitor'),
        message: String(item.message ?? ''),
        created_at: typeof item.created_at === 'string' ? item.created_at : new Date().toISOString(),
      }));
  } catch {
    return FALLBACK_NOTES;
  }
}

function writeLocalNotes(notes: GuestbookNote[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(notes.slice(0, 24)));
  } catch {
    // ignore storage quota errors
  }
}

export function formatGuestbookDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Recently';
  const diffMs = Date.now() - parsed.getTime();
  if (diffMs >= 0 && diffMs < 60_000) return 'Just now';
  if (diffMs >= 0 && diffMs < 3_600_000) {
    const mins = Math.max(1, Math.floor(diffMs / 60_000));
    return `${mins}m ago`;
  }
  return parsed.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export async function fetchGuestbookNotes(): Promise<{ notes: GuestbookNote[]; source: 'supabase' | 'local' }> {
  if (!galleryClient) {
    return { notes: readLocalNotes(), source: 'local' };
  }
  try {
    const { data, error } = await galleryClient
      .from('guestbook_notes')
      .select('id, author, message, created_at')
      .order('created_at', { ascending: false })
      .limit(24);
    if (error || !data) throw error ?? new Error('Missing data');
    return { notes: data as GuestbookNote[], source: 'supabase' };
  } catch {
    return { notes: readLocalNotes(), source: 'local' };
  }
}

export async function submitGuestbookNote(
  rawAuthor: string,
  rawMessage: string,
): Promise<{ note: GuestbookNote; source: 'supabase' | 'local'; notified: boolean }> {
  const author = (rawAuthor.trim() || 'A quiet visitor').slice(0, 48);
  const message = rawMessage.trim().slice(0, 220);
  if (!message) throw new Error('Please write a short note first.');

  if (galleryClient) {
    // 1. Primary path: Edge Function stores in Supabase AND sends instant Telegram notification
    try {
      const { data, error } = await galleryClient.functions.invoke('guestbook-notify', {
        body: { author, message },
      });
      if (!error && data && typeof data === 'object' && 'note' in data && data.note) {
        const saved = data.note as GuestbookNote;
        return {
          note: saved,
          source: 'supabase',
          notified: Boolean((data as { notified?: boolean }).notified),
        };
      }
    } catch {
      // Fall through to direct table insert if edge function is not deployed yet
    }

    // 2. Secondary path: Direct Supabase insert so notes still persist in DB even before edge function deploy
    try {
      const { data, error } = await galleryClient
        .from('guestbook_notes')
        .insert({ author, message })
        .select('id, author, message, created_at')
        .single();
      if (!error && data) {
        return { note: data as GuestbookNote, source: 'supabase', notified: false };
      }
    } catch {
      // Fall through to local storage when offline or migration not applied yet
    }
  }

  // 3. Offline / local fallback
  const localNote: GuestbookNote = {
    id: `local-${Date.now()}`,
    author,
    message,
    created_at: new Date().toISOString(),
  };
  const existing = readLocalNotes();
  writeLocalNotes([localNote, ...existing]);
  return { note: localNote, source: 'local', notified: false };
}
