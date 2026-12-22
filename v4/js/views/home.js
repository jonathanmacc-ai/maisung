import { esc } from '../util.js';
import * as store from '../store.js';
import * as cloud from '../cloud.js';
import { session, avatarHTML, dishImg, categoryLabel, confirmSheet } from '../ui.js';
import { summary, dishInList } from '../cart.js';
import { stars, toast, $ } from '../util.js';

const SYNC_LABEL = { local: '本機模式', idle: '雲端', busy: '同步緊…', ok: '已同步', offline: '離線，稍後同步', error: '同步失敗，稍後再試' };
export function syncPill() {
  const s = cloud.syncStatus;
  const cls = s === 'ok' ? 'ok' : s === 'busy' ? 'busy' : s === 'offline' || s === 'error' ? 'off' : '';
  return `<span class="sync-pill ${cls}" id="sync-pill"><i></i>${SYNC_LABEL[s] || ''}</span>`;
}

export function renderHome(app) {
  const name = session.profile?.display_name || session.profile?.username || '你好';
  const left = summary().toBuy;
  app.innerHTML = `
    <div class="home-head">
      <a href="#/profile" aria-label="個人資料">${avatarHTML(session.profile?.avatar)}</a>
      <div class="hello"><b>${esc(name)}</b>${syncPill()}</div>
      <a class="icon-btn btn" href="#/settings" aria-label="設定" style="text-decoration:none">⚙︎</a>
    </div>
    <nav class="home-grid">
      <a class="home-tile btn" href="#/menu" style="text-decoration:none;color:inherit">
        <span class="ico">🍱</span><span class="lbl">今晚食乜餸</span><span class="sub">${store.dishes().length} 款菜式</span>
      </a>
      <a class="home-tile btn" href="#/library" style="text-decoration:none;color:inherit">
        <span class="ico">🧺</span><span class="lbl">材料庫</span><span class="sub">${store.ingredients().length} 樣材料</span>
      </a>
      <a class="home-tile btn" href="#/list" style="text-decoration:none;color:inherit">
        <span class="ico cart">🛒${left ? `<span class="badge">${left}</span>` : ''}</span><span class="lbl">購買清單</span><span class="sub">${left ? `仲有 ${left} 樣要買` : '未有嘢要買'}</span>
      </a>
    </nav>
    <div class="home-draw"><button class="draw-btn" id="draw"><span class="dice" aria-hidden="true">🎲</span><span><b>今晚食咩好？抽一抽</b><span class="small muted">幫你隨機揀一款餸，評分高嘅機會大啲</span></span></button></div>`;
  $('#draw', app).onclick = () => luckyDraw();
}

/* ---------- Lucky draw ----------
 * Picks one dish at random, weighted by rating (unrated = 1, ★5 = 6), and avoids
 * repeating the dish just shown. Pop-up: ✕ top-left discards, right button adds it.
 */
let lastPick = null;
function pick() {
  const list = store.dishes();
  if (!list.length) return null;
  const pool = list.length > 1 ? list.filter((d) => d.id !== lastPick) : list;
  const total = pool.reduce((s, d) => s + 1 + (d.rating || 0), 0);
  let r = Math.random() * total;
  for (const d of pool) { r -= 1 + (d.rating || 0); if (r <= 0) return d; }
  return pool[pool.length - 1];
}

function luckyDraw() {
  const root = document.getElementById('sheet-root');
  const d = pick();
  if (!d) { toast('未有菜式，先去「今晚食乜餸」新增'); return; }
  lastPick = d.id;
  const ings = (d.ingredients || []).map((l) => store.ingredient(l.ingredient_id)?.name || l.name);
  root.innerHTML = `<div class="sheet-backdrop"></div>
    <div class="draw-modal" role="dialog" aria-label="抽籤結果">
      <div class="draw-head">
        <button class="icon-btn" id="draw-x" aria-label="唔要，關閉">✕</button>
        <span class="small muted">今晚就食呢個！</span>
        <button class="btn-primary btn-small" id="draw-add">加入購買清單</button>
      </div>
      <div class="draw-ph">${dishImg(d)}</div>
      <div class="draw-body">
        <h2>${esc(d.name)}</h2>
        <div class="tags" style="margin:6px 0"><span class="tag">${esc(categoryLabel(d))}</span><span class="tag">${esc(d.region || '')}</span>${d.servings ? `<span class="tag">${d.servings} 人份</span>` : ''}</div>
        ${stars(d.rating)}
        <p class="small muted" style="margin:8px 0 0">材料：${esc(ings.join('、') || '未有')}</p>
        <div class="row" style="margin-top:12px"><button class="grow" id="draw-again">🎲 再抽過</button><a class="btn grow" href="#/dish/${encodeURIComponent(d.id)}" id="draw-open" style="text-align:center;text-decoration:none">睇做法</a></div>
      </div>
    </div>`;
  const close = () => { root.innerHTML = ''; };
  root.querySelector('.sheet-backdrop').onclick = close;
  $('#draw-x', root).onclick = close;
  $('#draw-open', root).onclick = close;
  $('#draw-again', root).onclick = () => luckyDraw();
  $('#draw-add', root).onclick = async () => {
    close();
    if (dishInList(d.id) && !(await confirmSheet(`「${d.name}」已經喺購買清單，再加多一份？`, '再加一份', false))) return;
    const n = await store.addDishToList(d, null);
    toast(`已加「${d.name}」${n} 樣材料去購買清單`);
  };
}
