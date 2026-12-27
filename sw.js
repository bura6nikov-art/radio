const CACHE_PREFIX = 'svetly-ether-';
const CACHE_NAME = CACHE_PREFIX + 'v37';
const APP_ROOT = new URL('./', self.registration.scope);
const INDEX_URL = new URL('index.html', APP_ROOT).href;
const MANIFEST_URL = new URL('manifest.json', APP_ROOT).href;
const BIBLE_DATA_URL = new URL('bible-data.js', APP_ROOT).href;
const READER_FONTS_URL = new URL('reader-fonts.css', APP_ROOT).href;
const APP_URLS = [INDEX_URL, MANIFEST_URL, BIBLE_DATA_URL, READER_FONTS_URL];

function putCache(key, response) {
  return caches.open(CACHE_NAME)
    .then(cache => cache.put(key, response.clone()))
    .catch(() => {});
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => Promise.all(
        cacheNames
          .filter(cacheName => cacheName.startsWith(CACHE_PREFIX) && cacheName !== CACHE_NAME)
          .map(cacheName => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const isAppEntry = url.href === INDEX_URL || url.href === APP_ROOT.href;
          if (isAppEntry && response && response.ok && response.type === 'basic') {
            return putCache(INDEX_URL, response).then(() => response);
          }
          return response;
        })
        .catch(() => caches.match(INDEX_URL))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response && response.status === 200 && response.type === 'basic') {
          return putCache(request, response).then(() => response);
        }
        return response;
      });
    })
  );
});
