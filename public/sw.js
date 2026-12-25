const CACHE_VERSION = 'osahitz-static-v5';
const CORE_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/brand/favicon.png', '/brand/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('osahitz-static-') && key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never intercept cross-origin API calls (Supabase corpus / daily Wordle stay governed by versioned IndexedDB + live RLS).
  if (url.origin !== self.location.origin || url.pathname.startsWith('/irudiak/') || url.pathname.startsWith('/api/') || url.pathname.startsWith('/taller/')) return;

  // Navigation requests: Network-first with cached shell fallback so deployments update immediately.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && res.headers.get('Content-Type')?.startsWith('text/html')) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put('/index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Hashed static bundles and immutable local illustrations/brand assets: Cache-first with background fill.
  const isCacheableStatic =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/iruditegia/') ||
    url.pathname.startsWith('/brand/');

  if (isCacheableStatic) {
    event.respondWith(
      caches.match(req).then((cached) => {
        // Explicit recovery must bypass a stale or unreadable cached image.
        if (cached && !['reload','no-store','no-cache'].includes(req.cache)) return cached;
        return fetch(req).then((res) => {
          const image = url.pathname.startsWith('/iruditegia/') || url.pathname.startsWith('/brand/');
          if (res.ok && (!image || res.headers.get('Content-Type')?.startsWith('image/'))) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
  }
});
