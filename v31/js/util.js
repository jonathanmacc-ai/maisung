export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));

export const now = () => new Date().toISOString();

export function toast(msg, ms = 2200) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), ms);
}

export function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

// Pretty quantity: 1.5 → "1.5", 0.333 → "0.33", 2 → "2"
export function fmtQty(q) {
  if (q === '' || q == null || isNaN(q)) return '';
  const n = Math.round(Number(q) * 100) / 100;
  return String(n);
}

export function stars(n, max = 5) {
  n = Math.round(n || 0);
  let s = '';
  for (let i = 1; i <= max; i++) s += i <= n ? '★' : '<span class="off">★</span>';
  return `<span class="stars">${s}</span>`;
}

export function go(hash) {
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

export function back(fallback = '#/home') {
  // Use real history when we navigated inside the app, else go to a sensible parent.
  if (window.__navDepth > 0) history.back();
  else go(fallback);
}
