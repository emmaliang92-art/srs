// Offline cache for å­¦ä¸­æ–‡ SRS.
// CACHE_VERSION must equal APP_VERSION in index.html. Bump BOTH on every update.
const CACHE_VERSION = '1.2';
const CACHE = 'msrs-v' + CACHE_VERSION;
const RUNTIME = 'msrs-runtime'; // Firebase SDK files, so the app starts offline
const SHELL = ['./', 'index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/'; // keep in step with SDK in index.html
const SDK_FILES = ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-database-compat.js'].map((f) => SDK + f);

self.addEventListener('install', (event) => {
  // No automatic skipWaiting: the page shows "New version â€“ tap to reload" instead.
  event.waitUntil(Promise.all([
    caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))),
    // Best effort: keep the sync library offline too (the app still works without it).
    caches.open(RUNTIME).then((c) => c.addAll(SDK_FILES)).catch(() => {}),
  ]));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Only touch this app's caches: other apps on the same github.io origin have their own.
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('msrs-') && k !== CACHE && k !== RUNTIME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d === 'skipWaiting' || d.type === 'skipWaiting') self.skipWaiting();
  else if (d.type === 'version' && event.ports && event.ports[0]) event.ports[0].postMessage({ version: CACHE_VERSION });
});

function timeout(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([fetch(request), timeout(4000).then(() => { throw new Error('timeout'); })]);
    if (res && res.ok) cache.put('index.html', res.clone());
    return res;
  } catch (e) {
    return (await cache.match('index.html')) || (await cache.match('./')) || Response.error();
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreSearch: cacheName === CACHE });
  if (hit) return hit;
  const res = await fetch(request);
  if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
  return res;
}

// Font stylesheet: network first (it varies by browser), cached copy when offline.
async function fontCss(request) {
  const cache = await caches.open(RUNTIME);
  try {
    const res = await fetch(request);
    if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(request)) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (url.origin === scope.origin && url.pathname.startsWith(scope.pathname)) {
    const rel = url.pathname.slice(scope.pathname.length);
    if (req.mode === 'navigate' || rel === '' || rel === 'index.html') { event.respondWith(networkFirst(req)); return; }
    if (rel === 'sw.js') return;
    event.respondWith(cacheFirst(req, CACHE));
    return;
  }
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    event.respondWith(cacheFirst(req, RUNTIME));
  } else if (url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cacheFirst(req, RUNTIME)); // font files never change at a given URL
  } else if (url.hostname === 'fonts.googleapis.com') {
    event.respondWith(fontCss(req));
  }
  // Everything else (Firebase database / auth traffic) goes straight to the network.
});
