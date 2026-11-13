'use strict';
/* Edition 15 — service worker for push notifications only (no offline caching, so it can never serve stale pages). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = {body: e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(d.title || 'NEVIQUE', {
    body: d.body || 'New pieces have arrived.',
    icon: '/assets/icon-192.png',
    badge: '/assets/icon-192.png',
    image: d.image,
    tag: d.tag || 'nv-drop',
    data: {url: d.url || '/'},
    actions: [{action: 'open', title: 'Shop now'}]
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const path = String((e.notification.data && e.notification.data.url) || '/');
  const url = new URL(path.startsWith('/') && !path.startsWith('//') ? path : '/', self.location.origin);
  url.searchParams.set('utm_source', 'push');
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    const open = list.find(c => c.url.startsWith(self.location.origin) && 'focus' in c);
    if (open) return open.navigate(url.href).then(c => (c || open).focus());
    return self.clients.openWindow(url.href);
  }));
});
