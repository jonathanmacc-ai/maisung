import { esc, $, $$, toast, go } from '../util.js';
import * as cloud from '../cloud.js';
import * as store from '../store.js';
import { AVATARS, AVATAR_BG, THEMES } from '../seed.js';
import { AVATAR_MAX_DIM, APP_VERSION } from '../config.js';
import { topbar, backBtn, session, avatarHTML } from '../ui.js';
import { pickPhoto } from '../images.js';
import { friendly } from './auth.js';
import { applyTheme } from '../theme.js';

const USERNAME_RE = /^[A-Za-z0-9_\.\u4e00-\u9fff]{3,20}$/;

export function renderProfile(app, { onSaved, onSignOut }) {
  const p = session.profile || {};
  const draft = { username: p.username || '', display_name: p.display_name || '', avatar: p.avatar || 'preset:🐱:' + AVATAR_BG[0], avatarDataURL: null };
  const cloudMode = session.mode === 'cloud';

  app.innerHTML = `${topbar('個人資料', { left: backBtn('#/home') })}
    <div class="page stack" style="padding-top:16px">
      ${cloudMode && !p.username ? '<div class="notice">請揀一個用戶名（唯一）。</div>' : ''}
      <form class="card" id="pf" novalidate>
        <div class="row" style="justify-content:center;margin-bottom:12px" id="av-preview">${avatarHTML(draft.avatar, 'big')}</div>
        <label>揀頭像</label>
        <div class="avatar-choices" id="avs">
          ${AVATARS.map((e, i) => { const v = `preset:${e}:${AVATAR_BG[i % AVATAR_BG.length]}`; return `<button type="button" data-av="${esc(v)}" class="${draft.avatar === v ? 'on' : ''}" style="background:${AVATAR_BG[i % AVATAR_BG.length]}">${e}</button>`; }).join('')}
        </div>
        <div style="margin:10px 0 16px"><button type="button" class="btn-small" id="upload">上載自己張相</button></div>
        <div class="field"><label for="dn">可以點稱呼？</label><input id="dn" maxlength="30" placeholder="例如 Molly Yau" value="${esc(draft.display_name)}" autocomplete="nickname"></div>
        ${cloudMode ? `<div class="field"><label for="un">用戶名（唯一）</label><input id="un" maxlength="20" value="${esc(draft.username)}" autocapitalize="off" autocomplete="off"></div>` : ''}
        <div class="error" id="pf-err"></div>
        <button class="btn-primary btn-block" type="submit">儲存</button>
      </form>

      ${cloudMode ? `
      <form class="card" id="pw" novalidate>
        <h2 style="margin-bottom:12px">更改密碼</h2>
        <input type="text" class="hidden" autocomplete="username" value="${esc(cloud.currentUser()?.email || '')}">
        <div class="field"><label for="np">新密碼</label><input id="np" type="password" autocomplete="new-password" minlength="8"></div>
        <div class="field"><label for="np2">再輸入一次</label><input id="np2" type="password" autocomplete="new-password" minlength="8"></div>
        <div class="error" id="pw-err"></div>
        <button class="btn-primary btn-block" type="submit">儲存</button>
      </form>
      <div class="muted small" style="text-align:center">登入電郵：${esc(cloud.currentUser()?.email || '')}</div>` : ''}
      <button class="btn-block" id="signout">${cloudMode ? '登出' : '離開本機試用模式'}</button>
    </div>`;

  const preview = () => { $('#av-preview', app).innerHTML = avatarHTML(draft.avatarDataURL || draft.avatar, 'big'); };
  $$('[data-av]', app).forEach((b) => (b.onclick = () => {
    draft.avatar = b.dataset.av; draft.avatarDataURL = null;
    $$('[data-av]', app).forEach((x) => x.classList.toggle('on', x === b));
    preview();
  }));
  $('#upload', app).onclick = async () => {
    const url = await pickPhoto({ maxDim: AVATAR_MAX_DIM, square: true, target: 80 * 1024 });
    if (url) { draft.avatarDataURL = url; $$('[data-av]', app).forEach((x) => x.classList.remove('on')); preview(); }
  };
  $('#pf', app).onsubmit = async (e) => {
    e.preventDefault();
    const err = $('#pf-err', app);
    err.textContent = '';
    draft.display_name = $('#dn', app).value.trim();
    try {
      if (cloudMode) {
        draft.username = $('#un', app).value.trim();
        if (!USERNAME_RE.test(draft.username)) throw new Error('用戶名要 3 至 20 個字，只可以用英文、數字、底線或中文');
        if (draft.username.toLowerCase() !== (p.username || '').toLowerCase() && !(await cloud.usernameAvailable(draft.username))) throw new Error('呢個用戶名已經有人用咗');
        const saved = await cloud.saveProfile(draft);
        await onSaved({ ...saved, avatarDataURL: draft.avatarDataURL });
      } else {
        await onSaved({ username: draft.username, display_name: draft.display_name, avatar: draft.avatarDataURL || draft.avatar });
      }
      toast('已儲存');
      go('#/home');
    } catch (ex) { err.textContent = friendly(ex); }
  };
  const pw = $('#pw', app);
  if (pw) pw.onsubmit = async (e) => {
    e.preventDefault();
    const a = $('#np', app).value, b = $('#np2', app).value, err = $('#pw-err', app);
    err.textContent = '';
    if (a.length < 8) { err.textContent = '密碼最少 8 個字'; return; }
    if (a !== b) { err.textContent = '兩次輸入唔一樣'; return; }
    try { await cloud.setPassword(a); toast('密碼已更新'); $('#np', app).value = $('#np2', app).value = ''; }
    catch (ex) { err.textContent = friendly(ex); }
  };
  $('#signout', app).onclick = onSignOut;
}

export function renderSettings(app) {
  const cur = document.documentElement.dataset.theme;
  const pending = store.dirtyRows().length;
  app.innerHTML = `${topbar('設定', { left: backBtn('#/home') })}
    <div class="page stack" style="padding-top:16px">
      <section><h2 style="margin-bottom:10px">主題</h2>
        <div class="theme-grid">${THEMES.map((t) => `<button class="theme-opt ${cur === t.id ? 'on' : ''}" data-theme-id="${t.id}"><b>${esc(t.name)}</b><div class="small muted">${esc(t.desc)}</div><div class="swatches">${t.colors.map((c) => `<i style="background:${c}"></i>`).join('')}</div></button>`).join('')}</div>
        <div class="hint">之後會加更多主題：顏色、字體、按鈕形狀同效果。</div>
      </section>
      <section class="card">
        <h2>同步</h2>
        <p class="small">${session.mode === 'cloud'
          ? `資料存喺雲端，刪咗 app 或者清咗 Safari 資料，再登入就會攞返。${pending ? `<br><b>仲有 ${pending} 項未同步。</b>未同步前唔好刪 app。` : '<br>全部已同步。'}`
          : '本機試用模式：資料只喺呢部機，刪咗 app 就冇。接駁雲端之後請登入帳戶。'}</p>
        ${session.mode === 'cloud' ? '<button class="btn-small" id="sync">即刻同步</button>' : ''}
      </section>
      <div class="muted small" style="text-align:center">買餸 v${APP_VERSION}</div>
    </div>`;
  $$('[data-theme-id]', app).forEach((b) => (b.onclick = async () => {
    await applyTheme(b.dataset.themeId, true);
    $$('[data-theme-id]', app).forEach((x) => x.classList.toggle('on', x === b));
  }));
  const s = $('#sync', app);
  if (s) s.onclick = async () => { await cloud.syncNow(); toast(cloud.syncStatus === 'ok' ? '已同步' : '同步唔到，稍後會自動再試'); renderSettings(app); };
}
