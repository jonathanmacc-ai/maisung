// Drag from the ingredient picker onto the dish's drop zone.
// Mouse: drag right away. Touch (iPhone): long-press ~250 ms, then drag, so normal
// scrolling in the picker still works. A plain tap is handled by the caller (tap-to-add).
// Touch uses touch events (not pointer events) because iOS Safari cancels pointer
// streams when it thinks a scroll is starting.

export function enableDrag({ source, dropzone, onDrop }) {
  let st = null;

  const inside = (x, y) => {
    const r = dropzone().getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const begin = (x, y) => {
    st.dragging = true;
    st.ghost = st.item.cloneNode(true);
    st.ghost.classList.add('drag-ghost');
    document.body.appendChild(st.ghost);
    move(x, y);
    if (navigator.vibrate) navigator.vibrate(10);
  };
  const move = (x, y) => {
    st.ghost.style.left = x + 'px';
    st.ghost.style.top = y + 'px';
    dropzone().classList.toggle('over', inside(x, y));
  };
  const finish = (x, y, ok) => {
    if (!st) return;
    clearTimeout(st.timer);
    if (st.dragging) {
      st.ghost.remove();
      dropzone().classList.remove('over');
      if (ok && inside(x, y)) onDrop(st.id);
      const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 60);
    }
    st = null;
  };

  // ---- touch ----
  const onTouchStart = (e) => {
    const item = e.target.closest('[data-ing]');
    if (!item || e.touches.length > 1) return;
    const t = e.touches[0];
    st = { item, id: item.dataset.ing, x: t.clientX, y: t.clientY, lx: t.clientX, ly: t.clientY, dragging: false };
    st.timer = setTimeout(() => { if (st) begin(st.lx, st.ly); }, 250);
  };
  const onTouchMove = (e) => {
    if (!st || st.mouse) return;
    const t = e.touches[0];
    st.lx = t.clientX; st.ly = t.clientY;
    if (st.dragging) { e.preventDefault(); move(t.clientX, t.clientY); }
    else if (Math.hypot(t.clientX - st.x, t.clientY - st.y) > 10) { clearTimeout(st.timer); st = null; }
  };
  const onTouchEnd = (e) => {
    if (!st || st.mouse) return;
    const t = e.changedTouches[0];
    finish(t.clientX, t.clientY, e.type === 'touchend');
  };

  // ---- mouse ----
  const onMouseDown = (e) => {
    if (e.button !== 0) return;
    const item = e.target.closest('[data-ing]');
    if (!item) return;
    st = { item, id: item.dataset.ing, x: e.clientX, y: e.clientY, dragging: false, mouse: true };
  };
  const onMouseMove = (e) => {
    if (!st || !st.mouse) return;
    if (!st.dragging && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 6) begin(e.clientX, e.clientY);
    if (st.dragging) { e.preventDefault(); move(e.clientX, e.clientY); }
  };
  const onMouseUp = (e) => { if (st && st.mouse) finish(e.clientX, e.clientY, true); };

  source.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchmove', onTouchMove, { passive: false });
  document.addEventListener('touchend', onTouchEnd);
  document.addEventListener('touchcancel', onTouchEnd);
  source.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  source.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-ing]')) e.preventDefault(); });

  return () => {
    document.removeEventListener('touchmove', onTouchMove);
    document.removeEventListener('touchend', onTouchEnd);
    document.removeEventListener('touchcancel', onTouchEnd);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
  };
}
