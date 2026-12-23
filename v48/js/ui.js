import { esc } from './util.js';
import { photoOf, dishPhoto } from './itemphotos.js';
import { CATEGORIES, AVATAR_BG } from './seed.js';

export const session = {
  mode: 'local',      // 'local' (本機試用) or 'cloud'
  user: null,
  profile: null,       // { username, display_name, avatar }
};

export function topbar(title, { left = backBtn(), right = '' } = {}) {
  return `<header class="topbar"><div class="side">${left}</div><h1>${esc(title)}</h1><div class="side right">${right}</div></header>`;
}
export const backBtn = (href = '#/home') => `<button class="icon-btn" data-back="${href}" aria-label="返回">‹</button>`;

/** Ingredient / household picture: user photo if any, else the built-in emoji on a tinted tile. */
export function itemImg(item, cls = '') {
  const kind = item.kind || (item.household ? 'household' : 'ingredient');
  const src = photoOf(item); // v33: user photo, else built-in picture, else emoji
  const inner = src ? `<img src="${esc(src)}" alt="" loading="lazy">` : esc(item.emoji || '🥣');
  return `<div class="tile-img ${kind} ${cls}">${inner}</div>`;
}

/** v18: a dish's category id; older 其他 dishes with typed text like 蛋 or 湯 map to the matching new category. */
export function catOf(d) {
  if (d.category === 'other' && d.category_other) {
    const hit = CATEGORIES.find((c) => c.label === d.category_other.trim());
    if (hit) return hit.id;
  }
  return d.category;
}

export function dishImg(d) {
  if (d.photo) return `<img src="${esc(d.photo)}" alt="" loading="lazy">`;
  return `<img src="${dishPhoto(d, catOf(d))}" alt="" draggable="false">`; // v47: sample dish or category picture
}

export function categoryLabel(d) {
  const id = catOf(d);
  if (id === 'other') return d.category_other || '其他';
  return CATEGORIES.find((c) => c.id === id)?.label || '';
}

export function avatarHTML(avatar, cls = '') {
  if (avatar && avatar.startsWith('data:')) return `<div class="avatar ${cls}"><img src="${esc(avatar)}" alt=""></div>`;
  let emoji = '🐱', bg = AVATAR_BG[0];
  if (avatar && avatar.startsWith('preset:')) [, emoji, bg] = avatar.split(':');
  return `<div class="avatar ${cls}" style="background:${esc(bg)}">${esc(emoji)}</div>`;
}

/* ---------- Bottom sheet ---------- */
let closeCurrent = null;
export function openSheet({ title, body, right = '', short = false, onClose }) {
  closeSheet();
  const root = document.getElementById('sheet-root');
  root.innerHTML = `<div class="sheet-backdrop"></div>
    <div class="sheet ${short ? 'short' : ''}" role="dialog" aria-label="${esc(title)}">
      <div class="sheet-head"><h2>${esc(title)}</h2>${right}<button class="icon-btn" data-close aria-label="關閉">✕</button></div>
      <div class="sheet-body">${body}</div>
    </div>`;
  const close = () => { root.innerHTML = ''; closeCurrent = null; onClose && onClose(); };
  root.querySelector('.sheet-backdrop').onclick = close;
  root.querySelector('[data-close]').onclick = close;
  closeCurrent = close;
  return root.querySelector('.sheet');
}
export function closeSheet() { if (closeCurrent) closeCurrent(); }

export function confirmSheet(message, okLabel = '確定', danger = true) {
  return new Promise((resolve) => {
    let answered = false;
    const el = openSheet({
      title: '確認', short: true,
      body: `<p>${esc(message)}</p><div class="row"><button class="grow" data-no>取消</button><button class="grow ${danger ? 'btn-primary' : 'btn-primary'}" data-yes>${esc(okLabel)}</button></div>`,
      onClose: () => { if (!answered) resolve(false); },
    });
    el.querySelector('[data-no]').onclick = () => { answered = true; closeSheet(); resolve(false); };
    el.querySelector('[data-yes]').onclick = () => { answered = true; closeSheet(); resolve(true); };
  });
}
