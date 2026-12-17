export const LIBRARY_CATEGORIES = {
  'currently-reading': 'Currently Reading',
  read: 'Finished Books',
  'to-read': 'Want to Read',
  favorites: 'Favorites',
} as const;

export type LibraryCategory = keyof typeof LIBRARY_CATEGORIES;
export const libraryCategories = Object.keys(LIBRARY_CATEGORIES) as LibraryCategory[];

export interface LibrarySettings {
  profile_url: string;
  widget_enabled: boolean;
  categories: LibraryCategory[];
  favorites_shelf: string;
  visible: boolean;
}

export const defaultLibrary: LibrarySettings = {
  profile_url: '', widget_enabled: true, categories: libraryCategories, favorites_shelf: 'favorites', visible: false,
};

const profilePath = /^\/user\/show\/([1-9][0-9]{0,14})(?:-[a-zA-Z0-9_-]+)?\/?$/;

export function normalizeGoodreadsProfile(input: string): string | null {
  const value = input.trim();
  if (!value) return '';
  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`);
    if (url.protocol !== 'https:' || !['goodreads.com', 'www.goodreads.com'].includes(url.hostname)
        || url.port || url.username || url.password) return null;
    // The full public profile link carries the stable member ID used by Goodreads' widget.
    if (!profilePath.test(url.pathname)) return null;
    return `https://www.goodreads.com${url.pathname.replace(/\/$/, '')}`;
  } catch {
    return null;
  }
}

export function readLibrarySettings(input: unknown): LibrarySettings {
  if (!input || typeof input !== 'object') return defaultLibrary;
  const data = input as Partial<LibrarySettings>;
  const profile = typeof data.profile_url === 'string' ? normalizeGoodreadsProfile(data.profile_url) : '';
  return {
    profile_url: profile ?? '',
    widget_enabled: data.widget_enabled === true,
    categories: libraryCategories.filter(category => Array.isArray(data.categories) && data.categories.includes(category)),
    favorites_shelf: typeof data.favorites_shelf === 'string' && /^[a-z0-9-]{1,60}$/.test(data.favorites_shelf)
      ? data.favorites_shelf : 'favorites',
    visible: Boolean(data.visible && profile),
  };
}

export function widgetSource(settings: LibrarySettings, category: LibraryCategory): URL | undefined {
  const profile = normalizeGoodreadsProfile(settings.profile_url);
  if (!profile || !settings.widget_enabled) return;
  const id = new URL(profile).pathname.match(profilePath)?.[1];
  if (!id) return;
  const shelf = category === 'favorites' ? settings.favorites_shelf : category;
  if (!/^[a-z0-9-]{1,60}$/.test(shelf)) return;
  // Goodreads caches widget responses strictly by widget_id; bump version whenever num_books changes.
  let hash = 2166136261;
  for (const character of `${id}:${shelf}:v2`) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  const url = new URL(`https://www.goodreads.com/review/custom_widget/${id}.${encodeURIComponent(LIBRARY_CATEGORIES[category])}`);
  url.search = new URLSearchParams({
    shelf,
    widget_id: String(hash >>> 0), num_books: '50', cover_position: 'left', cover_size: 'medium',
    show_author: '1', show_cover: '1', show_title: '1', show_rating: '1', show_review: '1',
    sort: category === 'read' ? 'date_read' : 'date_added', order: 'd',
  }).toString();
  return url;
}
