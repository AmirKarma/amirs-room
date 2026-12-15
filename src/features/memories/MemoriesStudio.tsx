import { LibraryStudio } from '../library/LibraryStudio';
import { GuestbookStudio } from '../guestbook/GuestbookStudio';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ArrowLeft, ArrowRight, BookOpenText, ImagePlus, LogOut, Search, X } from 'lucide-react';
import { GALLERY_FRAMES } from '../../lib/booksAndGalleryData';
import { SocialLinksStudio } from '../desktop/SocialLinksStudio';
import { GiftStudio } from '../gifts/GiftStudio';
import { JournalStudioPanel } from '../journal/JournalStudioPanel';
import { assetPath, cropFromFrame, mediaBucket, studioClient, type Memory, type MemoryFrame, type MediaVariant } from './backend';
import { imageAccept, preparePhoto, removeRevision, uploadRevision } from './media';
import { printRect } from './types';
import './studio.css';

const client = studioClient;
const modules = ['Overview', 'Memories', 'Journal', 'Room Gifts', 'Social Links', 'Library', 'Guestbook', 'Soundtrack', 'Cinema', 'Settings'];
const enabledModules = new Set(['Overview', 'Memories', 'Journal', 'Room Gifts', 'Social Links', 'Library', 'Guestbook']);
const errorText = (error: unknown) => typeof error === 'object' && error && 'message' in error ? String(error.message) : 'Something went wrong.';
const initialFields = { title: '', capture_date: '', location: '', alt_text: '', story: '', published: false };

function usePrivatePhoto(memory: Memory | undefined, variant: MediaVariant, enabled = true) {
  const [photo, setPhoto] = useState<{ path: string; url: string }>();
  const path = memory && enabled ? assetPath(memory, variant) : undefined;
  useEffect(() => {
    if (!client || !path) return;
    let cancelled = false;
    let objectURL = '';
    void client.storage.from(mediaBucket).download(path).then(({ data }) => {
      if (data && !cancelled) {
        objectURL = URL.createObjectURL(data);
        setPhoto({ path, url: objectURL });
      }
    }).catch(() => {});
    return () => { cancelled = true; if (objectURL) URL.revokeObjectURL(objectURL); };
  }, [path]);
  return photo?.path === path ? photo?.url : undefined;
}

function Thumbnail({ memory, choose }: { memory: Memory; choose: () => void }) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!anchor.current) return;
    const watcher = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setVisible(true); watcher.disconnect(); }
    }, { rootMargin: '160px' });
    watcher.observe(anchor.current);
    return () => watcher.disconnect();
  }, []);
  const url = usePrivatePhoto(memory, 'thumb', visible);
  return <button type="button" className="studio-memory" onClick={choose} ref={anchor}>
    <span className="studio-memory__image">{url && <img src={url} alt={memory.alt_text} />}</span>
    <strong>{memory.title}</strong><span>{memory.capture_date} · {memory.published ? 'Published' : 'Draft'}</span>
  </button>;
}

function PrintPreview({ frame, memory, local }: { frame: MemoryFrame; memory?: Memory; local?: string }) {
  const photo = usePrivatePhoto(local ? undefined : memory, 'room');
  const [image, setImage] = useState<{ url: string; w: number; h: number }>();
  const src = local || photo;
  useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onload = () => setImage({ url: src, w: img.naturalWidth, h: img.naturalHeight });
    img.src = src;
    return () => { img.onload = null; };
  }, [src]);
  const spec = GALLERY_FRAMES[frame.slot];
  const w = 300, h = 300 * (spec.h - 2 * (spec.rail + spec.mat)) / (spec.w - 2 * (spec.rail + spec.mat));
  const rect = image && image.url === src ? printRect(w, h, image.w, image.h, cropFromFrame(frame)) : null;
  return <div className="studio-print" style={{ aspectRatio: (spec.w - 2 * spec.rail) / (spec.h - 2 * spec.rail) }}>
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Preview in frame ${frame.slot + 1}`}>
      {rect && <image href={src} x={rect.x} y={rect.y} width={rect.w} height={rect.h} />}
    </svg>
  </div>;
}

function Login({ denied }: { denied: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      const { error } = await client!.auth.signInWithPassword({ email: String(data.get('email')), password: String(data.get('password')) });
      if (error) throw error;
    } catch (reason) { setError(errorText(reason)); }
    finally { setBusy(false); }
  }
  return <main className="studio studio-login"><section><a href="#"><ArrowLeft size={16}/> Back to Amir’s Room</a><p className="studio-kicker">Amir’s Room</p><h1>Content Studio</h1>
    {denied ? <><p role="alert">This account has no owner access.</p><button onClick={() => void client?.auth.signOut({ scope: 'local' })}>Sign out</button></>
      : client ? <form onSubmit={submit}><label>Email<input name="email" type="email" required autoComplete="username" /></label><label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>{error && <p role="alert">{error}</p>}</form>
      : <p>The Studio connection has not been configured.</p>}
  </section></main>;
}

function Studio() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [frames, setFrames] = useState<MemoryFrame[]>([]);
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState<string | 'new' | null>(null);
  const [slot, setSlot] = useState(0);
  const [tab, setTab] = useState('Memories');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const [assigned, setAssigned] = useState<Memory[]>([]);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [journalCounts, setJournalCounts] = useState<{ published: number; drafts: number } | null>(null);
  const [guestbookCount, setGuestbookCount] = useState<number | null>(null);
  const [journalCreateSignal, setJournalCreateSignal] = useState(0);
  const [libraryRevision, setLibraryRevision] = useState(0);
  const [libraryProblem, setLibraryProblem] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const pageSize = 36;
      try {
        const { data, error } = await client!.from('memories').select('*')
          .order('capture_date', { ascending: false }).order('id')
          .ilike('title', `%${query.replace(/[%_\\]/g, '\\$&')}%`)
          .range(page * pageSize, (page + 1) * pageSize)
          .abortSignal(controller.signal);
        if (controller.signal.aborted) return;
        if (error) throw error;
        setMemories(data.slice(0, pageSize) as Memory[]);
        setHasNext(data.length > pageSize);
        setLibraryProblem('');
      } catch (error) {
        if (!controller.signal.aborted) setLibraryProblem(errorText(error));
      }
    }, 140);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, page, libraryRevision]);

  async function loadFrames() {
    const { data, error } = await client!.from('memory_frames').select('*,memory:memories(*)').order('slot');
    if (error) throw error;
    const rows = data as (MemoryFrame & { memory?: Memory })[];
    setFrames(rows.map(({ slot, memory_id, fit, crop_x, crop_y, zoom }) => ({ slot, memory_id, fit, crop_x, crop_y, zoom })));
    setAssigned(rows.flatMap(row => row.memory ? [row.memory] : []));
  }
  useEffect(() => { void loadFrames().catch(error => setProblem(errorText(error))); }, []);
  const apply = async (label: string, operation: () => Promise<void>) => {
    setPending(true); setProblem(''); setNotice('');
    try { await operation(); setNotice(label); return true; }
    catch (error) { setProblem(errorText(error)); return false; }
    finally { setPending(false); }
  };
  async function saveFrames(next: MemoryFrame[]) {
    await apply('Gallery wall saved.', async () => {
      const { error } = await client!.rpc('save_memory_frames', { frames: next });
      if (error) throw error;
      await loadFrames();
    });
  }
  const options = useMemo(() => [...new Map([...assigned, ...memories].map(memory => [memory.id, memory])).values()], [assigned, memories]);
  const current = options.find(memory => memory.id === editor);
  const selected = frames.find(frame => frame.slot === slot);
  const currentPrint = options.find(memory => memory.id === selected?.memory_id);
  function assign(id: string) {
    if (!selected) return;
    const displaced = frames.find(frame => frame.memory_id === id);
    const next = frames.map(frame => frame.slot === slot ? { ...frame, memory_id: id || null,
      fit: displaced?.fit ?? 'cover' as const, zoom: displaced?.zoom ?? 1, crop_x: displaced?.crop_x ?? .5, crop_y: displaced?.crop_y ?? .5 }
      : id && frame.memory_id === id ? { ...selected, slot: frame.slot } : frame);
    void saveFrames(next);
  }
  return <main className="studio studio-shell"><aside className="studio-nav"><a href="#"><ArrowLeft size={16}/> Amir’s Room</a><h1>Content Studio</h1>
    <nav aria-label="Content modules">{modules.map((name) => {
      const enabled = enabledModules.has(name);
      return <button key={name} disabled={!enabled} aria-current={tab === name ? 'page' : undefined} onClick={() => setTab(name)}>{name}{!enabled && <small>Later</small>}</button>;
    })}</nav>
    <button className="studio-quiet" onClick={() => void client!.auth.signOut({ scope: 'local' })}><LogOut size={16}/> Sign out</button></aside>
    <section className="studio-content"><header><p className="studio-kicker">Owner workspace</p><div className="studio-heading"><h2>{tab}</h2>{tab === 'Room Gifts' || tab === 'Social Links' || tab === 'Library' || tab === 'Guestbook' ? null : tab === 'Journal' ? <button className="studio-primary" onClick={() => setJournalCreateSignal(s => s + 1)}><BookOpenText size={19}/> New journal entry</button> : <button className="studio-primary" onClick={() => {setTab('Memories');setEditor('new');}}><ImagePlus size={19}/> Add photograph</button>}</div></header>
      {tab !== 'Journal' && tab !== 'Guestbook' && notice && <p role="status" className="studio-notice">{notice}</p>}{tab !== 'Journal' && tab !== 'Guestbook' && problem && <p role="alert" className="studio-error">{problem}</p>}
      {tab === 'Overview' ? <><section className="studio-wall"><h3>Gallery wall</h3><p>{assigned.filter(photo => photo.published).length} of 6 frames show published photographs.</p><button onClick={() => setTab('Memories')}>Manage memories</button></section>
        <section className="studio-wall"><h3>Pages &amp; Fragments (Journal)</h3><p>{journalCounts ? `${journalCounts.published} published entries · ${journalCounts.drafts} private drafts.` : 'Manage multilingual poems, thoughts, and journal entries for the desk notebook.'}</p><button onClick={() => setTab('Journal')}>Manage journal</button></section>
        <section className="studio-wall"><h3>Guestbook</h3><p>{guestbookCount !== null ? `${guestbookCount} visitor notes slipped under the door.` : 'Read and moderate visitor notes slipped under your hallway door.'}</p><button onClick={() => setTab('Guestbook')}>Manage guestbook</button></section></>
      : tab === 'Guestbook' ? <GuestbookStudio onCountChange={setGuestbookCount} /> : tab === 'Library' ? <LibraryStudio /> : tab === 'Social Links' ? <SocialLinksStudio /> : tab === 'Room Gifts' ? <GiftStudio /> : tab === 'Journal' ? <JournalStudioPanel onCountChange={setJournalCounts} externalCreateSignal={journalCreateSignal} /> : <>
        <section className="studio-wall"><h3>On the wall</h3><div className="studio-slots" aria-label="Physical gallery frames">{frames.map(frame => <button key={frame.slot} aria-pressed={slot === frame.slot} onClick={() => setSlot(frame.slot)}><span>Frame {frame.slot + 1}</span><strong>{options.find(memory => memory.id === frame.memory_id)?.title ?? 'Original print'}</strong></button>)}</div>
          {selected && <div className="studio-assignment"><PrintPreview frame={selected} memory={currentPrint}/><div><h4>Frame {selected.slot + 1}</h4>
            <label>Photograph<select disabled={pending} value={selected.memory_id ?? ''} onChange={event => assign(event.target.value)}><option value="">Original print</option>{options.map(photo => <option key={photo.id} value={photo.id}>{photo.title}{photo.published ? '' : ' (draft)'}</option>)}</select></label>
            {currentPrint && <CropControls key={`${slot}-${selected.memory_id}`} frame={selected} memory={currentPrint} pending={pending} change={frame => void saveFrames(frames.map(item => item.slot === slot ? frame : item))} />}
          </div></div>}
        </section>
        <section className="studio-library"><div className="studio-heading"><h3>Photography library</h3><label className="studio-search"><Search size={16}/><input aria-label="Search photographs" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="Search by title" /></label></div>
          {libraryProblem && <p role="alert" className="studio-error">{libraryProblem}</p>}
          {memories.length ? <div className="studio-grid">{memories.map(memory => <Thumbnail key={memory.id} memory={memory} choose={() => setEditor(memory.id)} />)}</div>
            : <p className="studio-empty">{query ? 'No photographs match this search.' : 'Add a photograph to start your library.'}</p>}
          {(page > 0 || hasNext) && <div className="studio-actions"><button disabled={!page} onClick={() => setPage(page - 1)}><ArrowLeft size={16}/> Previous page</button><button disabled={!hasNext} onClick={() => setPage(page + 1)}>Next page <ArrowRight size={16}/></button></div>}
        </section>
      </>}
    </section>
    {editor && (editor === 'new' || current) && <MemoryEditor key={editor} memory={current} frame={frames.find(frame => frame.memory_id === editor)} pending={pending} close={() => setEditor(null)}
      save={async (fields, file) => apply(current ? 'Photograph saved.' : 'Photograph added.', async () => {
        let revision: Awaited<ReturnType<typeof uploadRevision>> | undefined;
        if (file) revision = await uploadRevision(current?.id ?? crypto.randomUUID(), file);
        try {
          if (current) {
            const assets = revision ? { asset_revision: revision.asset_revision, asset_format: revision.asset_format, width: revision.width, height: revision.height } : {};
            const { error, data } = await client!.from('memories').update({ ...fields, ...assets }).eq('id', current.id).eq('updated_at', current.updated_at).select('id').single();
            if (error || !data) throw error ?? new Error('This photograph changed in another session.');
          } else {
            if (!revision) throw new Error('Choose a photograph.');
            const { error } = await client!.from('memories').insert({ ...fields, ...revision });
            if (error) throw error;
          }
        } catch (error) { if (revision) await removeRevision(revision).catch(() => {}); throw error; }
        if (current && revision) await removeRevision(current).catch(() => {});
        setEditor(null);
        setLibraryRevision(revision => revision + 1);
        await loadFrames();
      })}
      remove={current ? async () => apply('Photograph deleted.', async () => {
        const { error, data } = await client!.from('memories').delete().eq('id', current.id).select('id').single();
        if (error || !data) throw error ?? new Error('Could not delete the photograph.');
        await removeRevision(current).catch(() => {});
        setEditor(null);
        setLibraryRevision(revision => revision + 1);
        await loadFrames();
      }) : undefined}
      error={problem} />}
  </main>;
}

function CropControls({ frame, memory, pending, change }: {
  frame: MemoryFrame; memory: Memory; pending: boolean; change: (frame: MemoryFrame) => void;
}) {
  const [crop, setCrop] = useState(frame);
  return <details className="studio-crop"><summary>Adjust framing</summary><PrintPreview frame={crop} memory={memory}/>
    <label>Fit<select value={crop.fit} onChange={event => setCrop({ ...crop, fit: event.target.value as MemoryFrame['fit'] })}><option value="cover">Fill the print</option><option value="contain">Show entire photo</option></select></label>
    {([['crop_x', 'Horizontal position', 0, 1], ['crop_y', 'Vertical position', 0, 1], ['zoom', 'Zoom', 1, 3]] as const).map(([field, label, min, max]) =>
      <label key={field}>{label}<input type="range" min={min} max={max} step=".01" value={crop[field]} onChange={event => setCrop({ ...crop, [field]: +event.target.value })}/></label>)}
    <button disabled={pending} onClick={() => change(crop)}>Save framing</button>
  </details>;
}

function MemoryEditor({ memory, frame, pending, close, save, remove, error }: {
  memory?: Memory; frame?: MemoryFrame; pending: boolean; close: () => void;
  save: (fields: typeof initialFields, photo?: Awaited<ReturnType<typeof preparePhoto>>) => Promise<boolean>;
  remove?: () => Promise<boolean>; error: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [fields, setFields] = useState<typeof initialFields>(() => memory ? {
    title: memory.title, capture_date: memory.capture_date, location: memory.location, alt_text: memory.alt_text, story: memory.story, published: memory.published,
  } : initialFields);
  const [photo, setPhoto] = useState<Awaited<ReturnType<typeof preparePhoto>>>();
  const [local, setLocal] = useState('');
  const [processing, setProcessing] = useState(false);
  const [fileError, setFileError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const remote = usePrivatePhoto(memory, 'detail', !local);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo.blobs.detail); setLocal(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const busy = processing || pending;
  return <dialog ref={dialog} className="studio-editor" aria-labelledby="studio-editor-title" onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <header className="studio-heading"><h3 id="studio-editor-title">{memory ? 'Edit photograph' : 'Add photograph'}</h3><button type="button" aria-label="Close editor" disabled={busy} onClick={close}><X size={20}/></button></header>
    <form onSubmit={event => { event.preventDefault(); void save({ ...fields, title: fields.title.trim(), alt_text: fields.alt_text.trim() }, photo); }}>
      <div className="studio-editor-grid"><div>
        {(local || remote) && <img className="studio-editor-preview" src={local || remote} alt={fields.alt_text || 'Photo preview'}/>}
        <label>{memory ? 'Replace image' : 'Image'}<input type="file" accept={imageAccept} required={!memory && !photo} disabled={busy} onChange={async event => {
          const file = event.target.files?.[0]; if (!file) return;
          setProcessing(true); setFileError(''); setPhoto(undefined); setLocal('');
          try { setPhoto(await preparePhoto(file)); } catch (error) { setFileError(errorText(error)); }
          finally { setProcessing(false); }
        }}/></label>
        {processing && <p role="status">Preparing three image sizes…</p>}{fileError && <p role="alert" className="studio-error">{fileError}</p>}
        {frame && <PrintPreview frame={frame} memory={memory} local={local || undefined}/>}
      </div><div>
        <label>Title<input required maxLength={150} value={fields.title} onChange={e => setFields({ ...fields, title: e.target.value })}/></label>
        <label>Capture date<input type="date" required value={fields.capture_date} onChange={e => setFields({ ...fields, capture_date: e.target.value })}/></label>
        <label>Location<input maxLength={150} value={fields.location} onChange={e => setFields({ ...fields, location: e.target.value })}/></label>
        <label>Alternative text<input maxLength={300} required value={fields.alt_text} onChange={e => setFields({ ...fields, alt_text: e.target.value })}/></label>
        <label>Personal story<textarea maxLength={8000} rows={4} value={fields.story} onChange={e => setFields({ ...fields, story: e.target.value })}/></label>
        <label className="studio-check"><input type="checkbox" checked={fields.published} onChange={e => setFields({ ...fields, published: e.target.checked })}/> Published</label>
      </div></div>
      {error && <p role="alert" className="studio-error">{error}</p>}
      <div className="studio-actions"><button className="studio-primary" type="submit" disabled={busy || (!memory && !photo) || !!fileError}>{pending ? 'Saving…' : 'Save photograph'}</button>
        {remove && !frame && !confirm && <button type="button" className="studio-danger" disabled={busy} onClick={() => setConfirm(true)}>Delete photograph</button>}
        {frame && <span>Clear the frame assignment before deleting.</span>}
        {remove && confirm && !frame && <><span role="alert">Permanently delete this photograph?</span><button type="button" disabled={busy} onClick={() => setConfirm(false)}>Keep photograph</button><button type="button" className="studio-danger" disabled={busy} onClick={() => void remove()}>Confirm delete</button></>}
      </div>
    </form>
  </dialog>;
}

export default function MemoriesStudio() {
  const [session, setSession] = useState<Session | null>();
  const [access, setAccess] = useState<{ account: string; allowed: boolean }>();
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, session) => { setSession(session); });
    return () => data.subscription.unsubscribe();
  }, []);
  const account = session?.user.id;
  useEffect(() => {
    if (!client || !account) return;
    let active = true;
    void client.rpc('is_studio_owner').then(({ data, error }) => { if (active) setAccess({ account, allowed: !error && data === true }); });
    return () => { active = false; };
  }, [account]);
  if (!client || session === null) return <Login denied={false} />;
  if (session === undefined || access?.account !== account) return <main className="studio studio-login"><p role="status">Opening Content Studio…</p></main>;
  return access?.allowed ? <Studio key={account}/> : <Login denied />;
}
