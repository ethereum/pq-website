// Service worker for pq.ethereum.org.
// This is a template: integrations/service-worker.mjs fills in VERSION and PRECACHE at build time
// and writes the result to dist/sw.js.

const VERSION = '__SW_VERSION__';
const PRECACHE_PAGES = __SW_PAGES__;
const PRECACHE_ASSETS = __SW_ASSETS__;

const PAGES_CACHE = `pq-pages-${VERSION}`;
const STATIC_CACHE = `pq-static-${VERSION}`;
const CURRENT_CACHES = [PAGES_CACHE, STATIC_CACHE];

// Pages served stale-while-revalidate, so agenda updates arrive on the next online visit.
const SWR_PAGES = new Set(PRECACHE_PAGES);

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(PAGES_CACHE).then((cache) => cache.addAll(PRECACHE_PAGES)),
      caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_ASSETS)),
    ]).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('pq-') && !CURRENT_CACHES.includes(key)).map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

function pageKey(pathname) {
  if (pathname.endsWith('/index.html')) pathname = pathname.slice(0, -'index.html'.length);
  if (!pathname.endsWith('/')) pathname += '/';
  return pathname;
}

function isStaticAsset(pathname) {
  return pathname.startsWith('/_astro/') || pathname.startsWith('/fonts/') || PRECACHE_ASSETS.includes(pathname);
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

function staleWhileRevalidate(event, key) {
  const update = caches.open(PAGES_CACHE).then((cache) =>
    fetch(event.request).then((response) => {
      // Only store real pages; redirects and errors would poison the offline copy.
      if (response.ok && response.type === 'basic') cache.put(key, response.clone());
      return response;
    }),
  );
  event.waitUntil(update.catch(() => {}));
  return caches.open(PAGES_CACHE)
    .then((cache) => cache.match(key))
    .then((cached) => cached || update);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Never touch form submissions or other non-GET traffic.
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' || request.destination === 'document') {
    const key = pageKey(url.pathname);
    if (SWR_PAGES.has(key)) event.respondWith(staleWhileRevalidate(event, key));
    return;
  }

  if (isStaticAsset(url.pathname)) event.respondWith(cacheFirst(request));
});
