// Shopping-list grouping shared by 購買清單 and the home screen.
// When several dishes use the same ingredient, the list shows it once with the
// quantities added up per unit (e.g. 雞蛋 8 隻, or 蔥 2 條 + 1 棵 when units differ),
// so nothing gets bought twice. Ticking a merged row ticks every dish's line.
import * as store from './store.js';
import { fmtQty } from './util.js';

const MERGE_KEY = 'maisung-merge';
export const mergeOn = () => localStorage.getItem(MERGE_KEY) !== '0'; // default ON
export const setMerge = (on) => localStorage.setItem(MERGE_KEY, on ? '1' : '0');

function itemKey(i) {
  if (i.source === 'household') return 'h:' + (i.household_id || i.name);
  return 'i:' + (i.ingredient_id || i.name.trim());
}

function qtyText(items) {
  const byUnit = new Map();
  for (const i of items) {
    if (i.qty === '' || i.qty == null || isNaN(i.qty)) continue;
    const u = (i.unit || '').trim();
    byUnit.set(u, (byUnit.get(u) || 0) + Number(i.qty));
  }
  return [...byUnit].map(([u, q]) => `${fmtQty(q)} ${u}`.trim()).join(' + ');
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
