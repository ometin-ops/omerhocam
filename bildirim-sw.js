// Telefona gelen talep bildirimlerini gösterir (yalnızca /bildirim sayfası için)
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data.json(); } catch { /* boş bildirim */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(m.baslik || 'Yeni talep', { body: m.metin || '', icon: '/logo-simge.png', badge: '/logo-simge.png', lang: 'tr', data: { url: '/bildirim' } }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.forEach(c => c.postMessage('yenile'))),
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow('/bildirim')));
});
