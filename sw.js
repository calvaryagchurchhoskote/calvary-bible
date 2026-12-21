'use strict';
/* Calvary Bible service worker.
   Navigation: network-first so new versions apply quickly, cache fallback
   offline. App shell assets: cache-first (versioned ?v= URLs).
   Scripture API (bible.helloao.org): cache-first, then network —
   chapter JSON is immutable, so opened chapters work offline. */

var SHELL_CACHE = 'calvary-bible-shell-v18';
var API_CACHE = 'calvary-bible-scripture-v1';
var SHELL_FILES = [
  './',
  'index.html',
  'styles.css?v=18',
  'app.js?v=18',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(function (cache) { return cache.addAll(SHELL_FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== SHELL_CACHE && key !== API_CACHE) return caches.delete(key);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;

  if (url.hostname === 'bible.helloao.org') {
    event.respondWith(
      caches.open(API_CACHE).then(function (cache) {
        return cache.match(event.request).then(function (cached) {
          if (cached) return cached;
          return fetch(event.request).then(function (response) {
            if (response && response.ok) cache.put(event.request, response.clone());
            return response;
          });
        });
      })
    );
    return;
  }

  if (url.origin === self.location.origin &&
      /\/admin(\.html|\.js|\.css)?$/.test(url.pathname)) {
    /* Admin panel: network-first, never serve stale cached admin/data UI. */
    event.respondWith(fetch(event.request).catch(function () {
      return caches.match(event.request, { ignoreSearch: true });
    }));
    return;
  }

  if (url.origin === self.location.origin) {
    if (event.request.mode === 'navigate') {
      /* Network-first navigation: fresh HTML (and its ?v= assets) wins,
         cached index only when offline. */
      event.respondWith(
        fetch(event.request).then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(SHELL_CACHE).then(function (cache) {
              cache.put('index.html', copy);
            });
          }
          return response;
        }).catch(function () {
          return caches.match('index.html', { ignoreSearch: true });
        })
      );
      return;
    }
    event.respondWith(
      caches.match(event.request).then(function (cached) {
        if (cached) return cached;
        return fetch(event.request).then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(SHELL_CACHE).then(function (cache) { cache.put(event.request, copy); });
          }
          return response;
        });
      })
    );
  }
});
