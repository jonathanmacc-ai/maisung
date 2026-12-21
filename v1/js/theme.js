import { THEMES } from './seed.js';

export function applyTheme(id, save = false) {
  if (!THEMES.some((t) => t.id === id)) id = 'washi';
  document.documentElement.dataset.theme = id;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg || '#f6f3ee');
  if (save) localStorage.setItem('maisung-theme', id);
}

export const savedTheme = () => localStorage.getItem('maisung-theme') || 'washi';
