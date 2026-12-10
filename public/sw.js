const CACHE = 'hermy-shell-v1';
const OFFLINE_URL = '/offline.html';
self.addEventListener('install', (event) => { event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([OFFLINE_URL, '/manifest.json', '/icon-192.png']))); self.skipWaiting(); });
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (event) => { if (event.request.method !== 'GET') return; event.respondWith(fetch(event.request).catch(() => caches.match(event.request).then((cached) => cached || caches.match(OFFLINE_URL)))); });
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: '헤르미', body: '오늘의 미션이 도착했어요.' };
  event.waitUntil(self.registration.showNotification(data.title || '헤르미', { body: data.body, icon: '/icon-192.png', badge: '/icon-192.png', data: { goalId: data.goalId || '' } }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const goalId = event.notification.data?.goalId;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => { const target = goalId ? `/?goal=${encodeURIComponent(goalId)}` : '/'; const existing = windows[0]; if (existing) { existing.focus(); existing.navigate(target); } else clients.openWindow(target); }));
});
