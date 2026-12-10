import type { DiaryBlock, DiaryLang, DiaryTranslation } from '../../lib/diaryLoader';

export type JournalLang = DiaryLang;
export type JournalKind = 'poem' | 'thought' | 'entry';

export interface JournalEntry {
  id: string;
  title: string;
  body: string;
  blocks: DiaryBlock[];
  lang: JournalLang;
  kind: JournalKind;
  writtenDate: string; // YYYY-MM-DD (optional for undated personal writings)
  order?: number;
  persianDate?: string;
  location?: string;
  illustrationUrl?: string;
  illustrationAlt?: string;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
  source: 'supabase' | 'markdown';
  translations?: Partial<Record<JournalLang, DiaryTranslation>>;
}

/** Resolve an entry's title, location, blocks, and effective language for the selected reading language. */
export function resolveEntryForLang(
  entry: JournalEntry,
  lang: JournalLang
): { title: string; location?: string; blocks: DiaryBlock[]; effectiveLang: JournalLang } {
  const tr = entry.translations?.[lang];
  if (tr) {
    return {
      title: tr.title,
      location: tr.place || entry.location,
      blocks: tr.blocks,
      effectiveLang: lang,
    };
  }
  return {
    title: entry.title,
    location: entry.location,
    blocks: entry.blocks,
    effectiveLang: entry.lang,
  };
}

export interface JournalEntryRow {
  id: string;
  title: string;
  body: string;
  lang: JournalLang;
  kind: JournalKind;
  written_date: string;
  persian_date: string;
  location: string;
  illustration_url: string;
  illustration_alt: string;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export const JOURNAL_UPDATED_EVENT = 'amirs-room:journal-updated';

/**
 * Parse raw journal text into structured blocks while preserving:
 * - Persian ::beyt:: hemistich couplets (firstHalf | secondHalf)
 * - Poetry stanza line breaks (single newlines within a stanza)
 * - Regular prose paragraphs separated by blank lines
 */
export function parseJournalBody(rawBody: string): DiaryBlock[] {
  const normalized = rawBody.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const chunks = normalized.split(/\n{2,}/);
  const blocks: DiaryBlock[] = [];

  for (const chunk of chunks) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;

    if (trimmed.includes('::beyt::')) {
      const lines = trimmed.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim() === '::beyt::' && lines[i + 1]) {
          const [first, second] = lines[i + 1].split('|').map((s) => s.trim());
          blocks.push({ type: 'beyt', text: first || '', secondHalf: second || '' });
          i++;
        } else if (lines[i].trim() && lines[i].trim() !== '::beyt::') {
          blocks.push({ type: 'paragraph', text: lines[i].trim() });
        }
      }
    } else {
      blocks.push({ type: 'paragraph', text: trimmed });
    }
  }
  return blocks;
}

/** Sort entries strictly chronologically from oldest to newest (or by explicit order when undated). */
export function sortJournalChronologically(entries: JournalEntry[]): JournalEntry[] {
  return [...entries].sort((a, b) => {
    if (a.order !== undefined && b.order !== undefined && a.order !== b.order) {
      return a.order - b.order;
    }
    if (a.writtenDate && b.writtenDate) {
      const byDate = a.writtenDate.localeCompare(b.writtenDate);
      if (byDate !== 0) return byDate;
    }
    const byCreated = (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
    if (byCreated !== 0) return byCreated;
    return a.id.localeCompare(b.id);
  });
}

export function rowToJournalEntry(row: JournalEntryRow): JournalEntry {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    blocks: parseJournalBody(row.body),
    lang: row.lang,
    kind: row.kind,
    writtenDate: row.written_date,
    persianDate: row.persian_date || undefined,
    location: row.location || undefined,
    illustrationUrl: row.illustration_url || undefined,
    illustrationAlt: row.illustration_alt || undefined,
    published: row.published,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    source: 'supabase',
  };
}

export function formatEntryDateLabel(
  entry: Pick<JournalEntry, 'writtenDate' | 'persianDate' | 'lang' | 'order' | 'location'>
): string {
  if (entry.lang === 'fa' && entry.persianDate) {
    return entry.persianDate;
  }
  if (!entry.writtenDate) {
    if (entry.order !== undefined) {
      const num = String(entry.order).padStart(2, '0');
      return entry.location ? `${num} · ${entry.location}` : `#${num}`;
    }
    return entry.location ?? '';
  }
  const parsed = new Date(`${entry.writtenDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return entry.writtenDate;
  try {
    if (entry.lang === 'fa') {
      return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(parsed);
    }
    if (entry.lang === 'de') {
      return new Intl.DateTimeFormat('de-DE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(parsed);
    }
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return entry.writtenDate;
  }
}

export function languageBadgeLabel(lang: JournalLang): string {
  if (lang === 'fa') return 'فارسی';
  if (lang === 'de') return 'DE';
  return 'EN';
}
