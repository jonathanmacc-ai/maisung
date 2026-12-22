import { esc, $, $$, toast, fmtQty, now } from '../util.js';
import * as store from '../store.js';
import { topbar, backBtn, confirmSheet, openSheet, closeSheet } from '../ui.js';
import { pickPhoto } from '../images.js';
import { groupItems, mergeOn, setMerge, summary } from '../cart.js';
import { qtyInputHTML, readQty, installQtyFields } from '../qtyfield.js';
import { unitFor, unitChoices } from '../units.js';
import { listText, listImage, listPDF, shareFile } from '../share.js';
import { attachWheel, placePop, wheelColHTML } from '../wheel.js';

const ui = { edit: false, anchor: null };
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

function wheelPop(btn, g, items) {
  document.querySelector('.qty-pop-wrap')?.remove();
  const it = items[0];
  const units = unitChoices(baseOf(it));
  const curUnit = it.unit || units[0];
  if (!units.includes(curUnit)) units.push(curUnit);
  const cur = it.qty === '' || it.qty == null ? null : Number(it.qty);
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
  const save = async (patch) => { close(); for (const i of items) await store.updateItem(i.id, patch); };
  $('#wok', pop).onclick = () => save({ qty: nums[wn.index()], unit: units[wu.index()] });
  $('#wclear', pop).onclick = () => save({ qty: '' });
  $('#wtype', pop).onclick = () => { const u = units[wu.index()]; close(); qtyPop(btn, g, items, u); };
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
function qtyPop(btn, g, items, pickedUnit) {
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
    for (const i of items) await store.updateItem(i.id, { qty: q, unit });
  };
  if (single) {
    $('#rsave', pop).onclick = save;
    $('#rqty', pop).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
  }
}

/** Edit a 日用品 item (built-in or own): name, emoji, photo, delete. */
function editHousehold(h) {
  const draft = { ...h };
  const thumb = () => (draft.photo ? `<img src="${esc(draft.photo)}" alt="">` : esc(draft.emoji || '🧴'));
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
    const groups = groupItems(food);
    const sgroups = groupItems(seas);
    const addonSection = (key, title, items, ph, last) => {
      const rows = groupItems(items);
      const inList = new Set(items.map((i) => i.household_id));
      const chips = hItems.filter((h) => h.group === key);
      const ids = key === 'essential' ? { list: 'house', chips: 'hchips', inp: 'hnew', btn: 'hadd' } : { list: 'snack', chips: 'schips', inp: 'snew', btn: 'sadd' };
      return `<section class="list-section addon" data-group="${key}" ${last ? 'style="margin-bottom:40px"' : ''}>
        <div class="row"><h2>${title}</h2><span class="muted small">${ui.edit ? '撳一下改名、換相或者刪除' : '撳一下加入清單 · 長按可以改名換相'}</span></div>
        ${rows.length ? `<ul class="checklist" id="${ids.list}">${rows.map(rowHTML).join('')}</ul>` : ''}
        <div class="house-chips" id="${ids.chips}">
          ${chips.map((h) => `<button class="house-chip ${inList.has(h.id) ? 'in' : ''} ${ui.edit ? 'editing' : ''}" data-h="${esc(h.id)}"><span class="e">${h.photo ? `<img src="${esc(h.photo)}" alt="">` : esc(h.emoji || '🧴')}</span>${esc(h.name)}${ui.edit ? '<span class="pen" aria-hidden="true">✏️</span>' : ''}</button>`).join('')}
        </div>
        <div class="add-row"><input id="${ids.inp}" data-addon="${key}" placeholder="${ph}" maxlength="20" enterkeyhint="done"><button data-addbtn="${key}" id="${ids.btn}">＋ 新增</button></div>
      </section>`;
    };
    const sum = summary();

    page.innerHTML = `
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
          <summary><span>🧾 上次買咗</span><span class="muted small">${when} · ${t.items.length} 樣</span></summary>
          <ul>${t.items.map((i) => `<li><span>${esc(i.name)}</span><span class="muted">${esc(i.qty !== '' && i.qty != null ? `${fmtQty(Number(i.qty))} ${i.unit || ''}` : '')}</span></li>`).join('')}</ul>
          <button class="btn-small" id="rebuy">全部再加入清單</button>
        </details>`;
      })()}
      <div class="add-row"><input id="manual" placeholder="自己加一樣嘢…" maxlength="30" enterkeyhint="done"><button class="btn-primary" id="add-manual">加</button></div>
      <div class="chips"><button class="chip ${mergeOn() ? 'on' : ''}" id="merge">合併相同材料</button>
        ${ui.edit ? '<button class="chip" id="clear-done">清除已買</button><button class="chip danger" id="clear-all">清空清單</button>' : ''}</div>

      <section class="list-section">
        <div class="row"><h2>材料</h2><span class="muted small">${groups.length} 樣</span></div>
        ${groups.length ? `<ul class="checklist" id="food">${groups.map(rowHTML).join('')}</ul>` : `<div class="empty" style="padding:24px">去「今晚食乜餸」揀餸，或者喺主頁抽一抽，材料會自動加入呢度</div>`}
        <div class="hint">🔗 = 幾款餸都用到，數量已經加埋。屋企已經有嘅，可以先撳「屋企有」剔走。</div>
      </section>

      ${sgroups.length ? `<section class="list-section">
        <div class="row"><h2>調味料</h2><span class="muted small">多數屋企已經有，冇先買</span></div>
        <ul class="checklist" id="seas">${sgroups.map(rowHTML).join('')}</ul>
      </section>` : ''}

      ${addonSection('essential', '生活用品', house, '加自己嘅生活用品，例如 漱口水', false)}
      ${addonSection('snack', '飲品同零食', snack, '加自己嘅飲品或者零食，例如 紫菜', true)}`;
    const a = ui.anchor; ui.anchor = null;
    const ael = a && page.querySelector(a.sel);
    if (ael) window.scrollTo(0, keepY + ael.getBoundingClientRect().top - a.top);
    else window.scrollTo(0, keepY);
    wire(all);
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
        if (!sw) return;
        const dx = e.touches[0].clientX - sw.x0, dy = e.touches[0].clientY - sw.y0;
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
        ? `結帳？已剔嘅 ${s.bought} 樣會記低做「上次買咗」，然後由清單清走。未剔嘅 ${s.toBuy} 樣會留喺清單。`
        : `結帳？呢 ${s.bought} 樣會記低做「上次買咗」，清單會清空。`;
      if (!(await confirmSheet(msg, '結帳', false))) return;
      const n = await store.checkout();
      if (n) toast(`已結帳，記低咗 ${n} 樣 🧾`);
    };
    const rb = $('#rebuy', page);
    if (rb) rb.onclick = async () => {
      const n = await store.rebuyLastTrip();
      toast(n ? `已加返 ${n} 樣入清單` : '全部已經喺清單度');
    };
    const cd = $('#clear-done', page);
    if (cd) cd.onclick = async () => { await store.clearItems((i) => i.checked || i.at_home); toast('已清除已買同屋企有'); };
    const ca = $('#clear-all', page);
    if (ca) ca.onclick = async () => { if (await confirmSheet('清空成張清單？', '清空')) await store.clearItems(() => true); };

    let pressT = null, pressed = false;
    page.querySelectorAll('.house-chips').forEach((box) => {
      // v14: long-press any chip (built-in or own) to rename it or change its picture
      box.addEventListener('pointerdown', (e) => {
        const chip = e.target.closest('[data-h]');
        if (!chip || ui.edit) return;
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
