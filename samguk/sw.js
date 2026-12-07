// 삼국지 천하대결 전용 저장 장치. 이 게임 캐시(sgtd-)만 만진다. 버전은 samguk_dev/stamp_sw.py가 빌드 때 바꾼다.
// 그림·글꼴·동작 파일: 저장해 둔 것을 바로 씀(두 번째 실행부터 거의 받지 않음, 중국처럼 먼 접속에서 시작이 빨라짐)
// 게임 본문(html): 새 것을 먼저 받고, 4초 안에 안 오거나 끊기면 저장해 둔 것
const CACHE = 'sgtd-3f21cc6a78';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sgtd-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const isPage = u => u.pathname.endsWith('/') || u.pathname.endsWith('.html') || u.pathname.endsWith('.webmanifest');
const put = (r, res) => { if (res && res.status === 200 && res.type === 'basic') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)).catch(() => {}); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  const u = new URL(r.url); if (u.pathname.endsWith('/sw.js')) return;
  if (isPage(u)) {
    e.respondWith(new Promise(ok => { let done = false; const fb = () => caches.match(r).then(m => { if (!done && m) { done = true; ok(m); } });
      const t = setTimeout(fb, 4000);
      fetch(r, { cache: 'no-cache' }).then(res => { clearTimeout(t); put(r, res); if (!done) { done = true; ok(res); } })
        .catch(() => { clearTimeout(t); caches.match(r).then(m => { if (!done) { done = true; ok(m || Response.error()); } }); }); }));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => put(r, res))));
});
