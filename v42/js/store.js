// Local-first store. Everything is read from memory (loaded from IndexedDB at start),
// so screens render instantly. Each write goes to IndexedDB and is marked _dirty
// until the sync module pushes it to Supabase. Deletes are tombstones (deleted: true)
// so they sync too.
import { now, uid } from './util.js';
import { unitFor, buyUnitFor, buyForm } from './units.js';
import { BUILTIN_INGREDIENTS, BUILTIN_HOUSEHOLD, BUILTIN_SNACKS, SAMPLE_DISHES } from './seed.js';

export const SYNCED = ['ingredients', 'dishes', 'list_items', 'household_items'];
const STORES = [...SYNCED, 'meta'];

// Fields that only live on this device and never go to the cloud.
export const LOCAL_FIELDS = ['_dirty', 'photo', '_photoPending'];

let db = null;
const mem = {};
const listeners = new Set();

export async function openStore(namespace) {
  if (db) db.close();
  db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('maisung-' + namespace, 1);
    req.onupgradeneeded = () => {
      for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  for (const s of STORES) mem[s] = new Map((await readAll(s)).map((r) => [r.id, r]));
}

function readAll(store) {
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readonly').objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function writeRec(store, rec) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, 'readwrite');
    t.objectStore(store).put(rec);
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
}

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(store, remote) { for (const fn of listeners) fn(store, remote); }

export function raw(store) { return [...mem[store].values()]; }
export function rawGet(store, id) { return mem[store].get(id) || null; }

/** Local edit: stamps updated_at, marks dirty. */
export async function put(store, rec) {
  const r = { ...rec, updated_at: now(), _dirty: true };
  mem[store].set(r.id, r);
  await writeRec(store, r);
  emit(store, false);
  return r;
}

/** Remote row arriving from Supabase. Latest edit wins. Returns true if applied. */
export async function applyRemote(store, rec) {
  const local = mem[store].get(rec.id);
  if (local && local.updated_at && rec.updated_at && local.updated_at > rec.updated_at) return false;
  const merged = { ...rec, _dirty: false };
  // keep the local photo copy if the photo itself did not change
  if (local && local.photo && local.photo_v === rec.photo_v) merged.photo = local.photo;
  mem[store].set(rec.id, merged);
  await writeRec(store, merged);
  emit(store, true);
  return true;
}

/** Update local-only fields (e.g. a downloaded photo) without marking dirty. */
export async function patchLocal(store, id, fields) {
  const r = mem[store].get(id);
  if (!r) return;
  const n = { ...r, ...fields };
  mem[store].set(id, n);
  await writeRec(store, n);
  emit(store, true);
}

export async function markClean(store, id, updatedAt) {
  const r = mem[store].get(id);
  if (r && r.updated_at === updatedAt) {
    r._dirty = false;
    await writeRec(store, r);
  }
}

export function dirtyRows() {
  const out = [];
  for (const s of SYNCED) for (const r of mem[s].values()) if (r._dirty) out.push([s, r]);
  return out;
}

export async function getMeta(key, def = null) { const r = mem.meta.get(key); return r ? r.value : def; }
export function getMetaSync(key, def = null) { const r = mem.meta.get(key); return r ? r.value : def; }
export async function setMeta(key, value) { const r = { id: key, value }; mem.meta.set(key, r); await writeRec('meta', r); }

/* ---------- Ingredients ---------- */

function mergeBuiltins(builtins, store) {
  const out = new Map(builtins.map((b) => [b.id, { ...b }]));
  for (const r of mem[store].values()) {
    if (r.deleted) out.delete(r.id);
    else out.set(r.id, { ...(out.get(r.id) || {}), ...r });
  }
  return [...out.values()];
}

export function ingredients() {
  return mergeBuiltins(BUILTIN_INGREDIENTS, 'ingredients').sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999) || (a.created_at || '').localeCompare(b.created_at || ''));
}
export function ingredient(id) { return ingredients().find((i) => i.id === id) || null; }

export async function saveIngredient(data) {
  const base = data.id ? rawGet('ingredients', data.id) || ingredient(data.id) || {} : {};
  const rec = { ...base, ...data };
  if (!rec.id) { rec.id = uid(); rec.created_at = now(); rec.builtin = false; }
  return put('ingredients', rec);
}
export async function deleteIngredient(id) {
  const base = rawGet('ingredients', id) || { id };
  return put('ingredients', { ...base, deleted: true });
}

/* ---------- Household add-ons ---------- */

export function householdItems() {
  return mergeBuiltins([...BUILTIN_HOUSEHOLD, ...BUILTIN_SNACKS], 'household_items').filter((h) => h.group !== 'trip' && h.group !== 'preset').map((h) => ({ ...h, group: h.group || 'essential' })).sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999) || (a.created_at || '').localeCompare(b.created_at || ''));
}
export async function saveHousehold(data) {
  const base = data.id ? rawGet('household_items', data.id) || householdItems().find((h) => h.id === data.id) || {} : {};
  const rec = { ...base, ...data };
  if (!rec.id) { rec.id = uid(); rec.created_at = now(); rec.builtin = false; }
  return put('household_items', rec);
}
export async function deleteHousehold(id) {
  const base = rawGet('household_items', id) || { id };
  return put('household_items', { ...base, deleted: true });
}

/* ---------- Dishes ---------- */

export function dishes() { return raw('dishes').filter((d) => !d.deleted); }
export function dish(id) { const d = rawGet('dishes', id); return d && !d.deleted ? d : null; }
export async function saveDish(data) {
  const rec = { ...(data.id ? rawGet('dishes', data.id) || {} : {}), ...data };
  if (!rec.id) { rec.id = uid(); rec.created_at = now(); }
  return put('dishes', rec);
}
export async function deleteDish(id) { const d = rawGet('dishes', id); if (d) return put('dishes', { ...d, deleted: true }); }

export async function seedSamplesOnce() {
  if (getMetaSync('seeded')) return;
  if (raw('dishes').length === 0) {
    for (const d of SAMPLE_DISHES) if (!rawGet('dishes', d.id)) await put('dishes', { ...d, created_at: now() });
  }
  await setMeta('seeded', true);
}

/* ---------- Shopping list ----------
 * Item: { id, source: 'dish'|'manual'|'household', dish_id, dish_name, ingredient_id, household_id,
 *         name, qty, unit, checked (bought), at_home, kind }
 */

export function listItems() {
  return raw('list_items').filter((i) => !i.deleted).sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
}

export async function addDishToList(d, servings) {
  const factor = servings && d.servings ? servings / d.servings : 1;
  const t = now();
  let n = 0;
  for (const line of d.ingredients || []) {
    const ing = line.ingredient_id ? ingredient(line.ingredient_id) : null;
    // v41: the list keeps what you buy (1 支 豉油), the recipe amount is kept beside it
    const cookQ = line.qty === '' || line.qty == null ? '' : Number(line.qty) * factor;
    const b = buyForm(ing || { name: line.name, kind: 'ingredient' }, cookQ, line.unit || '');
    await put('list_items', {
      id: uid(), created_at: t, source: 'dish', dish_id: d.id, dish_name: d.name,
      ingredient_id: line.ingredient_id || null, name: ing?.name || line.name,
      kind: ing?.kind || 'ingredient',
      qty: b.q, unit: b.u, buy_auto: !!b.auto, recipe_qty: cookQ, recipe_unit: line.unit || '',
      servings: servings || d.servings || null,
      checked: false, at_home: false,
    });
    n++;
  }
  return n;
}

// v38: each time a dish is added counts as one portion (its items share one created_at)
const portionKey = (i) => i.created_at;
export function dishPortions(dishId) {
  return [...new Set(listItems().filter((i) => i.dish_id === dishId).map(portionKey))].sort();
}
export const dishCount = (dishId) => dishPortions(dishId).length;
export async function removeDishPortion(dishId) {
  const keys = dishPortions(dishId);
  const last = keys[keys.length - 1];
  if (last == null) return;
  await clearItems((i) => i.dish_id === dishId && portionKey(i) === last);
}

export async function addHouseholdToList(h) {
  const existing = listItems().find((i) => i.source === 'household' && i.household_id === h.id);
  if (existing) return existing;
  return put('list_items', {
    id: uid(), created_at: now(), source: 'household', household_id: h.id, name: h.name, group: h.group || 'essential',
    qty: '', unit: unitFor(h), checked: false, at_home: false,
  });
}

/** v31: 材料庫 tap = one more of this ingredient on the shopping list. */
export async function addIngredientOne(g) {
  const ex = listItems().find((i) => i.ingredient_id === g.id && i.source === 'manual');
  if (ex) return updateItem(ex.id, { qty: (Number(ex.qty) || 0) + 1 });
  return put('list_items', { id: uid(), created_at: now(), source: 'manual', ingredient_id: g.id, name: g.name, kind: g.kind || 'ingredient', qty: 1, unit: buyUnitFor(g), checked: false, at_home: false });
}
// v41: set how many of a 材料庫 item are on the list (0 = take it off)
export async function setIngredientQty(g, n) {
  const ex = listItems().find((i) => i.ingredient_id === g.id && i.source === 'manual');
  if (n <= 0) { if (ex) await put('list_items', { ...ex, deleted: true }); return; }
  if (ex) return updateItem(ex.id, { qty: n, unit: ex.unit || buyUnitFor(g) });
  return put('list_items', { id: uid(), created_at: now(), source: 'manual', ingredient_id: g.id, name: g.name, kind: g.kind || 'ingredient', qty: n, unit: buyUnitFor(g), checked: false, at_home: false });
}
export async function addManualItem(name, qty = '', unit = '') {
  const g = ingredients().find((x) => x.name === (name || '').trim()); // v42: typed name of a 材料庫 item = that item
  return put('list_items', { id: uid(), created_at: now(), source: 'manual', name, qty, unit: unit || unitFor(g || { name }), kind: g?.kind || 'ingredient', ingredient_id: g?.id || null, checked: false, at_home: false });
}

export async function updateItem(id, fields) {
  const r = rawGet('list_items', id);
  if (r) return put('list_items', { ...r, ...fields });
}
/* ---------- v16: 結帳 and the last shopping trip ----------
   Only the most recent trip is kept. It is stored as one row (id 'trip-last') in the household_items table,
   so it syncs to the user's other devices without a schema change. */
const TRIP_ID = 'trip-last';
const TRIP_FIELDS = ['source', 'household_id', 'group', 'ingredient_id', 'dish_id', 'dish_name', 'name', 'qty', 'unit', 'kind'];
export function lastTrip() {
  const r = rawGet('household_items', TRIP_ID);
  return r && !r.deleted && Array.isArray(r.items) ? r : null;
}
/** v27: change or remove the last-trip record (swipe to delete, with 復原). */
export async function patchLastTrip(patch) {
  const r = rawGet('household_items', TRIP_ID);
  if (r) await put('household_items', { ...r, ...patch });
}
const pickFields = (i) => Object.fromEntries(TRIP_FIELDS.filter((k) => i[k] !== undefined).map((k) => [k, i[k]]));
/** v20: 結帳 saves the ticked items as the last trip, then empties the whole list. Returns how many were saved. */
export async function checkout() {
  const all = listItems();
  const bought = all.filter((i) => i.checked && !i.at_home);
  if (bought.length) {
    const base = rawGet('household_items', TRIP_ID) || {};
    await put('household_items', { ...base, id: TRIP_ID, group: 'trip', name: '上次購物', items: bought.map(pickFields), at: now(), deleted: false });
  }
  for (const i of all) await put('list_items', { ...i, deleted: true });
  return bought.length;
}

/* v20: 組合 (presets) — a saved set of items that can be added to the list in one tap. Stored in household_items, group 'preset'. */
export function presets() {
  return raw('household_items').filter((r) => r.group === 'preset' && !r.deleted && Array.isArray(r.items)).sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
}
export async function savePreset(name) {
  const items = listItems().map(pickFields);
  if (!items.length) return null;
  return put('household_items', { id: 'preset-' + uid(), group: 'preset', name, items, created_at: now() });
}
/** v28: edit a 組合 (name and items). */
export async function updatePreset(id, patch) {
  const r = rawGet('household_items', id);
  if (r) await put('household_items', { ...r, ...patch });
}
export const presetItemFromList = (i) => pickFields(i);
export const presetItemFromHousehold = (h) => ({ source: 'household', household_id: h.id, name: h.name, group: h.group || 'essential', qty: '', unit: unitFor(h) });
export const presetItemFromIngredient = (g) => ({ source: 'manual', ingredient_id: g.id, name: g.name, kind: g.kind || 'ingredient', qty: '', unit: unitFor(g) });
export const presetItemManual = (name) => ({ source: 'manual', name, qty: '', unit: unitFor({ name }), kind: 'ingredient' });
export async function deletePreset(id) {
  const r = rawGet('household_items', id);
  if (r) await put('household_items', { ...r, deleted: true });
}
/** Add a set of saved items to the list (unticked), skipping ones already there. */
export async function addItemsToList(items) {
  const have = new Set(listItems().map((i) => (i.household_id || i.ingredient_id || i.name) + '|' + (i.dish_id || '')));
  let n = 0;
  const t0 = Date.now();
  for (const it of items) {
    const k = (it.household_id || it.ingredient_id || it.name) + '|' + (it.dish_id || '');
    if (have.has(k)) continue;
    have.add(k);
    await put('list_items', { ...it, id: uid(), created_at: new Date(t0 + n).toISOString(), checked: false, at_home: false });
    n++;
  }
  return n;
}
/** Put the last trip's items back on the list (unticked), skipping ones already there. */
export async function rebuyLastTrip() {
  const t = lastTrip();
  if (!t) return 0;
  const have = new Set(listItems().map((i) => (i.household_id || i.ingredient_id || i.name) + '|' + (i.dish_id || '')));
  let n = 0;
  const t0 = Date.now();
  for (const it of t.items) {
    const k = (it.household_id || it.ingredient_id || it.name) + '|' + (it.dish_id || '');
    if (have.has(k)) continue;
    await put('list_items', { ...it, id: uid(), created_at: new Date(t0 + n).toISOString(), checked: false, at_home: false });
    n++;
  }
  return n;
}

export async function removeItem(id) { return updateItem(id, { deleted: true }); }
export async function clearItems(pred) {
  for (const i of listItems()) if (pred(i)) await put('list_items', { ...i, deleted: true });
}
