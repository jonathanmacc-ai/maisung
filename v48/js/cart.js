// Shopping-list grouping shared by 購買清單 and the home screen.
// When several dishes use the same ingredient, the list shows it once with the
// quantities added up per unit (e.g. 雞蛋 8 隻, or 蔥 2 條 + 1 棵 when units differ),
// so nothing gets bought twice. Ticking a merged row ticks every dish's line.
import * as store from './store.js';
import { fmtQty } from './util.js';
import { buyForm } from './units.js';

const MERGE_KEY = 'maisung-merge';
export const mergeOn = () => localStorage.getItem(MERGE_KEY) !== '0'; // default ON
export const setMerge = (on) => localStorage.setItem(MERGE_KEY, on ? '1' : '0');

// v42: a row typed by name that matches a 材料庫 item counts as that item
const idByName = (name) => store.ingredients().find((g) => g.name === (name || '').trim())?.id || null;
const ingId = (i) => i.ingredient_id || idByName(i.name);
function itemKey(i) {
  if (i.source === 'household') return 'h:' + (i.household_id || i.name);
  return 'i:' + (ingId(i) || i.name.trim());
}

// v41: what to buy, in whole shop units. A seasoning needed by several dishes is still one bottle.
const baseOf = (i) => { const id = ingId(i); return (id && store.ingredient(id)) || { name: i.name, kind: i.kind }; };
export function buyOf(i) { if (i.buy_auto) return { q: 1, u: (i.unit || '').trim(), auto: true }; return i.source === 'household' ? { q: i.qty, u: (i.unit || '').trim(), count: true } : buyForm(baseOf(i), i.qty, i.unit); }
export function qtyText(items) {
  const byUnit = new Map();
  for (const i of items) {
    const b = buyOf(i);
    if (b.q === '' || b.q == null || isNaN(b.q)) continue;
    const e = byUnit.get(b.u) || { sum: 0, auto: false, count: false };
    if (b.auto) e.auto = true; else e.sum += Number(b.q);
    if (b.count) e.count = true;
    byUnit.set(b.u, e);
  }
  return [...byUnit].map(([u, e]) => {
    let q = e.count ? Math.ceil(e.sum - 1e-9) : Math.round(e.sum * 100) / 100;
    if (e.auto) q = Math.max(q, 1);
    return `${fmtQty(q)} ${u}`.trim();
  }).join(' + ');
}

/** Groups list items. Rows that are "屋企有" stay separate from rows still to buy. */
export function groupItems(items, merge = mergeOn()) {
  const map = new Map();
  for (const i of items) {
    const k = merge ? itemKey(i) + '|' + (i.at_home ? 'home' : '') : i.id;
    if (!map.has(k)) map.set(k, { key: k, ids: [], items: [] });
    const g = map.get(k);
    g.ids.push(i.id);
    g.items.push(i);
  }
  return [...map.values()].map((g) => {
    const first = g.items[0];
    const dishes = [...new Set(g.items.map((i) => i.dish_name).filter(Boolean))];
    return {
      ...g,
      name: first.name,
      kind: first.kind || 'ingredient',
      source: first.source,
      unit: first.unit,
      qty: first.qty,
      qtyText: qtyText(g.items),
      checked: g.items.every((i) => i.checked),
      at_home: g.items.every((i) => i.at_home),
      from: g.items.length > 1 && dishes.length > 1 ? dishes.join('、') : (first.source === 'manual' ? '自己加' : dishes.join('、')),
      shared: dishes.length > 1,
    };
  });
}

/** Numbers for the cart dashboard and the home badge. */
export function summary() {
  const all = store.listItems();
  const groups = groupItems(all.filter((i) => !i.at_home), true);
  const toBuy = groups.filter((g) => !g.checked).length;
  const bought = groups.length - toBuy;
  const dishMap = new Map();
  for (const i of all) if (i.source === 'dish' && i.dish_id) dishMap.set(i.dish_id, i.dish_name);
  const shared = groups.filter((g) => g.shared).length;
  return { toBuy, bought, total: groups.length, atHome: all.filter((i) => i.at_home).length, dishes: [...dishMap].map(([id, name]) => ({ id, name })), shared };
}

export const dishInList = (dishId) => store.listItems().some((i) => i.dish_id === dishId);
