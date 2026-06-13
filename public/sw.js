const CACHE_NAME = 'flowra-studio-v3';
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/cashier-launcher',
];

// Pola URL yang merupakan manifest dinamis kasir per-slug
// Contoh: /api/manifest/cashier/barbershop-abc
const CASHIER_MANIFEST_PATTERN = /^\/api\/manifest\/cashier(-fnb)?\/[^/]+$/;

// INSTALL: Cache static shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch(() => {});
    })
  );
  self.skipWaiting();
});

// ACTIVATE: Clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// FETCH: Network-first for API, cache-first for static assets
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Always network-first for API/Supabase/dynamic routes
  if (
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('supabase') ||
    event.request.method !== 'GET'
  ) {
    // Pengecualian: manifest kasir BOLEH di-cache (aman, read-only)
    if (CASHIER_MANIFEST_PATTERN.test(url.pathname)) {
      event.respondWith(
        fetch(event.request)
          .then((response) => {
            // Cache manifest kasir agar bisa diakses offline
            const toCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, toCache));
            return response;
          })
          .catch(() => caches.match(event.request))
      );
      return;
    }
    return; // Semua API lain: biarkan browser handle (network only)
  }

  // Cache-first for static assets (images, CSS, JS)
  if (
    url.pathname.match(/\.(png|jpg|jpeg|webp|gif|svg|ico|css|js|woff2|woff)$/)
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          const toCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, toCache));
          return response;
        }).catch(() => cached);
      })
    );
  }
  // Network-first for pages
  else {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
  }
});
