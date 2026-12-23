// v18: slot-machine style scroll wheels, shared by 數量 (購買清單) and 人數 (菜式).
// Each column snaps to a row; rows tilt away from the middle like a drum.
import { esc } from './util.js';

export const ROW_H = 40;

/**
 * v21: fine-tune. Stop the wheel on a value, long-press it, then slide left or right to go down or up by `step`.
 * opts: { value(): number, step: number, min: number, fmt(v): string, onChange(v) }
 * Returns { get(): number|null } — the tuned value, or null when the wheel was moved again.
 */
// v25: `areas` = extra elements where the long-press also works (owner: hold beside the number, not only on it).
export function attachFine(w, { value, step, min, fmt, onChange, areas = [], rows = null }) {
  const api = { step };
  let tuned = null, timer = null, st = null, fine = false, lastTop = w.scrollTop;
  const center = () => w.querySelectorAll('.wheel-item')[Math.round(w.scrollTop / ROW_H)];
  const show = (v) => { const el = center(); if (el) { if (!el.dataset.orig) el.dataset.orig = el.textContent; el.textContent = fmt(v); } };
  // v34: rows() = the wheel's own numbers. When sliding lands on one of them, the wheel turns to that row and counting carries on from there.
  const rowOf = (v) => { const r = rows ? rows() : null; return r ? r.indexOf(v) : -1; };
  const restore = () => w.querySelectorAll('.wheel-item').forEach((el) => { if (el.dataset.orig) { el.textContent = el.dataset.orig; delete el.dataset.orig; } });
  w.addEventListener('scroll', () => {
    if (fine) return;
    if (tuned != null && Math.abs(w.scrollTop - lastTop) > ROW_H / 2) { tuned = null; restore(); onChange && onChange(null); }
  }, { passive: true });
  const zones = [w, ...areas.filter((a) => a && !a.contains(w))];
  const host = areas.find((a) => a && a.contains(w));
  if (host) zones.splice(0, 1, host); // one listener on the container covers the wheel too
  const onStart = (e) => {
    if (e.target.closest('button, input, a')) return;
    const t = e.touches[0];
    const sc = e.target.closest('.wheel') || w; // whichever column the finger is on
    st = { x: t.clientX, y: t.clientY, top: w.scrollTop, sc, scTop: sc.scrollTop };
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!st || Math.abs(w.scrollTop - st.top) > 2 || Math.abs(st.sc.scrollTop - st.scTop) > 2) return; // still scrolling: not a long-press
      fine = true;
      st.base = tuned != null ? tuned : value();
      const el = center();
      if (el && !el.dataset.orig) el.dataset.orig = el.textContent;
      w.classList.add('fine');
      w.closest('.wheels')?.classList.add('fine-on');
      navigator.vibrate?.(12);
    }, 450);
  };
  const onMove = (e) => {
    if (!st) return;
    const t = e.touches[0];
    if (!fine) { if (Math.abs(t.clientX - st.x) > 8 || Math.abs(t.clientY - st.y) > 8) clearTimeout(timer); return; }
    e.preventDefault(); // no scrolling or text selection while tuning
    const steps = Math.round((t.clientX - st.x) / 22);
    const v = Math.max(min, Math.round((st.base + steps * api.step) * 1000) / 1000);
    if (v !== tuned) {
      tuned = v;
      const k = rowOf(v);
      if (k >= 0) { restore(); if (Math.round(w.scrollTop / ROW_H) !== k) w.scrollTop = k * ROW_H; }
      else show(v);
      onChange && onChange(v); navigator.vibrate?.(5);
    }
  };
  const end = () => {
    clearTimeout(timer);
    if (fine) { fine = false; w.classList.remove('fine'); w.closest('.wheels')?.classList.remove('fine-on'); lastTop = w.scrollTop; }
    st = null;
  };
  for (const z of zones) {
    z.addEventListener('touchstart', onStart, { passive: true });
    z.addEventListener('touchmove', onMove, { passive: false });
    z.addEventListener('touchend', end);
    z.addEventListener('touchcancel', end);
    z.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  api.get = () => tuned;
  return api;
}

/** Wire one `.wheel` column: snap, highlight the middle row, drum tilt, tap a row to pick it. */
export function attachWheel(w, startIdx = 0) {
  const items = [...w.querySelectorAll('.wheel-item')];
  const idx = () => Math.max(0, Math.min(items.length - 1, Math.round(w.scrollTop / ROW_H)));
  const paint = () => {
    const mid = w.scrollTop / ROW_H;
    const on = idx();
    items.forEach((el, k) => {
      const d = Math.max(-2.6, Math.min(2.6, k - mid));
      el.style.transform = `perspective(260px) rotateX(${-d * 22}deg) scale(${1 - Math.abs(d) * 0.06})`;
      el.classList.toggle('on', k === on);
    });
  };
  w.scrollTop = startIdx * ROW_H;
  paint();
  let t = null;
  w.addEventListener('scroll', () => { cancelAnimationFrame(t); t = requestAnimationFrame(paint); }, { passive: true });
  w.addEventListener('click', (e) => { const el = e.target.closest('.wheel-item'); if (el) w.scrollTo({ top: Number(el.dataset.i) * ROW_H, behavior: 'smooth' }); });
  w.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    w.scrollTop = (idx() + (e.key === 'ArrowDown' ? 1 : -1)) * ROW_H; paint();
  });
  return { index: idx };
}

export const wheelColHTML = (key, labels) =>
  `<div class="wheel" data-w="${key}" tabindex="0"><div class="wheel-pad"></div>${labels.map((l, i) => `<div class="wheel-item" data-i="${i}">${esc(l)}</div>`).join('')}<div class="wheel-pad"></div></div>`;

/** Place a pop-up next to its anchor: above when there is room, else below, else centred. */
export function placePop(pop, anchor) {
  const r = anchor.getBoundingClientRect();
  // v32: wheel pop-ups are wider so the wheels can be dragged 1–2 cm either side of the number
  const pw = Math.min(pop.classList.contains('wheel-pop') ? 360 : 300, window.innerWidth - 24);
  pop.style.width = pw + 'px';
  pop.style.left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.right - pw)) + 'px';
  const ph = pop.offsetHeight;
  let top;
  if (r.top - ph - 8 >= 12) top = r.top - ph - 8;
  else if (r.bottom + 8 + ph <= window.innerHeight - 12) top = r.bottom + 8;
  else top = Math.max(12, (window.innerHeight - ph) / 2);
  pop.style.top = top + 'px';
}

/**
 * One-column slot wheel pop-up. options: { anchor, title, labels, index, okLabel, clearLabel, onOk(i), onClear() }
 */
// v39: values (numbers matching labels) turns on the sideways ±1 slide; reaching one of the values turns the wheel there
export function wheelPicker({ anchor, title, labels, index = 0, okLabel = '確定', clearLabel, onOk, onClear, typeLabel, typeSuffix = '', values = null, min = 1, fmt = (v) => String(v) }) {
  document.querySelector('.qty-pop-wrap')?.remove();
  const wrap = document.createElement('div');
  wrap.className = 'qty-pop-wrap';
  wrap.innerHTML = `<div class="qty-pop-bg"></div>
    <div class="qty-pop wheel-pop one" role="dialog" aria-label="${esc(title)}">
      <div class="qty-pop-title">${esc(title)}</div>
      <div class="wheels one"><div class="wheel-band" aria-hidden="true"></div>${wheelColHTML('x', labels)}</div>
      ${values ? '<div class="wheel-hint small muted">長按左右拖就逐個加減</div>' : ''}
      <div class="wheel-actions">
        ${clearLabel ? `<button type="button" class="btn-small" data-wclear>${esc(clearLabel)}</button>` : ''}
        ${typeLabel ? `<button type="button" class="btn-small" data-wtype>${esc(typeLabel)}</button>` : ''}
        <button type="button" class="btn-primary" data-wok>${esc(okLabel)}</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  const pop = wrap.querySelector('.qty-pop');
  placePop(pop, anchor);
  const w = attachWheel(pop.querySelector('.wheel'), index);
  const fine = values ? attachFine(pop.querySelector('.wheel'), {
    value: () => values[w.index()], step: 1, min, fmt, rows: () => values,
    areas: [pop.querySelector('.wheels'), pop.querySelector('.wheel-hint')],
  }) : null;
  const close = () => wrap.remove();
  wrap.querySelector('.qty-pop-bg').onclick = close;
  let typed = null;
  pop.querySelector('[data-wok]').onclick = () => {
    if (typed) {
      const v = Math.round(Number(typed.value));
      if (!v || v < 1) { typed.classList.add('bad'); return; }
      close(); onOk && onOk(null, v); return;
    }
    const i = w.index(); const t = fine ? fine.get() : null; close(); onOk && onOk(i, t != null ? t : values ? values[i] : null);
  };
  const tb = pop.querySelector('[data-wtype]');
  if (tb) tb.onclick = () => {
    pop.querySelector('.wheels').outerHTML = `<div class="row typed-row"><input type="number" inputmode="numeric" min="1" max="999" class="typed-num" aria-label="${esc(title)}"><span class="unit-fixed">${esc(typeSuffix)}</span></div>`;
    tb.remove();
    typed = pop.querySelector('.typed-num');
    typed.focus();
    typed.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); pop.querySelector('[data-wok]').click(); } });
  };
  const c = pop.querySelector('[data-wclear]');
  if (c) c.onclick = () => { close(); onClear && onClear(); };
  return close;
}
