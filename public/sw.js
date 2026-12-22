const CACHE = 'echonix-collection-v13-react';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(['/', '/index.html', '/data.json', '/manifest.json', '/icon.svg']))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('echonix-collection-') && k !== CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = req.url || '';

  // Never intercept non-GET, Vite dev/HMR, or Google Apps Script API / redirect calls
  if (
    req.method !== 'GET' ||
    url.includes('script.google.com') ||
    url.includes('script.googleusercontent.com') ||
    url.includes('/@vite') ||
    url.includes('/@react-refresh') ||
    url.includes('/@id/') ||
    url.includes('/@fs/') ||
    url.includes('/node_modules/') ||
    url.includes('/src/') ||
    url.includes('token=')
  ) {
    return;
  }

  // Network-first for navigations & bundles (falls back to cached /index.html on SPA routes)
  if (req.mode === 'navigate' || url.endsWith('.html') || url.includes('/assets/')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => (req.mode === 'navigate' ? caches.match('/index.html') : caches.match(req)))
    );
    return;
  }

  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
