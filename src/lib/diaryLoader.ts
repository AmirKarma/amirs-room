export type DiaryLang = 'fa' | 'de' | 'en';

export interface DiaryBlock {
  type: 'paragraph' | 'beyt';
  text: string;
  secondHalf?: string;
}

export interface DiaryEntry {
  id: string;
  title: string;
  date: string;
  persianDate?: string;
  order?: number;
  lang: DiaryLang;
  kind: 'poem' | 'note';
  place: string;
  blocks: DiaryBlock[];
}

const rawFiles = import.meta.glob('../content/diary/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: raw.trim() };
  }
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    meta[key] = val;
  }
  return { meta, body: match[2].trim() };
}

function parseBody(body: string): DiaryBlock[] {
  const chunks = body.split(/\r?\n\r?\n+/);
  const blocks: DiaryBlock[] = [];

  for (const chunk of chunks) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;

    if (trimmed.includes('::beyt::')) {
      const lines = trimmed.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim() === '::beyt::' && lines[i + 1]) {
          const [first, second] = lines[i + 1].split('|').map((s) => s.trim());
          blocks.push({ type: 'beyt', text: first || '', secondHalf: second || '' });
          i++;
        }
      }
    } else {
      blocks.push({ type: 'paragraph', text: trimmed });
    }
  }
  return blocks;
}

export function loadDiaryEntries(): DiaryEntry[] {
  const entries: DiaryEntry[] = Object.entries(rawFiles).map(([path, raw]) => {
    const { meta, body } = parseFrontmatter(raw);
    const fallbackId = path.split('/').pop()?.replace('.md', '') ?? 'entry';
    return {
      id: meta.id || fallbackId,
      title: meta.title || 'Untitled Note',
      date: meta.date || '',
      persianDate: meta.persianDate,
      order: meta.order ? Number(meta.order) : undefined,
      lang: (meta.lang as DiaryLang) || 'en',
      kind: (meta.kind as 'poem' | 'note') || 'note',
      place: meta.place || '',
      blocks: parseBody(body),
    };
  });

  return entries.sort((a, b) => {
    if (a.order !== undefined && b.order !== undefined && a.order !== b.order) {
      return a.order - b.order;
    }
    if (a.date && b.date && a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }
    return a.id.localeCompare(b.id);
  });
}
