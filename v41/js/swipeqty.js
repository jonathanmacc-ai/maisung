// v41 (owner): on 菜單 and 材料庫, press an item and slide right = more on the shopping list, left = fewer.
// A quick tap still adds one, and pressing still for a while opens the edit screen.
// Up/down still scrolls the page; once a sideways slide starts, editing cannot open.
const STEP_PX = 28;

/**
 * attachSwipeQty(container, {
 *   selector,            items inside container
 *   idOf(el),            item id
 *   current(id),         how many are on the list now (number)
 *   preview(el, n),      show n on the item while sliding
 *   apply(id, n),        save the new number (async)
 *   onHold(id),          open the edit screen
 *   holdMs = 600,
 * })  returns { swallowClick(): boolean } — call at the top of the container's click handler.
 */
export function attachSwipeQty(container, { selector, idOf, current, preview, apply, onHold, holdMs = 600 }) {
  let st = null, hold = null, swallow = false;
  const reset = () => { clearTimeout(hold); hold = null; if (st?.el) st.el.classList.remove('sliding'); st = null; };
  container.addEventListener('touchstart', (e) => {
    const el = e.target.closest(selector); if (!el || e.touches.length > 1) return;
    reset();
    swallow = false;
    const t = e.touches[0];
    st = { el, id: idOf(el), x: t.clientX, y: t.clientY, mode: null, base: 0, n: null };
    hold = setTimeout(() => {
      if (!st || st.mode) return;
      const id = st.id; st.mode = 'hold'; swallow = true;
      navigator.vibrate?.(12);
      onHold(id);
    }, holdMs);
  }, { passive: true });
  container.addEventListener('touchmove', (e) => {
    if (!st || st.mode === 'scroll' || st.mode === 'hold') return;
    const t = e.touches[0];
    const dx = t.clientX - st.x, dy = t.clientY - st.y;
    if (!st.mode) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { clearTimeout(hold); st.mode = 'scroll'; return; }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        clearTimeout(hold); st.mode = 'slide'; swallow = true;
        st.base = Number(current(st.id)) || 0; st.x = t.clientX; st.n = st.base;
        st.el.classList.add('sliding');
      } else return;
    }
    if (e.cancelable) e.preventDefault();
    const n = Math.max(0, st.base + Math.round((t.clientX - st.x) / STEP_PX));
    if (n !== st.n) { st.n = n; preview(st.el, n); navigator.vibrate?.(5); }
  }, { passive: false });
  const end = async (e) => {
    if (!st) return;
    const s = st; reset();
    if (s.mode === 'hold' || s.mode === 'slide') { if (e?.cancelable) e.preventDefault(); }
    if (s.mode === 'slide' && s.n !== s.base) await apply(s.id, s.n);
  };
  container.addEventListener('touchend', end, { passive: false });
  container.addEventListener('touchcancel', () => reset());
  container.addEventListener('contextmenu', (e) => { if (e.target.closest(selector)) e.preventDefault(); });
  return { swallowClick: () => { const s = swallow; swallow = false; return s; } };
}
