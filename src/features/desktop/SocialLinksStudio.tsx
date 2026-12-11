import { useEffect, useState, type FormEvent } from 'react';
import { studioClient } from '../memories/backend';
import { DEFAULT_DESKTOP, SOCIAL_APPS, socialUrl, type DesktopSettings, type SocialApp, type SocialAppId } from './socialLinks';

const emptyApp: SocialApp = { url: '', description: '', visible: false };
const profileHints: Record<SocialAppId, string> = {
  linkedin: 'linkedin.com/in/your-profile',
  instagram: 'instagram.com/your-profile or @username',
  telegram: 't.me/your-username or @username',
  whatsapp: 'wa.me/your-username or wa.me/your-number',
};
const urlInputId = (id: SocialAppId) => 'social-url-' + id;

export function SocialLinksStudio() {
  const [settings, setSettings] = useState(DEFAULT_DESKTOP);
  const [version, setVersion] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const [invalidApp, setInvalidApp] = useState<SocialAppId>();
  useEffect(() => {
    const request = new AbortController();
    if (!studioClient) return;
    void studioClient.from('room_desktop_settings').select('heading,subtitle,apps,updated_at')
      .eq('singleton', true).abortSignal(request.signal).single().then(({ data, error }) => {
        if (request.signal.aborted) return;
        if (!data || error) { setProblem('Could not load the desktop settings.'); return; }
        setSettings({ heading: data.heading, subtitle: data.subtitle, apps: data.apps });
        setVersion(data.updated_at);
      });
    return () => request.abort();
  }, []);

  function updateApp(id: SocialAppId, update: Partial<SocialApp>) {
    if (invalidApp === id) { setInvalidApp(undefined); setProblem(''); }
    setSettings(current => ({ ...current, apps: { ...current.apps, [id]: { ...emptyApp, ...current.apps[id], ...update } } }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!studioClient || !version || busy) return;
    setNotice('');
    setProblem('');
    setInvalidApp(undefined);
    const rejectLink = (id: SocialAppId, message: string) => {
      setInvalidApp(id);
      setProblem(message);
      const field = event.currentTarget.elements.namedItem(urlInputId(id));
      if (field instanceof HTMLInputElement) field.focus();
    };
    const next: DesktopSettings = { heading: settings.heading.trim(), subtitle: settings.subtitle.trim(), apps: {} };
    if (!next.heading || !next.subtitle) { setProblem('Enter a heading and subtitle.'); return; }
    for (const app of SOCIAL_APPS) {
      const current = settings.apps[app.id] ?? emptyApp;
      const url = current.url.trim() ? socialUrl(app.id, current.url) : '';
      if (url === null) return rejectLink(app.id, 'Enter a ' + app.name + ' link like ' + profileHints[app.id] + '.');
      if (!url && current.visible) return rejectLink(app.id, 'Add a link before showing ' + app.name + '.');
      next.apps[app.id] = { url, description: current.description.trim(), visible: current.visible };
    }
    setBusy(true);
    try {
      const { data, error } = await studioClient.from('room_desktop_settings').update(next)
        .eq('singleton', true).eq('updated_at', version).select('updated_at').maybeSingle();
      if (error) throw error;
      if (!data) { setProblem('The desktop settings changed in another tab. Reload the studio and try again.'); return; }
      setSettings(next);
      setVersion(data.updated_at);
      setNotice('Desktop settings saved.');
    } catch { setProblem('Could not save the desktop settings.'); }
    finally { setBusy(false); }
  }

  return <section className="studio-wall" aria-label="Social Links settings">
    <p>Choose the links visitors can open from the monitor on Amir’s desk.</p>
    <p>Publishing a WhatsApp link that contains your phone number makes that number visible.</p>
    <form className="studio-form" onSubmit={save}>
      <div className="studio-social-actions">
        <button className="studio-primary" type="submit" disabled={busy || !version}>{busy ? 'Saving…' : 'Save desktop settings'}</button>
        {problem && <p id="studio-social-error" role="alert" className="studio-error">{problem}</p>}
        {notice && <p role="status" className="studio-notice">{notice}</p>}
      </div>
      <fieldset disabled={busy || !version} className="studio-social-fields">
        <legend>Desktop text</legend>
        <label>Heading<input maxLength={32} required value={settings.heading} onChange={event => setSettings({ ...settings, heading: event.target.value })} /></label>
        <label>Subtitle<input maxLength={60} required value={settings.subtitle} onChange={event => setSettings({ ...settings, subtitle: event.target.value })} /></label>
      </fieldset>
      {SOCIAL_APPS.map(app => {
        const value = settings.apps[app.id] ?? emptyApp;
        return <fieldset key={app.id} disabled={busy || !version} className="studio-social-fields">
          <legend>{app.name}</legend>
          <label>{app.name} URL<input id={urlInputId(app.id)} type="text" inputMode="url"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={500} placeholder={profileHints[app.id]}
            value={value.url} aria-invalid={invalidApp === app.id} aria-describedby={invalidApp === app.id ? 'studio-social-error' : undefined}
            onChange={event => updateApp(app.id, { url: event.target.value })} /></label>
          <label>{app.name} description<input maxLength={45} value={value.description} placeholder={app.description} onChange={event => updateApp(app.id, { description: event.target.value })} /></label>
          <label className="studio-check"><input type="checkbox" checked={value.visible} onChange={event => updateApp(app.id, { visible: event.target.checked })} /> Show {app.name} on the desktop</label>
        </fieldset>;
      })}
    </form>
  </section>;
}
