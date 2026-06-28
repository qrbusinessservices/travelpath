/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this file exists:
 * The service worker stores the application shell after a successful visit so
 * the navigator can reopen when the facility has weak connectivity. JSON data
 * is requested from the network first so corrected floor plans are not hidden
 * behind an old cache, with the cached copy used only as a fallback.
 */

const CACHE_VERSION = 'premsingh-coventry-navigator-v1.7.0';
const APP_SHELL = [
  './',
  './index.html',
  './offline.html',
  './admin.html',
  './manifest.webmanifest',
  './css/base.css',
  './css/components.css',
  './css/responsive.css',
  './css/print.css',
  './js/app.js',
  './js/utils.js',
  './js/office-hours.js',
  './js/storage.js',
  './js/unit-parser.js',
  './js/dijkstra.js',
  './js/graph-builder.js',
  './js/instructions.js',
  './js/speech.js',
  './js/map-renderer.js',
  './js/access-animator.js',
  './js/ui.js',
  './js/pwa.js',
  './js/admin.js',
  './data/facility.json',
  './data/unit-rules.json',
  './data/floor1.json',
  './data/floor2.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './maps/floor1-reference.svg',
  './maps/floor2-reference.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('premsingh-coventry-navigator-') && key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return cache.match(request);
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok && request.method === 'GET') {
    const cache = await caches.open(CACHE_VERSION);
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      networkFirst(request).then((response) => response || caches.match('./offline.html'))
    );
    return;
  }

  if (url.pathname.endsWith('.json')) {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(cacheFirst(request));
});
