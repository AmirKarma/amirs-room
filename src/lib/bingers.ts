export interface SeriesItem {
  id: string;
  title: string;
  year: number | string;
  rating: number | null;
  status: 'favorite' | 'recent';
  progress: string;
  watchedDate: string;
  accentColor: string;
  note: string;
}

const STORAGE_BINGERS_USER = 'amirs-room-bingers-user';
const STORAGE_BINGERS_SERIES = 'amirs-room-bingers-series';

const ACCENT_PALETTE = ['#364663', '#3B5242', '#9E523B', '#B4803D', '#6A4256', '#7B4E38'];

export function getSavedBingersUser(fallback = ''): string {
  try {
    return localStorage.getItem(STORAGE_BINGERS_USER) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveBingersUser(handle: string) {
  try {
    localStorage.setItem(STORAGE_BINGERS_USER, handle.trim().replace(/^@/, ''));
  } catch {
    // ignore
  }
}

export function getSavedBingersSeries(): SeriesItem[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_BINGERS_SERIES);
    return raw ? (JSON.parse(raw) as SeriesItem[]) : null;
  } catch {
    return null;
  }
}

export function saveBingersSeries(items: SeriesItem[]) {
  try {
    localStorage.setItem(STORAGE_BINGERS_SERIES, JSON.stringify(items));
  } catch {
    // ignore
  }
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parses Bingers (or TV Time / Trakt) CSV exports (`watches.csv`, `ratings.csv`, `library.csv`).
 * Handles flexible column names like title/show/name, rating/score, season, episode, watched_at/date, status.
 */
export function parseBingersCsv(csvText: string): SeriesItem[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error('CSV appears empty. Export watches.csv, ratings.csv, or library.csv from Bingers.');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const findCol = (...candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const titleIdx = findCol('showtitle', 'seriestitle', 'title', 'name', 'show');
  if (titleIdx === -1) {
    throw new Error('Could not find a Title / Show column in that CSV.');
  }

  const yearIdx = findCol('year', 'releaseyear', 'firstaired');
  const ratingIdx = findCol('rating', 'score', 'stars');
  const dateIdx = findCol('watchedat', 'watcheddate', 'date', 'updatedat', 'lastwatched');
  const seasonIdx = findCol('season');
  const episodeIdx = findCol('episode');
  const statusIdx = findCol('status', 'state');
  const noteIdx = findCol('review', 'note', 'comment');

  const seen = new Map<string, SeriesItem>();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const title = cols[titleIdx]?.trim();
    if (!title) continue;

    const rawRating = ratingIdx >= 0 ? Number(cols[ratingIdx]) : NaN;
    // Normalize 10-point ratings (like Bingers/TV Time 1-10) down to 5-star scale cleanly
    let rating: number | null = null;
    if (Number.isFinite(rawRating) && rawRating > 0) {
      rating = rawRating > 5 ? Math.round((rawRating / 2) * 2) / 2 : rawRating;
    }

    const rawDate = dateIdx >= 0 ? (cols[dateIdx] || '').slice(0, 10) : '';
    const season = seasonIdx >= 0 ? cols[seasonIdx] : '';
    const ep = episodeIdx >= 0 ? cols[episodeIdx] : '';
    const rawStatus = statusIdx >= 0 ? (cols[statusIdx] || '').toLowerCase() : '';
    const progress =
      season && ep
        ? `S${String(season).padStart(2, '0')} · E${String(ep).padStart(2, '0')}`
        : rawStatus
          ? rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1)
          : 'Logged on Bingers';

    const year = yearIdx >= 0 && cols[yearIdx] ? cols[yearIdx].slice(0, 4) : '';
    const note =
      noteIdx >= 0 && cols[noteIdx]
        ? cols[noteIdx]
        : 'Synced directly from Amir’s Bingers export.';

    const key = title.toLowerCase();
    const existing = seen.get(key);
    if (!existing || (rawDate && rawDate > existing.watchedDate)) {
      seen.set(key, {
        id: `bingers-${key.replace(/[^a-z0-9]+/g, '-')}`,
        title,
        year,
        rating: rating ?? existing?.rating ?? null,
        status: (rating ?? 0) >= 4.5 ? 'favorite' : 'recent',
        progress,
        watchedDate: rawDate || 'Synced from Bingers',
        accentColor: ACCENT_PALETTE[seen.size % ACCENT_PALETTE.length],
        note,
      });
    }
  }

  const list = Array.from(seen.values());
  if (list.length === 0) {
    throw new Error('No series rows found in that file.');
  }

  // Sort most recent first
  list.sort((a, b) => b.watchedDate.localeCompare(a.watchedDate));
  saveBingersSeries(list);
  return list;
}
