const CACHE_NAME = 'mamma-pastas-v2';
const urlsToCache = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './data/menu.json',
  './manifest.json',
  './assets/icono.png',
  './assets/imgs/logo-silueta.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response;
        }
        return fetch(event.request);
      })
  );
});
