// Makes the app open without internet once it has been opened online.
// Everything the app needs is in this list; nothing is fetched from other sites.
const SHELL = 'shell-v2';

const FILES = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/calendar.js', 'js/day.js', 'js/week.js', 'js/month.js', 'js/year.js',
  'js/parents.js', 'js/pictures.js', 'js/countdown.js', 'js/config.js', 'js/google.js', 'js/sync.js', 'js/store.js', 'js/util.js',
  'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()));
});

// Newest from the network, saved copy when offline.
async function appFile(request) {
  const cache = await caches.open(SHELL);
  try {
    const fresh = await fetch(request);
    if (fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(appFile(request));
});
