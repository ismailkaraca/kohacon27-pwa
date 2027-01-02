const CACHE_NAME = 'kohacon27-shell-v40';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest?v=2',
  '/kohacon27-header-logo.png',
  '/kohacon27-header-logo-dark.png',
  '/icons/app-icon-192-red.png',
  '/icons/app-icon-512-red.png',
  '/icons/app-icon-512-maskable-red.png',
  '/icons/apple-touch-icon-red.png',
  '/icons/notif-icon-192.png',
  '/icons/notif-badge-96.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Skip auth, cloud APIs, and cross-origin SDK endpoints
  if (
    url.pathname.startsWith('/__/auth') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('gstatic.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('firebaseapp.com') ||
    url.hostname.includes('identitytoolkit')
  ) {
    return;
  }

  // Only cache public bootstrap; never cache admin or push API endpoints
  if (url.pathname.startsWith('/api/')) {
    if (url.pathname.startsWith('/api/public/bootstrap')) {
      event.respondWith(
        fetch(request)
          .then((res) => {
            if (res && res.status === 200) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return res;
          })
          .catch(() => caches.match(request))
      );
    }
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Never intercept stateless contact card pages or vCard downloads
  if (url.pathname === '/card' || url.pathname.startsWith('/card/') || url.pathname === '/card.vcf') return;

  // Network-first for HTML navigations, manifest, and icons so updates & new logos reflect immediately
  if (
    request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname === '/index.html' ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname.startsWith('/icons/')
  ) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            const key = request.mode === 'navigate' ? '/index.html' : request;
            caches.open(CACHE_NAME).then((cache) => cache.put(key, clone));
          }
          return res;
        })
        .catch(() =>
          caches.match(request).then((c) => c || (request.mode === 'navigate' ? caches.match('/index.html') : undefined))
        )
    );
    return;
  }

  // Stale-while-revalidate for static assets (/assets/*)
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'KohaCon27 İstanbul',
    body: 'Yeni bir konferans duyurusu yayınlandı.',
    tag: 'kohacon27-alert',
    url: '/',
    targetTab: '',
    targetSessionId: '',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || payload.body,
        tag: parsed.tag || payload.tag,
        url: parsed.url || '/',
        targetTab: parsed.targetTab || '',
        targetSessionId: parsed.targetSessionId || '',
      };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/notif-icon-192.png',
      badge: '/icons/notif-badge-96.png',
      tag: payload.tag,
      renotify: true,
      data: {
        url: payload.url,
        targetTab: payload.targetTab,
        targetSessionId: payload.targetSessionId,
      },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({
            type: 'kc27-open-announcements',
            targetTab: data.targetTab || '',
            targetSessionId: data.targetSessionId || '',
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
