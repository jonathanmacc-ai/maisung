import { esc, $, $$, toast, now, fmtQty } from '../util.js';
import * as store from '../store.js';
import { topbar, backBtn, itemImg, openSheet, closeSheet, confirmSheet } from '../ui.js';
import { pickPhoto } from '../images.js';
import { wheelPop } from './list.js';

let q = '';

export function renderLibrary(app) {
  app.innerHTML = `${topbar('材料庫', { left: backBtn('#/home'), right: '<button class="btn-small btn-primary" id="add">＋ 新增</button>' })}
    <div class="page">
      <div class="toolbar"><input type="search" id="q" placeholder="搵材料…" value="${esc(q)}"></div>
      <div class="muted small" style="margin:-4px 0 8px">撳一下加一個入購買清單 · 長按編輯</div>
      <div class="lib-cols" id="cols"></div>
    </div>`;
  const draw = () => {
    const all = store.ingredients().filter((i) => !q || i.name.includes(q));
    // v31: badge at the top right = how many are on the shopping list (number + unit)
    const onList = new Map();
    for (const it of store.listItems()) {
      if (!it.ingredient_id) continue;
      const b = onList.get(it.ingredient_id) || { n: 0, unit: '', any: false };
      b.any = true;
      if (it.qty !== '' && it.qty != null && !isNaN(Number(it.qty))) { b.n += Number(it.qty); b.unit = b.unit || it.unit || ''; }
      onList.set(it.ingredient_id, b);
    }
    const badge = (id) => { const b = onList.get(id); if (!b) return ''; return `<span class="lib-badge">${b.n ? esc(fmtQty(b.n) + (b.unit ? ' ' + b.unit : '')) : '✓'}</span>`; };
    const col = (kind, title) => {
      const list = all.filter((i) => i.kind === kind);
      return `<section class="lib-col"><h2>${title} <span class="count">${list.length}</span></h2>
        <div class="lib-grid">${list.map((i) => `<button class="lib-item ${onList.has(i.id) ? 'in' : ''}" data-id="${esc(i.id)}">${badge(i.id)}${itemImg(i)}<span class="nm">${esc(i.name)}</span></button>`).join('') || '<div class="muted small">冇</div>'}</div></section>`;
    };
    $('#cols', app).innerHTML = col('seasoning', '調味料') + col('ingredient', '材料');
  };
  draw();
  $('#q', app).oninput = (e) => { q = e.target.value.trim(); draw(); };
  // v31: tap = add one to the shopping list; long-press = edit
  const cols = $('#cols', app);
  let pt = null, held = false, sx = 0, sy = 0;
  cols.addEventListener('touchstart', (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    held = false; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    clearTimeout(pt);
    pt = setTimeout(() => { pt = null; held = true; navigator.vibrate?.(12); editIngredient(b.dataset.id); }, 450);
  }, { passive: true });
  cols.addEventListener('touchmove', (e) => { if (pt && (Math.abs(e.touches[0].clientX - sx) > 8 || Math.abs(e.touches[0].clientY - sy) > 8)) { clearTimeout(pt); pt = null; } }, { passive: true });
  cols.addEventListener('touchend', (e) => { if (pt) { clearTimeout(pt); pt = null; } if (held) { e.preventDefault(); held = false; } }, { passive: false });
  cols.addEventListener('touchcancel', () => { clearTimeout(pt); pt = null; });
  cols.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-id]')) e.preventDefault(); });
  cols.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const g = store.ingredient(b.dataset.id); if (!g) return;
    navigator.vibrate?.(5);
    await store.addIngredientOne(g);
    draw();
  });
  $('#add', app).onclick = () => editIngredient(null);
  return { refresh: draw };
}

export function editIngredient(id) {
  const existing = id ? store.ingredient(id) : null;
  const draft = existing ? { ...existing } : { name: '', kind: 'ingredient', emoji: '🥣' };
  const el = openSheet({
    title: existing ? '編輯材料' : '新增材料',
    body: `
      <div class="photo-pick field"><div class="thumb" id="ithumb" style="width:96px;height:96px;padding:0;background:none">${itemImg(draft)}</div>
        <div class="stack"><button type="button" class="btn-small" id="iphoto">用自己張相</button>
        <button type="button" class="btn-small ${draft.photo ? '' : 'hidden'}" id="irm">用返預設圖</button></div></div>
      ${existing ? `<div class="field"><label>購買清單</label><div class="row"><button type="button" class="qty-btn lib-qty" id="iqty"></button><span class="small muted grow">撳開個轆改，清單即刻跟住變</span></div></div>` : ''}
      <div class="field"><label for="iname">名稱 <span class="req">*</span></label><input id="iname" maxlength="20" value="${esc(draft.name)}"></div>
      <div class="field"><label>分類</label><div class="tabs">
        <button type="button" data-k="seasoning" class="${draft.kind === 'seasoning' ? 'on' : ''}">調味料</button>
        <button type="button" data-k="ingredient" class="${draft.kind === 'ingredient' ? 'on' : ''}">材料</button></div></div>
      <div class="field"><label for="iemoji">圖示（冇相時用）</label><input id="iemoji" maxlength="4" value="${esc(draft.emoji || '')}" style="max-width:90px;font-size:22px;text-align:center"></div>
      <div class="error" id="ierr"></div>
      <button class="btn-primary btn-block" id="isave">儲存</button>
      ${existing ? '<button class="btn-block danger" id="idel" style="margin-top:10px">刪除</button>' : ''}`,
  });
  // v40: how much of this is on the shopping list now; change it here with the list's own wheel
  const listItem = () => existing && store.listItems().find((i) => i.ingredient_id === existing.id && i.source === 'manual');
  const qtyBtn = $('#iqty', el);
  const showQty = () => {
    if (!qtyBtn) return;
    const it = listItem();
    const q = it && it.qty !== '' && it.qty != null ? fmtQty(Number(it.qty)) + (it.unit ? ' ' + it.unit : '') : it ? '✓（未有數量）' : '未加 · 撳加 1 個';
    qtyBtn.textContent = q;
    qtyBtn.classList.toggle('empty', !it);
  };
  showQty();
  if (qtyBtn) qtyBtn.onclick = async () => {
    let it = listItem();
    if (!it) { await store.addIngredientOne(existing); showQty(); it = listItem(); }
    if (it) wheelPop(qtyBtn, { name: existing.name }, [it], showQty);
  };
  const thumb = () => { $('#ithumb', el).innerHTML = itemImg(draft); $('#irm', el).classList.toggle('hidden', !draft.photo); };
  $('#iname', el).oninput = (e) => { draft.name = e.target.value; };
  $('#iemoji', el).oninput = (e) => { draft.emoji = e.target.value; thumb(); };
  $$('[data-k]', el).forEach((b) => (b.onclick = () => { draft.kind = b.dataset.k; $$('[data-k]', el).forEach((x) => x.classList.toggle('on', x === b)); thumb(); }));
  $('#iphoto', el).onclick = async () => {
    const url = await pickPhoto({ maxDim: 600, square: true, target: 120 * 1024 });
    if (url) { Object.assign(draft, { photo: url, _photoPending: true, photo_v: now(), photo_path: null }); thumb(); }
  };
  $('#irm', el).onclick = () => { Object.assign(draft, { photo: null, _photoPending: false, photo_v: now(), photo_path: null }); thumb(); };
  $('#isave', el).onclick = async () => {
    const name = (draft.name || '').trim();
    if (!name) { $('#ierr', el).textContent = '請填名稱'; return; }
    const dup = store.ingredients().find((i) => i.name === name && i.id !== draft.id);
    if (dup) { $('#ierr', el).textContent = `材料庫已經有「${name}」`; return; }
    await store.saveIngredient({ ...draft, name, emoji: (draft.emoji || '').trim() || '🥣' });
    closeSheet();
    toast('已儲存');
  };
  const del = $('#idel', el);
  if (del) del.onclick = async () => {
    closeSheet();
    if (await confirmSheet(`刪除「${draft.name}」？已經用咗佢嘅菜式會保留個名。`, '刪除')) { await store.deleteIngredient(draft.id); toast('已刪除'); }
  };
}
