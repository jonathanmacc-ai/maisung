// Supabase: auth, profile, background sync, realtime, photo storage.
// If config.js has no keys, the app runs in 本機試用模式 and none of this is used.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import * as store from './store.js';
import { dataURLToBlob, blobToDataURL } from './images.js';
import { debounce } from './util.js';

export const configured = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
export let sb = null;
let user = null;
let channel = null;
let syncing = false;
const statusListeners = new Set();
export let syncStatus = configured ? 'idle' : 'local'; // local | idle | busy | ok | offline | error

function setStatus(s) { syncStatus = s; for (const fn of statusListeners) fn(s); }
export function onSyncStatus(fn) { statusListeners.add(fn); return () => statusListeners.delete(fn); }

const redirectTo = () => location.origin + location.pathname;

export async function init() {
  if (!configured) return null;
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
  });
  const { data } = await sb.auth.getSession();
  user = data.session?.user || null;
  return user;
}

export function onAuth(fn) {
  if (!sb) return;
  sb.auth.onAuthStateChange((event, session) => { user = session?.user || null; fn(event, user); });
}
export const currentUser = () => user;

/* ---------- Auth ---------- */

export async function usernameAvailable(name) {
  const { data, error } = await sb.rpc('username_available', { p_username: name });
  if (error) throw error;
  return !!data;
}

export async function signUp({ email, password, username, displayName }) {
  if (!(await usernameAvailable(username))) throw new Error('呢個用戶名已經有人用咗');
  const { data, error } = await sb.auth.signUp({
    email, password,
    options: { emailRedirectTo: redirectTo(), data: { username, display_name: displayName || username } },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signInGoogle() {
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } });
  if (error) throw error;
}

export async function sendReset(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() + '#/reset-password' });
  if (error) throw error;
}

export async function setPassword(password) {
  const { error } = await sb.auth.updateUser({ password });
  if (error) throw error;
}

export async function signOut() {
  stopRealtime();
  if (sb) await sb.auth.signOut();
  user = null;
}

/* ---------- Profile ---------- */

export async function loadProfile() {
  if (!sb || !user) return null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveProfile({ username, display_name, avatar, avatarDataURL }) {
  const row = { id: user.id, username, display_name, avatar, updated_at: new Date().toISOString() };
  if (avatarDataURL) {
    const path = `${user.id}/avatar-${Date.now()}.jpg`;
    const { error } = await sb.storage.from('photos').upload(path, await dataURLToBlob(avatarDataURL), { contentType: 'image/jpeg', upsert: true });
    if (error) throw error;
    row.avatar = 'path:' + path;
  }
  const { data, error } = await sb.from('profiles').upsert(row).select().single();
  if (error) {
    if (error.code === '23505') throw new Error('呢個用戶名已經有人用咗');
    throw error;
  }
  return data;
}

export async function downloadPhoto(path) {
  const { data, error } = await sb.storage.from('photos').download(path);
  if (error) throw error;
  return blobToDataURL(data);
}

/* ---------- Sync ----------
 * Each synced table: (user_id, id) primary key, data jsonb, updated_at (edit time on the
 * device), deleted, synced_at (server time). Push = upsert dirty rows; a server trigger
 * keeps whichever row has the later updated_at (latest edit wins). Pull = rows whose
 * synced_at is after our last pull.
 */

function toRow(rec) {
  const data = { ...rec };
  for (const f of store.LOCAL_FIELDS) delete data[f];
  return { id: rec.id, data, updated_at: rec.updated_at, deleted: !!rec.deleted };
}

async function uploadPhotoIfNeeded(table, rec) {
  if (!rec.photo || !rec._photoPending) return rec;
  const path = `${user.id}/${table}/${rec.id}-${Date.now()}.jpg`;
  const { error } = await sb.storage.from('photos').upload(path, await dataURLToBlob(rec.photo), { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  const next = { ...rec, photo_path: path, _photoPending: false };
  await store.patchLocal(table, rec.id, { photo_path: path, _photoPending: false });
  return next;
}

async function push() {
  const dirty = store.dirtyRows();
  for (const [table, rec0] of dirty) {
    const rec = await uploadPhotoIfNeeded(table, rec0);
    const { data, error } = await sb.from(table).upsert({ ...toRow(rec), user_id: user.id }, { onConflict: 'user_id,id' }).select().single();
    if (error) throw error;
    await store.markClean(table, rec.id, rec0.updated_at);
    // if the server kept a newer edit from another device, take it
    if (data && data.updated_at > rec.updated_at) await store.applyRemote(table, fromRow(data));
  }
}

function fromRow(row) { return { ...row.data, id: row.id, updated_at: row.updated_at, deleted: row.deleted }; }

async function pull() {
  const since = await store.getMeta('lastPull', {});
  const next = { ...since };
  for (const table of store.SYNCED) {
    let q = sb.from(table).select('*').order('synced_at', { ascending: true }).limit(1000);
    if (since[table]) q = q.gt('synced_at', since[table]);
    const { data, error } = await q;
    if (error) throw error;
    for (const row of data) {
      const local = store.rawGet(table, row.id);
      if (local && local._dirty && local.updated_at > row.updated_at) continue;
      await store.applyRemote(table, fromRow(row));
      next[table] = row.synced_at;
    }
  }
  await store.setMeta('lastPull', next);
}

// Photos after text: fetch missing photos in the background, one at a time.
async function fetchPhotos() {
  for (const table of ['dishes', 'ingredients', 'household_items']) {
    for (const r of store.raw(table)) {
      if (r.deleted || !r.photo_path || r.photo) continue;
      try { await store.patchLocal(table, r.id, { photo: await downloadPhoto(r.photo_path) }); }
      catch (e) { console.warn('photo', e); }
    }
  }
}

export async function syncNow() {
  if (!sb || !user || syncing) return;
  if (!navigator.onLine) { setStatus('offline'); return; }
  syncing = true;
  setStatus('busy');
  try {
    await push();
    await pull();
    setStatus('ok');
    fetchPhotos();
  } catch (e) {
    console.error('sync', e);
    setStatus(navigator.onLine ? 'error' : 'offline');
  } finally {
    syncing = false;
    if (store.dirtyRows().length && navigator.onLine) scheduleSync();
  }
}

export const scheduleSync = debounce(syncNow, 1200);

export function startRealtime() {
  if (!sb || !user || channel) return;
  channel = sb.channel('rows-' + user.id);
  for (const table of store.SYNCED) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table, filter: `user_id=eq.${user.id}` }, async (payload) => {
      const row = payload.new;
      if (!row || !row.id) return;
      await store.applyRemote(table, fromRow(row));
      const since = await store.getMeta('lastPull', {});
      if (!since[table] || row.synced_at > since[table]) await store.setMeta('lastPull', { ...since, [table]: row.synced_at });
      fetchPhotos();
    });
  }
  channel.subscribe();
}

export function stopRealtime() {
  if (channel) { sb.removeChannel(channel); channel = null; }
}

export function startBackgroundSync() {
  store.onChange((_table, remote) => { if (!remote) scheduleSync(); });
  window.addEventListener('online', () => syncNow());
  window.addEventListener('offline', () => setStatus('offline'));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  setInterval(() => { if (store.dirtyRows().length) syncNow(); }, 30000);
  startRealtime();
  syncNow();
}
