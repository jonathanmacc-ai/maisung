import { esc, $, $$, toast, fmtQty } from '../util.js';
import * as store from '../store.js';
import { topbar, backBtn, confirmSheet } from '../ui.js';

const ui = { edit: false, merge: false };

// Group the same ingredient (same id or name, same unit) across dishes.
function groupItems(items) {
  if (!ui.merge) return items.map((i) => ({ key: i.id, ids: [i.id], items: [i], ...i }));
  const map = new Map();
  for (const i of items) {
    const k = (i.ingredient_id || i.name) + '|' + (i.unit || '') + '|' + (i.at_home ? 'home' : '');
    if (!map.has(k)) map.set(k, { key: k, ids: [], items: [], ...i, qty: 0, from: new Set() });
    const g = map.get(k);
    g.ids.push(i.id); g.items.push(i);
    if (i.qty !== '' && i.qty != null) g.qty += Number(i.qty); else if (!g.qty) g.qty = '';
    if (i.dish_name) g.from.add(i.dish_name);
  }
  return [...map.values()].map((g) => ({
    ...g,
    checked: g.items.every((i) => i.checked),
    at_home: g.items.every((i) => i.at_home),
    dish_name: [...g.from].join('、'),
  }));
}

function rowHTML(g) {
  const state = g.at_home ? 'home' : g.checked ? 'done' : '';
  const qty = `${fmtQty(g.qty)} ${g.unit || ''}`.trim();
  const from = g.source === 'dish' ? g.dish_name : g.source === 'manual' ? '自己加' : '';
  return `<li class="${state}" data-ids="${esc(g.ids.join(','))}">
    <button class="cb" data-act="check" aria-label="${g.checked ? '取消已買' : '剔咗已買'}">✓</button>
    <span class="txt"><span class="nm">${esc(g.name)}</span>${from ? `<span class="from">${esc(from)}</span>` : ''}</span>
    ${ui.edit && g.ids.length === 1
      ? `<input class="qty-edit" type="number" inputmode="decimal" step="any" data-f="qty" value="${esc(fmtQty(g.qty))}" aria-label="數量"><input class="unit-edit" data-f="unit" value="${esc(g.unit || '')}" aria-label="單位">`
      : qty ? `<span class="qty">${esc(qty)}</span>` : ''}
    ${ui.edit
      ? `<button class="icon-btn del" data-act="del" aria-label="刪除">✕</button>`
      : g.checked && !g.at_home ? '' : `<button class="home-btn" data-act="home">${g.at_home ? '屋企有 ✓' : '屋企有'}</button>`}
  </li>`;
}

export function renderList(app) {
  app.innerHTML = `${topbar('購買清單', { left: backBtn('#/home'), right: `<button class="btn-small" id="edit">${ui.edit ? '完成' : '編輯'}</button>` })}
    <div class="page" id="list-page"></div>`;
  const page = $('#list-page', app);

  const draw = () => {
    const all = store.listItems();
    const food = all.filter((i) => i.source !== 'household');
    const house = all.filter((i) => i.source === 'household');
    const sortDone = (a, b) => (a.at_home - b.at_home) || (a.checked - b.checked);
    const groups = groupItems(food).sort(sortDone);
    const hgroups = groupItems(house).sort(sortDone);
    const need = all.filter((i) => !i.at_home);
    const bought = need.filter((i) => i.checked).length;
    const inList = new Set(house.map((i) => i.household_id));

    page.innerHTML = `
      <div style="padding-top:12px">
        <div class="row"><span class="grow">${need.length ? `已買 <b>${bought}</b> / ${need.length}` : '清單係空嘅'}${all.length - need.length ? `<span class="muted small">（屋企有 ${all.length - need.length} 樣）</span>` : ''}</span>
          ${all.length ? '<button class="btn-small" id="share">分享</button>' : ''}</div>
        <div class="progress"><i style="width:${need.length ? (bought / need.length) * 100 : 0}%"></i></div>
      </div>
      <div class="add-row"><input id="manual" placeholder="自己加一樣嘢…" maxlength="30" enterkeyhint="done"><button class="btn-primary" id="add-manual">加</button></div>
      <div class="chips"><button class="chip ${ui.merge ? 'on' : ''}" id="merge">合併相同材料</button>
        ${ui.edit ? '<button class="chip" id="clear-done">清除已買</button><button class="chip danger" id="clear-all">清空清單</button>' : ''}</div>

      <section class="list-section">
        <div class="row"><h2>材料</h2><span class="muted small">${food.length} 樣</span></div>
        ${groups.length ? `<ul class="checklist" id="food">${groups.map(rowHTML).join('')}</ul>` : `<div class="empty" style="padding:24px">去「今晚食乜餸」揀餸，材料會自動加入呢度</div>`}
        <div class="hint">屋企已經有嘅，可以先撳「屋企有」剔走。</div>
      </section>

      <section class="list-section" style="margin-bottom:40px">
        <div class="row"><h2>日用品加購</h2><span class="muted small">撳一下加入清單</span></div>
        ${hgroups.length ? `<ul class="checklist" id="house">${hgroups.map(rowHTML).join('')}</ul>` : ''}
        <div class="house-chips" id="hchips">
          ${store.householdItems().map((h) => `<button class="house-chip ${inList.has(h.id) ? 'in' : ''}" data-h="${esc(h.id)}"><span class="e">${esc(h.emoji || '🧴')}</span>${esc(h.name)}${ui.edit ? '<span class="x" data-hdel>✕</span>' : ''}</button>`).join('')}
        </div>
        <div class="add-row"><input id="hnew" placeholder="加自己嘅日用品，例如 漱口水" maxlength="20" enterkeyhint="done"><button id="hadd">＋ 新增</button></div>
      </section>`;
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
        } else if (btn.dataset.act === 'del') {
          for (const i of items) await store.removeItem(i.id);
        }
      });
      ul.addEventListener('change', async (e) => {
        const inp = e.target.closest('input[data-f]');
        if (!inp) return;
        const id = inp.closest('li').dataset.ids;
        const v = inp.dataset.f === 'qty' ? (inp.value === '' ? '' : Number(inp.value)) : inp.value.trim();
        await store.updateItem(id, { [inp.dataset.f]: v });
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
    $('#merge', page).onclick = () => { ui.merge = !ui.merge; draw(); };

    const cd = $('#clear-done', page);
    if (cd) cd.onclick = async () => { await store.clearItems((i) => i.checked || i.at_home); toast('已清除已買同屋企有'); };
    const ca = $('#clear-all', page);
    if (ca) ca.onclick = async () => { if (await confirmSheet('清空成張清單？', '清空')) await store.clearItems(() => true); };

    $('#hchips', page).addEventListener('click', async (e) => {
      const chip = e.target.closest('[data-h]');
      if (!chip) return;
      const h = store.householdItems().find((x) => x.id === chip.dataset.h);
      if (!h) return;
      if (e.target.closest('[data-hdel]')) {
        if (await confirmSheet(`由日用品清單移除「${h.name}」？`, '移除')) await store.deleteHousehold(h.id);
        return;
      }
      const existing = store.listItems().find((i) => i.source === 'household' && i.household_id === h.id);
      if (existing) await store.removeItem(existing.id);
      else await store.addHouseholdToList(h);
    });
    const addHouse = async () => {
      const inp = $('#hnew', page);
      const name = inp.value.trim();
      if (!name) return;
      let h = store.householdItems().find((x) => x.name === name);
      if (!h) h = await store.saveHousehold({ name, emoji: '🧴' });
      await store.addHouseholdToList(h);
      toast(`已加「${name}」`);
    };
    $('#hadd', page).onclick = addHouse;
    $('#hnew', page).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addHouse(); } };

    const share = $('#share', page);
    if (share) share.onclick = async () => {
      const lines = groupItems(store.listItems().filter((i) => !i.at_home)).map((g) => `${g.checked ? '☑' : '☐'} ${g.name} ${fmtQty(g.qty)} ${g.unit || ''}`.trim());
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
