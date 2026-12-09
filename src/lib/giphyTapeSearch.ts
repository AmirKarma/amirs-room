export const giphyKey = import.meta.env.VITE_GIPHY_API_KEY?.trim();

type GiphyResult = {
  id: string;
  url?: string;
  source?: string;
  username?: string;
  user?: { display_name?: string; profile_url?: string };
  images?: { fixed_width?: { url?: string; mp4?: string }; downsized?: { url?: string } };
};

type GiphyGif = { id: string; src: string; mp4?: string; creditLabel?: string; creditUrl?: string };
type SearchResult = { status: 'found'; gif: GiphyGif } | { status: 'empty' | 'rate-limited' | 'failed' | 'repeat' };

export type TapePreviewHistory = {
  recentGiphyIds: string[];
  lastGiphyId?: string;
  lastLocalSrc?: string;
};
const resultLimit = 8;

let retryAfter = 0;

function httpsUrl(value?: string) {
  return value?.startsWith('https://') ? value : undefined;
}

export async function searchTapeGif(
  tape: { title: string; year: number; searchTerms?: string; fallbackSearch?: string },
  history: TapePreviewHistory | undefined,
  signal: AbortSignal,
): Promise<SearchResult> {
  if (!giphyKey) return { status: 'empty' };
  if (Date.now() < retryAfter) return { status: 'rate-limited' };

  const query = [tape.title, tape.year, tape.searchTerms].filter(Boolean).join(' ');
  const first = await requestGif(query, giphyKey, history, signal);
  return first.status === 'empty' && tape.fallbackSearch
    ? requestGif(tape.fallbackSearch, giphyKey, history, signal)
    : first;
}

async function requestGif(query: string, key: string, history: TapePreviewHistory | undefined, signal: AbortSignal): Promise<SearchResult> {
  const endpoint = new URL('https://api.giphy.com/v1/gifs/search');
  endpoint.search = new URLSearchParams({ api_key: key, q: query, limit: String(resultLimit), rating: 'pg-13' }).toString();
  const response = await fetch(endpoint, { signal, cache: 'no-store', credentials: 'omit' });
  if (response.status === 429) {
    const header = response.headers.get('Retry-After');
    const seconds = Number(header);
    retryAfter = header && Number.isFinite(seconds)
      ? Date.now() + seconds * 1000
      : Math.max(Date.now() + 60_000, Date.parse(header ?? '') || 0);
    return { status: 'rate-limited' };
  }
  if (!response.ok) return { status: 'failed' };

  const body: { data?: GiphyResult[] } = await response.json();
  if (!Array.isArray(body.data)) return { status: 'failed' };

  const playable = body.data.flatMap(item => {
    const src = httpsUrl(item.images?.fixed_width?.url) ?? httpsUrl(item.images?.downsized?.url);
    if (!src || !item.id) return [];
    const detailUrl = httpsUrl(item.url);
    const source = httpsUrl(item.source);
    const creditLabel = item.user?.display_name || (item.username ? `@${item.username}` : undefined);
    const creditUrl = httpsUrl(item.user?.profile_url) ?? (creditLabel ? detailUrl : source ?? detailUrl);
    return [{ id: item.id, src, mp4: httpsUrl(item.images?.fixed_width?.mp4), creditLabel: creditLabel ?? (source ? 'Source' : undefined), creditUrl }];
  });
  if (!playable.length) return { status: 'empty' };
  const alternatives = playable.filter(item => item.id !== history?.lastGiphyId);
  if (!alternatives.length) return { status: 'repeat' };
  const recent = history?.recentGiphyIds ?? [];
  const unseen = alternatives.find(item => !recent.includes(item.id));
  const leastRecent = [...recent].reverse().find(id => alternatives.some(item => item.id === id));
  const gif = unseen ?? alternatives.find(item => item.id === leastRecent) ?? alternatives[0];
  return { status: 'found', gif };
}
