import { esc, $, $$, toast, fmtQty, now } from '../util.js';
import * as store from '../store.js';
import { topbar, backBtn, confirmSheet, openSheet, closeSheet } from '../ui.js';
import { pickPhoto } from '../images.js';
import { groupItems, mergeOn, setMerge, summary } from '../cart.js';
import { qtyInputHTML, readQty, installQtyFields } from '../qtyfield.js';
import { unitFor } from '../units.js';

const ui = { edit: false, anchor: null };
// v10: keep a tapped element at the same place on screen after the list redraws.
const setAnchor = (sel, el) => { ui.anchor = { sel, top: el.getBoundingClientRect().top }; };

function rowHTML(g) {
  const state = g.at_home ? 'athome' : g.checked ? 'done' : '';
  const qty = g.qtyText;
  const from = g.source === 'household' ? '' : (g.shared ? '🔗 ' : '') + g.from;
  return `<li class="${state}" data-ids="${esc(g.ids.join(','))}">
    <button class="cb" data-act="check" aria-label="${g.checked ? '取消已買' : '剔咗已買'}">✓</button>
    <span class="txt"><span class="nm">${esc(g.name)}</span>${from ? `<span class="from">${esc(from)}</span>` : ''}</span>
    ${ui.edit || (g.checked && !g.at_home)
      ? (qty ? `<span class="qty">${esc(qty)}</span>` : '')
      : `<button class="qty-btn ${qty ? '' : 'empty'}" data-act="qty" aria-label="改${esc(g.name)}嘅數量">${qty ? esc(qty) : '數量'}</button>`}
    ${ui.edit
      ? `<button class="icon-btn del" data-act="del" aria-label="刪除">✕</button>`
      : g.checked && !g.at_home ? '' : `<button class="home-btn" data-act="home" aria-pressed="${g.at_home}"><span class="tick" aria-hidden="true">✓</span>屋企有</button>`}
  </li>`;
}

/** v11: change one list row (name, 數量, 單位) in a sheet, so a stray tap never opens the keyboard on the list. */
function editRow(g, items) {
  const single = items.length === 1;
  const it = items[0];
  // v13: the measure word is set automatically, never picked
  const unit = it.unit || unitFor(it.source === 'household' ? { id: it.household_id, name: it.name } : (it.ingredient_id && store.ingredient(it.ingredient_id)) || { name: it.name, kind: it.kind });
  const el = openSheet({
    title: '改數量',
    short: true,
    body: `<label class="field"><span>名稱</span><input id="rname" value="${esc(g.name)}" maxlength="30"></label>
      ${single
        ? `<div class="field"><span>數量</span><div class="row qty-row">${qtyInputHTML(items[0].qty, 'id="rqty"')}<span class="unit-fixed">${esc(unit)}</span></div>
           <div class="small muted" style="margin-top:6px">可以直接打數式，例如 2+1.5 或者 500÷4，撳 = 就有答案</div></div>`
        : `<div class="small muted field">呢樣係 ${items.length} 款餸合埋（${esc(g.qtyText)}）。想逐款改數量，可以先熄咗「合併相同材料」。</div>`}
      <div class="small" id="rerr" style="color:#b33;min-height:18px"></div>
      <button class="btn-block btn-primary" id="rsave">儲存</button>`,
  });
  $('#rsave', el).onclick = async () => {
    const name = $('#rname', el).value.trim();
    if (!name) { $('#rerr', el).textContent = '名稱唔可以留空'; return; }
    const patch = { name };
    if (single) {
      const q = readQty($('#rqty', el));
      if (q === null) { $('#rerr', el).textContent = '數字唔啱，例如 1.5 或者 2+1'; return; }
      patch.qty = q;
      patch.unit = unit;
    }
    closeSheet();
    for (const i of items) await store.updateItem(i.id, patch);
  };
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
        <div class="row"><h2>${title}</h2><span class="muted small">${ui.edit ? '撳一下改名、換相或者刪除' : '撳一下加入清單 · 撳「編輯」可以改名換相'}</span></div>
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
          editRow(groupItems(items).find(() => true) || { name: items[0].name, qtyText: '' }, items);
        } else if (btn.dataset.act === 'del') {
          for (const i of items) await store.removeItem(i.id);
        }
      });
      ul.addEventListener('change', async (e) => {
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

    const cd = $('#clear-done', page);
    if (cd) cd.onclick = async () => { await store.clearItems((i) => i.checked || i.at_home); toast('已清除已買同屋企有'); };
    const ca = $('#clear-all', page);
    if (ca) ca.onclick = async () => { if (await confirmSheet('清空成張清單？', '清空')) await store.clearItems(() => true); };

    page.querySelectorAll('.house-chips').forEach((box) => box.addEventListener('click', async (e) => {
      const chip = e.target.closest('[data-h]');
      if (!chip) return;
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
    if (share) share.onclick = async () => {
      const lines = groupItems(store.listItems().filter((i) => !i.at_home)).map((g) => `${g.checked ? '☑' : '☐'} ${g.name} ${g.qtyText}`.trim());
      const text = '🛒 購買清單\n' + lines.join('\n');
      try {
        if (navigator.share) await navigator.share({ text });
        else { await navigator.clipboard.writeText(text); toast('已複製，可以貼去 WhatsApp'); }
      } catch { /* user cancelled */ }
    };
  };

  $('#edit', app).onclick = (e) => { ui.edit = !ui.edit; e.target.textContent = ui.edit ? '完成' : '編輯'; draw(); };
  draw();
  return { refresh: draw };
}
