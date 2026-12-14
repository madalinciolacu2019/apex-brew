const SW_VERSION = 'coffee-x-f1-pwa-v4';
const STATIC_CACHE = `${SW_VERSION}-static`;
const PAGES_CACHE = `${SW_VERSION}-pages`;
const ASSETS_CACHE = `${SW_VERSION}-assets`;
const ACTIVE_CACHES = new Set([STATIC_CACHE, PAGES_CACHE, ASSETS_CACHE]);

const OFFLINE_URL = '/offline';
const MOBILE_NAV_TIMEOUT_MS = 6500;

const PRECACHE_URLS = [
  OFFLINE_URL,
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png',
];

// Explicit allowlist of strictly non-sensitive public pages safe to serve offline
const PUBLIC_PAGE_ALLOWLIST = new Set([
  '/',
  '/menu',
  '/about',
  '/racing-experience',
  '/contact',
  '/paddock-pass',
  '/partnerships',
  '/sustainability',
  '/privacy',
  '/terms',
  '/brand-concepts',
  '/install-app',
  '/offline',
]);

// Authenticated / mutating / API routes that MUST NEVER be cached in shared caches
const NEVER_CACHE_PREFIXES = [
  '/api/',
  '/sw.js',
  '/_next/webpack-hmr',
  '/__nextjs',
  '/auth',
  '/admin',
  '/kitchen',
  '/account',
  '/profile',
  '/orders',
  '/order-ahead',
  '/reservations',
  '/checkout',
  '/dashboard',
  '/command-center',
  '/support',
];

function isNeverCachePath(pathname) {
  return NEVER_CACHE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

function isSafeToCache(response) {
  if (!response || !response.ok || response.type !== 'basic') {
    return false;
  }
  if (response.headers.has('Set-Cookie')) {
    return false;
  }
  const cacheControl = (response.headers.get('Cache-Control') || '').toLowerCase();
  if (cacheControl.includes('no-store') || cacheControl.includes('private')) {
    return false;
  }
  return true;
}

function isStaticAssetRequest(url) {
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/brand-concepts/')
  ) {
    return true;
  }
  return /\.(?:png|jpe?g|webp|avif|svg|ico|woff2?|css)$/i.test(url.pathname);
}

function fetchWithTimeout(request, timeoutMs) {
  if (typeof AbortController === 'undefined') {
    return fetch(request);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(new Request(url, { cache: 'reload' })).then((res) => {
            if (isSafeToCache(res)) {
              return cache.put(url, res);
            }
            return undefined;
          })
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (!ACTIVE_CACHES.has(key)) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  const payload = event.data || {};

  if (payload.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (payload.type === 'CLEAR_RUNTIME_CACHES') {
    event.waitUntil(
      (async () => {
        await Promise.all([caches.delete(PAGES_CACHE), caches.delete(ASSETS_CACHE)]);
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ type: 'CACHES_CLEARED' });
        }
      })()
    );
    return;
  }

  if (payload.type === 'CLEAR_AUTH_CACHES') {
    event.waitUntil(caches.delete(PAGES_CACHE));
    return;
  }

  if (payload.type === 'SIMULATE_ROAST') {
    event.waitUntil(
      self.registration.showNotification('Coffee x F1 — Fresh Roast Ready', {
        body: 'Your specialty order from Coffee x F1 is freshly prepared.',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-192x192.png',
      })
    );
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Only handle same-origin HTTP(S) traffic; never cache API/auth/admin/customer paths
  if (url.origin !== self.location.origin) return;
  if (isNeverCachePath(url.pathname)) return;

  // 1. HTML Navigations: Network-First with 6.5s mobile timeout fallback so weak 4G/3G never stalls blank
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = PUBLIC_PAGE_ALLOWLIST.has(url.pathname)
            ? await fetchWithTimeout(request, MOBILE_NAV_TIMEOUT_MS)
            : await fetch(request);

          if (PUBLIC_PAGE_ALLOWLIST.has(url.pathname) && isSafeToCache(networkResponse)) {
            const cache = await caches.open(PAGES_CACHE);
            cache.put(request, networkResponse.clone()).catch(() => {});
          }
          return networkResponse;
        } catch {
          if (PUBLIC_PAGE_ALLOWLIST.has(url.pathname)) {
            const cachedPage = await caches.match(request);
            if (cachedPage) return cachedPage;
          }
          const offlineFallback = await caches.match(OFFLINE_URL);
          if (offlineFallback) return offlineFallback;
          return new Response(
            '<!doctype html><html><body style="background:#07070b;color:#fff;font-family:sans-serif;padding:2rem;"><h1>Coffee x F1 — Offline</h1><p>You are currently offline. Please reconnect over Wi-Fi or mobile data to access live reservations, ordering, and account services.</p></body></html>',
            {
              status: 503,
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            }
          );
        }
      })()
    );
    return;
  }

  // 2. Static Assets (JS/CSS chunks, icons, brand-concepts, images)
  if (isStaticAssetRequest(url)) {
    const isLocalDev =
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1';

    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSETS_CACHE);

        if (isLocalDev) {
          try {
            const netRes = await fetch(request);
            if (isSafeToCache(netRes)) {
              cache.put(request, netRes.clone()).catch(() => {});
            }
            return netRes;
          } catch {
            const cached = await cache.match(request);
            if (cached) return cached;
            return Response.error();
          }
        }

        // Content-hashed immutable JS/CSS bundles: Cache-First on production mobile networks to save mobile data
        if (url.pathname.startsWith('/_next/static/')) {
          const cachedImmutable = await cache.match(request);
          if (cachedImmutable) {
            return cachedImmutable;
          }
          const netRes = await fetch(request);
          if (isSafeToCache(netRes)) {
            cache.put(request, netRes.clone()).catch(() => {});
          }
          return netRes;
        }

        // Images / icons / brand assets: Stale-While-Revalidate for fast mobile loading
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((netRes) => {
            if (isSafeToCache(netRes)) {
              cache.put(request, netRes.clone()).catch(() => {});
            }
            return netRes;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const fresh = await networkPromise;
        if (fresh) return fresh;
        return Response.error();
      })()
    );
  }
});
