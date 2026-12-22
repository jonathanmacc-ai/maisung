// v18: slot-machine style scroll wheels, shared by 數量 (購買清單) and 人數 (菜式).
// Each column snaps to a row; rows tilt away from the middle like a drum.
import { esc } from './util.js';

export const ROW_H = 40;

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
  const pw = Math.min(300, window.innerWidth - 24);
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
export function wheelPicker({ anchor, title, labels, index = 0, okLabel = '確定', clearLabel, onOk, onClear, typeLabel, typeSuffix = '' }) {
  document.querySelector('.qty-pop-wrap')?.remove();
  const wrap = document.createElement('div');
  wrap.className = 'qty-pop-wrap';
  wrap.innerHTML = `<div class="qty-pop-bg"></div>
    <div class="qty-pop wheel-pop one" role="dialog" aria-label="${esc(title)}">
      <div class="qty-pop-title">${esc(title)}</div>
      <div class="wheels one"><div class="wheel-band" aria-hidden="true"></div>${wheelColHTML('x', labels)}</div>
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
  const close = () => wrap.remove();
  wrap.querySelector('.qty-pop-bg').onclick = close;
  let typed = null;
  pop.querySelector('[data-wok]').onclick = () => {
    if (typed) {
      const v = Math.round(Number(typed.value));
      if (!v || v < 1) { typed.classList.add('bad'); return; }
      close(); onOk && onOk(null, v); return;
    }
    const i = w.index(); close(); onOk && onOk(i, null);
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
