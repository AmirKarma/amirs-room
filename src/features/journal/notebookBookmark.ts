const STORAGE_KEY = 'amirs-room.notebook.bookmark.v1';

export function readNotebookBookmark(): string | null {
  try { return window.localStorage.getItem(STORAGE_KEY) || null; }
  catch { return null; }
}

export function writeNotebookBookmark(id: string | null): boolean {
  try {
    if (id) window.localStorage.setItem(STORAGE_KEY, id);
    else window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch { return false; }
}
