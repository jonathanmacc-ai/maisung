import { esc } from '../util.js';
import * as store from '../store.js';
import * as cloud from '../cloud.js';
import { session, avatarHTML } from '../ui.js';

const SYNC_LABEL = { local: '本機模式', idle: '雲端', busy: '同步緊…', ok: '已同步', offline: '離線，稍後同步', error: '同步失敗，稍後再試' };
export function syncPill() {
  const s = cloud.syncStatus;
  const cls = s === 'ok' ? 'ok' : s === 'busy' ? 'busy' : s === 'offline' || s === 'error' ? 'off' : '';
  return `<span class="sync-pill ${cls}" id="sync-pill"><i></i>${SYNC_LABEL[s] || ''}</span>`;
}

export function renderHome(app) {
  const name = session.profile?.display_name || session.profile?.username || '你好';
  const items = store.listItems();
  const left = items.filter((i) => !i.checked && !i.at_home).length;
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
        <span class="ico">📝</span><span class="lbl">購買清單</span><span class="sub">${left ? `仲有 ${left} 樣要買` : '未有嘢要買'}</span>
      </a>
    </nav>`;
}
