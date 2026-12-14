/* Content-free "new message" notifications. Nothing here can read a message. */
const DB = 'nk-push';
const STORE = 'kv';

function db() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getUrl() {
  try {
    const d = await db();
    return await new Promise((resolve) => {
      const r = d.transaction(STORE).objectStore(STORE).get('manageUrl');
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  event.waitUntil(
    self.registration.showNotification('New message in your inbox', {
      body: 'Open your inbox to read it.',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'inbox-new',
      renotify: true,
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const url = (await getUrl()) || '/inbox';
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const target = new URL(url, self.location.origin);
      for (const c of all) {
        if (c.url.split('#')[0] === target.href.split('#')[0] && 'focus' in c) return c.focus();
      }
      return self.clients.openWindow(url);
    })(),
  );
});
