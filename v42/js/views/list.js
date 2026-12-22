import { esc, $, $$, toast, fmtQty, now } from '../util.js';
import * as store from '../store.js';
import { topbar, backBtn, confirmSheet, openSheet, closeSheet } from '../ui.js';
import { pickPhoto } from '../images.js';
import { groupItems, mergeOn, setMerge, summary, buyOf } from '../cart.js';
import { qtyInputHTML, readQty, installQtyFields } from '../qtyfield.js';
import { unitFor, unitChoices, listUnitChoices } from '../units.js';
import { listText, listImage, listPDF, shareFile } from '../share.js';
import { attachWheel, attachFine, placePop, wheelColHTML } from '../wheel.js';
import { photoOf } from '../itemphotos.js';

const ui = { edit: false, anchor: null, preset: null }; // v30: preset = 組合 being edited {id, name, items}
const unitOf = (it) => it.unit || unitFor(it.source === 'household' ? { id: it.household_id, name: it.name } : (it.ingredient_id && store.ingredient(it.ingredient_id)) || { name: it.name, kind: it.kind });
// v10: keep a tapped element at the same place on screen after the list redraws.
const setAnchor = (sel, el) => { ui.anchor = { sel, top: el.getBoundingClientRect().top }; };

// v14: tapping 數量 opens the iPhone scroll wheel straight away; typing is the last option.
const QTY_STEPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 20, 24, 25, 30, 40, 50, 100, 150, 200, 250, 300, 400, 500, 750, 1000];
// v19: things you count go 1, 5, 10, 15 … 100 (owner); anything else can be typed with ✏️ 自己打
const COUNT_STEPS = [1, ...Array.from({ length: 20 }, (_, i) => (i + 1) * 5)];
const baseOf = (it) => (it.source === 'household' ? { id: it.household_id, name: it.name } : (it.ingredient_id && store.ingredient(it.ingredient_id)) || { name: it.name, kind: it.kind });
// v16: 數量 opens a two-column wheel next to the row: number on the left, unit on the right (e.g. 廁紙 卷 / pack).
function qtyWheelHTML(g, qty) {
  return `<button class="qty-btn ${qty ? '' : 'empty'}" data-act="qty" aria-label="改${esc(g.name)}嘅數量">${qty ? esc(qty) : '數量'}</button>`;
}

// v40: exported so 材料庫 can open the very same wheel; onSaved runs after the list changes
export function wheelPop(btn, g, items, onSaved) {
  document.querySelector('.qty-pop-wrap')?.remove();
  const it = items[0];
  // v41: the wheel works in shop units too (no spoons), whole numbers for things you count
  const units = listUnitChoices(baseOf(it));
  const bf = buyOf(it);
  const curUnit = bf.u || units[0];
  if (!units.includes(curUnit)) units.push(curUnit);
  const cur = bf.q === '' || bf.q == null ? null : (bf.count ? Math.ceil(Number(bf.q) - 1e-9) : Number(bf.q));
  const fine = ['茶匙', '湯匙', '斤', '杯', '碗', 'g', 'kg', 'ml', 'L'].includes(units[0]);
  let nums = fine ? QTY_STEPS : COUNT_STEPS;
  if (cur != null && !nums.includes(cur)) nums = [...nums, cur].sort((x, y) => x - y);
  const nIdx = Math.max(0, nums.indexOf(cur != null ? cur : 1));
  const uIdx = Math.max(0, units.indexOf(curUnit));
  const col = (key, list, fmt) => wheelColHTML(key, list.map(fmt));
  const wrap = document.createElement('div');
  wrap.className = 'qty-pop-wrap';
  wrap.innerHTML = `<div class="qty-pop-bg"></div>
    <div class="qty-pop wheel-pop" role="dialog" aria-label="揀${esc(g.name)}嘅數量">
      <div class="qty-pop-title">${esc(g.name)}</div>
      <div class="wheels">
        <div class="wheel-band" aria-hidden="true"></div>
        ${col('n', nums, (v) => fmtQty(v))}
        ${col('u', units, (u) => u)}
      </div>
      <div class="muted small wheel-hint">停喺一個數，喺佢度或者側邊長按，左右拖就逐個加減</div>
      <div class="wheel-actions">
        <button type="button" class="btn-small" id="wclear">清除</button>
        <button type="button" class="btn-small" id="wtype">✏️ 自己打</button>
        <button type="button" class="btn-primary" id="wok">確定</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  const pop = wrap.querySelector('.qty-pop');
  placePop(pop, btn);
  const close = () => wrap.remove();
  wrap.querySelector('.qty-pop-bg').onclick = close;
  const [wn, wu] = [...pop.querySelectorAll('.wheel')].map((w, k) => attachWheel(w, k === 0 ? nIdx : uIdx));
  // v21: long-press the number, then slide left/right: ±1 for things you count, smaller steps for spoons and weights
  const FINE = { 茶匙: 0.25, 湯匙: 0.25, 杯: 0.25, 碗: 0.5, 斤: 0.5, kg: 0.1, L: 0.1, g: 10, ml: 10 };
  const fineStep = () => FINE[units[wu.index()]] || 1;
  const tune = attachFine(pop.querySelector('.wheel[data-w=n]'), {
    value: () => nums[wn.index()], step: 1, min: 0, fmt: (v) => fmtQty(v), rows: () => nums, // v34: slide onto a wheel number = wheel turns there
    areas: [pop.querySelector('.wheels'), pop.querySelector('.wheel-hint')], // v25: hold anywhere beside the number too
  });
  // step depends on the unit picked on the right, so read it at the start of each long-press
  pop.querySelector('.wheels').addEventListener('touchstart', () => { tune.step = fineStep(); }, { passive: true });
  pop.querySelector('.wheel-hint').addEventListener('touchstart', () => { tune.step = fineStep(); }, { passive: true });
  const save = async (patch) => { close(); for (const i of items) await store.updateItem(i.id, { ...patch, buy_auto: false }); onSaved && onSaved(); };
  $('#wok', pop).onclick = () => { const t = tune.get(); save({ qty: t != null && t > 0 ? t : nums[wn.index()], unit: units[wu.index()] }); };
  $('#wclear', pop).onclick = () => save({ qty: '' });
  $('#wtype', pop).onclick = () => { const u = units[wu.index()]; close(); qtyPop(btn, g, items, u, onSaved); };
}

function rowHTML(g) {
  const state = g.at_home ? 'athome' : g.checked ? 'done' : '';
  const qty = g.qtyText;
  const from = g.source === 'household' ? '' : (g.shared ? '🔗 ' : '') + g.from;
  return `<li class="${state}" data-ids="${esc(g.ids.join(','))}">
    <button class="cb" data-act="check" aria-label="${g.checked ? '取消已買' : '剔咗已買'}">✓</button>
    <span class="txt">${ui.edit ? `<input class="name-edit" data-f="name" value="${esc(g.name)}" maxlength="30" aria-label="名稱">` : `<span class="nm">${esc(g.name)}</span>`}${from ? `<span class="from">${esc(from)}</span>` : ''}</span>
    ${ui.edit || (g.checked && !g.at_home) || g.ids.length > 1
      ? (qty ? `<span class="qty">${esc(qty)}</span>` : '')
      : qtyWheelHTML(g, qty)}
    ${ui.edit || (g.checked && !g.at_home) ? '' : `<button class="home-btn" data-act="home" aria-pressed="${g.at_home}"><span class="tick" aria-hidden="true">✓</span>屋企有</button>`}
  </li>`;
}


/** v14: small pop-up right next to the tapped 數量 button (not a big sheet). */
function qtyPop(btn, g, items, pickedUnit, onSaved) {
  document.querySelector('.qty-pop-wrap')?.remove();
  const single = items.length === 1;
  const it = items[0];
  const unit = pickedUnit || unitOf(it);
  const wrap = document.createElement('div');
  wrap.className = 'qty-pop-wrap';
  wrap.innerHTML = `<div class="qty-pop-bg"></div>
    <div class="qty-pop" role="dialog" aria-label="改${esc(g.name)}嘅數量">
      <div class="qty-pop-title">${esc(g.name)}</div>
      ${single
        ? `<div class="row qty-row">${qtyInputHTML(it.qty, 'id="rqty"')}<span class="unit-fixed">${esc(unit)}</span><button class="btn-primary qty-ok" id="rsave" aria-label="儲存">✓</button></div>
           <div class="small muted qty-hint">可以打數式，例如 2+1.5</div>`
        : `<div class="small muted">${items.length} 款餸合埋（${esc(g.qtyText)}）。想逐款改，先熄咗「合併相同材料」。</div>`}
    </div>`;
  document.body.appendChild(wrap);
  const pop = wrap.querySelector('.qty-pop');
  placePop(pop, btn);
  const close = () => wrap.remove();
  wrap.querySelector('.qty-pop-bg').onclick = close;
  const save = async () => {
    const q = readQty($('#rqty', pop));
    if (q === null) { $('#rqty', pop).classList.add('bad'); toast('數字唔啱，例如 1.5 或者 2+1'); return; }
    close();
    for (const i of items) await store.updateItem(i.id, { qty: q, unit, buy_auto: false });
    onSaved && onSaved();
  };
  if (single) {
    $('#rsave', pop).onclick = save;
    $('#rqty', pop).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
  }
}

/** Edit a 日用品 item (built-in or own): name, emoji, photo, delete. */
function editHousehold(h) {
  const draft = { ...h };
  const thumb = () => (photoOf(draft) ? `<img src="${esc(photoOf(draft))}" alt="">` : esc(draft.emoji || '🧴'));
  const el = openSheet({
    title: h.group === 'snack' ? '編輯飲品／零食' : '編輯生活用品',
    body: `
      <div class="photo-pick field"><div class="thumb house-thumb" id="hthumb">${thumb()}</div>
        <div class="stack"><button type="button" class="btn-small" id="hphoto">用自己張相</button>
        <button type="button" class="btn-small ${draft.photo ? '' : 'hidden'}" id="hrm">用返預設圖</button></div></div>
      <div class="field"><label for="hname">名稱 <span class="req">*</span></label><input id="hname" maxlength="20" value="${esc(draft.name)}"></div>
      <div class="field"><label for="hemoji">圖示（冇相時用）</label><input id="hemoji" maxlength="4" value="${esc(draft.emoji || '')}" style="max-width:90px;font-size:22px;text-align:center"></div>
      <div class="error" id="herr"></div>
      <button class="btn-primary btn-block" id="hsave">儲存</button>
      <button class="btn-block danger" id="hdel" style="margin-top:10px">由清單選項移除</button>`,
  });
  const redraw = () => { $('#hthumb', el).innerHTML = thumb(); $('#hrm', el).classList.toggle('hidden', !draft.photo); };
  $('#hemoji', el).oninput = (e) => { draft.emoji = e.target.value; redraw(); };
  $('#hphoto', el).onclick = async () => {
    const url = await pickPhoto({ maxDim: 600, square: true, target: 120 * 1024 });
    if (url) { Object.assign(draft, { photo: url, _photoPending: true, photo_v: now(), photo_path: null }); redraw(); }
  };
  $('#hrm', el).onclick = () => { Object.assign(draft, { photo: null, _photoPending: false, photo_v: now(), photo_path: null }); redraw(); };
  $('#hsave', el).onclick = async () => {
    const name = $('#hname', el).value.trim();
    if (!name) { $('#herr', el).textContent = '請填名稱'; return; }
    if (store.householdItems().some((x) => x.name === name && x.id !== h.id)) { $('#herr', el).textContent = `已經有「${name}」`; return; }
    await store.saveHousehold({ ...draft, name, emoji: (draft.emoji || '').trim() || '🧴' });
    // keep rows already on the list in step with the new name
    for (const i of store.listItems()) if (i.source === 'household' && i.household_id === h.id && i.name !== name) await store.updateItem(i.id, { name });
    closeSheet();
    toast('已儲存');
  };
  $('#hdel', el).onclick = async () => {
    closeSheet();
    if (await confirmSheet(`由清單選項移除「${h.name}」？`, '移除')) await store.deleteHousehold(h.id);
  };
}

/** v15: 分享 = text, picture, or a PDF with tick boxes. Files are made first, then a second tap shares them
 *  (iPhone only opens the share sheet straight after a tap). */
function openShare() {
  const el = openSheet({
    title: '分享清單',
    short: true,
    body: `<div class="share-opts">
        <button class="share-opt" data-kind="text"><span class="e">💬</span><b>文字</b><small>貼去 WhatsApp</small></button>
        <button class="share-opt" data-kind="img"><span class="e">🖼️</span><b>圖片</b><small>一張清單圖</small></button>
        <button class="share-opt" data-kind="pdf"><span class="e">📄</span><b>PDF</b><small>入面可以剔</small></button>
      </div>
      <div id="share-ready" class="share-ready"></div>`,
  });
  const ready = $('#share-ready', el);
  el.querySelectorAll('.share-opt').forEach((b) => (b.onclick = async () => {
    const kind = b.dataset.kind;
    if (kind === 'text') {
      const text = listText();
      try {
        if (navigator.share) await navigator.share({ text });
        else { await navigator.clipboard.writeText(text); toast('已複製，可以貼去 WhatsApp'); }
        closeSheet();
      } catch { /* cancelled */ }
      return;
    }
    ready.innerHTML = '<div class="muted small">整緊…</div>';
    try {
      const d = new Date(); const stamp = `${d.getMonth() + 1}-${d.getDate()}`;
      const blob = kind === 'img' ? await listImage() : await listPDF();
      const name = kind === 'img' ? `購買清單-${stamp}.png` : `購買清單-${stamp}.pdf`;
      ready.innerHTML = `<button class="btn-primary btn-block" id="share-go">${kind === 'img' ? '傳送圖片' : '傳送 PDF'}</button>
        <div class="muted small" style="margin-top:6px">${kind === 'pdf' ? '喺 iPhone「檔案」或者 Safari 打開，撳個格就剔到。' : ''}</div>`;
      $('#share-go', el).onclick = async () => {
        const r = await shareFile(blob, name);
        if (r === 'downloaded') toast('已下載');
        if (r !== 'cancelled') closeSheet();
      };
    } catch (err) {
      console.warn(err);
      ready.innerHTML = '<div class="error">整唔到，再試一次</div>';
    }
  }));
}

let undoT = null;
function showUndo(ids, name) {
  document.querySelector('.undo-bar')?.remove();
  const bar = document.createElement('div');
  bar.className = 'undo-bar';
  bar.innerHTML = `<span>已刪除「${esc(name.trim())}」</span><button type="button">復原</button>`;
  document.body.appendChild(bar);
  bar.querySelector('button').onclick = async () => { bar.remove(); for (const id of ids) await store.updateItem(id, { deleted: false }); };
  clearTimeout(undoT);
  undoT = setTimeout(() => bar.remove(), 5000);
}

// v27: generic undo bar and swipe-left-to-delete for rows outside the main list (🧾 上次買咗)
function showUndoFn(label, undo) {
  document.querySelector('.undo-bar')?.remove();
  const bar = document.createElement('div');
  bar.className = 'undo-bar';
  bar.innerHTML = `<span>已刪除「${esc(label)}」</span><button type="button">復原</button>`;
  document.body.appendChild(bar);
  bar.querySelector('button').onclick = async () => { bar.remove(); await undo(); };
  clearTimeout(undoT);
  undoT = setTimeout(() => bar.remove(), 5000);
}
function swipeDelete(el, onDelete) {
  const OPEN = 92;
  let s = null, swallow = false;
  const reset = () => { el.classList.remove('swd-open', 'swd-left', 'swd-far', 'swd-moving'); el.style.transform = ''; };
  el.addEventListener('touchstart', (e) => {
    s = { x0: e.touches[0].clientX, y0: e.touches[0].clientY, dx: 0, on: false, base: el.classList.contains('swd-open') ? -OPEN : 0 };
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (!s) return;
    const dx = e.touches[0].clientX - s.x0, dy = e.touches[0].clientY - s.y0;
    if (!s.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { s = null; return; }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { s.on = true; el.classList.add('swd-moving'); } else return;
    }
    e.preventDefault();
    const x = Math.min(0, s.base + dx);
    s.dx = x;
    el.classList.toggle('swd-left', x < 0);
    el.classList.toggle('swd-far', x < -el.offsetWidth * 0.45);
    el.style.transform = `translateX(${x}px)`;
  }, { passive: false });
  el.addEventListener('touchend', () => {
    if (!s) return;
    const { dx, on } = s; s = null;
    if (!on) return;
    swallow = true; setTimeout(() => (swallow = false), 350); // a swipe is not a tap (keeps 上次買咗 from opening/closing)
    el.classList.remove('swd-moving', 'swd-far');
    if (dx < -el.offsetWidth * 0.45) { el.style.transform = `translateX(${-el.offsetWidth}px)`; el.style.opacity = '0'; setTimeout(onDelete, 160); return; }
    if (dx < -50) { el.classList.add('swd-open', 'swd-left'); el.style.transform = `translateX(${-OPEN}px)`; return; }
    reset();
  });
  el.addEventListener('click', (e) => {
    if (swallow) { e.preventDefault(); e.stopPropagation(); return; }
    if (!el.classList.contains('swd-open')) return;
    e.preventDefault(); e.stopPropagation();
    if (e.clientX > el.getBoundingClientRect().right) onDelete(); else reset();
  }, true);
}

export function renderList(app) {
  installQtyFields();
  app.innerHTML = `${topbar('購買清單', { left: backBtn('#/home'), right: `<button class="btn-small" id="edit">${ui.edit ? '完成' : '編輯'}</button>` })}
    <div class="page" id="list-page"></div>`;
  const page = $('#list-page', app);

  const draw = () => {
    const keepY = window.scrollY; // v9: stay where you were after a tick
    const all = store.listItems();
    const food = all.filter((i) => i.source !== 'household' && i.kind !== 'seasoning');
    const seas = all.filter((i) => i.source !== 'household' && i.kind === 'seasoning');
    const hItems = store.householdItems();
    const groupOf = (i) => i.group || hItems.find((h) => h.id === i.household_id)?.group || 'essential';
    const house = all.filter((i) => i.source === 'household' && groupOf(i) === 'essential');
    const snack = all.filter((i) => i.source === 'household' && groupOf(i) === 'snack');
    // v9: rows keep their place when ticked (no re-sorting), so nothing jumps up.
    // v20: one list for everything, grouped 材料 → 調味料 → 生活用品 → 飲品同零食; inside a group the order is
    //      the order added, unless the user dragged rows around (long-press), which sets `sort`.
    const sortKey = (i) => (typeof i.sort === 'number' ? i.sort : Date.parse(i.created_at || 0) || 0);
    const bySort = (arr) => [...arr].sort((x, y) => sortKey(x) - sortKey(y));
    const GROUPS = [['food', '材料', food], ['seas', '調味料', seas], ['essential', '生活用品', house], ['snack', '飲品同零食', snack]];
    const cartRows = GROUPS.map(([k, title, items]) => {
      const rows = groupItems(bySort(items));
      if (!rows.length) return '';
      return `<li class="grp-head" data-grp="${k}" aria-hidden="true">${title}</li>` + rows.map((g) => rowHTML(g).replace('<li ', `<li data-grp="${k}" `)).join('');
    }).join('');
    const addonSection = (key, title, items, ph, last) => {
      const inList = new Set((ui.preset ? ui.preset.items : items).map((i) => i.household_id));
      const chips = hItems.filter((h) => h.group === key);
      const ids = key === 'essential' ? { list: 'house', chips: 'hchips', inp: 'hnew', btn: 'hadd' } : { list: 'snack', chips: 'schips', inp: 'snew', btn: 'sadd' };
      return `<section class="list-section addon" data-group="${key}" ${last ? 'style="margin-bottom:40px"' : ''}>
        <div class="row"><h2>${title}</h2><span class="muted small">${ui.preset ? '撳一下加入或者移出組合' : ui.edit ? '撳一下改名、換相或者刪除' : '撳一下加入清單 · 長按可以改名換相'}</span></div>
        <div class="house-chips" id="${ids.chips}">
          ${chips.map((h) => `<button class="house-chip ${inList.has(h.id) ? 'in' : ''} ${ui.edit ? 'editing' : ''}" data-h="${esc(h.id)}"><span class="e">${photoOf(h) ? `<img src="${esc(photoOf(h))}" alt="" loading="lazy">` : esc(h.emoji || '🧴')}</span>${esc(h.name)}${ui.edit ? '<span class="pen" aria-hidden="true">✏️</span>' : ''}</button>`).join('')}
        </div>
        <div class="add-row"><input id="${ids.inp}" data-addon="${key}" placeholder="${ph}" maxlength="20" enterkeyhint="done"><button data-addbtn="${key}" id="${ids.btn}">＋ 新增</button></div>
      </section>`;
    };
    const sum = summary();
    $('#edit', app).style.visibility = ui.preset ? 'hidden' : '';
    const presetBanner = () => {
      const P = ui.preset;
      return `<section class="preset-editing" aria-label="編輯組合">
        <div class="row"><b>✏️ 編輯緊組合</b><span class="muted small">${P.items.length} 樣</span></div>
        <div class="field"><input id="pe-name" maxlength="20" value="${esc(P.name)}" aria-label="組合名稱"></div>
        <ul class="preset-peek preset-edit">${P.items.map((i, k) => `<li><span>${esc(i.name || '')}</span><span class="muted">${i.qty !== '' && i.qty != null ? esc(fmtQty(i.qty) + ' ' + (i.unit || '')) : ''}</span><button type="button" class="icon-btn" data-pe-rm="${k}" aria-label="移除 ${esc(i.name || '')}">✕</button></li>`).join('') || '<li class="muted">空嘅，喺下面揀嘢加入</li>'}</ul>
        <div class="add-row"><input id="pe-new" maxlength="30" placeholder="自己打一樣，例如 牛奶" enterkeyhint="done"><button class="btn-primary" id="pe-add">加</button></div>
        <div class="muted small" style="margin:8px 0">喺下面撳任何材料、調味料、生活用品或者飲品零食加入或者移出，揀好撳「完成」。唔會改到你張購買清單。</div>
        <div class="error" id="pe-err"></div>
      </section>`;
    };
    // v30: text-only pickers with everything: 材料庫 (材料, 調味料) and 生活用品 / 飲品同零食
    const presetPickers = () => {
      const P = ui.preset;
      const hasI = new Set(P.items.map((i) => i.ingredient_id).filter(Boolean));
      const hasH = new Set(P.items.map((i) => i.household_id).filter(Boolean));
      const ings = store.ingredients();
      const sec = (title, arr, attr, has) => arr.length ? `<div class="pe-sec" data-pe-sec><h3>${title}</h3><div class="chips" style="flex-wrap:wrap">${arr.map((x) => `<button type="button" class="chip pe-chip ${has.has(x.id) ? 'on' : ''}" ${attr}="${esc(x.id)}" data-name="${esc(x.name)}">${has.has(x.id) ? '✓ ' : ''}${esc(x.name)}</button>`).join('')}</div></div>` : '';
      return `<section class="list-section pe-pick">
        <input id="pe-q" placeholder="搵嘢…" enterkeyhint="search" style="margin-bottom:8px">
        ${sec('材料', ings.filter((g) => g.kind !== 'seasoning'), 'data-pe-i', hasI)}
        ${sec('調味料', ings.filter((g) => g.kind === 'seasoning'), 'data-pe-i', hasI)}
        ${sec('生活用品', hItems.filter((h) => h.group === 'essential'), 'data-pe-hh', hasH)}
        ${sec('飲品同零食', hItems.filter((h) => h.group === 'snack'), 'data-pe-hh', hasH)}
      </section>`;
    };
    if (ui.preset) page.innerHTML = presetBanner() + presetPickers()
      + '<div class="row pe-actions pe-bar"><button class="btn-block" id="pe-cancel">取消</button><button class="btn-primary btn-block" id="pe-done">完成</button></div>';
    else page.innerHTML = `
      <div class="cart-dash">
        <div class="row">
          <div class="cart-ico" aria-hidden="true">🛒${sum.toBuy ? `<span class="badge">${sum.toBuy}</span>` : ''}</div>
          <div class="grow">
            <div class="cart-big">${sum.total ? (sum.toBuy ? `仲要買 <b>${sum.toBuy}</b> 樣` : '全部買齊 🎉') : '購物車係空嘅'}</div>
            <div class="small muted">${sum.total ? `已買 ${sum.bought} / ${sum.total}` : ''}${sum.atHome ? ` · 屋企有 ${sum.atHome} 樣` : ''}${sum.shared ? ` · ${sum.shared} 樣材料幾款餸共用，已經合併` : ''}</div>
          </div>
          ${all.length ? '<button class="btn-small" id="share">分享</button>' : ''}
        </div>
        <div class="progress"><i style="width:${sum.total ? (sum.bought / sum.total) * 100 : 0}%"></i></div>
        ${sum.dishes.length ? `<div class="cart-dishes"><span class="small muted">今餐有：</span>${sum.dishes.map((d) => `<span class="dish-chip">${esc(d.name)}<button class="x" data-rmdish="${esc(d.id)}" aria-label="由清單移除 ${esc(d.name)}">✕</button></span>`).join('')}</div>` : ''}
      </div>
      ${sum.bought ? `<button class="btn-block checkout-btn ${sum.toBuy ? '' : 'all'}" id="checkout">${sum.toBuy ? `結帳（已剔 ${sum.bought} 樣）` : '全部買齊，結帳 ✓'}</button>` : ''}
      ${(() => {
        const t = store.lastTrip();
        if (!t) return '';
        const d = new Date(t.at);
        const when = `${d.getMonth() + 1}月${d.getDate()}日`;
        return `<details class="last-trip" ${all.length ? '' : 'open'}>
          <summary class="swd"><span>🧾 上次買咗</span><span class="muted small">${when} · ${t.items.length} 樣</span></summary>
          <ul>${t.items.map((i, k) => `<li class="swd" data-ti="${k}"><span>${esc(i.name)}</span><span class="muted">${esc(i.qty !== '' && i.qty != null ? `${fmtQty(Number(i.qty))} ${i.unit || ''}` : '')}</span></li>`).join('')}</ul>
          <button class="btn-small" id="rebuy">全部再加入清單</button>
        </details>`;
      })()}
      ${(() => {
        const ps = store.presets();
        if (!ps.length && !all.length) return '';
        return `<div class="presets">
          <div class="row"><b>🧺 我嘅組合</b><span class="muted small">${ui.edit ? '撳 ✕ 刪除' : '撳一下成組加入 · 長按睇入面有咩、編輯'}</span></div>
          <div class="chips" style="flex-wrap:wrap">
            ${ps.map((p) => `<button class="chip preset-chip ${ui.edit ? 'editing' : ''}" data-preset="${esc(p.id)}">${esc(p.name)} <span class="muted">${p.items.length}</span>${ui.edit ? ' ✕' : ''}</button>`).join('')}
            ${all.length ? '<button class="chip" id="save-preset">＋ 將而家張清單儲存做組合</button>' : ''}
          </div>
        </div>`;
      })()}
      <div class="add-row"><input id="manual" placeholder="自己加一樣嘢…" maxlength="30" enterkeyhint="done"><button class="btn-primary" id="add-manual">加</button></div>
      <div class="chips"><button class="chip ${mergeOn() ? 'on' : ''}" id="merge">合併相同材料</button>
        ${ui.edit ? '<button class="chip" id="clear-done">清空已選</button><button class="chip danger" id="clear-all">清空清單</button>' : ''}</div>

      <section class="list-section">
        ${cartRows ? `<ul class="checklist" id="cart">${cartRows}</ul>` : `<div class="empty" style="padding:24px"><b>你嘅清單係空嘅</b><br>去「今晚食乜餸」揀餸、撳上面嘅組合，或者喺下面揀生活用品同飲品零食</div>`}
        <div class="hint">撳格仔＝入籃 · 向右掃＝入籃 · 向左掃＝刪除 · 長按拖嚟調位。🔗 = 幾款餸都用到，數量已經加埋。</div>
      </section>

      ${addonSection('essential', '生活用品', house, '加自己嘅生活用品，例如 漱口水', false)}
      ${addonSection('snack', '飲品同零食', snack, '加自己嘅飲品或者零食，例如 紫菜', true)}`;
    const a = ui.anchor; ui.anchor = null;
    const ael = a && page.querySelector(a.sel);
    if (ael) window.scrollTo(0, keepY + ael.getBoundingClientRect().top - a.top);
    else window.scrollTo(0, keepY);
    if (ui.preset) {
      const P = ui.preset;
      $('#pe-name', page).oninput = (e) => { P.name = e.target.value; };
      page.querySelectorAll('[data-pe-rm]').forEach((b) => (b.onclick = () => { P.items.splice(Number(b.dataset.peRm), 1); draw(); }));
      const addTyped = () => { const v = $('#pe-new', page).value.trim(); if (!v) return; P.items.push(store.presetItemManual(v)); draw(); };
      $('#pe-add', page).onclick = addTyped;
      $('#pe-new', page).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addTyped(); } };
      $('#pe-cancel', page).onclick = () => { ui.preset = null; ui.peQ = ''; draw(); };
      $('#pe-done', page).onclick = async () => {
        const name = P.name.trim();
        if (!name) { $('#pe-err', page).textContent = '要有個名'; return; }
        if (!P.items.length) { $('#pe-err', page).textContent = '組合入面最少要有一樣嘢'; return; }
        ui.preset = null; ui.peQ = '';
        await store.updatePreset(P.id, { name, items: P.items });
        draw(); toast(`已儲存組合「${name}」`);
      };
      const keepChip = (b) => setAnchor(`[${b.hasAttribute('data-pe-i') ? 'data-pe-i' : 'data-pe-hh'}="${CSS.escape(b.dataset.peI || b.dataset.peHh)}"]`, b);
      page.querySelectorAll('[data-pe-i]').forEach((b) => (b.onclick = () => {
        keepChip(b);
        const k = P.items.findIndex((i) => i.ingredient_id === b.dataset.peI);
        if (k >= 0) P.items.splice(k, 1); else { const g = store.ingredient(b.dataset.peI); if (g) P.items.push(store.presetItemFromIngredient(g)); }
        draw();
      }));
      page.querySelectorAll('[data-pe-hh]').forEach((b) => (b.onclick = () => {
        keepChip(b);
        const k = P.items.findIndex((i) => i.household_id === b.dataset.peHh);
        if (k >= 0) P.items.splice(k, 1); else { const h = hItems.find((x) => x.id === b.dataset.peHh); if (h) P.items.push(store.presetItemFromHousehold(h)); }
        draw();
      }));
      const q = $('#pe-q', page);
      const filt = () => { const v = q.value.trim(); page.querySelectorAll('.pe-chip').forEach((c) => c.classList.toggle('hidden', !!v && !c.dataset.name.includes(v))); };
      q.value = ui.peQ || ''; filt();
      q.oninput = () => { ui.peQ = q.value; filt(); };
    } else wire(all);
  };

  const wire = (all) => {
    const byId = new Map(all.map((i) => [i.id, i]));
    page.querySelectorAll('.checklist').forEach((ul) => {
      ul.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const ids = btn.closest('li').dataset.ids.split(',');
        const items = ids.map((id) => byId.get(id)).filter(Boolean);
        if (btn.dataset.act === 'check') {
          const to = !items.every((i) => i.checked);
          for (const i of items) await store.updateItem(i.id, { checked: to, at_home: to ? false : i.at_home });
        } else if (btn.dataset.act === 'home') {
          const to = !items.every((i) => i.at_home);
          for (const i of items) await store.updateItem(i.id, { at_home: to, checked: false });
        } else if (btn.dataset.act === 'qty') {
          wheelPop(btn, groupItems(items)[0] || { name: items[0].name }, items);
        } else if (btn.dataset.act === 'del') {
          for (const i of items) await store.removeItem(i.id);
        }
      });
      // v20: long-press a row, then drag it up or down to reorder (within its own group)
      let drag = null, pressTimer = null;
      const rowsOf = (grp) => [...ul.querySelectorAll(`li[data-ids][data-grp="${grp}"]`)];
      const startDrag = (li, y) => {
        sw = null;
        const rows = rowsOf(li.dataset.grp);
        drag = { li, y0: y, rows, from: rows.indexOf(li), to: rows.indexOf(li), h: li.offsetHeight };
        li.classList.add('dragging');
        navigator.vibrate?.(15);
      };
      ul.addEventListener('touchstart', (e) => {
        const li = e.target.closest('li[data-ids]');
        if (!li || e.target.closest('input, select, button') || ui.edit) return;
        const y = e.touches[0].clientY, x = e.touches[0].clientX;
        clearTimeout(pressTimer);
        pressTimer = setTimeout(() => startDrag(li, y), 420);
        const cancel = (ev) => {
          const t = ev.touches?.[0];
          if (!t || Math.abs(t.clientY - y) > 8 || Math.abs(t.clientX - x) > 8) clearTimeout(pressTimer);
        };
        li.addEventListener('touchmove', cancel, { passive: true, once: true });
      }, { passive: true });
      ul.addEventListener('touchmove', (e) => {
        if (!drag) return;
        e.preventDefault();
        const dy = e.touches[0].clientY - drag.y0;
        drag.li.style.transform = `translateY(${dy}px) scale(1.02)`;
        const to = Math.max(0, Math.min(drag.rows.length - 1, drag.from + Math.round(dy / drag.h)));
        drag.to = to;
        drag.rows.forEach((r, k) => {
          if (r === drag.li) return;
          let shift = 0;
          if (drag.from < to && k > drag.from && k <= to) shift = -drag.h;
          if (drag.from > to && k < drag.from && k >= to) shift = drag.h;
          r.style.transform = shift ? `translateY(${shift}px)` : '';
        });
      }, { passive: false });
      const endDrag = async () => {
        clearTimeout(pressTimer);
        if (!drag) return;
        const { li, rows, from, to } = drag; drag = null;
        rows.forEach((r) => { r.style.transform = ''; });
        li.classList.remove('dragging');
        if (from === to) return;
        const order = [...rows];
        order.splice(to, 0, order.splice(from, 1)[0]);
        let n = 0;
        for (const r of order) for (const id of r.dataset.ids.split(',')) await store.updateItem(id, { sort: ++n });
      };
      ul.addEventListener('touchend', endDrag);
      ul.addEventListener('touchcancel', endDrag);

      // v19: swipe left = red 刪除 slides out on the right (keep going to delete, or stop and tap it);
      //      swipe right = green 入籃 on the left (ticks it as bought, or un-ticks).
      const OPEN = 92;
      const closeOpen = (except) => ul.querySelectorAll('li.sw-open').forEach((x) => { if (x !== except) { x.classList.remove('sw-open', 'sw-left'); x.style.transform = ''; } });
      const delRow = (li) => {
        li.style.transform = `translateX(${-li.offsetWidth}px)`; li.style.opacity = '0';
        const ids = li.dataset.ids.split(',');
        const name = li.querySelector('.nm')?.textContent || li.querySelector('.name-edit')?.value || '';
        setTimeout(async () => { for (const id of ids) await store.removeItem(id); showUndo(ids, name); }, 160);
      };
      let sw = null;
      ul.addEventListener('touchstart', (e) => {
        const li = e.target.closest('li[data-ids]');
        if (!li || e.target.closest('input, select')) return;
        closeOpen(li);
        sw = { li, x0: e.touches[0].clientX, y0: e.touches[0].clientY, dx: 0, on: false, base: li.classList.contains('sw-open') ? -OPEN : 0 };
      }, { passive: true });
      ul.addEventListener('touchmove', (e) => {
        if (!sw || drag) return;
        const dx = e.touches[0].clientX - sw.x0, dy = e.touches[0].clientY - sw.y0;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) clearTimeout(pressTimer);
        if (!sw.on) {
          if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
          if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { sw.on = true; sw.li.classList.add('swiping'); } else return;
        }
        e.preventDefault();
        const x = sw.base + dx;
        sw.dx = x;
        const li = sw.li;
        li.classList.toggle('sw-left', x < 0);
        li.classList.toggle('sw-right', x > 0);
        if (x > 0) li.dataset.swr = li.classList.contains('done') ? '↺ 拎出籃' : '✓ 入籃';
        li.classList.toggle('sw-far', x < -li.offsetWidth * 0.45 || x > 80);
        li.style.transform = `translateX(${x}px)`;
      }, { passive: false });
      ul.addEventListener('touchend', async () => {
        if (!sw) return;
        const { li, dx, on } = sw; sw = null;
        if (!on) return;
        li.classList.remove('swiping', 'sw-far');
        if (dx < -li.offsetWidth * 0.45) { delRow(li); return; }
        if (dx < -50) { li.classList.add('sw-open', 'sw-left'); li.style.transform = `translateX(${-OPEN}px)`; return; }
        li.classList.remove('sw-open', 'sw-left');
        li.style.transform = '';
        if (dx > 80) {
          li.classList.remove('sw-right');
          const items = li.dataset.ids.split(',').map((id) => byId.get(id)).filter(Boolean);
          const to = !items.every((i) => i.checked);
          for (const i of items) await store.updateItem(i.id, { checked: to, at_home: to ? false : i.at_home });
        } else setTimeout(() => li.classList.remove('sw-right'), 170);
      });
      // tap the red 刪除 of an opened row
      ul.addEventListener('click', (e) => {
        // the red area sits where the row used to be, so the tap may land on the list itself
        const li = e.target.closest('li.sw-open') || [...ul.querySelectorAll('li.sw-open')].find((x) => { const r = x.getBoundingClientRect(); return e.clientY >= r.top && e.clientY <= r.bottom; });
        if (!li) { closeOpen(); return; }
        e.stopPropagation(); e.preventDefault();
        if (e.clientX > li.getBoundingClientRect().right) delRow(li);
        else { li.classList.remove('sw-open', 'sw-left'); li.style.transform = ''; }
      }, true);

      ul.addEventListener('change', async (e) => {
        const sel = e.target.closest('select[data-qsel]');
        if (sel) {
          const ids = sel.closest('li').dataset.ids.split(',');
          const items = ids.map((id) => byId.get(id)).filter(Boolean);
          if (!items.length) return;
          if (sel.value === 'type') { qtyPop(sel.closest('.qty-btn'), groupItems(items)[0], items); return; }
          const [v, u] = sel.value.split('|');
          const unit = u || unitOf(items[0]);
          for (const i of items) await store.updateItem(i.id, { qty: sel.value === '' ? '' : Number(v), unit });
          return;
        }
        const inp = e.target.closest('input[data-f], select[data-f]');
        if (!inp) return;
        const ids = inp.closest('li').dataset.ids.split(',');
        const f = inp.dataset.f;
        const v = f === 'qty' ? readQty(inp) : inp.value.trim();
        if (v === null) { toast('數字唔啱，例如 1.5 或者 2+1'); return; }
        if (f === 'name' && !v) { toast('名稱唔可以留空'); draw(); return; }
        for (const id of ids) await store.updateItem(id, { [f]: v });
      });
    });

    const addManual = async () => {
      const inp = $('#manual', page);
      const name = inp.value.trim();
      if (!name) return;
      await store.addManualItem(name);
      setTimeout(() => $('#manual', page)?.focus(), 0);
    };
    $('#add-manual', page).onclick = addManual;
    $('#manual', page).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addManual(); } };
    $('#merge', page).onclick = () => { setMerge(!mergeOn()); draw(); };
    page.querySelectorAll('[data-rmdish]').forEach((b) => (b.onclick = async () => {
      const id = b.dataset.rmdish;
      const name = store.listItems().find((i) => i.dish_id === id)?.dish_name || '';
      if (await confirmSheet(`由清單移除「${name}」嘅材料？`, '移除')) await store.clearItems((i) => i.dish_id === id);
    }));

    const co = $('#checkout', page);
    if (co) co.onclick = async () => {
      const s = summary();
      const msg = s.toBuy
        ? `結帳？已剔嘅 ${s.bought} 樣會記低做「上次買咗」，成張清單會清空（未剔嘅 ${s.toBuy} 樣都會清走）。`
        : `結帳？呢 ${s.bought} 樣會記低做「上次買咗」，清單會清空。`;
      if (!(await confirmSheet(msg, '結帳', false))) return;
      const n = await store.checkout();
      window.scrollTo(0, 0);
      toast(n ? `已結帳，記低咗 ${n} 樣 🧾` : '已結帳');
    };
    // v26: long-press a 組合 to see what's inside (adds nothing); a normal tap still adds it
    const showPreset = (p) => {
      const rows = p.items.map((i) => `<li><span>${esc(i.name || '')}</span><span class="muted">${esc(i.qty !== '' && i.qty != null ? fmtQty(i.qty) : '')}${i.qty !== '' && i.qty != null && i.unit ? ' ' + esc(i.unit) : ''}</span></li>`).join('');
      const el = openSheet({ title: `🧺 ${p.name}`, short: true,
        body: `<ul class="preset-peek">${rows || '<li class="muted">空嘅</li>'}</ul>
          <div class="row peek-actions"><button class="btn-block" id="peek-edit">✏️ 編輯</button><button class="btn-primary btn-block" id="peek-add">全部加入清單</button></div>` });
      $('#peek-edit', el).onclick = () => { // v30: edit the 組合 on the list page, picking from the chips below
        closeSheet();
        ui.edit = false; ui.preset = { id: p.id, name: p.name, items: p.items.map((i) => ({ ...i })) };
        draw(); window.scrollTo(0, 0);
      };
      $('#peek-add', el).onclick = async () => {
        closeSheet();
        const n = await store.addItemsToList(p.items);
        toast(n ? `已加「${p.name}」${n} 樣` : `「${p.name}」嘅嘢已經喺清單度`);
      };
    };
    page.querySelectorAll('[data-preset]').forEach((b) => {
      let t = null, sx = 0, sy = 0;
      b.addEventListener('touchstart', (e) => {
        if (ui.edit) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        t = setTimeout(() => {
          t = null; b.dataset.held = '1'; navigator.vibrate?.(12);
          const p = store.presets().find((x) => x.id === b.dataset.preset);
          if (p) showPreset(p);
        }, 450);
      }, { passive: true });
      b.addEventListener('touchmove', (e) => { if (t && (Math.abs(e.touches[0].clientX - sx) > 8 || Math.abs(e.touches[0].clientY - sy) > 8)) { clearTimeout(t); t = null; } }, { passive: true });
      const stop = () => { if (t) { clearTimeout(t); t = null; } };
      // after a long-press, cancel the tap the phone would send on release (it would land on the sheet and close it)
      b.addEventListener('touchend', (e) => { stop(); if (b.dataset.held) { e.preventDefault(); delete b.dataset.held; } }, { passive: false });
      b.addEventListener('touchcancel', stop);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    page.querySelectorAll('[data-preset]').forEach((b) => (b.onclick = async () => {
      if (b.dataset.held) { delete b.dataset.held; return; } // the long-press already showed it; releasing is not a tap
      const p = store.presets().find((x) => x.id === b.dataset.preset);
      if (!p) return;
      if (ui.edit) { if (await confirmSheet(`刪除組合「${p.name}」？`, '刪除')) await store.deletePreset(p.id); return; }
      const n = await store.addItemsToList(p.items);
      toast(n ? `已加「${p.name}」${n} 樣` : `「${p.name}」嘅嘢已經喺清單度`);
    }));
    const sp = $('#save-preset', page);
    if (sp) sp.onclick = () => {
      const el = openSheet({
        title: '儲存做組合', short: true,
        body: `<div class="field"><input id="pname" maxlength="20" placeholder="例如 每週基本、打邊爐" aria-label="組合名稱"></div>
          <div class="muted small" style="margin-bottom:10px">而家清單入面 ${store.listItems().length} 樣嘢會一齊儲存。</div>
          <div class="error" id="perr"></div><button class="btn-block btn-primary" id="psave">儲存</button>`,
      });
      $('#pname', el).focus();
      $('#psave', el).onclick = async () => {
        const name = $('#pname', el).value.trim();
        if (!name) { $('#perr', el).textContent = '改個名先'; return; }
        closeSheet();
        await store.savePreset(name);
        toast(`已儲存組合「${name}」`);
      };
    };
    // v27: swipe left on 🧾 上次買咗 deletes the whole record; on one of its rows deletes that item (both with 復原)
    const lt = $('.last-trip', page);
    if (lt) {
      swipeDelete(lt.querySelector('summary'), async () => {
        await store.patchLastTrip({ deleted: true });
        showUndoFn('上次買咗', () => store.patchLastTrip({ deleted: false }));
      });
      lt.querySelectorAll('li[data-ti]').forEach((li) => swipeDelete(li, async () => {
        const t = store.lastTrip(); if (!t) return;
        const before = t.items, k = Number(li.dataset.ti);
        const items = before.filter((_, j) => j !== k);
        await store.patchLastTrip(items.length ? { items } : { items, deleted: true });
        showUndoFn(before[k]?.name || '', () => store.patchLastTrip({ items: before, deleted: false }));
      }));
    }
    const rb = $('#rebuy', page);
    if (rb) rb.onclick = async () => {
      const n = await store.addItemsToList(store.lastTrip()?.items || []);
      toast(n ? `已加返 ${n} 樣入清單` : '全部已經喺清單度');
    };
    const cd = $('#clear-done', page);
    if (cd) cd.onclick = async () => { await store.clearItems((i) => i.checked || i.at_home); toast('已清空已選同屋企有'); };
    const ca = $('#clear-all', page);
    if (ca) ca.onclick = async () => { if (await confirmSheet('清空成張清單？', '清空')) await store.clearItems(() => true); };

    let pressT = null, pressed = false;
    page.querySelectorAll('.house-chips').forEach((box) => {
      // v14: long-press any chip (built-in or own) to rename it or change its picture
      box.addEventListener('pointerdown', (e) => {
        const chip = e.target.closest('[data-h]');
        if (!chip || ui.edit || ui.preset) return;
        pressed = false;
        clearTimeout(pressT);
        pressT = setTimeout(() => {
          pressed = true;
          const h = store.householdItems().find((x) => x.id === chip.dataset.h);
          if (h) { navigator.vibrate?.(15); editHousehold(h); }
        }, 500);
      });
      const cancel = () => clearTimeout(pressT);
      box.addEventListener('pointerup', cancel);
      box.addEventListener('pointercancel', cancel);
      box.addEventListener('pointerleave', cancel);
      box.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-h]')) e.preventDefault(); });
    });
    page.querySelectorAll('.house-chips').forEach((box) => box.addEventListener('click', async (e) => {
      const chip = e.target.closest('[data-h]');
      if (!chip) return;
      if (pressed) { pressed = false; return; }
      const h = store.householdItems().find((x) => x.id === chip.dataset.h);
      setAnchor(`[data-h="${CSS.escape(chip.dataset.h)}"]`, chip);
      if (!h) return;
      if (ui.preset) { // v30: while editing a 組合, chips go in and out of the 組合, not the shopping list
        const k = ui.preset.items.findIndex((i) => i.household_id === h.id);
        if (k >= 0) ui.preset.items.splice(k, 1); else ui.preset.items.push(store.presetItemFromHousehold(h));
        draw(); return;
      }
      if (ui.edit) { editHousehold(h); return; }
      const existing = store.listItems().find((i) => i.source === 'household' && i.household_id === h.id);
      if (existing) await store.removeItem(existing.id);
      else await store.addHouseholdToList(h);
    }));
    const addAddon = async (group) => {
      const inp = page.querySelector(`input[data-addon="${group}"]`);
      setAnchor(`input[data-addon="${group}"]`, inp);
      const name = inp.value.trim();
      if (!name) return;
      let h = store.householdItems().find((x) => x.name === name);
      if (!h) h = await store.saveHousehold({ name, emoji: group === 'snack' ? '🛍️' : '🧴', group });
      if (ui.preset) { if (!ui.preset.items.some((i) => i.household_id === h.id)) ui.preset.items.push(store.presetItemFromHousehold(h)); draw(); return; }
      await store.addHouseholdToList(h);
      toast(`已加「${name}」`);
    };
    page.querySelectorAll('[data-addbtn]').forEach((b) => (b.onclick = () => addAddon(b.dataset.addbtn)));
    page.querySelectorAll('input[data-addon]').forEach((inp) => (inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addAddon(inp.dataset.addon); } }));

    const share = $('#share', page);
    if (share) share.onclick = () => openShare();
  };

  $('#edit', app).onclick = (e) => { ui.edit = !ui.edit; e.target.textContent = ui.edit ? '完成' : '編輯'; draw(); };
  draw();
  return { refresh: draw };
}
