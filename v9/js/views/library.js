import { esc, $, $$, toast, now } from '../util.js';
import * as store from '../store.js';
import { topbar, backBtn, itemImg, openSheet, closeSheet, confirmSheet } from '../ui.js';
import { pickPhoto } from '../images.js';

let q = '';

export function renderLibrary(app) {
  app.innerHTML = `${topbar('材料庫', { left: backBtn('#/home'), right: '<button class="btn-small btn-primary" id="add">＋ 新增</button>' })}
    <div class="page">
      <div class="toolbar"><input type="search" id="q" placeholder="搵材料…" value="${esc(q)}"></div>
      <div class="lib-cols" id="cols"></div>
    </div>`;
  const draw = () => {
    const all = store.ingredients().filter((i) => !q || i.name.includes(q));
    const col = (kind, title) => {
      const list = all.filter((i) => i.kind === kind);
      return `<section class="lib-col"><h2>${title} <span class="count">${list.length}</span></h2>
        <div class="lib-grid">${list.map((i) => `<button class="lib-item" data-id="${esc(i.id)}">${itemImg(i)}<span class="nm">${esc(i.name)}</span></button>`).join('') || '<div class="muted small">冇</div>'}</div></section>`;
    };
    $('#cols', app).innerHTML = col('seasoning', '調味料') + col('ingredient', '材料');
  };
  draw();
  $('#q', app).oninput = (e) => { q = e.target.value.trim(); draw(); };
  $('#cols', app).addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) editIngredient(b.dataset.id); });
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
      <div class="field"><label for="iname">名稱 <span class="req">*</span></label><input id="iname" maxlength="20" value="${esc(draft.name)}"></div>
      <div class="field"><label>分類</label><div class="tabs">
        <button type="button" data-k="seasoning" class="${draft.kind === 'seasoning' ? 'on' : ''}">調味料</button>
        <button type="button" data-k="ingredient" class="${draft.kind === 'ingredient' ? 'on' : ''}">材料</button></div></div>
      <div class="field"><label for="iemoji">圖示（冇相時用）</label><input id="iemoji" maxlength="4" value="${esc(draft.emoji || '')}" style="max-width:90px;font-size:22px;text-align:center"></div>
      <div class="error" id="ierr"></div>
      <button class="btn-primary btn-block" id="isave">儲存</button>
      ${existing ? '<button class="btn-block danger" id="idel" style="margin-top:10px">刪除</button>' : ''}`,
  });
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
