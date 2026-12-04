/* 링구아 시티 오프라인 장치: 자기 폴더·자기 캐시(lingua-)만 다룬다 */
const CACHE = 'lingua-v2';
const FILES = ['./', 'index.html', 'style.css?v=2', 'js/core.js?v=2', 'js/art.js?v=2', 'js/screens.js?v=2', 'js/main.js?v=2', 'data/words.json', 'data/scenes.json', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lingua-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.pathname.includes('/lingua/')) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
