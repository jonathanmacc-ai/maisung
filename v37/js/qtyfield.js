// v10: shared 數量 + 單位 fields.
// 數量 is a small calculator: type 1.5, or a sum like 2+1.5 or 500÷4, then press = (or Enter / leave the box)
// and the box shows the result. 單位 is a native select (iPhone shows a scroll wheel).
import { esc, fmtQty } from './util.js';

// Common English units, A to Z (owner's request), then the Chinese units the app already uses.
export const UNITS_EN = ['bag', 'block', 'bottle', 'box', 'bunch', 'can', 'clove', 'cm', 'cup', 'g', 'kg', 'L', 'lb', 'ml', 'oz', 'pack', 'pc', 'roll', 'sheet', 'slice', 'tbsp', 'tsp']
  .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
export const UNITS_ZH = ['個', '隻', '條', '片', '塊', '粒', '棵', '斤', '両', '包', '盒', '樽', '罐', '卷', '杯', '碗', '茶匙', '湯匙'];

export function unitSelectHTML(value = '', attrs = '') {
  const v = (value || '').trim();
  const known = UNITS_EN.includes(v) || UNITS_ZH.includes(v);
  const opt = (u) => `<option value="${esc(u)}" ${u === v ? 'selected' : ''}>${esc(u)}</option>`;
  return `<select class="unit-pick ${v ? '' : 'empty'}" data-f="unit" aria-label="單位" ${attrs}>
    <option value="" ${v ? '' : 'selected'}>單位</option>
    ${v && !known ? `<option value="${esc(v)}" selected>${esc(v)}</option>` : ''}
    <optgroup label="English">${UNITS_EN.map(opt).join('')}</optgroup>
    <optgroup label="中文">${UNITS_ZH.map(opt).join('')}</optgroup>
  </select>`;
}

export function qtyInputHTML(value = '', attrs = '') {
  const v = value === '' || value == null ? '' : fmtQty(Number(value));
  return `<input class="qty-calc" type="text" inputmode="decimal" autocomplete="off" data-f="qty" aria-label="數量（可以加減乘除）" placeholder="數字" value="${esc(v)}" ${attrs}>`;
}

/** Safely work out a sum such as "2+1.5", "500÷4", "3×(1+0.5)". Returns a number, '' for empty, or null if it can't. */
export function evalQty(str) {
  const s = String(str ?? '').replace(/\s+/g, '').replace(/[×xX＊]/g, '*').replace(/[÷／]/g, '/').replace(/[−–—]/g, '-').replace(/＋/g, '+').replace(/，/g, '.').replace(/[=＝]+$/, '');
  if (!s) return '';
  if (!/^[0-9.+\-*/()]+$/.test(s)) return null;
  let i = 0;
  const peek = () => s[i];
  const num = () => {
    const m = /^\d*\.?\d+|^\d+\.?/.exec(s.slice(i));
    if (!m) throw 0;
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const factor = () => {
    if (peek() === '-') { i++; return -factor(); }
    if (peek() === '+') { i++; return factor(); }
    if (peek() === '(') { i++; const v = expr(); if (peek() === ')') i++; return v; }
    return num();
  };
  const term = () => {
    let v = factor();
    while (peek() === '*' || peek() === '/') {
      const op = s[i++];
      const r = factor();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  };
  const expr = () => {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const op = s[i++];
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  };
  try {
    const v = expr();
    if (i !== s.length || !Number.isFinite(v)) return null;
    return Math.round(v * 1000) / 1000;
  } catch { return null; }
}

/** Put the result in the box. Returns true when it worked. */
function settle(inp) {
  const r = evalQty(inp.value);
  if (r === null) { inp.classList.add('bad'); return false; }
  inp.classList.remove('bad');
  const out = r === '' ? '' : fmtQty(Math.max(0, r));
  if (inp.value !== out) inp.value = out;
  return true;
}

let installed = false;
/** Call once. Adds the calculator bar under any focused .qty-calc and greys an empty 單位. */
export function installQtyFields() {
  if (installed) return;
  installed = true;
  let bar = null;
  let target = null;
  const removeBar = () => { bar?.remove(); bar = null; target = null; };
  const preview = () => {
    if (!bar || !target) return;
    const r = evalQty(target.value);
    bar.querySelector('.calc-out').textContent = /[+\-*/×÷−()]/.test(target.value.replace(/^-/, '')) && r !== null && r !== '' ? `= ${fmtQty(r)}` : '';
  };

  document.addEventListener('focusin', (e) => {
    const inp = e.target.closest?.('input.qty-calc');
    if (!inp) return;
    if (target === inp) return;
    removeBar();
    target = inp;
    bar = document.createElement('div');
    bar.className = 'calc-bar';
    bar.innerHTML = `${['+', '−', '×', '÷'].map((k) => `<button type="button" data-k="${k}">${k}</button>`).join('')}<span class="calc-out"></span><button type="button" class="eq" data-k="=">=</button>`;
    const host = inp.closest('li, .edit-line') || inp.parentElement;
    host.after(bar);
    // keep the keyboard open: don't let the bar take focus
    bar.addEventListener('pointerdown', (ev) => ev.preventDefault());
    bar.addEventListener('mousedown', (ev) => ev.preventDefault());
    bar.addEventListener('click', (ev) => {
      const k = ev.target.closest('[data-k]')?.dataset.k;
      if (!k || !target) return;
      if (k === '=') {
        if (settle(target)) { const t = target; t.dispatchEvent(new Event('input', { bubbles: true })); t.blur(); }
        return;
      }
      const a = target.selectionStart ?? target.value.length;
      const b = target.selectionEnd ?? a;
      target.value = target.value.slice(0, a) + k + target.value.slice(b);
      target.setSelectionRange(a + 1, a + 1);
      target.classList.remove('bad');
      preview();
    });
  });
  document.addEventListener('input', (e) => { if (e.target === target) { target.classList.remove('bad'); preview(); } });
  document.addEventListener('focusout', (e) => {
    if (e.target !== target) return;
    settle(e.target); // before 'change' reaches the page's own handlers
    setTimeout(() => { if (document.activeElement !== target) removeBar(); }, 0);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const inp = e.target.closest?.('input.qty-calc');
    if (!inp) return;
    e.preventDefault();
    if (settle(inp)) inp.blur();
  });
  // A sum left in the box is worked out before any 'change' handler reads it.
  document.addEventListener('change', (e) => { if (e.target.matches?.('input.qty-calc')) settle(e.target); }, true);
  document.addEventListener('change', (e) => {
    if (e.target.matches?.('select.unit-pick')) e.target.classList.toggle('empty', !e.target.value);
  }, true);
}

/** Read a qty box: number, '' for empty, or null if it isn't a valid sum. */
export function readQty(inp) {
  const r = evalQty(inp.value);
  return r === null ? null : r === '' ? '' : Math.max(0, r);
}
