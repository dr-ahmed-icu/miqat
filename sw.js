/* ميقات — service worker: full offline shell + Quran text, safe across updates. */
const VERSION = 'miqat-v1.3.0';
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/app.css?v=1.3.0',
  'assets/theme.js?v=1.3.0',
  'assets/core.js?v=1.3.0',
  'assets/ward.js?v=1.3.0',
  'assets/prayer.js?v=1.3.0',
  'assets/hijri.js?v=1.3.0',
  'assets/views-home.js?v=1.3.0',
  'assets/views-qibla.js?v=1.3.0',
  'assets/views-misc.js?v=1.3.0',
  'assets/views-quran.js?v=1.3.0',
  'assets/bridge.js?v=1.3.0',
  'assets/boot.js?v=1.3.0',
  'data/hijri.js',
  'data/quran.json',
  'fonts/amiri-400.woff2',
  'fonts/amiri-700.woff2',
  'fonts/reemkufi.woff2',
  'fonts/plex-400.woff2',
  'fonts/plex-500.woff2',
  'fonts/plex-600.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/favicon.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put('index.html', copy));
        return res;
      }).catch(() => caches.match('index.html'))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => hit))
  );
});
