import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const env = process.env;
const url = new URL(env.MEMORIES_TEST_URL);
assert(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Use a local test Supabase instance.');
assert(env.MEMORIES_TEST_ANON_KEY, 'Set the local public key.');
const client = () => createClient(url.href, env.MEMORIES_TEST_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const anon = client(), owner = client(), other = client();
const bucket = 'memories';
const id = randomUUID(), revision = randomUUID();
const files = ['thumb', 'room', 'detail'].map(size => `${id}/${revision}/${size}.webp`);
const image = new Blob([Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64')], { type: 'image/webp' });
const memory = { id, title: 'Temporary permissions fixture', capture_date: '2025-01-01', alt_text: 'Test photo', asset_revision: revision, width: 1, height: 1 };
const checked = async request => {
  const { data, error } = await request;
  if (error) throw Error(error.message);
  return data;
};
for (const [actor, prefix] of [[owner, 'OWNER'], [other, 'OTHER']]) {
  await checked(actor.auth.signInWithPassword({ email: env[`MEMORIES_TEST_${prefix}_EMAIL`], password: env[`MEMORIES_TEST_${prefix}_PASSWORD`] }));
}
const allowed = async (actor, value) => assert.equal(await checked(actor.rpc('is_studio_owner')), value);
await allowed(owner, true); await allowed(other, false); await allowed(anon, false);
const originalFrames = await checked(owner.from('memory_frames').select('*').order('slot'));
assert.equal(originalFrames.length, 6);
const free = originalFrames.filter(frame => !frame.memory_id);
assert(free.length >= 2, 'The fixture needs two empty slots in the local test database.');
const saveFrames = frames => owner.rpc('save_memory_frames', { frames });
let assigned = false;
const denied = async request => assert((await request).error, 'The operation should be rejected.');
try {
  for (const actor of [anon, other]) {
    await denied(actor.from('memories').insert(memory));
    await denied(actor.storage.from(bucket).upload(files[0], image));
  }
  await denied(owner.from('memories').insert(memory));
  for (const path of files) await checked(owner.storage.from(bucket).upload(path, image));
  await checked(owner.from('memories').insert(memory));
  for (const actor of [anon, other]) {
    assert.deepEqual(await checked(actor.from('memories').select('id').eq('id', id)), []);
    await denied(actor.storage.from(bucket).download(files[1]));
  }
  const withAssignment = slot => originalFrames.map(frame => frame.slot === slot ? { ...frame, memory_id: id } : frame);
  await denied(other.rpc('save_memory_frames', { frames: withAssignment(free[0].slot) }));
  await checked(saveFrames(withAssignment(free[0].slot)));
  assigned = true;
  await denied(owner.from('memories').delete().eq('id', id));
  assert.deepEqual(await checked(anon.from('memory_frames').select('slot').eq('memory_id', id)), []);
  await checked(saveFrames(withAssignment(free[1].slot)));
  await checked(owner.from('memories').update({ published: true }).eq('id', id));
  assert.deepEqual(await checked(anon.from('memory_frames').select('slot').eq('memory_id', id)), [{ slot: free[1].slot }]);
  for (const actor of [anon, other]) {
    assert.equal((await checked(actor.from('memories').select('id').eq('id', id))).length, 1);
    assert((await checked(actor.storage.from(bucket).download(files[1]))).size > 0);
    await denied(actor.storage.from(bucket).createSignedUrl(files[1], 60));
    assert.deepEqual(await checked(actor.from('memories').update({ title: 'Unauthorized' }).eq('id', id).select('id')).catch(() => []), []);
  }
  await checked(owner.from('memories').update({ published: false }).eq('id', id));
  await denied(anon.storage.from(bucket).download(files[1]));
  assert.deepEqual(await checked(anon.from('memories').select('id').eq('id', id)), []);
  assert.deepEqual(await checked(anon.from('memory_frames').select('slot').eq('memory_id', id)), []);
  console.log('Owner authorization, draft privacy, publication, unsigned download and unpublication passed.');
} finally {
  if (assigned) await checked(saveFrames(originalFrames));
  await checked(owner.from('memories').delete().eq('id', id));
  await checked(owner.storage.from(bucket).remove(files));
  await owner.auth.signOut({ scope: 'local' });
  await other.auth.signOut({ scope: 'local' });
}
