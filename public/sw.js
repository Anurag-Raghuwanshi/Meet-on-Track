// Meet on Track service worker: keeps the app shell available offline.
const CACHE = 'meet-on-track-v17';
const SHELL = [
  '/',
  '/index.html',
  '/details',
  '/simple.html',
  '/simple.css',
  '/simple.js',
  '/styles.css',
  '/app.js',
  '/features.js',
  '/visualizer.js',
  '/picker.js',
  '/track',
  '/track.html',
  '/track.css',
  '/track.js',
  '/track-extras.js',
  '/manifest.json',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // API and live stream: always go to the network (live data must be fresh).
  if (url.pathname.startsWith('/api/')) return;

  // Meetup share links load the app shell.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match(req).then((r) => r || caches.match(/^\/(track|trip)/.test(url.pathname) ? '/track.html' : '/index.html'))));
    return;
  }

  // Static files: serve from cache, refresh in the background.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((cache) => cache.put(req, res.clone()));
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((list) => (list[0] ? list[0].focus() : self.clients.openWindow('/')))
  );
});

// Tapping a reminder or alarm notification brings the app to the front.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => /\/(track|trip)/.test(new URL(c.url).pathname));
      if (open) return open.focus();
      return self.clients.openWindow('/track');
    })
  );
});
