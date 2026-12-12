import { useEffect, useState, type FormEvent } from 'react';
import { studioClient } from '../memories/backend';
import { defaultLibrary, LIBRARY_CATEGORIES, libraryCategories, normalizeGoodreadsProfile, readLibrarySettings } from './librarySettings';

export function LibraryStudio() {
  const [settings, setSettings] = useState(defaultLibrary);
  const [version, setVersion] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');

  useEffect(() => {
    const request = new AbortController();
    if (!studioClient) return;
    void studioClient.from('room_library_settings').select('*').eq('singleton', true)
      .abortSignal(request.signal).single().then(({ data, error }) => {
        if (request.signal.aborted) return;
        if (error || !data) { setProblem('Could not load Library settings.'); return; }
        setSettings(readLibrarySettings(data));
        setVersion(data.updated_at);
      });
    return () => request.abort();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!studioClient || !version || busy) return;
    setMessage('');
    setProblem('');
    const url = normalizeGoodreadsProfile(settings.profile_url);
    if (url === null || (settings.visible && !url)) {
      setProblem('Paste the full public Goodreads profile link, including /user/show/ and your member number.');
      return;
    }
    const favorites = settings.favorites_shelf.trim().toLowerCase();
    if (!/^[a-z0-9-]{1,60}$/.test(favorites)) {
      setProblem('Use the shelf name from its Goodreads URL, for example favorites or all-time-favorites.');
      return;
    }
    const next = { ...settings, profile_url: url, favorites_shelf: favorites };
    setBusy(true);
    try {
      const { data, error } = await studioClient.from('room_library_settings').update(next)
        .eq('singleton', true).eq('updated_at', version).select('updated_at').maybeSingle();
      if (error) throw error;
      if (!data) { setProblem('Library settings changed in another tab. Reload and try again.'); return; }
      setSettings(next);
      setVersion(data.updated_at);
      setMessage('Library settings saved.');
    } catch { setProblem('Could not save Library settings.'); }
    finally { setBusy(false); }
  }

  return <section className="studio-wall" aria-label="Library settings">
    <p>Connect your public Goodreads profile once. Visitors see the shelves you maintain on Goodreads.</p>
    <form className="studio-form" onSubmit={save}>
      <fieldset className="studio-social-fields" disabled={!version || busy}>
        <legend>Goodreads connection</legend>
        <label>Goodreads profile URL
          <input type="text" inputMode="url" maxLength={300} spellCheck={false} autoCapitalize="none"
            placeholder="https://www.goodreads.com/user/show/123456-your-name"
            value={settings.profile_url} onChange={event => setSettings({ ...settings, profile_url: event.target.value })} />
        </label>
        <label className="studio-check"><input type="checkbox" checked={settings.visible}
          onChange={event => setSettings({ ...settings, visible: event.target.checked })} /> Open My Library from the bookshelf</label>
        <label className="studio-check"><input type="checkbox" checked={settings.widget_enabled}
          onChange={event => setSettings({ ...settings, widget_enabled: event.target.checked })} /> Show the official Goodreads shelf widget</label>
      </fieldset>
      {settings.widget_enabled && <fieldset className="studio-social-fields" disabled={!version || busy}>
        <legend>Visible reading categories</legend>
        {libraryCategories.map(category => <label key={category} className="studio-check">
          <input type="checkbox" checked={settings.categories.includes(category)}
            onChange={event => {
              const enabled = event.target.checked;
              setSettings(current => ({
                ...current,
                categories: enabled ? [...current.categories, category] : current.categories.filter(item => item !== category),
              }));
            }} /> {LIBRARY_CATEGORIES[category]}
        </label>)}
        {settings.categories.includes('favorites') && <label>Favorites shelf name in Goodreads
          <input maxLength={60} value={settings.favorites_shelf} onChange={event => setSettings({ ...settings, favorites_shelf: event.target.value })} />
        </label>}
      </fieldset>}
      <div className="studio-social-actions">
        <button className="studio-primary" type="submit" disabled={!version || busy}>{busy ? 'Saving…' : 'Save Library settings'}</button>
        {problem && <p className="studio-error" role="alert">{problem}</p>}
        {message && <p className="studio-notice" role="status">{message}</p>}
      </div>
    </form>
  </section>;
}
