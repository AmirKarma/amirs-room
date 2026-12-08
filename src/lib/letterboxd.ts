export interface LetterboxdMovie {
  id: string;
  title: string;
  year: string;
  rating: number | null;
  watchedDate: string;
  posterUrl: string | null;
  review: string;
  link: string;
  rewatch?: boolean;
}

const STORAGE_USER_KEY = 'amirs-room-letterboxd-user';
const STORAGE_CACHE_KEY = 'amirs-room-letterboxd-cache';

export function getSavedLetterboxdUser(fallback = ''): string {
  try {
    return localStorage.getItem(STORAGE_USER_KEY) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveLetterboxdUser(username: string) {
  try {
    localStorage.setItem(STORAGE_USER_KEY, username.trim());
  } catch {
    // ignore
  }
}

export function getCachedLetterboxdMovies(): LetterboxdMovie[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_CACHE_KEY);
    return raw ? (JSON.parse(raw) as LetterboxdMovie[]) : null;
  } catch {
    return null;
  }
}

function parseLetterboxdXml(xmlText: string): LetterboxdMovie[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Could not parse Letterboxd RSS feed. Double-check the username.');
  }

  const items = Array.from(doc.querySelectorAll('item'));
  const movies: LetterboxdMovie[] = [];

  for (const item of items) {
    const getTag = (local: string) => {
      const byNs = item.getElementsByTagName(`letterboxd:${local}`)[0]?.textContent;
      if (byNs) return byNs.trim();
      const byLocal = item.getElementsByTagNameNS('*', local)[0]?.textContent;
      return byLocal?.trim() ?? '';
    };

    const filmTitle = getTag('filmTitle');
    // Skip non-film list items if they lack filmTitle
    if (!filmTitle) continue;

    const filmYear = getTag('filmYear');
    const watchedDate = getTag('watchedDate') || item.querySelector('pubDate')?.textContent?.slice(0, 16) || '';
    const ratingStr = getTag('memberRating');
    const rating = ratingStr ? Number(ratingStr) : null;
    const rewatch = getTag('rewatch').toLowerCase() === 'yes';

    const descHtml = item.querySelector('description')?.textContent ?? '';
    const imgMatch = descHtml.match(/<img[^>]+src="([^"]+)"/i);
    const posterUrl = imgMatch ? imgMatch[1] : null;

    // Strip HTML tags & poster block to extract Amir's clean review text
    const stripped = descHtml
      .replace(/<p>\s*<img[^>]*>\s*<\/p>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const review = stripped.startsWith('Watched on ') ? '' : stripped;

    const link = item.querySelector('link')?.textContent?.trim() ?? '';
    const guid = item.querySelector('guid')?.textContent?.trim() ?? `${filmTitle}-${watchedDate}`;

    movies.push({
      id: guid,
      title: filmTitle,
      year: filmYear,
      rating: Number.isFinite(rating) ? rating : null,
      watchedDate,
      posterUrl,
      review,
      link,
      rewatch,
    });
  }

  return movies;
}

export async function fetchLetterboxdFeed(rawUsername: string): Promise<LetterboxdMovie[]> {
  const username = rawUsername
    .trim()
    .replace(/^https?:\/\/(www\.)?letterboxd\.com\//i, '')
    .replace(/^@/, '')
    .replace(/\/.*$/, '');

  if (!username) {
    throw new Error('Please enter a Letterboxd username.');
  }

  // Try Vite local dev proxy first, then fall back to public CORS proxy for static production deploys
  const endpoints = [
    `/api/letterboxd-rss/${encodeURIComponent(username)}/rss/`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(`https://letterboxd.com/${username}/rss/`)}`,
  ];

  let lastError = 'Could not reach Letterboxd.';
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint);
      if (!res.ok) {
        lastError = res.status === 404 ? `Letterboxd user “${username}” not found.` : `HTTP ${res.status}`;
        continue;
      }
      const xml = await res.text();
      if (!xml.includes('<rss') && !xml.includes('<item')) {
        lastError = `No public RSS entries found for “${username}”.`;
        continue;
      }
      const parsed = parseLetterboxdXml(xml);
      saveLetterboxdUser(username);
      try {
        localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(parsed));
      } catch {
        // ignore quota errors
      }
      return parsed;
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error';
    }
  }

  throw new Error(lastError);
}

export function formatStars(rating: number | null): string {
  if (!rating || rating <= 0) return 'Logged';
  const full = Math.floor(rating);
  const half = rating - full >= 0.45 ? '½' : '';
  return '★'.repeat(full) + half;
}
