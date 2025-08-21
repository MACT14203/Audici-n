// service-worker.js
const VERSION = 'cmp-auditions-v1.0.1';
const CORE_CACHE = VERSION + '-core';
const ASSETS_CACHE = VERSION + '-assets';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

const EXTERNAL_ASSETS = [
  'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;800&display=swap'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const core = await caches.open(CORE_CACHE);
    await core.addAll(CORE_ASSETS);
    const assets = await caches.open(ASSETS_CACHE);
    await assets.addAll(EXTERNAL_ASSETS);
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => ![CORE_CACHE, ASSETS_CACHE].includes(k)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  const isHTML = req.destination === 'document' || (req.headers.get('accept') || '').includes('text/html');
  if (isHTML && url.origin === location.origin) {
    event.respondWith(networkFirst(req));
    return;
  }
  event.respondWith(cacheFirst(req));
});

async function networkFirst(req){
  const cache = await caches.open(CORE_CACHE);
  try{
    const fresh = await fetch(req);
    cache.put(req, fresh.clone());
    return fresh;
  }catch(e){
    const cached = await cache.match(req);
    if(cached) return cached;
    return caches.match('./index.html');
  }
}

async function cacheFirst(req){
  const cacheName = (new URL(req.url).origin === location.origin) ? CORE_CACHE : ASSETS_CACHE;
  const cache = await caches.open(cacheName);
  const cached = await cache.match(req);
  if(cached) return cached;
  try{
    const fresh = await fetch(req, { credentials: 'omit' });
    cache.put(req, fresh.clone());
    return fresh;
  }catch(e){
    return cached || new Response('', {status: 504, statusText: 'offline'});
  }
}
