import { esc, $, toast, go } from '../util.js';
import * as cloud from '../cloud.js';
import { topbar } from '../ui.js';

const USERNAME_RE = /^[A-Za-z0-9_\.\u4e00-\u9fff]{3,20}$/;

export function renderAuth(app, { onLocal }) {
  let tab = 'login';
  const draw = () => {
    app.innerHTML = `
    <div class="auth">
      <div class="brand"><img class="logo" src="icons/icon-192.png" alt=""><h1>買餸</h1><div class="muted small">今晚食乜餸？</div></div>
      ${cloud.configured ? '' : `<div class="notice">未接駁雲端（Supabase 未設定）。而家可以用 <b>本機試用模式</b>，資料只會留喺呢部機。</div>`}
      <div class="tabs" role="tablist">
        <button class="${tab === 'login' ? 'on' : ''}" data-tab="login">登入</button>
        <button class="${tab === 'signup' ? 'on' : ''}" data-tab="signup">建立帳戶</button>
      </div>
      <form id="auth-form" autocomplete="on" novalidate>
        ${tab === 'signup' ? `
          <div class="field"><label for="username">用戶名（唯一）</label>
            <input id="username" name="username" autocomplete="username" required minlength="3" maxlength="20" placeholder="例如 molly_yau">
            <div class="hint">3 至 20 個字，可用英文、數字、底線或中文</div></div>
          <div class="field"><label for="display">可以點稱呼？</label><input id="display" name="display" autocomplete="nickname" placeholder="例如 Molly Yau"></div>` : ''}
        <div class="field"><label for="email">電郵</label><input id="email" name="email" type="email" inputmode="email" autocomplete="${tab === 'login' ? 'username' : 'email'}" required></div>
        <div class="field"><label for="password">密碼</label>
          <input id="password" name="password" type="password" autocomplete="${tab === 'login' ? 'current-password' : 'new-password'}" required minlength="8">
          ${tab === 'signup' ? '<div class="hint">最少 8 個字。iPhone 會幫你記住密碼，之後可以用 Face ID 自動填。</div>' : ''}
        </div>
        <div class="error" id="auth-err"></div>
        <button class="btn-primary btn-block" type="submit" ${cloud.configured ? '' : 'disabled'}>${tab === 'login' ? '登入' : '建立帳戶'}</button>
      </form>
      ${tab === 'login' ? `<div style="text-align:center;margin-top:10px"><button class="link-btn" id="forgot" ${cloud.configured ? '' : 'disabled'}>忘記密碼？</button></div>` : ''}
      <div class="divider">或者</div>
      <button class="btn-block" id="google" ${cloud.configured ? '' : 'disabled'}><span style="font-weight:700;color:#4285f4">G</span>&nbsp; 用 Google 登入</button>
      ${cloud.configured ? '' : `<div class="divider"></div><button class="btn-block" id="local">本機試用模式</button>`}
    </div>`;

    app.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; draw(); }));
    const err = $('#auth-err', app);
    const form = $('#auth-form', app);
    form.onsubmit = async (e) => {
      e.preventDefault();
      err.textContent = '';
      const email = form.email.value.trim();
      const password = form.password.value;
      if (!email || !password) { err.textContent = '請填電郵同密碼'; return; }
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        if (tab === 'login') {
          await cloud.signIn(email, password);
        } else {
          const username = form.username.value.trim();
          if (!USERNAME_RE.test(username)) throw new Error('用戶名要 3 至 20 個字，只可以用英文、數字、底線或中文');
          if (password.length < 8) throw new Error('密碼最少 8 個字');
          await cloud.signUp({ email, password, username, displayName: form.display.value.trim() });
          app.innerHTML = `<div class="auth"><div class="brand"><h1>📮 請確認電郵</h1></div>
            <div class="card"><p>我哋寄咗封確認信去 <b>${esc(email)}</b>。撳信入面條連結，就可以返嚟登入。</p>
            <p class="muted small">搵唔到嘅話，睇下垃圾郵件。</p>
            <button class="btn-primary btn-block" id="to-login">返去登入</button></div></div>`;
          $('#to-login', app).onclick = () => { tab = 'login'; draw(); };
          return;
        }
      } catch (ex) {
        err.textContent = friendly(ex);
      } finally {
        btn.disabled = false;
      }
    };
    const forgot = $('#forgot', app);
    if (forgot) forgot.onclick = async () => {
      const email = form.email.value.trim();
      if (!email) { err.textContent = '請先喺上面填你嘅電郵'; form.email.focus(); return; }
      try { await cloud.sendReset(email); toast('已寄出重設密碼電郵'); err.textContent = ''; }
      catch (ex) { err.textContent = friendly(ex); }
    };
    $('#google', app).onclick = async () => {
      try { await cloud.signInGoogle(); } catch (ex) { err.textContent = friendly(ex); }
    };
    const local = $('#local', app);
    if (local) local.onclick = onLocal;
  };
  draw();
}

export function renderResetPassword(app) {
  app.innerHTML = `${topbar('設定新密碼', { left: '' })}
    <div class="page" style="padding-top:20px">
      <form id="pw" class="card">
        <input type="text" name="username" autocomplete="username" value="${esc(cloud.currentUser()?.email || '')}" class="hidden">
        <div class="field"><label for="np">新密碼</label><input id="np" type="password" autocomplete="new-password" minlength="8" required></div>
        <div class="field"><label for="np2">再輸入一次</label><input id="np2" type="password" autocomplete="new-password" minlength="8" required></div>
        <div class="error" id="pw-err"></div>
        <button class="btn-primary btn-block" type="submit">儲存</button>
      </form>
    </div>`;
  $('#pw', app).onsubmit = async (e) => {
    e.preventDefault();
    const a = $('#np', app).value, b = $('#np2', app).value, err = $('#pw-err', app);
    if (a.length < 8) { err.textContent = '密碼最少 8 個字'; return; }
    if (a !== b) { err.textContent = '兩次輸入唔一樣'; return; }
    try { await cloud.setPassword(a); toast('密碼已更新'); go('#/home'); }
    catch (ex) { err.textContent = friendly(ex); }
  };
}

export function friendly(ex) {
  const m = (ex && ex.message) || String(ex);
  if (/Invalid login credentials/i.test(m)) return '電郵或者密碼唔啱';
  if (/Email not confirmed/i.test(m)) return '請先撳確認電郵入面條連結';
  if (/User already registered/i.test(m)) return '呢個電郵已經註冊咗，請直接登入';
  if (/Password should be at least/i.test(m)) return '密碼太短';
  if (/rate limit|too many/i.test(m)) return '試得太多次，請等一陣再試';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return '連唔到網絡，請檢查一下';
  return m;
}
