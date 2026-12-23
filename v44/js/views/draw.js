// 抽一抽: a pull-up "curtain" drawer at the bottom of the home page with a
// lottery ball machine (攪珠機). Balls tumble in a glass dome for about 2.2 s,
// then the picked dish's ball drops out of the chute (~0.8 s), so the result
// shows in about 3 seconds. ✕ (top-left) discards; 加入購買清單 (right) adds.
import { esc, $, toast, stars } from '../util.js';
import * as store from '../store.js';
import { dishImg, categoryLabel, confirmSheet } from '../ui.js';
import { dishInList } from '../cart.js';

// v44 (owner): shake first, then stir so the balls settle back down, then one ball drops out. Nothing rises.
const SHAKE_MS = 1300; // air jets: balls jump
const MIX_MS = 2200;   // 1.3–2.2 s: no jets, the balls swirl and fall back to the bottom
const DROP_MS = 800;
const PEEK = 76; // px of the drawer visible when closed
const BALL_COLORS = ['#e8a3a0', '#f2c48d', '#f5e08a', '#a9d3a4', '#9cc7e0', '#b8a8dc', '#f0b5cf', '#8fd0c6'];

let lastPick = null;
function pick() {
  const list = store.dishes();
  if (!list.length) return null;
  const pool = list.length > 1 ? list.filter((d) => d.id !== lastPick) : list;
  const total = pool.reduce((s, d) => s + 1 + (d.rating || 0), 0);
  let r = Math.random() * total;
  for (const d of pool) { r -= 1 + (d.rating || 0); if (r <= 0) return d; }
  return pool[pool.length - 1];
}

export function drawerHTML() {
  return `<section class="drawer" id="drawer" aria-label="抽一抽">
    <div class="drawer-handle" id="drawer-handle" role="button" tabindex="0" aria-expanded="false" aria-controls="drawer-body">
      <span class="grip" aria-hidden="true"></span>
      <span class="drawer-title">🎲 今晚食咩好？<b>向上拉抽一抽</b></span>
    </div>
    <div class="drawer-body" id="drawer-body">
      <div class="machine-wrap"><canvas id="machine" aria-label="攪珠機"></canvas></div>
      <div class="draw-stage" id="draw-stage">
        <button class="btn-primary draw-go" id="draw-go">攪珠！</button>
        <div class="hint" style="text-align:center">評分高嘅餸機會大啲 · 向下拉收埋</div>
        <label class="tilt-toggle"><input type="checkbox" id="tilt-on" ${localStorage.getItem('maisung-tilt') === '1' ? 'checked' : ''}> 📱 波跟電話傾斜碌</label>
      </div>
    </div>
  </section>`;
}

/** Wires the drawer inside `root`. Returns a cleanup function. */
export function mountDrawer(root) {
  const drawer = $('#drawer', root);
  const handle = $('#drawer-handle', root);
  const canvas = $('#machine', root);
  const stage = $('#draw-stage', root);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let open = false, drag = null, raf = 0, alive = true, busy = false;

  /* ---------- curtain ---------- */
  const closedY = () => drawer.offsetHeight - PEEK;
  const setY = (y, animate) => {
    drawer.style.transition = animate ? 'transform .32s cubic-bezier(.2,.8,.2,1)' : 'none';
    drawer.style.transform = `translateY(${Math.max(0, Math.min(closedY(), y))}px)`;
  };
  const setOpen = (v) => {
    open = v;
    setY(v ? 0 : closedY(), true);
    handle.setAttribute('aria-expanded', String(v));
    drawer.classList.toggle('open', v);
    $('.drawer-title', root).innerHTML = v ? '🎲 今晚食咩好？<b>向下拉收埋</b>' : '🎲 今晚食咩好？<b>向上拉抽一抽</b>';
    if (v) startIdle();
  };
  setY(closedY(), false);
  const onResize = () => setY(open ? 0 : closedY(), false);
  window.addEventListener('resize', onResize);

  const start = (y) => { drag = { y0: y, t0: performance.now(), base: open ? 0 : closedY(), moved: false }; };
  const move = (y) => {
    if (!drag) return;
    const dy = y - drag.y0;
    if (Math.abs(dy) > 4) drag.moved = true;
    setY(drag.base + dy, false);
  };
  const end = (y) => {
    if (!drag) return;
    const dy = y - drag.y0, dt = performance.now() - drag.t0, v = dy / Math.max(dt, 1);
    if (!drag.moved) setOpen(!open); // tap toggles
    else if (v < -0.4 || (!open && dy < -closedY() * 0.25)) setOpen(true);
    else if (v > 0.4 || (open && dy > closedY() * 0.25)) setOpen(false);
    else setOpen(open);
    drag = null;
  };
  handle.addEventListener('touchstart', (e) => start(e.touches[0].clientY), { passive: true });
  handle.addEventListener('touchmove', (e) => { e.preventDefault(); move(e.touches[0].clientY); }, { passive: false });
  handle.addEventListener('touchend', (e) => { enableTilt(); end(e.changedTouches[0].clientY); e.preventDefault(); });
  handle.addEventListener('mousedown', (e) => {
    start(e.clientY);
    const mm = (ev) => move(ev.clientY);
    const mu = (ev) => { end(ev.clientY); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); };
    window.addEventListener('mousemove', mm);
    window.addEventListener('mouseup', mu);
  });
  handle.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!open); } });

  /* ---------- ball machine ---------- */
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, cx = 0, cy = 0, R = 0, br = 0, balls = [], mode = 'idle', t0 = 0, winner = null, chosen = null;

  const size = () => {
    const dpr = window.devicePixelRatio || 1;
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(W * 0.42, H * 0.36); cx = W / 2; cy = R + 12; br = Math.max(13, R * 0.13);
  };

  const makeBalls = () => {
    const dishes = store.dishes();
    const n = Math.min(14, Math.max(8, dishes.length));
    balls = Array.from({ length: n }, (_, i) => {
      const d = dishes.length ? dishes[i % dishes.length] : null;
      const a = Math.random() * Math.PI * 2, rr = Math.random() * (R - br * 1.5);
      return { x: cx + Math.cos(a) * rr, y: cy + R * 0.4 + Math.random() * R * 0.4, vx: 0, vy: 0, c: BALL_COLORS[i % BALL_COLORS.length], label: d ? [...d.name][0] : '?', dish: d };
    });
  };

  // v12: gravity follows how the phone is tilted (balls roll to the lower side).
  const G = 900;
  const grav = { x: 0, y: G, tx: 0, ty: G };
  const onTilt = (e) => {
    if (e.beta == null || e.gamma == null) return;
    const rad = Math.PI / 180, b = e.beta * rad, g = e.gamma * rad;
    let x = G * Math.cos(b) * Math.sin(g), y = G * Math.sin(b);
    const ang = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * rad;
    if (ang) { const c = Math.cos(ang), s = Math.sin(ang); [x, y] = [x * c + y * s, -x * s + y * c]; }
    grav.tx = x; grav.ty = y;
  };
  // v22: tilt is OFF unless the user turns on 「📱 波跟電話傾斜碌」. iPhone only lets a page ask for motion access
  // after a tap, and may ask again after the app restarts, so we ask at most once per app launch, only when the
  // switch is on, and if the answer is no we switch it off and never ask again by ourselves.
  let tiltOn = false, askedThisLaunch = false;
  const tiltWanted = () => localStorage.getItem('maisung-tilt') === '1';
  const setWanted = (v) => { localStorage.setItem('maisung-tilt', v ? '1' : '0'); const cb = $('#tilt-on', root); if (cb) cb.checked = v; };
  const stopTilt = () => { tiltOn = false; window.removeEventListener('deviceorientation', onTilt); grav.tx = 0; grav.ty = G; };
  const enableTilt = (fromSwitch = false) => {
    if (!tiltWanted() || tiltOn || typeof DeviceOrientationEvent === 'undefined') return;
    const attach = () => { tiltOn = true; window.addEventListener('deviceorientation', onTilt); };
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      if (askedThisLaunch && !fromSwitch) return;
      askedThisLaunch = true;
      DeviceOrientationEvent.requestPermission()
        .then((r) => { if (r === 'granted') attach(); else { setWanted(false); toast('冇開動作感應，波會照平時咁碌'); } })
        .catch(() => setWanted(false));
    } else attach();
  };
  root.addEventListener('change', (e) => {
    if (e.target.id !== 'tilt-on') return;
    setWanted(e.target.checked);
    if (e.target.checked) enableTilt(true); else stopTilt();
  });

  const physics = (dt, shaking, stirring) => {
    grav.x += (grav.tx - grav.x) * Math.min(1, dt * 12);
    grav.y += (grav.ty - grav.y) * Math.min(1, dt * 12);
    for (const b of balls) {
      if (b === winner && mode === 'drop') continue;
      b.vx += grav.x * dt; b.vy += grav.y * dt; // gravity, follows the phone's tilt
      if (shaking) { // air jets from below
        b.vx += (Math.random() - 0.5) * 5200 * dt;
        b.vy -= (150 + Math.random() * 1650) * dt;
      } else if (stirring) { // v44: a paddle stirs them round along the bottom; gravity pulls them down
        // sideways only, and only for balls in the lower half, so nothing climbs the glass
        if (b.y > cy) b.vx += (b.x < cx ? 1 : -1) * 260 * dt + (Math.random() - 0.5) * 900 * dt;
        b.vx *= 0.985; if (b.vy < 0) b.vy *= 0.9;
      }
      b.vx *= 0.995; b.vy *= 0.995;
      b.x += b.vx * dt; b.y += b.vy * dt;
      const dx = b.x - cx, dy = b.y - cy, dist = Math.hypot(dx, dy), lim = R - br - 3;
      if (dist > lim) { // bounce off the glass
        const nx = dx / dist, ny = dy / dist;
        b.x = cx + nx * lim; b.y = cy + ny * lim;
        const dot = b.vx * nx + b.vy * ny;
        b.vx -= 1.7 * dot * nx; b.vy -= 1.7 * dot * ny;
      }
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j];
      if ((a === winner || b === winner) && mode === 'drop') continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, min = br * 2;
      if (d < min) {
        const nx = dx / d, ny = dy / d, push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv < 0) { a.vx += rv * nx * 0.9; a.vy += rv * ny * 0.9; b.vx -= rv * nx * 0.9; b.vy -= rv * ny * 0.9; }
      }
    }
  };

  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const ballPaint = (b, x, y, r) => {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, b.c); g.addColorStop(1, shade(b.c));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a3530'; ctx.font = `700 ${Math.round(r * 0.7)}px ${css('--font') || 'sans-serif'}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.label, x, y + 1);
  };

  const paint = (now) => {
    ctx.clearRect(0, 0, W, H);
    const line = css('--line') || '#ddd', text = css('--text') || '#333', surf = css('--surface-2') || '#eee';
    // stand + chute
    const chuteTop = cy + R - 4, chuteBottom = H - 8;
    ctx.fillStyle = surf; ctx.strokeStyle = line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cx - br * 1.5, chuteTop, br * 3, chuteBottom - chuteTop, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx - R * 0.7, chuteBottom - 10, R * 1.4, 12, 6); ctx.fill(); ctx.stroke();
    // dome
    const glass = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.5, R * 0.1, cx, cy, R);
    glass.addColorStop(0, 'rgba(255,255,255,.55)'); glass.addColorStop(1, 'rgba(255,255,255,.08)');
    ctx.fillStyle = glass; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    for (const b of balls) if (!(b === winner && mode === 'drop')) ballPaint(b, b.x, b.y, br);
    ctx.strokeStyle = text; ctx.globalAlpha = 0.35; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.82, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
    ctx.globalAlpha = 1;
    // dropping winner: out of the dome, down the chute, grows a little
    if (mode === 'drop' && winner) {
      const p = Math.min(1, (now - t0 - MIX_MS) / DROP_MS), e = p * p;
      // v44: from where it sat, slides to the hole, then falls straight down the chute (never upwards)
      const sx = winner.startX ?? cx, sy = Math.max(winner.startY ?? (cy + R - br), cy);
      const holeY = Math.max(sy, cy + R - br);
      const x = p < 0.25 ? sx + (cx - sx) * (p / 0.25) : cx;
      const y = p < 0.25 ? sy + (holeY - sy) * (p / 0.25) : holeY + (chuteBottom - br * 1.6 - holeY) * ((p - 0.25) / 0.75) ** 2;
      ballPaint(winner, x, y, br * (1 + 0.3 * p));
    }
  };

  let last = 0;
  const loop = (now) => {
    if (!alive) return;
    const dt = Math.min(0.033, (now - (last || now)) / 1000); last = now;
    if (mode === 'mix') {
      const tm = now - t0;
      physics(dt, tm < SHAKE_MS, tm >= SHAKE_MS);
      if (now - t0 >= MIX_MS) {
        mode = 'drop';
        // v44: the ball sitting lowest, right over the chute, is the one that falls out
        winner = balls.reduce((best, b) => (Math.abs(b.x - cx) - b.y * 2 < Math.abs(best.x - cx) - best.y * 2 ? b : best), balls[0]);
        winner.startX = winner.x; winner.startY = winner.y;
        winner.label = [...chosen.name][0]; winner.dish = chosen;
      }
    } else if (mode === 'drop') {
      physics(dt, false);
      if (now - t0 >= MIX_MS + DROP_MS) { mode = 'done'; showResult(chosen); }
    } else physics(dt, false);
    paint(now);
    if (open || mode === 'mix' || mode === 'drop') raf = requestAnimationFrame(loop);
    else raf = 0;
  };
  const startIdle = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };

  const go = () => {
    enableTilt();
    if (busy) return;
    chosen = pick();
    if (!chosen) { toast('未有菜式，先去「今晚食乜餸」新增'); return; }
    lastPick = chosen.id;
    busy = true;
    stage.innerHTML = '<div class="drawing">攪緊…</div>';
    if (reduced) { mode = 'done'; showResult(chosen); return; }
    // v22: carry on from where the balls are right now (same positions and speeds), no reset
    if (!balls.length) { size(); makeBalls(); }
    winner = null; mode = 'mix'; t0 = performance.now(); startIdle();
  };

  const resetStage = () => {
    // v22: keep the balls where they are; only the ball that dropped out goes back into the dome
    if (winner) { winner.x = cx + (Math.random() - 0.5) * R * 0.6; winner.y = cy + R * 0.5; winner.vx = 0; winner.vy = 0; }
    busy = false; mode = 'idle'; winner = null;
    stage.innerHTML = `<button class="btn-primary draw-go" id="draw-go">攪珠！</button><div class="hint" style="text-align:center">評分高嘅餸機會大啲 · 向下拉收埋</div>
        <label class="tilt-toggle"><input type="checkbox" id="tilt-on" ${localStorage.getItem('maisung-tilt') === '1' ? 'checked' : ''}> 📱 波跟電話傾斜碌</label>`;
    $('#draw-go', stage).onclick = go;
    startIdle();
  };

  // v22: the drawn ball grows into a big gashapon capsule. Tap it, or twist it sideways, to open it;
  // it opens by itself after about a second so the draw never gets stuck. Then the result card shows.
  const showResult = (d) => {
    if (reduced) { showCard(d); return; }
    const body = $('#drawer-body', root);
    body.querySelector('.capsule-wrap')?.remove();
    const wrap = document.createElement('div');
    wrap.className = 'capsule-wrap';
    const color = (winner && winner.c) || '#f2c48d';
    wrap.innerHTML = `<div class="capsule" style="--cap:${color}" role="button" tabindex="0" aria-label="打開扭蛋">
        <div class="cap-inside">${dishImg(d)}<b>${esc(d.name)}</b></div>
        <div class="cap-top"></div><div class="cap-bot"></div>
      </div><div class="cap-hint">撳一下，或者扭一扭打開</div>`;
    // v44: the capsule grows from the bottom of the chute, where the ball landed, instead of flying up
    const cv = root.querySelector('canvas');
    if (cv) { const r = cv.getBoundingClientRect(), br2 = body.getBoundingClientRect(); wrap.style.setProperty('--land', `${Math.round(r.bottom - br2.top - 8)}px`); }
    body.appendChild(wrap);
    const cap = wrap.querySelector('.capsule');
    let opened = false, rot = 0, x0 = null;
    const open = () => {
      if (opened) return;
      opened = true;
      clearTimeout(auto);
      cap.style.setProperty('--rot', '0deg');
      cap.classList.add('open');
      navigator.vibrate?.(20);
      setTimeout(() => { wrap.classList.add('fade'); showCard(d); }, 650);
      setTimeout(() => wrap.remove(), 1000);
    };
    const auto = setTimeout(open, 1300);
    cap.addEventListener('click', open);
    cap.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    cap.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; clearTimeout(auto); }, { passive: true });
    cap.addEventListener('touchmove', (e) => {
      if (x0 == null || opened) return;
      e.preventDefault();
      rot = (e.touches[0].clientX - x0) * 0.6;
      cap.style.setProperty('--rot', `${rot}deg`);
      if (Math.abs(rot) > 45) open();
    }, { passive: false });
    cap.addEventListener('touchend', () => { x0 = null; if (!opened) { cap.style.setProperty('--rot', '0deg'); setTimeout(open, 900); } });
  };

  const showCard = (d) => {
    const ings = (d.ingredients || []).map((l) => store.ingredient(l.ingredient_id)?.name || l.name);
    stage.innerHTML = `<div class="draw-result" role="dialog" aria-label="攪珠結果">
      <div class="draw-head">
        <button class="icon-btn" id="draw-x" aria-label="唔要">✕</button>
        <span class="small muted">今晚就食呢個！</span>
        <button class="btn-primary btn-small" id="draw-add">加入購買清單</button>
      </div>
      <div class="draw-row">
        <div class="draw-thumb">${dishImg(d)}</div>
        <div class="grow"><h2>${esc(d.name)}</h2>
          <div class="small muted">${esc(categoryLabel(d))} · ${esc(d.region || '')}${d.servings ? ` · ${d.servings} 人份` : ''}</div>${stars(d.rating)}</div>
      </div>
      <p class="small muted" style="margin:8px 0">材料：${esc(ings.join('、') || '未有')}</p>
      <div class="row"><button class="grow" id="draw-again">🎲 再攪過</button><a class="btn grow" href="#/dish/${encodeURIComponent(d.id)}" style="text-align:center;text-decoration:none">睇做法</a></div>
    </div>`;
    $('#draw-x', stage).onclick = resetStage;
    $('#draw-again', stage).onclick = () => { resetStage(); go(); };
    $('#draw-add', stage).onclick = async () => {
      if (dishInList(d.id) && !(await confirmSheet(`「${d.name}」已經喺購買清單，再加多一份？`, '再加一份', false))) return;
      const n = await store.addDishToList(d, null);
      toast(`已加「${d.name}」${n} 樣材料去購買清單`);
      resetStage();
    };
  };

  size(); makeBalls(); paint(performance.now());
  // Keep the canvas sharp and round when the area under it changes (e.g. result card appears).
  const ro = new ResizeObserver(() => {
    const ow = W, oh = H, ocx = cx, ocy = cy, oR = R;
    size();
    if (!ow || !oh) return;
    const k = R / oR;
    for (const b of balls) { b.x = cx + (b.x - ocx) * k; b.y = cy + (b.y - ocy) * k; }
    paint(performance.now());
  });
  ro.observe(canvas);
  $('#draw-go', stage).onclick = go;
  return () => { alive = false; window.removeEventListener('deviceorientation', onTilt); ro.disconnect(); cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.round(v * 0.72));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
