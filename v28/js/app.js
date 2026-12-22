import { $, go, toast, debounce } from './util.js';
import * as store from './store.js';
import * as cloud from './cloud.js';
import { session, closeSheet } from './ui.js';
import { applyTheme, savedTheme } from './theme.js';
import { renderAuth, renderResetPassword } from './views/auth.js';
import { renderHome, syncPill } from './views/home.js';
import { renderMenu, renderDish, renderDishEditor } from './views/menu.js';
import { renderLibrary } from './views/library.js';
import { renderList } from './views/list.js';
import { renderProfile, renderSettings } from './views/profile.js';

const app = document.getElementById('app');
let current = null; // { name, view }

applyTheme(savedTheme());

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then((reg) => {
    // v11: look for a new version each time the app comes back to the front
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch((e) => console.warn('sw', e)));
  // v11: when a new version takes over, reload once so the phone shows it straight away
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    location.reload();
  });
}

/* ---------- Routing ---------- */
const routes = [
  [/^#\/home$/, 'home', (a) => renderHome(a)],
  [/^#\/menu$/, 'menu', (a) => renderMenu(a)],
  [/^#\/dish\/new$/, 'editor', (a) => renderDishEditor(a, null)],
  [/^#\/dish\/([^/]+)\/edit$/, 'editor', (a, id) => renderDishEditor(a, id)],
  [/^#\/dish\/([^/]+)$/, 'dish', (a, id) => renderDish(a, id)],
  [/^#\/library$/, 'library', (a) => renderLibrary(a)],
  [/^#\/list$/, 'list', (a) => renderList(a)],
  [/^#\/profile$/, 'profile', (a) => renderProfile(a, { onSaved: saveProfileLocal, onSignOut: signOut })],
  [/^#\/settings$/, 'settings', (a) => renderSettings(a)],
  [/^#\/reset-password$/, 'reset', (a) => renderResetPassword(a)],
];

function route() {
  if (!session.mode || session.mode === 'auth') return;
  const hash = location.hash || '#/home';
  for (const [re, name, fn] of routes) {
    const m = hash.match(re);
    if (m) {
      if (current?.view?.cleanup) current.view.cleanup();
      closeSheet(); // a sheet or pop-up never stays open on the next page
      document.getElementById('sheet-root').innerHTML = '';
      const id = m[1] ? decodeURIComponent(m[1]) : undefined;
      current = { name, view: fn(app, id) || null, id };
      window.scrollTo(0, 0);
      return;
    }
  }
  go('#/home');
}
window.addEventListener('hashchange', route);

// back buttons go to an explicit parent page
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-back]');
  if (b) { e.preventDefault(); go(b.dataset.back); }
});

// Re-render the visible page when data changes (local edits or realtime from another device).
const refresh = debounce((remote) => {
  if (!current) return;
  const { name, view, id } = current;
  if (name === 'editor' || name === 'profile' || name === 'reset') return; // never clobber a form being edited
  if (name === 'dish' && !remote) return;
  if (view?.refresh) {
    const keep = document.activeElement?.id;
    view.refresh();
    if (keep) document.getElementById(keep)?.focus();
  } else routes.find((r) => r[1] === name)?.[2](app, id);
}, 60);
store.onChange((_s, remote) => refresh(remote));
cloud.onSyncStatus(() => {
  const pill = document.getElementById('sync-pill');
  if (pill) pill.outerHTML = syncPill();
});

/* ---------- Sessions ---------- */
async function enterLocal() {
  localStorage.setItem('maisung-local', '1');
  await store.openStore('local');
  session.mode = 'local';
  session.profile = store.getMetaSync('profile') || { display_name: '試用者', avatar: 'preset:🐱:#efe6d6' };
  await store.seedSamplesOnce();
  route();
}

async function enterCloud(user) {
  if (session.mode === 'cloud' && session.user?.id === user.id) return;
  session.user = user;
  await store.openStore(user.id); // each account has its own local database
  session.mode = 'cloud';
  session.profile = store.getMetaSync('profile') || { display_name: user.email?.split('@')[0] || '', avatar: 'preset:🐱:#efe6d6' };
  if (location.hash === '' || location.hash === '#/' || location.hash === '#/login') location.hash = '#/home';
  route();
  cloud.startBackgroundSync();
  const unsub = cloud.onSyncStatus(async (s) => { if (s === 'ok') { unsub(); await store.seedSamplesOnce(); } });
  refreshProfile();
}

async function refreshProfile() {
  try {
    const p = await cloud.loadProfile();
    if (!p) return;
    await saveProfileLocal(p);
    if (!p.username && current?.name !== 'profile') { toast('請先設定用戶名'); go('#/profile'); }
  } catch (e) { console.warn('profile', e); }
}

async function saveProfileLocal(p) {
  const prev = store.getMetaSync('profile') || {};
  let avatar = p.avatar;
  if (p.avatarDataURL) avatar = p.avatarDataURL;
  else if (avatar && avatar.startsWith('path:')) {
    if (prev.avatarPath === avatar && prev.avatar?.startsWith('data:')) avatar = prev.avatar;
    else { try { avatar = await cloud.downloadPhoto(avatar.slice(5)); } catch { avatar = prev.avatar; } }
  }
  const prof = { username: p.username, display_name: p.display_name, avatar, avatarPath: p.avatar?.startsWith('path:') ? p.avatar : null };
  await store.setMeta('profile', prof);
  session.profile = prof;
  if (current?.name === 'home') { current.view?.cleanup?.(); current.view = renderHome(app); }
}

function showAuth() {
  session.mode = 'auth';
  current = null;
  renderAuth(app, { onLocal: enterLocal });
}

async function signOut() {
  if (session.mode === 'cloud') {
    const pending = store.dirtyRows().length;
    if (pending && !confirm(`仲有 ${pending} 項未同步，登出會留喺呢部機，下次登入先同步。確定登出？`)) return;
    await cloud.signOut();
  } else {
    localStorage.removeItem('maisung-local');
  }
  session.user = null;
  session.profile = null;
  location.hash = '';
  showAuth();
}

/* ---------- Boot ---------- */
async function boot() {
  let user = null;
  if (cloud.configured) {
    try { user = await cloud.init(); }
    catch (e) {
      console.error(e);
      app.innerHTML = `<div class="auth"><div class="notice">第一次開需要上網。請連接網絡再試。</div><button class="btn-block" onclick="location.reload()">再試</button></div>`;
      return;
    }
    cloud.onAuth((event, u) => {
      if (event === 'PASSWORD_RECOVERY') { if (u) enterCloud(u).then(() => go('#/reset-password')); return; }
      if (event === 'SIGNED_IN' && u) enterCloud(u);
      if (event === 'SIGNED_OUT' && session.mode === 'cloud') { session.mode = null; showAuth(); }
    });
  }
  if (user) await enterCloud(user);
  else if (!cloud.configured && localStorage.getItem('maisung-local') === '1') await enterLocal();
  else showAuth();
}

boot();
