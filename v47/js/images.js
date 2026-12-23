// Client-side photo compression. iPhone photos (often 3–5 MB) are scaled down and
// re-encoded as JPEG until they fit the target size (about 300 KB), so the free
// Supabase storage (1 GB) lasts. iOS converts HEIC to JPEG for <input type=file>.
import { PHOTO_TARGET_BYTES, PHOTO_MAX_DIM } from './config.js';

async function loadImage(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* fall through */ }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

const toBlob = (canvas, q) => new Promise((r) => canvas.toBlob(r, 'image/jpeg', q));

export async function compressImage(file, { maxDim = PHOTO_MAX_DIM, target = PHOTO_TARGET_BYTES, square = false } = {}) {
  const img = await loadImage(file);
  let w = img.width, h = img.height, sx = 0, sy = 0, sw = w, sh = h;
  if (square) { const s = Math.min(w, h); sx = (w - s) / 2; sy = (h - s) / 2; sw = sh = s; w = h = s; }
  let dim = maxDim;
  for (let attempt = 0; attempt < 6; attempt++) {
    const scale = Math.min(1, dim / Math.max(w, h));
    const cw = Math.round(w * scale), ch = Math.round(h * scale);
    const canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    for (let q = 0.86; q >= 0.5; q -= 0.08) {
      const blob = await toBlob(canvas, q);
      if (blob && blob.size <= target) return blob;
    }
    dim = Math.round(dim * 0.8);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 480; canvas.height = Math.round(480 * h / w);
  canvas.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return toBlob(canvas, 0.6);
}

export const blobToDataURL = (blob) => new Promise((resolve, reject) => {
  const fr = new FileReader();
  fr.onload = () => resolve(fr.result);
  fr.onerror = () => reject(fr.error);
  fr.readAsDataURL(blob);
});

export async function dataURLToBlob(url) { return (await fetch(url)).blob(); }

/** Opens the photo picker and returns a compressed data URL, or null. */
export function pickPhoto(opts = {}) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const f = input.files && input.files[0];
      if (!f) return resolve(null);
      try { resolve(await blobToDataURL(await compressImage(f, opts))); }
      catch (e) { console.error(e); resolve(null); }
    };
    input.click();
  });
}
