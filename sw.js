// Offline support. App files: try the network first (so updates show up right away), fall back to the
// saved copy when offline. Firebase library files never change for a given version, so they come from cache.
const CACHE = 'streak-v14';
const FILES = [
  './',
  './index.html',
  './config.js',
  './support.html',
  './app.js',
  './sync.js',
  './accounts.js',
  './styles.css',
  './moves.js',
  './catalog.js',
  './training.js',
  './flame.js',
  './fonts/anton.woff2',
  './fonts/dm-sans.woff2',
  './icon-maskable-512.png',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
];
// Cache only known public files. Login callbacks and URLs with query parameters
// can contain account-specific information and must go straight to the network.
const STATIC = new Set(FILES.map((file) => new URL(file, self.registration.scope).href));
const FIREBASE = /^https:\/\/www\.gstatic\.com\/firebasejs\/\d+\.\d+\.\d+\/firebase-[a-z-]+\.js$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => /^streak-v[0-9]+$/.test(k) && k !== CACHE).map((k) => caches.delete(k)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (FIREBASE.test(req.url)) {
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }
  if (!STATIC.has(req.url)) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // Ask the server whether each file changed, so one page never mixes two versions.
      const net = fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      });
      const slow = new Promise((res) => setTimeout(() => res(null), 3000));
      const res = await Promise.race([net.catch(() => null), slow]);
      return res || (await cache.match(req)) || net;
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const scope = self.registration.scope;
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const app = windows.find((client) => client.url.startsWith(scope));
      if (app) return app.focus();
      return self.clients.openWindow(scope);
    })(),
  );
});
