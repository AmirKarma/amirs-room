export type DiaryLang = 'fa' | 'de' | 'en';

export interface DiaryBlock {
  type: 'paragraph' | 'beyt';
  text: string;
  secondHalf?: string;
}

export interface DiaryTranslation {
  title: string;
  place?: string;
  body: string;
  blocks: DiaryBlock[];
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
  body: string;
  blocks: DiaryBlock[];
  translations?: Partial<Record<DiaryLang, DiaryTranslation>>;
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

export function parseDiaryBody(body: string): DiaryBlock[] {
  const normalized = body.replace(/\r\n/g, '\n').trim();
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
        }
      }
    } else {
      blocks.push({ type: 'paragraph', text: trimmed });
    }
  }
  return blocks;
}

function parseMultilingualBodies(rawBody: string): Partial<Record<DiaryLang, string>> | null {
  const markerRe = /^::lang:(en|de|fa)::\s*$/gm;
  const matches: Array<{ lang: DiaryLang; start: number; contentStart: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = markerRe.exec(rawBody)) !== null) {
    matches.push({
      lang: m[1] as DiaryLang,
      start: m.index,
      contentStart: m.index + m[0].length,
    });
  }
  if (matches.length === 0) return null;

  const result: Partial<Record<DiaryLang, string>> = {};
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const end = i + 1 < matches.length ? matches[i + 1].start : rawBody.length;
    result[cur.lang] = rawBody.slice(cur.contentStart, end).trim();
  }
  return result;
}

export function loadDiaryEntries(): DiaryEntry[] {
  const entries: DiaryEntry[] = Object.entries(rawFiles).map(([path, raw]) => {
    const { meta, body } = parseFrontmatter(raw);
    const fallbackId = path.split('/').pop()?.replace('.md', '') ?? 'entry';
    const multi = parseMultilingualBodies(body);

    if (multi) {
      const translations: Partial<Record<DiaryLang, DiaryTranslation>> = {};
      (['en', 'de', 'fa'] as DiaryLang[]).forEach((l) => {
        const text = multi[l];
        if (text !== undefined) {
          translations[l] = {
            title: meta[`title_${l}`] || meta.title || 'Untitled',
            place: meta[`place_${l}`] || meta.place || '',
            body: text,
            blocks: parseDiaryBody(text),
          };
        }
      });
      const primary = translations.en ?? translations.fa ?? translations.de;
      return {
        id: meta.id || fallbackId,
        title: primary?.title || meta.title || 'Untitled Note',
        date: meta.date || '',
        persianDate: meta.persianDate,
        order: meta.order ? Number(meta.order) : undefined,
        lang: (meta.lang as DiaryLang) || 'en',
        kind: (meta.kind as 'poem' | 'note') || 'note',
        place: primary?.place || meta.place || '',
        body: primary?.body || '',
        blocks: primary?.blocks || [],
        translations,
      };
    }

    return {
      id: meta.id || fallbackId,
      title: meta.title || 'Untitled Note',
      date: meta.date || '',
      persianDate: meta.persianDate,
      order: meta.order ? Number(meta.order) : undefined,
      lang: (meta.lang as DiaryLang) || 'en',
      kind: (meta.kind as 'poem' | 'note') || 'note',
      place: meta.place || '',
      body,
      blocks: parseDiaryBody(body),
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
