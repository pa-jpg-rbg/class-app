/* 학급관리 앱 서비스 워커 — [공유 → 학급관리] 받기만 함 (화면 파일은 캐시하지 않음: 늘 최신 화면)
 * 공유된 글은 이 폰의 캐시 'cls-share' 에 잠깐 넣고 화면을 #share 로 엶 → 화면(sms.part.js)이 꺼내고 바로 지움.
 * 글은 서버(GitHub·Apps Script)로 가지 않음. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'POST' || u.origin !== location.origin || !u.pathname.endsWith('/share')) return;
  e.respondWith((async () => {
    const back = new URL('./#share', self.registration.scope).href;
    try {
      const f = await e.request.formData();
      const d = { title: String(f.get('title') || ''), text: String(f.get('text') || ''), url: String(f.get('url') || ''), t: Date.now() };
      const c = await caches.open('cls-share');
      await c.put(new URL('share-data', self.registration.scope).href, new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } }));
    } catch (err) {}
    return Response.redirect(back, 303);
  })());
});

/* 교시 대기 알림 (2026-12-04): PC 폰 비서가 1시간마다 빈 푸시를 보냄 → 고정 문구로 상태창 알림(이름·내용은 오지 않음).
 * 누르면 학급앱 출결 입력 탭(교시 대기 카드)을 엶. */
self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('교시 넣을 학생이 있어요', {
    body: '지각·조퇴 카드에서 교시를 눌러 저장하세요.', tag: 'cls-pend', renotify: true,
    icon: new URL('icon-192.png', self.registration.scope).href, badge: new URL('icon-192.png', self.registration.scope).href,
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./#go=att', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.startsWith(self.registration.scope));
    if (w) return w.navigate(url).then(x => (x || w).focus()).catch(() => w.focus());
    return self.clients.openWindow(url);
  }));
});
