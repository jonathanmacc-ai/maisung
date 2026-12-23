import { esc, $ } from '../util.js';
import * as store from '../store.js';
import * as cloud from '../cloud.js';
import { session, avatarHTML } from '../ui.js';
import { homePhoto } from '../itemphotos.js';
import { summary } from '../cart.js';
import { drawerHTML, mountDrawer } from './draw.js';

const SYNC_LABEL = { local: '本機模式', idle: '雲端', busy: '同步緊…', ok: '已同步', offline: '離線，稍後同步', error: '同步失敗，稍後再試' };
export function syncPill() {
  const s = cloud.syncStatus;
  const cls = s === 'ok' ? 'ok' : s === 'busy' ? 'busy' : s === 'offline' || s === 'error' ? 'off' : '';
  return `<span class="sync-pill ${cls}" id="sync-pill"><i></i>${SYNC_LABEL[s] || ''}</span>`;
}

// Home: three full-width bands stacked top to bottom (菜式, 材料庫, 購買清單; v45: 今晚食乜餸 renamed 菜式)
// filling the screen, and a pull-up 抽一抽 curtain peeking at the bottom.
export function renderHome(app) {
  const name = session.profile?.display_name || session.profile?.username || '你好';
  app.innerHTML = `
    <div class="home">
      <div class="home-head">
        <a href="#/profile" aria-label="個人資料">${avatarHTML(session.profile?.avatar)}</a>
        <div class="hello"><a href="#/profile" class="hello-name" aria-label="改個人資料">${esc(name)} <span class="pen" aria-hidden="true">✎</span></a>${syncPill()}</div>
        <a class="icon-btn btn" href="#/settings" aria-label="設定" style="text-decoration:none">⚙︎</a>
      </div>
      <nav class="home-bands">
        <a class="band" href="#/menu"><span class="ico"><img src="${homePhoto('menu')}" alt=""></span><span class="txt"><span class="lbl">菜式</span><span class="sub" id="sub-menu"></span></span><span class="chev" aria-hidden="true">›</span></a>
        <a class="band" href="#/library"><span class="ico"><img src="${homePhoto('library')}" alt=""></span><span class="txt"><span class="lbl">材料庫</span><span class="sub" id="sub-lib"></span></span><span class="chev" aria-hidden="true">›</span></a>
        <a class="band" href="#/list"><span class="ico cart" id="cart-ico"><img src="${homePhoto('list')}" alt=""></span><span class="txt"><span class="lbl">購買清單</span><span class="sub" id="sub-list"></span></span><span class="chev" aria-hidden="true">›</span></a>
      </nav>
    </div>
    ${drawerHTML()}`;

  // Counts update in place, so a sync or an add never closes the curtain mid-draw.
  const refresh = () => {
    const left = summary().toBuy;
    $('#sub-menu', app).textContent = `${store.dishes().length} 款菜式`;
    $('#sub-lib', app).textContent = `${store.ingredients().length} 樣材料`;
    $('#sub-list', app).textContent = left ? `仲有 ${left} 樣要買` : '未有嘢要買';
    const ico = $('#cart-ico', app);
    ico.querySelector('.badge')?.remove(); // v47: only the number changes, the picture stays
    if (left) ico.insertAdjacentHTML('beforeend', `<span class="badge">${left}</span>`);
    const pill = $('#sync-pill', app);
    if (pill) pill.outerHTML = syncPill();
  };
  refresh();
  const cleanup = mountDrawer(app);
  return { refresh, cleanup };
}
