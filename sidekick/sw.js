// Keeps the app on the phone, so it opens at once, and shows notifications from the PC.
const CACHE = 'sidekick-612120160e';
const FILES = ['./', 'app.js', 'app.css', 'geist.woff2', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => fetch(f, { cache: 'reload' }).then((r) => (r.ok ? c.put(f, r) : Promise.reject(Error(f))))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('sidekick-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
self.addEventListener('push', (e) => {
  let m = {};
  try {
    m = e.data.json();
  } catch {}
  e.waitUntil(self.registration.showNotification(m.title || 'Sidekick', { body: m.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'sidekick' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => (all[0] ? all[0].focus() : clients.openWindow('./'))));
});
