const CACHE_NAME = 'ooduaverse-cultural-cache-v1';
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/favicon.ico',
];

// Install Event: Pre-cache static shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Pre-caching core application shell');
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event: Clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[Service Worker] Removing outdated cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event: Implement Stale-While-Revalidate & Cache-First Strategies
self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url);

  // Bypass caching for live Gemini API, Firebase Auth, and other interactive server endpoints
  if (
    requestUrl.origin !== self.location.origin ||
    event.request.method !== 'GET' ||
    requestUrl.pathname.startsWith('/api/') ||
    requestUrl.pathname.includes('identitytoolkit') ||
    requestUrl.pathname.includes('firestore.googleapis.com')
  ) {
    // Network only for dynamic third party APIs
    return;
  }

  // Handle local app files, static media assets, styles, scripts and fonts
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.match(event.request).then((cachedResponse) => {
        // Fetch from network as a background sync / updates check
        const fetchPromise = fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse.status === 200) {
              // Store fresh copy in cache for next load
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch((err) => {
            console.warn('[Service Worker] Fetch failed, serving cached fallback if available:', err);
            // If offline and request is index.html/navigation, ensure we serve cached root
            if (event.request.mode === 'navigate') {
              return cache.match('/index.html') || cache.match('/');
            }
          });

        // Return cached response instantly (fast loading/offline), or wait for network if not cached
        return cachedResponse || fetchPromise;
      });
    })
  );
});

// Communication with Client
self.addEventListener('message', (event) => {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});
