/* رزق — Service Worker
   تخزين مؤقت للتطبيق كامل عشان يشتغل بدون إنترنت */
var CACHE = 'rizq-v1.0.0';
var ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/styles.css',
  './assets/app.js',
  './assets/fonts/fonts.css',
  './assets/fonts/tajawal-400-arabic.woff2',
  './assets/fonts/tajawal-500-arabic.woff2',
  './assets/fonts/tajawal-700-arabic.woff2',
  './assets/fonts/tajawal-800-arabic.woff2',
  './assets/fonts/tajawal-400-latin.woff2',
  './assets/fonts/tajawal-500-latin.woff2',
  './assets/fonts/tajawal-700-latin.woff2',
  './assets/fonts/tajawal-800-latin.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon.svg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(ASSETS).catch(function () { /* تجاهل الأصول الناقصة */ });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) {
        // تحديث في الخلفية
        fetch(req).then(function (res) {
          if (res && res.status === 200) caches.open(CACHE).then(function (c) { c.put(req, res.clone()); });
        }).catch(function () { });
        return hit;
      }
      return fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () { });
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504 });
      });
    })
  );
});
