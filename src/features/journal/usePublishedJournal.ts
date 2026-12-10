import { useEffect, useMemo, useState } from 'react';
import { galleryClient } from '../memories/backend';
import { loadDiaryEntries } from '../../lib/diaryLoader';
import {
  JOURNAL_UPDATED_EVENT,
  rowToJournalEntry,
  sortJournalChronologically,
  type JournalEntry,
  type JournalEntryRow,
} from './types';

function loadMarkdownFallbackEntries(): JournalEntry[] {
  const mdEntries = loadDiaryEntries();
  return sortJournalChronologically(
    mdEntries.map((entry) => ({
      id: entry.id,
      title: entry.title,
      body: entry.blocks
        .map((b) => (b.type === 'beyt' ? `::beyt::\n${b.text} | ${b.secondHalf ?? ''}` : b.text))
        .join('\n\n'),
      blocks: entry.blocks,
      lang: entry.lang,
      kind: entry.kind === 'poem' ? 'poem' : 'thought',
      writtenDate: entry.date,
      order: entry.order,
      persianDate: entry.persianDate,
      location: entry.place,
      published: true,
      source: 'markdown' as const,
    }))
  );
}

/**
 * Loads published journal entries for the public Pages & Fragments notebook.
 * - Uses Supabase `journal_entries` (published = true) when configured and available.
 * - Seamlessly falls back to the existing markdown files in `src/content/diary/*.md`
 *   so all existing personal writings are preserved verbatim.
 * - Always sorted chronologically from oldest to newest.
 */
export function usePublishedJournal(): { entries: JournalEntry[]; loading: boolean } {
  const fallback = useMemo(() => loadMarkdownFallbackEntries(), []);
  const [remoteEntries, setRemoteEntries] = useState<JournalEntry[] | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(galleryClient));

  useEffect(() => {
    if (!galleryClient) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const fetchPublished = async () => {
      try {
        const { data, error } = await galleryClient!
          .from('journal_entries')
          .select('*')
          .eq('published', true)
          .order('written_date', { ascending: true })
          .order('created_at', { ascending: true });
        if (cancelled) return;
        if (!error && Array.isArray(data) && data.length > 0) {
          setRemoteEntries(sortJournalChronologically((data as JournalEntryRow[]).map(rowToJournalEntry)));
        } else {
          setRemoteEntries(null);
        }
      } catch {
        if (!cancelled) setRemoteEntries(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchPublished();
    const onUpdated = () => { void fetchPublished(); };
    window.addEventListener(JOURNAL_UPDATED_EVENT, onUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener(JOURNAL_UPDATED_EVENT, onUpdated);
    };
  }, []);

  const entries = useMemo(() => {
    if (remoteEntries && remoteEntries.length > 0) {
      return remoteEntries.filter((e) => e.published);
    }
    return fallback;
  }, [remoteEntries, fallback]);

  return { entries, loading };
}
