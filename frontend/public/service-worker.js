const CACHE_NAME = 'lwasiva-net-v4-public-only';
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/app-icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Never intercept/cache authenticated requests, API responses or other hosts.
  if (request.method !== 'GET' || request.headers.has('Authorization') ||
      url.origin !== self.location.origin || url.pathname === '/api' || url.pathname.startsWith('/api/')) return;
  const isNavigation = request.mode === 'navigate';
  const isAsset = APP_SHELL.includes(url.pathname) || url.pathname.startsWith('/assets/');
  if (!isNavigation && !isAsset) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic' && !/no-store|private/i.test(response.headers.get('Cache-Control') || '')) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (isNavigation) {
        const shell = await caches.match('/');
        if (shell) return shell;
      }
      return Response.error();
    }
  })());
});

self.addEventListener('push', (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {
    payload = { body: event.data?.text() || 'Nouvelle notification LWASIVA_NET' };
  }

  const title = payload.title || 'LWASIVA_NET';
  const options = {
    body: payload.body || 'Vous avez une nouvelle notification.',
    icon: payload.icon || '/app-icon.svg',
    badge: payload.badge || '/app-icon.svg',
    tag: payload.tag || 'lwasiva-net-notification',
    renotify: true,
    requireInteraction: Boolean(payload.requireInteraction),
    data: {
      url: payload.url || '/'
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url || '/', self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existingClient = clients.find((client) => client.url.startsWith(self.location.origin));
      if (existingClient) {
        existingClient.navigate(targetUrl);
        return existingClient.focus();
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
