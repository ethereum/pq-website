// Service worker for pq.ethereum.org.
// This is a template: integrations/service-worker.mjs fills in VERSION and PRECACHE at build time
// and writes the result to dist/sw.js.

const VERSION = '__SW_VERSION__';
const PRECACHE_PAGES = __SW_PAGES__;
const PRECACHE_ASSETS = __SW_ASSETS__;

// Bump GENERATION when the caching strategy changes. Every cache whose name is not current
// (any older generation or build) is deleted on activate.
const GENERATION = 'v2';
const PAGES_CACHE = `pq-pages-${GENERATION}-${VERSION}`;
const STATIC_CACHE = `pq-static-${GENERATION}-${VERSION}`;
const CURRENT_CACHES = [PAGES_CACHE, STATIC_CACHE];

// HTML is network-first: online visitors always get the deployed page; the cached copy is
// only used offline or when the network stalls.
const OFFLINE_PAGES = new Set(PRECACHE_PAGES);
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(PAGES_CACHE).then((cache) => cache.addAll(PRECACHE_PAGES)),
      caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_ASSETS)),
    ]).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const activated = (async () => {
    const stale = (await caches.keys()).filter((key) => key.startsWith('pq-') && !CURRENT_CACHES.includes(key));
    await Promise.all(stale.map((key) => caches.delete(key)));
    await self.clients.claim();
    // Workers before v2 served pages stale-while-revalidate. Later ones are network-first,
    // so their tabs already show the current deploy and need no reload.
    return stale.some((key) => !/^pq-(pages|static)-v\d+-/.test(key));
  })();
  event.waitUntil(activated);
  // Replacing a pre-v2 worker: the tab now open may have been served from its old cache.
  // Reload it once from the network, so a returning visitor sees this deploy on this visit.
  // This runs after activation completes; navigation requests wait for an activating worker,
  // so awaiting it inside waitUntil would deadlock.
  activated.then(async (replaced) => {
    if (!replaced) return;
    const windows = await self.clients.matchAll({ type: 'window' });
    await Promise.all(windows.map((client) => client.navigate(client.url).catch(() => {})));
  });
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

async function networkFirst(event, key) {
  const cache = await caches.open(PAGES_CACHE);
  const network = fetch(event.request).then((response) => {
    // Only store real pages; redirects and errors would poison the offline copy.
    if (response.ok && response.type === 'basic') cache.put(key, response.clone());
    return response;
  });
  event.waitUntil(network.catch(() => {}));
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS));
  try {
    // Network wins unless it fails or stalls past the timeout and a cached copy exists.
    const first = await Promise.race([network, timeout.then(() => cache.match(key))]);
    if (first) return first;
    return await network;
  } catch {
    const cached = await cache.match(key);
    if (cached) return cached;
    throw new Error('offline and not cached');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Never touch form submissions or other non-GET traffic.
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' || request.destination === 'document') {
    const key = pageKey(url.pathname);
    if (OFFLINE_PAGES.has(key)) event.respondWith(networkFirst(event, key));
    return;
  }

  if (isStaticAsset(url.pathname)) event.respondWith(cacheFirst(request));
});
