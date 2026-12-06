/* 뱀브야구단 출석 — 서비스워커 (푸시 알림 · 오프라인) */
importScripts('config.js');
const C = self.APP_CONFIG || {};
const CACHE = 'bamb-v14';
const ASSETS = ['./', 'index.html', 'app.js', 'style.css', 'config.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/badge-72.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 화면 파일: 네트워크 우선(업데이트 바로 반영), 끊기면 캐시
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((r) => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});

// 푸시 수신
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  const opts = {
    body: d.body || '',
    tag: d.tag || 'bamb',
    renotify: true,
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-72.png',
    data: { url: d.url || './', token: d.token, game: d.game },
  };
  // 안드로이드: 알림에서 바로 참석/불참 (아이폰은 탭하면 앱이 열림)
  if (d.actions && d.token && d.game) {
    opts.actions = [{ action: 'yes', title: '🙋 참석' }, { action: 'no', title: '🙅 불참' }];
  }
  e.waitUntil(self.registration.showNotification(d.title || '⚾ 뱀브야구단', opts));
});

async function quickVote(data, status) {
  const h = { 'Content-Type': 'application/json', apikey: C.SUPABASE_KEY };
  if (String(C.SUPABASE_KEY).startsWith('eyJ')) h.Authorization = 'Bearer ' + C.SUPABASE_KEY;
  const r = await fetch(`${C.SUPABASE_URL}/rest/v1/rpc/cast_vote`, {
    method: 'POST', headers: h,
    body: JSON.stringify({ p_token: data.token, p_game: data.game, p_status: status }),
  });
  if (!r.ok) throw new Error(String(r.status));
}

async function openApp(url) {
  const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const c of all) {
    if (c.url.startsWith(self.registration.scope)) {
      await c.focus();
      try { await c.navigate(url); } catch {}
      return;
    }
  }
  await self.clients.openWindow(url);
}

self.addEventListener('notificationclick', (e) => {
  const data = e.notification.data || {};
  e.notification.close();
  if (e.action === 'yes' || e.action === 'no') {
    e.waitUntil(quickVote(data, e.action)
      .then(() => self.registration.showNotification(e.action === 'yes' ? '✅ 참석으로 응답했어요' : '👌 불참으로 응답했어요',
        { body: '변경은 앱에서 할 수 있어요', tag: 'voted', icon: 'icons/icon-192.png', badge: 'icons/badge-72.png', data }))
      .catch(() => openApp(data.url || './')));
    return;
  }
  e.waitUntil(openApp(data.url || './'));
});

// 브라우저가 구독을 갱신한 경우 다시 저장
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    all.forEach((c) => c.postMessage('resubscribe'));
  })());
});
