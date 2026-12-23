import { esc, $, $$, toast, go, fmtQty, stars, now } from '../util.js';
import * as store from '../store.js';
import { CATEGORIES, REGIONS } from '../seed.js';
import { wheelPicker } from '../wheel.js';
import { topbar, backBtn, dishImg, categoryLabel, catOf, itemImg, openSheet, closeSheet, confirmSheet } from '../ui.js';
import { catPic } from '../itemphotos.js';
import { pickPhoto } from '../images.js';
import { enableDrag } from '../drag.js';
import { dishInList } from '../cart.js';
import { qtyInputHTML, readQty, installQtyFields } from '../qtyfield.js';
import { unitFor } from '../units.js';
import { attachSwipeQty } from '../swipeqty.js';

/* ---------- 菜單 list ---------- */
// v35: several filters at once; tap a chosen one again to take it off. Nothing chosen = 全部.
const view = { q: '', sort: 'name', cats: new Set(), rated: false, edit: false, wheel: 'all' };
const catOn = (id) => (id === 'all' ? !view.cats.size && !view.rated : id === 'rated' ? view.rated : view.cats.has(id));
// v36: the category row is a sideways wheel. Turning it takes the dish list to that category; scrolling the dishes turns the wheel.
// Tapping the category in the middle frame filters (several allowed, tap again to remove). 全部 clears.
const CW_ITEMS = [{ id: 'all', label: '全部', emoji: '🍱' }, ...CATEGORIES, { id: 'rated', label: '4 星以上', emoji: '★' }];
const CW_W = 76; // px per wheel item
// v37: picture size slider: 4, 2 or 1 per row (right = bigger), default kept on this phone
const SIZES = [4, 2, 1];
// the slider changes the size for now; 設做預設 keeps it for next time
const defCols = () => { const n = Number(localStorage.getItem('menuCols')); return SIZES.includes(n) ? n : 2; };
let curCols = null;
const dishCols = () => curCols ?? defCols();
const PORTION_LABELS = Array.from({ length: 11 }, (_, i) => `${i} 份`); // v38
// v39: 1–10 then bigger steps; slide sideways for ±1, the wheel turns itself when it reaches one of these
const SERVE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50];
const SERVE_LABELS = SERVE_VALUES.map((v) => `${v} 人`);
const serveIdx = (n) => { const k = SERVE_VALUES.findIndex((v) => v >= (n || 2)); return k < 0 ? SERVE_VALUES.length - 1 : k; };
const PORTION_VALUES = Array.from({ length: 11 }, (_, i) => i);

export function renderMenu(app) {
  view.edit = false; // v17: 改名 and 刪除 only show after tapping 編輯
  app.innerHTML = `${topbar('菜單', { left: backBtn('#/home'), right: `<button class="btn-small" id="menu-edit">編輯</button>` })}
    <div class="page">
      <div class="toolbar">
        <input type="search" id="q" placeholder="搵菜式…" value="${esc(view.q)}" enterkeyhint="search">
        <select id="sort" aria-label="排序">
          <option value="name" ${view.sort === 'name' ? 'selected' : ''}>按名稱</option>
          <option value="rating" ${view.sort === 'rating' ? 'selected' : ''}>按評分</option>
          <option value="recent" ${view.sort === 'recent' ? 'selected' : ''}>最近新增</option>
        </select>
      </div>
      <div class="hint menu-hint">撳一下加一份 · 撳住左右掃加減 · 撳實唔郁睇煮法同編輯</div>
      <div class="size-row"><span class="sz-s" aria-hidden="true">▦</span><input type="range" id="dsize" min="0" max="200" step="1" value="${SIZES.indexOf(dishCols()) * 100}" aria-label="相大細"><span class="sz-l" aria-hidden="true">▢</span><button class="btn-small sz-save ${dishCols() === defCols() ? 'hidden' : ''}" id="dsave">設做預設</button></div>
      <div class="cat-wheel" id="catwheel">
        <div class="cw-frame" aria-hidden="true"></div>
        <div class="cw-track" id="cats">
          ${CW_ITEMS.map((c, k) => `<button class="cw-item ${catOn(c.id) ? 'on' : ''}" data-cat="${c.id}" data-k="${k}"><span class="cw-emo">${catPic(c.id)}</span><span class="cw-lab">${esc(c.label)}</span></button>`).join('')}
        </div>
      </div>
      <div id="grid"></div>
    </div>
    <a class="btn btn-primary fab" href="#/dish/new" style="text-decoration:none">＋ 新增菜式</a>`;

  const drawGrid = () => {
    let list = store.dishes();
    const q = view.q.trim().toLowerCase();
    if (q) list = list.filter((d) => [d.name, d.region, categoryLabel(d), ...(d.ingredients || []).map((l) => l.name)].join(' ').toLowerCase().includes(q));
    // v46 (owner): the category in the wheel's frame is what shows; tapped ones stay pinned and add to it
    const w = view.wheel || 'all';
    const rated = view.rated || w === 'rated';
    const cats = new Set(view.cats); if (w !== 'all' && w !== 'rated') cats.add(w);
    if (w === 'all') cats.clear();
    if (rated) list = list.filter((d) => (d.rating || 0) >= 4);
    if (cats.size) list = list.filter((d) => cats.has(catOf(d)));
    if (view.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'zh-HK'));
    else if (view.sort === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.name.localeCompare(b.name, 'zh-HK'));
    else list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const card = (d) => `
        <div class="dish-card ${store.dishCount(d.id) ? 'in' : ''}" data-dish="${esc(d.id)}">
          ${store.dishCount(d.id) ? `<span class="dish-badge">${store.dishCount(d.id)}</span>` : ''}
          <a href="#/dish/${encodeURIComponent(d.id)}" class="dish-link" draggable="false">
            <div class="ph">${dishImg(d)}</div>
            <div class="body"><div class="name">${esc(d.name)}</div>
              <div class="meta">${esc(categoryLabel(d))} · ${esc(d.region || '')}</div>${stars(d.rating)}</div>
          </a>
          ${view.edit ? `<div class="card-actions">
            <button class="act-edit" data-rename="${esc(d.id)}" aria-label="改名或編輯 ${esc(d.name)}">${ICON_PENCIL}<span>改名</span></button>
            <button class="act-del" data-del="${esc(d.id)}" aria-label="刪除 ${esc(d.name)}">${ICON_TRASH}</button>
          </div>` : ''}
        </div>`;
    const secs = CATEGORIES.map((c) => ({ c, ds: list.filter((d) => catOf(d) === c.id) })).filter((s) => s.ds.length);
    $('#grid', app).innerHTML = list.length
      ? secs.map((s) => `<section class="dish-sec" data-sec="${s.c.id}"><h3 class="dish-sec-h">${catPic(s.c.id)} ${esc(s.c.label)}</h3><div class="dish-grid cols-${dishCols()}">${s.ds.map(card).join('')}</div></section>`).join('')
      : `<div class="empty">${store.dishes().length ? '冇符合嘅菜式' : '未有菜式，撳下面「新增菜式」開始'}</div>`;
  };
  drawGrid();
  $('#menu-edit', app).onclick = (e) => {
    view.edit = !view.edit;
    e.target.textContent = view.edit ? '完成' : '編輯';
    $('#grid', app).classList.toggle('editing', view.edit);
    drawGrid();
  };
  // v38: tap a dish = add one portion; v41: press and slide right/left = more/fewer portions, press still = open it
  const setPortions = async (d, want) => {
    while (store.dishCount(d.id) < want) await store.addDishToList(d, null);
    while (store.dishCount(d.id) > want) await store.removeDishPortion(d.id);
  };
  const sq = attachSwipeQty($('#grid', app), {
    selector: '.dish-link', idOf: (el) => el.closest('[data-dish]').dataset.dish,
    current: (id) => store.dishCount(id),
    preview: (el, n) => {
      const card = el.closest('.dish-card');
      let b = card.querySelector('.dish-badge');
      if (!b) { b = document.createElement('span'); b.className = 'dish-badge'; card.prepend(b); }
      b.textContent = String(n);
      card.classList.toggle('in', n > 0);
    },
    apply: async (id, n) => {
      const d = store.dish(id); if (!d) return;
      if (!(d.ingredients || []).length) { toast(`「${d.name}」未有材料，撳實入去加`); drawGrid(); return; }
      await setPortions(d, n);
      toast(n ? `「${d.name}」· 清單有 ${n} 份` : `已由清單移除「${d.name}」`);
      drawGrid();
    },
    onHold: (id) => go('#/dish/' + encodeURIComponent(id)),
  });
  $('#grid', app).addEventListener('click', async (e) => {
    if (sq.swallowClick()) { if (e.target.closest('.dish-link')) e.preventDefault(); return; }
    const link = e.target.closest('.dish-link');
    if (link) {
      e.preventDefault();
      const d = store.dish(link.closest('[data-dish]').dataset.dish);
      if (!d) return;
      if (!(d.ingredients || []).length) { toast(`「${d.name}」未有材料，撳實入去加`); return; }
      await store.addDishToList(d, null);
      navigator.vibrate?.(6);
      toast(`已加「${d.name}」· 清單有 ${store.dishCount(d.id)} 份`);
      return;
    }
    const ren = e.target.closest('[data-rename]');
    const del = e.target.closest('[data-del]');
    if (ren) { renameDish(ren.dataset.rename); return; }
    if (del) {
      const d = store.dish(del.dataset.del);
      if (d && await confirmSheet(`刪除「${d.name}」？刪咗就搵唔返。`, '刪除')) { await store.deleteDish(d.id); toast('已刪除'); }
    }
  });
  $('#q', app).oninput = (e) => { view.q = e.target.value; drawGrid(); };
  $('#sort', app).onchange = (e) => { view.sort = e.target.value; drawGrid(); };
  wireCatWheel(app, drawGrid);
  $('#dsize', app).oninput = (e) => {
    const n = SIZES[Math.round(Number(e.target.value) / 100)] || 2; // v39: smooth slider, size switches half-way between stops
    if (n === dishCols()) return;
    curCols = n;
    $('#dsave', app).classList.toggle('hidden', n === defCols());
    $$('#grid .dish-grid', app).forEach((g) => { g.classList.remove('cols-1', 'cols-2', 'cols-4'); g.classList.add('cols-' + n); });
    navigator.vibrate?.(6);
  };
  $('#dsize', app).onchange = (e) => { e.target.value = String(SIZES.indexOf(dishCols()) * 100); }; // settle on the stop when let go
  $('#dsave', app).onclick = () => { localStorage.setItem('menuCols', String(dishCols())); $('#dsave', app).classList.add('hidden'); toast('已設做預設'); };
  return { refresh: drawGrid };
}

const ICON_PENCIL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const ICON_TRASH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>';

/** Quick rename from the menu list, with a link to the full editor. */
function renameDish(id) {
  const d = store.dish(id);
  if (!d) return;
  const el = openSheet({
    title: '改名', short: true,
    body: `<div class="field"><label for="rn">菜名</label><input id="rn" maxlength="40" value="${esc(d.name)}"></div>
      <div class="error" id="rn-err"></div>
      <button class="btn-primary btn-block" id="rn-save">儲存</button>
      <a class="btn btn-block" href="#/dish/${encodeURIComponent(d.id)}/edit" id="rn-full" style="display:block;text-align:center;margin-top:10px;text-decoration:none">編輯材料、做法同相片</a>`,
  });
  const inp = $('#rn', el);
  inp.focus(); inp.select();
  const save = async () => {
    const name = inp.value.trim();
    if (!name) { $('#rn-err', el).textContent = '請填菜名'; return; }
    await store.saveDish({ id: d.id, name });
    closeSheet();
    toast('已改名');
  };
  $('#rn-save', el).onclick = save;
  inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } };
  $('#rn-full', el).onclick = () => closeSheet();
}

/* ---------- Dish detail ---------- */
export function renderDish(app, id) {
  const d = store.dish(id);
  if (!d) { app.innerHTML = `${topbar('菜式')}<div class="empty">搵唔到呢個菜式</div>`; return; }
  let servings = null; // null = use the dish's default

  const draw = () => {
    const base = Number(d.servings) || null;
    const factor = servings && base ? servings / base : 1;
    app.innerHTML = `${topbar(d.name, { left: backBtn('#/menu'), right: `<a class="btn btn-small" href="#/dish/${encodeURIComponent(d.id)}/edit" style="text-decoration:none">編輯</a>` })}
      <div class="page stack">
        <div class="hero">${dishImg(d)}</div>
        <div class="row"><h1 class="grow">${esc(d.name)}</h1></div>
        <div class="tags"><span class="tag">${esc(categoryLabel(d))}</span><span class="tag">${esc(d.region || '')}</span>${base ? `<span class="tag">預設 ${base} 人份</span>` : ''}</div>
        <div><h3>我嘅評分</h3><div class="rate" id="rate">${[1, 2, 3, 4, 5].map((n) => `<button data-r="${n}" class="${n <= (d.rating || 0) ? 'on' : ''}" aria-label="${n} 星">★</button>`).join('')}</div></div>
        <div class="card">
          <div class="row"><h2 class="grow">材料</h2>
            <div class="row">
              <span class="small muted">人數</span>
              <button type="button" id="servings-pick" class="servings-btn" aria-label="人數">${servings ? `${servings} 人` : '請選擇'}</button>
            </div>
          </div>
          ${servings ? `<div class="hint">按 ${servings} 人計（預設 ${base || '?'} 人）。<button class="link-btn" id="skip">清除</button></div>` : `<div class="hint">揀人數，材料份量會自動計；唔揀就用預設 ${base || '?'} 人份量。</div>`}
          <ul class="ing-lines">
            ${(d.ingredients || []).map((l) => {
              const ing = l.ingredient_id ? store.ingredient(l.ingredient_id) : null;
              const q = l.qty === '' || l.qty == null ? '' : fmtQty(Number(l.qty) * factor);
              return `<li>${itemImg(ing || { name: l.name, emoji: '🥣' }, 'mini-img')}<span class="grow">${esc(ing?.name || l.name)}</span><span class="qty">${esc(q)} ${esc(l.unit || '')}</span></li>`;
            }).join('') || '<li class="muted">未有材料</li>'}
          </ul>
        </div>
        ${d.method ? `<div class="card"><h2>做法</h2><div class="method">${esc(d.method)}</div></div>` : ''}
        <div class="savebar dish-savebar">
          <button type="button" class="servings-btn portions-btn" id="portions" aria-label="購買清單份數">清單有 <b>${store.dishCount(d.id)}</b> 份</button>
          <button class="btn-primary grow" id="add">加多一份${servings ? `（${servings} 人）` : ''}</button>
        </div>
      </div>`;

    $$('[data-r]', app).forEach((b) => (b.onclick = async () => {
      const r = Number(b.dataset.r);
      d.rating = d.rating === r ? 0 : r; // tap same star again to clear
      await store.saveDish({ id: d.id, rating: d.rating });
      $$('[data-r]', app).forEach((x) => x.classList.toggle('on', Number(x.dataset.r) <= d.rating));
    }));
    $('#servings-pick', app).onclick = (e) => {
      wheelPicker({
        anchor: e.currentTarget, title: '幾多人食？', labels: SERVE_LABELS, index: serveIdx(servings || base),
        values: SERVE_VALUES, fmt: (v) => `${v} 人`,
        typeLabel: '✏️ 自己打', typeSuffix: '人',
        clearLabel: servings ? '用預設' : '', onOk: (i, v) => { servings = v || SERVE_VALUES[i]; draw(); }, onClear: () => { servings = null; draw(); },
      });
    };
    const skip = $('#skip', app);
    if (skip) skip.onclick = () => { servings = null; draw(); };
    // v38: shows how many portions are on the list; change it here and the list changes at once
    const setPortions = async (want) => {
      if (!(d.ingredients || []).length) { toast('未有材料，撳「編輯」加材料先'); return; }
      while (store.dishCount(d.id) < want) await store.addDishToList(d, servings);
      while (store.dishCount(d.id) > want) await store.removeDishPortion(d.id);
      draw();
    };
    $('#add', app).onclick = async () => { await setPortions(store.dishCount(d.id) + 1); toast(`清單有 ${store.dishCount(d.id)} 份`); };
    $('#portions', app).onclick = (e) => {
      wheelPicker({
        anchor: e.currentTarget, title: '購買清單要幾多份？', labels: PORTION_LABELS, index: Math.min(10, store.dishCount(d.id)),
        values: PORTION_VALUES, min: 0, fmt: (v) => `${v} 份`,
        onOk: (i, v) => setPortions(Math.min(30, v ?? i)),
      });
    };
  };
  draw();
}

/* ---------- Dish create / edit ---------- */
export function renderDishEditor(app, id) {
  const existing = id ? store.dish(id) : null;
  if (id && !existing) { app.innerHTML = `${topbar('編輯菜式')}<div class="empty">搵唔到呢個菜式</div>`; return; }
  const draft = existing
    ? JSON.parse(JSON.stringify(existing))
    : { name: '', category: '', category_other: '', region: '', servings: 2, rating: 0, ingredients: [], method: '' };
  let cleanupDrag = null;

  if (existing) draft.category = catOf(draft);
  const valid = () => draft.name.trim() && draft.category && (draft.region || '').trim();

  app.innerHTML = `${topbar(existing ? '編輯菜式' : '新增菜式', { left: backBtn(existing ? `#/dish/${encodeURIComponent(existing.id)}` : '#/menu') })}
    <form class="page" id="dish-form" novalidate style="padding-top:12px">
      <div class="field"><label for="name">菜名 <span class="req">*</span></label><input id="name" maxlength="40" value="${esc(draft.name)}" placeholder="例如 番茄炒蛋"></div>
      <div class="field"><label>類別 <span class="req">*</span></label>
        <div class="chips" style="flex-wrap:wrap">${CATEGORIES.map((c) => `<button type="button" class="chip ${draft.category === c.id ? 'on' : ''}" data-cat="${c.id}">${catPic(c.id)} ${c.label}</button>`).join('')}</div>
      </div>
      <div class="field"><label for="region">國家／地區 <span class="req">*</span></label>
        <input id="region" list="regions" maxlength="20" value="${esc(draft.region || '')}" placeholder="例如 香港、日本">
        <datalist id="regions">${REGIONS.map((r) => `<option value="${esc(r)}">`).join('')}</datalist>
      </div>
      <div class="field"><label for="servings">預設人數</label>
        <button type="button" id="servings" class="servings-btn">${draft.servings ? `${draft.servings} 人` : '請選擇'}</button></div>

      <div class="field">
        <div class="row"><label class="grow" style="margin:0">材料</label><button type="button" class="btn-small" id="open-picker">＋ 加材料</button></div>
        <div class="dropzone" id="drop" style="margin-top:6px"></div>
        <div class="hint">撳「加材料」，然後撳一下就加入；或者長按材料拖落上面個框。</div>
      </div>

      <div class="field"><label for="method">做法</label><textarea id="method" placeholder="1. …">${esc(draft.method || '')}</textarea></div>

      <div class="field"><label>相片（自己煮嘅成品，可選）</label>
        <div class="photo-pick"><div class="thumb" id="thumb">${draft.photo ? `<img src="${esc(draft.photo)}" alt="">` : '📷'}</div>
          <div class="stack"><button type="button" class="btn-small" id="photo">揀相</button>${draft.photo ? '<button type="button" class="btn-small danger" id="rm-photo">移除相片</button>' : ''}</div></div>
        <div class="hint">相片會自動壓縮（約 300 KB）。</div>
      </div>

      ${existing ? `<div class="field"><button type="button" class="btn-block danger" id="del">刪除呢個菜式</button></div>` : ''}
      <div class="savebar"><div class="error" id="dish-err"></div><button type="submit" class="btn-primary btn-block" id="save">儲存</button>
        <div class="hint" id="why" style="text-align:center"></div></div>
    </form>`;

  const form = $('#dish-form', app);
  const refreshSave = () => {
    const ok = valid();
    $('#save', app).disabled = !ok;
    const missing = [];
    if (!draft.name.trim()) missing.push('菜名');
    if (!draft.category) missing.push('類別');
    if (!(draft.region || '').trim()) missing.push('國家／地區');
    $('#why', app).textContent = ok ? '' : `要填：${missing.join('、')}`;
  };

  const drawLines = () => {
    const box = $('#drop', app);
    box.innerHTML = draft.ingredients.length
      ? draft.ingredients.map((l, i) => {
          const ing = l.ingredient_id ? store.ingredient(l.ingredient_id) : null;
          return `<div class="edit-line" data-i="${i}">
            ${itemImg(ing || { emoji: '🥣' }, 'mini-img')}
            <span class="nm">${esc(ing?.name || l.name)}</span>
            ${qtyInputHTML(l.qty)}
            <span class="unit-fixed">${esc(l.unit || unitFor(ing || { name: l.name }))}</span>
            <button type="button" class="icon-btn danger" data-rm="${i}" aria-label="移除">✕</button>
          </div>`;
        }).join('')
      : `<div class="empty">將材料拖嚟呢度</div>`;
    installQtyFields();
    $$('[data-f]', box).forEach((inp) => (inp.onchange = inp.oninput = () => {
      const i = Number(inp.closest('[data-i]').dataset.i);
      const f = inp.dataset.f;
      if (f === 'qty') { const v = readQty(inp); if (v !== null) draft.ingredients[i].qty = v; }
      else draft.ingredients[i][f] = inp.value;
    }));
    $$('[data-rm]', box).forEach((b) => (b.onclick = () => { draft.ingredients.splice(Number(b.dataset.rm), 1); drawLines(); }));
  };

  const addIngredient = (ingId) => {
    const ing = store.ingredient(ingId);
    if (!ing) return;
    if (draft.ingredients.some((l) => l.ingredient_id === ingId)) { toast(`${ing.name} 已經加咗`); return; }
    draft.ingredients.push({ ingredient_id: ing.id, name: ing.name, qty: '', unit: unitFor(ing) });
    drawLines();
    markPicked();
    const last = $('#drop', app).lastElementChild;
    if (last) last.querySelector('input[data-f=qty]')?.focus({ preventScroll: true });
  };

  let pickerEl = null;
  const markPicked = () => {
    if (!pickerEl) return;
    const ids = new Set(draft.ingredients.map((l) => l.ingredient_id));
    $$('[data-ing]', pickerEl).forEach((b) => b.classList.toggle('added', ids.has(b.dataset.ing)));
  };

  const openPicker = () => {
    let tab = 'ingredient', q = '';
    pickerEl = openSheet({
      title: '加材料', short: true,
      body: `<div class="tabs"><button type="button" data-t="ingredient" class="on">材料</button><button type="button" data-t="seasoning">調味料</button></div>
        <input type="search" id="pq" placeholder="搵材料…" style="margin-bottom:10px">
        <div class="pick-grid" id="pgrid"></div>
        <div class="hint" style="margin-top:10px">搵唔到？去「材料庫」新增。</div>`,
      onClose: () => { if (cleanupDrag) cleanupDrag(); cleanupDrag = null; pickerEl = null; },
    });
    const drawPick = () => {
      const list = store.ingredients().filter((i) => i.kind === tab && (!q || i.name.includes(q)));
      $('#pgrid', pickerEl).innerHTML = list.map((i) => `<button type="button" class="pick-item" data-ing="${esc(i.id)}">${itemImg(i)}<span class="nm">${esc(i.name)}</span></button>`).join('') || '<div class="muted">冇結果</div>';
      markPicked();
    };
    $$('[data-t]', pickerEl).forEach((b) => (b.onclick = () => { tab = b.dataset.t; $$('[data-t]', pickerEl).forEach((x) => x.classList.toggle('on', x === b)); drawPick(); }));
    $('#pq', pickerEl).oninput = (e) => { q = e.target.value.trim(); drawPick(); };
    $('#pgrid', pickerEl).addEventListener('click', (e) => { const b = e.target.closest('[data-ing]'); if (b) addIngredient(b.dataset.ing); });
    cleanupDrag = enableDrag({ source: $('#pgrid', pickerEl), dropzone: () => $('#drop', app), onDrop: addIngredient });
    drawPick();
    $('#drop', app).scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  // wire inputs
  $('#name', app).oninput = (e) => { draft.name = e.target.value; refreshSave(); };
  $$('[data-cat]', app).forEach((b) => (b.onclick = () => {
    draft.category = b.dataset.cat;
    $$('[data-cat]', app).forEach((x) => x.classList.toggle('on', x === b));
    refreshSave();
  }));
  $('#region', app).oninput = (e) => { draft.region = e.target.value; refreshSave(); };
  $('#servings', app).onclick = (e) => {
    const btn = e.currentTarget;
    wheelPicker({
      anchor: btn, title: '預設人數', labels: SERVE_LABELS, index: serveIdx(Number(draft.servings)),
      values: SERVE_VALUES, fmt: (v) => `${v} 人`,
      typeLabel: '✏️ 自己打', typeSuffix: '人',
      onOk: (i, v) => { draft.servings = v || SERVE_VALUES[i]; btn.textContent = `${draft.servings} 人`; },
    });
  };
  $('#method', app).oninput = (e) => { draft.method = e.target.value; };
  $('#open-picker', app).onclick = openPicker;
  $('#photo', app).onclick = async () => {
    const url = await pickPhoto();
    if (!url) return;
    Object.assign(draft, { photo: url, _photoPending: true, photo_v: now(), photo_path: null });
    $('#thumb', app).innerHTML = `<img src="${url}" alt="">`;
  };
  const rm = $('#rm-photo', app);
  if (rm) rm.onclick = () => { Object.assign(draft, { photo: null, _photoPending: false, photo_v: now(), photo_path: null }); $('#thumb', app).textContent = '📷'; rm.remove(); };
  const del = $('#del', app);
  if (del) del.onclick = async () => {
    if (await confirmSheet(`刪除「${draft.name}」？`, '刪除')) { await store.deleteDish(draft.id); toast('已刪除'); go('#/menu'); }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!valid()) return;
    closeSheet();
    const clean = { ...draft, name: draft.name.trim(), region: draft.region.trim(), category_other: '' };
    clean.ingredients = clean.ingredients.map((l) => ({ ...l, unit: (l.unit || unitFor(store.ingredient(l.ingredient_id) || { name: l.name })).trim() }));
    await store.saveDish(clean);
    toast('已儲存');
    go('#/menu'); // after saving, back to the menu page
  };

  drawLines();
  refreshSave();
  return { cleanup: () => { if (cleanupDrag) cleanupDrag(); closeSheet(); } };
}

/* v36: sideways category wheel linked to the dish list */
function wireCatWheel(app, drawGrid) {
  const wrap = $('#catwheel', app), track = $('#cats', app);
  const items = [...track.querySelectorAll('.cw-item')];
  const bar = app.querySelector('.topbar');
  const stickTop = () => (bar ? bar.getBoundingClientRect().bottom : 0);
  wrap.style.top = (bar ? bar.offsetHeight : 0) + 'px';
  const idx = () => Math.max(0, Math.min(items.length - 1, Math.round(track.scrollLeft / CW_W)));
  const paint = () => {
    const mid = track.scrollLeft / CW_W;
    items.forEach((el, k) => {
      const d = Math.min(3, Math.abs(k - mid));
      el.style.transform = `scale(${1.3 - d * 0.16})`;
      el.style.opacity = String(Math.max(0.3, 1 - d * 0.28));
      el.classList.toggle('mid', k === Math.round(mid));
    });
  };
  // v46 (owner): turning the wheel changes what shows. When it stops on a category, the other dishes go
  // and the rest slide together into a tidy grid. 全部 shows everything. The page never jumps to the top.
  let settle = null, touching = false;
  const turnTo = (k, smooth) => { track.scrollTo({ left: k * CW_W, behavior: smooth ? 'smooth' : 'auto' }); };
  const flipDraw = () => {
    const grid = $('#grid', app);
    const before = new Map([...grid.querySelectorAll('[data-dish]')].map((el) => [el.dataset.dish, el.getBoundingClientRect()]));
    // keep the wheel where it is on screen: if we were scrolled into the dishes, stay just under the wheel
    const gridTop = window.scrollY + grid.getBoundingClientRect().top - stickTop() - wrap.offsetHeight - 4;
    const wasInside = window.scrollY > gridTop;
    drawGrid();
    if (wasInside) window.scrollTo(0, gridTop);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const el of grid.querySelectorAll('[data-dish]')) {
      const r0 = before.get(el.dataset.dish), r1 = el.getBoundingClientRect();
      if (r0) {
        el.style.transition = 'none';
        el.style.transform = `translate(${r0.left - r1.left}px, ${r0.top - r1.top}px)`;
      } else { el.style.transition = 'none'; el.style.opacity = '0'; el.style.transform = 'scale(.9)'; }
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      for (const el of grid.querySelectorAll('[data-dish]')) {
        el.style.transition = 'transform .32s cubic-bezier(.2,.8,.2,1), opacity .25s';
        el.style.transform = ''; el.style.opacity = '';
      }
    }));
  };
  const settleOn = () => {
    const id = items[idx()].dataset.cat;
    if (id === view.wheel) return;
    view.wheel = id;
    navigator.vibrate?.(6);
    flipDraw();
  };
  track.addEventListener('scroll', () => {
    requestAnimationFrame(paint);
    clearTimeout(settle);
    settle = setTimeout(() => { if (!touching) settleOn(); }, 120);
  }, { passive: true });
  // v48: a finger on the wheel only ever moves it sideways: an up/down drag there neither moves the strip nor the page
  let tx = 0, ty = 0, axis = null;
  wrap.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; axis = null; }, { passive: true });
  wrap.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (!axis) { const dx = Math.abs(t.clientX - tx), dy = Math.abs(t.clientY - ty); if (dx > 4 || dy > 4) axis = dx >= dy ? 'x' : 'y'; }
    if (axis === 'y' && e.cancelable) e.preventDefault();
  }, { passive: false });
  track.addEventListener('scroll', () => { if (track.scrollTop) track.scrollTop = 0; }, { passive: true });
  track.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  track.addEventListener('touchend', () => { touching = false; track.dispatchEvent(new Event('scroll')); });
  track.addEventListener('touchcancel', () => { touching = false; });
  // tap the item in the frame = pin it (several can be pinned and show together); 全部 clears; another item = turn to it
  track.addEventListener('click', (e) => {
    const b = e.target.closest('.cw-item'); if (!b) return;
    const k = Number(b.dataset.k);
    if (k !== idx()) { turnTo(k, true); return; }
    const id = b.dataset.cat;
    if (id === 'all') { view.cats.clear(); view.rated = false; }
    else if (id === 'rated') view.rated = !view.rated;
    else if (view.cats.has(id)) view.cats.delete(id); else view.cats.add(id);
    items.forEach((x) => x.classList.toggle('on', catOn(x.dataset.cat)));
    navigator.vibrate?.(8);
    flipDraw();
  });
  // open where the wheel was left
  const startK = Math.max(0, items.findIndex((el) => el.dataset.cat === (view.wheel || 'all')));
  turnTo(startK, false); paint();
}

