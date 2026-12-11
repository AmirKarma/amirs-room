import { useEffect, useState, type FormEvent } from 'react';
import { studioClient } from '../memories/backend';
import { GiftPhoto } from './CabinetShelf';
import { GIFT_MODELS, GIFT_SLOTS, paypalMeLink, slotName, type GiftModel, type GiftSlot } from './catalog';
import { GIFT_BUCKET, disposeGiftModel, openGiftGlb, prepareGiftPhoto } from './giftMedia';
import { GIFT_PREVIEW_KEY } from './placement';
import './giftStudio.css';

type GiftRow = {
  id: string;
  name: string;
  story: string;
  message: string;
  supporter_name: string;
  supporter_permission: boolean;
  received_on: string | null;
  slot: GiftSlot;
  standard_model: GiftModel | null;
  rotation: number;
  scale: number;
  photo_path: string | null;
  model_path: string | null;
  published: boolean;
  updated_at: string;
};

const empty: GiftRow = {
  id: '', name: '', story: '', message: '', supporter_name: '', supporter_permission: false, received_on: null,
  slot: 'cabinet', standard_model: null, rotation: 0, scale: 1, photo_path: null, model_path: null,
  published: false, updated_at: '',
};
const client = studioClient!;
const bucket = () => client.storage.from(GIFT_BUCKET);

async function checked<T>(query: PromiseLike<{ data: T; error: unknown }>) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

function errorMessage(error: unknown) {
  if (typeof error !== 'object' || !error) return 'The change could not be saved.';
  if ('code' in error && error.code === '23505') return 'This room location already has a published gift. Move or unpublish it before using the location.';
  return 'message' in error ? String(error.message) : 'The change could not be saved.';
}

export function GiftStudio() {
  const [gifts, setGifts] = useState<GiftRow[]>([]);
  const [editing, setEditing] = useState<GiftRow>();
  const [link, setLink] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  useEffect(() => {
    let active = true;
    void Promise.all([
      checked(client.from('room_gift_memories').select('*').order('created_at', { ascending: false })),
      checked(client.from('room_gift_settings').select('paypal_me').eq('singleton', true).single()),
    ]).then(([rows, settings]) => {
      if (!active) return;
      setGifts(rows as GiftRow[]);
      setLink(settings?.paypal_me ?? '');
      setReady(true);
    }).catch(error => { if (active) setProblem(errorMessage(error)); });
    return () => { active = false; };
  }, []);

  async function perform(action: () => Promise<string>) {
    setBusy(true);
    setProblem('');
    setNotice('');
    try { setNotice(await action()); }
    catch (error) { setProblem(errorMessage(error)); }
    finally { setBusy(false); }
  }

  function saveLink(event: FormEvent) {
    event.preventDefault();
    void perform(async () => {
      const normalized = paypalMeLink(link);
      if (link.trim() && !normalized) throw new Error('Enter your PayPal.Me profile link without an amount, such as paypal.me/YourName.');
      await checked(client.from('room_gift_settings').update({ paypal_me: normalized }).eq('singleton', true).select('paypal_me').single());
      setLink(normalized ?? '');
      return normalized ? 'PayPal.Me link saved.' : 'PayPal.Me link cleared.';
    });
  }

  function saveGift(fields: GiftRow, photo: File | undefined, model: File | undefined) {
    void perform(async () => {
      const original = gifts.find(gift => gift.id === fields.id);
      const id = fields.id || crypto.randomUUID();
      const folder = id + '/' + crypto.randomUUID();
      const uploaded: string[] = [];
      const { updated_at: version, ...row } = { ...fields, id, name: fields.name.trim(), supporter_name: fields.supporter_name.trim() };
      let saved: GiftRow;
      try {
        const image = photo ? await prepareGiftPhoto(photo) : undefined;
        if (model) disposeGiftModel(await openGiftGlb(model));
        if (image) {
          row.photo_path = folder + '/object.jpg';
          uploaded.push(row.photo_path);
          await checked(bucket().upload(row.photo_path, image, { contentType: 'image/jpeg' }));
        }
        if (model) {
          row.model_path = folder + '/object.glb';
          uploaded.push(row.model_path);
          await checked(bucket().upload(row.model_path, model, { contentType: 'model/gltf-binary' }));
        }
        const write = fields.id
          ? client.from('room_gift_memories').update(row).eq('id', id).eq('updated_at', version)
          : client.from('room_gift_memories').insert(row);
        const result = await checked(write.select().maybeSingle());
        if (!result) throw new Error('This gift changed in another tab. Reload the studio and try again.');
        saved = result as GiftRow;
      } catch (error) {
        if (uploaded.length) await bucket().remove(uploaded);
        throw error;
      }
      setGifts(list => original ? list.map(gift => gift.id === id ? saved : gift) : [saved, ...list]);
      setEditing(undefined);
      const obsolete = [original?.photo_path, original?.model_path].filter((path): path is string =>
        !!path && path !== row.photo_path && path !== row.model_path);
      const cleanup = obsolete.length ? await bucket().remove(obsolete) : null;
      const status = saved.published ? 'Gift published.' : 'Private draft saved.';
      return cleanup?.error ? status + ' An old media file could not be removed.' : status;
    });
  }

  function previewGift(gift: GiftRow) {
    localStorage.setItem(GIFT_PREVIEW_KEY, JSON.stringify({
      id: gift.id, name: gift.name, story: gift.story, slot: gift.slot, model: gift.standard_model,
      modelUrl: gift.model_path, photoPath: gift.photo_path, rotation: gift.rotation, scale: gift.scale,
    }));
    const destination = new URL(location.pathname, location.origin);
    destination.searchParams.set('gift-preview', '1');
    window.open(destination.href, 'amirs-room-gift-preview');
  }

  function removeGift(gift: GiftRow) {
    if (!window.confirm('Remove this gift and its media from the room?')) return;
    void perform(async () => {
      const removed = await checked(client.from('room_gift_memories').delete().eq('id', gift.id).eq('updated_at', gift.updated_at).select('id').maybeSingle());
      if (!removed) throw new Error('This gift changed in another tab. Reload the studio and try again.');
      setGifts(list => list.filter(item => item.id !== gift.id));
      setEditing(undefined);
      const paths = [gift.photo_path, gift.model_path].filter((path): path is string => !!path);
      const cleanup = paths.length ? await bucket().remove(paths) : null;
      return cleanup?.error ? 'Gift removed. Its private media could not be deleted.' : 'Gift removed.';
    });
  }

  return <section className="studio-wall gift-studio" aria-label="Room Gifts administration">
    <h2>Room Gifts</h2>
    <p>Record the gifts you’ve received and decide which memories appear in the room.</p>
    {problem && <p role="alert">{problem}</p>}
    {notice && <p role="status">{notice}</p>}
    <form className="studio-form" onSubmit={saveLink}>
      <label>PayPal.Me link
        <input value={link} onChange={event => setLink(event.target.value)} placeholder="https://paypal.me/YourName" maxLength={100} disabled={!ready || busy} />
      </label>
      <button type="submit" disabled={!ready || busy}>Save PayPal.Me link</button>
    </form>
    <div className="studio-actions">
      <button type="button" disabled={!ready || busy || editing === empty} onClick={() => setEditing(empty)}>Add a gift</button>
    </div>
    {editing && <GiftEditor key={editing.id} gift={editing} busy={busy} save={saveGift}
      cancel={() => setEditing(undefined)} remove={() => removeGift(editing)} preview={() => previewGift(editing)} />}
    {!editing && ready && gifts.length === 0 && <p>No gifts have been added yet.</p>}
    <div className="studio-gift-list">
      {gifts.map(gift => <button key={gift.id} type="button" className="studio-gift-entry" disabled={busy} onClick={() => setEditing(gift)}>
        <GiftPhoto path={gift.photo_path ?? undefined} name="" privateAsset />
        <span><strong>{gift.name}</strong><small>{gift.published ? 'Published' : 'Draft'} · {slotName(gift.slot)}</small></span>
      </button>)}
    </div>
  </section>;
}

type EditorProps = {
  gift: GiftRow;
  busy: boolean;
  save: (gift: GiftRow, photo?: File, model?: File) => void;
  cancel: () => void;
  remove: () => void;
  preview: () => void;
};

function GiftEditor({ gift, busy, save, cancel, remove, preview }: EditorProps) {
  const [fields, setFields] = useState(gift);
  const [photo, setPhoto] = useState<File>();
  const [model, setModel] = useState<File>();
  function change<K extends keyof GiftRow>(key: K, value: GiftRow[K]) {
    setFields(current => ({ ...current, [key]: value }));
  }
  return <form className="studio-form" onSubmit={event => { event.preventDefault(); save(fields, photo, model); }}>
    <fieldset className="studio-gift-form" disabled={busy}>
      <legend>{gift.id ? 'Edit gift' : 'New gift'}</legend>
      <label>Object name<input required maxLength={90} value={fields.name} onChange={e => change('name', e.target.value)} /></label>
      <label>Date received<input type="date" value={fields.received_on ?? ''} onChange={e => change('received_on', e.target.value || null)} /></label>
      <label>Gift story<textarea rows={4} maxLength={3500} value={fields.story} onChange={e => change('story', e.target.value)} /></label>
      <label>Personal message for the public tag<textarea rows={4} maxLength={460} value={fields.message} onChange={e => change('message', e.target.value)} /></label>
      <label>Supporter display name<input maxLength={70} value={fields.supporter_name} onChange={e => change('supporter_name', e.target.value)} /></label>
      <label className="studio-check"><input type="checkbox" checked={fields.supporter_permission} onChange={e => change('supporter_permission', e.target.checked)} /> I have permission to publish this name</label>
      <label>Room placement<select value={fields.slot} onChange={e => change('slot', e.target.value as GiftSlot)}>
        {GIFT_SLOTS.map(slot => <option key={slot.id} value={slot.id}>{slot.label}</option>)}
      </select></label>
      <label>Illustrated object (optional)<select value={fields.standard_model ?? ''} onChange={e => change('standard_model', (e.target.value || null) as GiftModel | null)}>
        <option value="">Plain frame if no media is available</option>
        {GIFT_MODELS.filter(option => option !== 'print').map(option => <option key={option}>{option}</option>)}
      </select></label>
      <div>
        <label>Photograph<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setPhoto(e.target.files?.[0])} /></label>
        {fields.photo_path && <button type="button" onClick={() => change('photo_path', null)}>Remove saved photograph</button>}
      </div>
      <div>
        <label>Optional 3D model (GLB, max. 4 MB)<input type="file" accept=".glb,model/gltf-binary" onChange={e => setModel(e.target.files?.[0])} /></label>
        {fields.model_path && <button type="button" onClick={() => change('model_path', null)}>Remove saved model</button>}
      </div>
      <label>Rotation in degrees<input type="number" min={-180} max={180} step={1} required value={fields.rotation} onChange={e => change('rotation', e.target.valueAsNumber)} /></label>
      <label>Scale<input type="number" min={.4} max={1.15} step={.05} required value={fields.scale} onChange={e => change('scale', e.target.valueAsNumber)} /></label>
      <label className="studio-check"><input type="checkbox" checked={fields.published} onChange={e => change('published', e.target.checked)} /> Publish in the room</label>
      <div className="studio-actions">
        <button type="submit">Save gift</button>
        <button type="button" onClick={cancel}>Cancel</button>
        {gift.id && <button type="button" onClick={preview}>Preview saved gift in room</button>}
        {gift.id && <button type="button" onClick={remove}>Remove gift</button>}
      </div>
    </fieldset>
  </form>;
}
