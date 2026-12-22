// Service worker: caches the app shell so the app opens offline (e.g. in a supermarket).
// Bump VERSION whenever any shell file changes, so phones pick up the new copy.
const VERSION = 'maisung-v18.0.0';
const RUNTIME = 'maisung-runtime';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/app.css',
  './js/app.js',
  './js/config.js',
  './js/util.js',
  './js/seed.js',
  './js/store.js',
  './js/qtyfield.js',
  './js/units.js',
  './js/share.js',
  './js/wheel.js',
  './js/cloud.js',
  './js/images.js',
  './js/drag.js',
  './js/ui.js',
  './js/theme.js',
  './js/cart.js',
  './js/views/auth.js',
  './js/views/home.js',
  './js/views/draw.js',
  './js/views/menu.js',
  './js/views/library.js',
  './js/views/list.js',
  './js/views/profile.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Supabase API, auth and storage: always network (data is cached in IndexedDB instead).
  if (url.hostname.endsWith('.supabase.co') || url.hostname.endsWith('.supabase.in')) return;

  // Supabase JS library from esm.sh: cache after first load so the app starts offline.
  if (url.hostname === 'esm.sh') {
    e.respondWith(
      caches.open(RUNTIME).then(async (c) => {
        const hit = await c.match(req);
        const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Page navigations: open instantly from cache (weak supermarket signal), refresh the copy in the background.
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.open(VERSION).then(async (c) => {
        const hit = await c.match('./index.html');
        const net = fetch(req).then((res) => { if (res.ok) c.put('./index.html', res.clone()); return res; });
        if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
        return net;
      })
    );
    return;
  }

  // Shell files: cache first, then network.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
