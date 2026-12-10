self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: '헤르미', body: '오늘의 미션이 도착했어요.' };
  event.waitUntil(self.registration.showNotification(data.title || '헤르미', { body: data.body, icon: '/icon-192.png', badge: '/icon-192.png', data: { goalId: data.goalId || '' } }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const goalId = event.notification.data?.goalId;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => { const target = goalId ? `/?goal=${encodeURIComponent(goalId)}` : '/'; const existing = windows[0]; if (existing) { existing.focus(); existing.navigate(target); } else clients.openWindow(target); }));
});
