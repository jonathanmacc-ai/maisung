// v15: share the 購買清單 as text, as a picture, or as a PDF with real tick boxes.
// The layout is a simple placeholder until the owner's own template (made in Codex) arrives.
// Chinese text is drawn onto a canvas and placed in the PDF as a picture, so no Chinese font has to be embedded;
// the tick boxes on top are real PDF form check boxes, so they can be ticked in a PDF viewer.
import * as store from './store.js';
import { groupItems } from './cart.js';

const SECTIONS = [['food', '材料'], ['seas', '調味料'], ['essential', '生活用品'], ['snack', '飲品同零食']];

/** The list as sections of rows, in the same order as the screen. Items marked 屋企有 are left out. */
export function listSections() {
  const all = store.listItems().filter((i) => !i.at_home);
  const hItems = store.householdItems();
  const groupOf = (i) => i.group || hItems.find((h) => h.id === i.household_id)?.group || 'essential';
  const pick = {
    food: all.filter((i) => i.source !== 'household' && i.kind !== 'seasoning'),
    seas: all.filter((i) => i.source !== 'household' && i.kind === 'seasoning'),
    essential: all.filter((i) => i.source === 'household' && groupOf(i) === 'essential'),
    snack: all.filter((i) => i.source === 'household' && groupOf(i) === 'snack'),
  };
  const key = (i) => (typeof i.sort === 'number' ? i.sort : Date.parse(i.created_at || 0) || 0);
  return SECTIONS.map(([k, title]) => ({ title, rows: groupItems([...pick[k]].sort((x, y) => key(x) - key(y))).map((g) => ({ name: g.name, qty: g.qtyText || '', checked: g.checked })) }))
    .filter((s) => s.rows.length);
}

export function listText() {
  const out = ['🛒 購買清單'];
  for (const s of listSections()) {
    out.push('', `【${s.title}】`);
    for (const r of s.rows) out.push(`${r.checked ? '☑' : '☐'} ${r.name} ${r.qty}`.trim());
  }
  return out.join('\n');
}

const dateText = () => {
  const d = new Date();
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
};
const css = (v, d) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || d;
const FONT = '"PingFang HK", "PingFang TC", "Noto Sans TC", "Heiti TC", "Microsoft JhengHei", sans-serif';

/**
 * Lay out rows on pages. Units are PDF points (A4 = 595 × 842); the picture uses the same layout scaled up.
 * Returns pages: [{ items: [{ type, text?, qty?, checked?, y }] }]
 */
function layout(sections, pageH = 842, top = 108, bottom = 50) {
  const ROW = 26, HEAD = 34;
  const pages = [{ items: [] }];
  let y = top;
  const need = (h) => { if (y + h > pageH - bottom) { pages.push({ items: [] }); y = 56; } };
  for (const s of sections) {
    need(HEAD + ROW);
    pages.at(-1).items.push({ type: 'head', text: s.title, y }); y += HEAD;
    for (const r of s.rows) { need(ROW); pages.at(-1).items.push({ type: 'row', text: r.name, qty: r.qty, checked: r.checked, y }); y += ROW; }
    y += 8;
  }
  return pages;
}

/** Draw one page (or the whole picture) onto a canvas. scale = pixels per point. */
function paint(ctx, page, { W, H, scale, first, total, index, boxes }) {
  const ink = css('--text', '#2b2a27'), muted = css('--muted', '#8a857c'), line = css('--line', '#e2ddd3'), accent = css('--accent', '#b5473a');
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'middle';
  if (first) {
    ctx.fillStyle = ink; ctx.font = `700 26px ${FONT}`; ctx.fillText('🛒 購買清單', 40, 54);
    ctx.fillStyle = muted; ctx.font = `14px ${FONT}`; ctx.fillText(dateText(), 40, 82);
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(40, 96); ctx.lineTo(W - 40, 96); ctx.stroke();
  }
  for (const it of page.items) {
    if (it.type === 'head') {
      ctx.fillStyle = accent; ctx.font = `700 15px ${FONT}`; ctx.fillText(it.text, 40, it.y + 18);
      continue;
    }
    const cy = it.y + 13;
    if (boxes) { // the picture draws its own boxes; the PDF gets real check boxes instead
      ctx.strokeStyle = muted; ctx.lineWidth = 1.4; ctx.strokeRect(44, cy - 8, 16, 16);
      if (it.checked) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(47, cy); ctx.lineTo(51, cy + 4); ctx.lineTo(58, cy - 5); ctx.stroke(); }
    }
    ctx.fillStyle = it.checked ? muted : ink; ctx.font = `16px ${FONT}`;
    ctx.fillText(it.text, 72, cy);
    if (it.checked) { const w = ctx.measureText(it.text).width; ctx.strokeStyle = muted; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(72, cy); ctx.lineTo(72 + w, cy); ctx.stroke(); }
    if (it.qty) { ctx.fillStyle = muted; ctx.font = `15px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText(it.qty, W - 44, cy); ctx.textAlign = 'left'; }
    ctx.strokeStyle = line; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(40, it.y + 26); ctx.lineTo(W - 40, it.y + 26); ctx.stroke();
  }
  if (total > 1) { ctx.fillStyle = muted; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${index + 1} / ${total}`, W / 2, H - 24); ctx.textAlign = 'left'; }
  ctx.restore();
}

const toBlob = (canvas, type = 'image/png') => new Promise((res) => canvas.toBlob(res, type));

/** One tall picture of the whole list (good for WhatsApp). */
export async function listImage() {
  const sections = listSections();
  const W = 420;
  const [page] = layout(sections, 1e6, 108, 0);
  const lastY = page.items.length ? page.items.at(-1).y + 26 : 120;
  const H = Math.max(200, lastY + 40);
  const scale = 3;
  const c = document.createElement('canvas');
  c.width = W * scale; c.height = H * scale;
  paint(c.getContext('2d'), page, { W, H, scale, first: true, total: 1, index: 0, boxes: true });
  return toBlob(c);
}

/** A4 PDF; each row has a real check box that can be ticked in a PDF viewer. */
export async function listPDF() {
  const { PDFDocument } = await import('./vendor/pdf-lib.esm.min.js');
  const sections = listSections();
  const W = 595, H = 842, scale = 2.5;
  const pages = layout(sections, H);
  const doc = await PDFDocument.create();
  doc.setTitle(`購買清單 ${dateText()}`);
  const form = doc.getForm();
  let n = 0;
  for (let p = 0; p < pages.length; p++) {
    const c = document.createElement('canvas');
    c.width = W * scale; c.height = H * scale;
    paint(c.getContext('2d'), pages[p], { W, H, scale, first: p === 0, total: pages.length, index: p, boxes: false });
    const png = await doc.embedPng(await (await toBlob(c)).arrayBuffer());
    const page = doc.addPage([W, H]);
    page.drawImage(png, { x: 0, y: 0, width: W, height: H });
    for (const it of pages[p].items) {
      if (it.type !== 'row') continue;
      const cb = form.createCheckBox(`item_${++n}`);
      cb.addToPage(page, { x: 44, y: H - (it.y + 13) - 8, width: 16, height: 16, borderWidth: 1 });
      if (it.checked) cb.check();
    }
  }
  const bytes = await doc.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

/** Share a file with the iPhone share sheet, or download it when sharing files isn't possible. */
export async function shareFile(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'downloaded';
}
