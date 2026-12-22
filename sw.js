// Service worker: makes the app installable and opens instantly on repeat
// visits. Bump VERSION whenever you change files in the app shell.
const VERSION = 'hl-v16';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'src/styles.css', 'src/app.js', 'src/ui.js', 'src/i18n.js', 'src/geo.js', 'src/store.js', 'src/player.js',
  'src/data.js', 'src/components.js', 'src/config.js', 'src/recurrence.js', 'src/hours.js',
  'src/views/home.js', 'src/views/radio.js', 'src/views/podcasts.js', 'src/views/events.js', 'src/views/spots.js', 'src/views/townhall.js', 'src/views/outdoors.js', 'src/views/civic.js', 'src/views/you.js', 'src/prefs.js', 'src/views/saved.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Only handle our own GET requests. Audio streams, Radio Browser and fonts go straight to the network.
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/_vercel/')) return; // analytics: never cache
  if (e.request.headers.has('range')) return;

  // Data and API: network first, fall back to the last copy when offline.
  if (url.pathname.includes('/data/') || url.pathname.includes('/api/')) {
    e.respondWith(fetch(e.request).then((res) => {
      if (res.ok) caches.open(VERSION).then((c) => c.put(e.request, res.clone()));
      return res;
    }).catch(() => caches.match(e.request)));
    return;
  }

  // App shell: serve from cache, refresh in the background.
  e.respondWith(caches.match(e.request).then((cached) => {
    const fresh = fetch(e.request).then((res) => {
      if (res.ok) caches.open(VERSION).then((c) => c.put(e.request, res.clone()));
      return res;
    }).catch(() => cached);
    return cached || fresh;
  }));
});
