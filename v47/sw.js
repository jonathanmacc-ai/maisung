// Service worker: caches the app shell so the app opens offline (e.g. in a supermarket).
// Bump VERSION whenever any shell file changes, so phones pick up the new copy.
const VERSION = 'maisung-v47.0.0';
const RUNTIME = 'maisung-runtime';
const SHELL = [
  './',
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
  './js/swipeqty.js',
  './js/views/auth.js',
  './js/views/home.js',
  './js/views/draw.js',
  './js/views/menu.js',
  './js/views/library.js',
  './js/views/list.js',
  './js/views/profile.js',
  './js/itemphotos.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  // v43: batch 2 and 3 item pictures (small WebP files), ready offline from the first open
  './item-photos/b-darksoy.webp',
  './item-photos/b-satay.webp',
  './item-photos/b-sausage.webp',
  './item-photos/h-conditioner.webp',
  './item-photos/b-salt.webp',
  './item-photos/b-sugar.webp',
  './item-photos/b-rocksugar.webp',
  './item-photos/b-cornstarch.webp',
  './item-photos/b-chickenpowder.webp',
  './item-photos/b-whitepepper.webp',
  './item-photos/b-fivespice.webp',
  './item-photos/b-blackpepper.webp',
  './item-photos/b-sesame.webp',
  './item-photos/b-beefroll.webp',
  './item-photos/b-lambroll.webp',
  './item-photos/b-porkroll.webp',
  './item-photos/b-friedbeancurd.webp',
  './item-photos/b-natto.webp',
  './item-photos/b-yogurt.webp',
  './item-photos/h-zipbag.webp',
  './item-photos/h-sponge.webp',
  './item-photos/b-peanut.webp',
  './item-photos/b-daikon.webp',
  './item-photos/s-gum.webp',
  // v47: home, category and sample dish pictures
  './menu-photos/cat-all.webp',
  './menu-photos/cat-beef.webp',
  './menu-photos/cat-chicken.webp',
  './menu-photos/cat-dessert.webp',
  './menu-photos/cat-duck.webp',
  './menu-photos/cat-egg.webp',
  './menu-photos/cat-fish.webp',
  './menu-photos/cat-goose.webp',
  './menu-photos/cat-lamb.webp',
  './menu-photos/cat-meat.webp',
  './menu-photos/cat-other.webp',
  './menu-photos/cat-pork.webp',
  './menu-photos/cat-rated.webp',
  './menu-photos/cat-rice.webp',
  './menu-photos/cat-seafood.webp',
  './menu-photos/cat-soup.webp',
  './menu-photos/cat-tofu.webp',
  './menu-photos/cat-veg.webp',
  './menu-photos/dish-sample-soy-wings.webp',
  './menu-photos/dish-sample-steamed-egg.webp',
  './menu-photos/dish-sample-tomato-egg.webp',
  './menu-photos/home-library.webp',
  './menu-photos/home-list.webp',
  './menu-photos/home-menu.webp',
];

// v24: Cloudflare Pages redirects /index.html to /. Safari refuses to show a page from a service worker
// when the stored response was redirected ("Response served by service worker has redirections").
// So we never cache index.html, and any redirected response is copied into a plain one before use.
const clean = (res) => (res && res.redirected
  ? res.blob().then((body) => new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers }))
  : Promise.resolve(res));

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) =>
    fetch(u, { cache: 'reload' }).then(clean).then((res) => { if (res.ok) return c.put(u, res); }).catch(() => {})
  ))));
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

  // v33: built-in item pictures: cache each one the first time it is shown (not pre-loaded: 108 files).
  if (url.pathname.includes('/item-photos/')) {
    e.respondWith(caches.open(RUNTIME).then(async (c) => {
      const hit = await caches.match(req, { ignoreSearch: true }); // v43: also finds the ones pre-loaded with the shell
      if (hit) return clean(hit);
      const res = await clean(await fetch(req));
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }

  // Page navigations: open instantly from cache (weak supermarket signal), refresh the copy in the background.
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.open(VERSION).then(async (c) => {
        const hit0 = await c.match('./');
        const hit = hit0 && !hit0.redirected ? hit0 : null;
        const net = fetch(req).then(clean).then((res) => { if (res.ok && url.pathname === new URL('./', self.location).pathname) c.put('./', res.clone()); return res; });
        if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
        return net.catch(() => hit0 ? clean(hit0) : Response.error());
      })
    );
    return;
  }

  // Shell files: cache first, then network.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit ? clean(hit) : fetch(req)));
});
