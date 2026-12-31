const CACHE_NAME = 'rheum-qbank-v126';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './data/sessions.js',
  './data/q-1401-bahman.js',
  './data/q-1401-mehr.js',
  './data/q-1400-bahman.js',
  './data/q-1400-mehr.js',
  './data/q-1400-mordad.js',
  './data/q-1399-mordad.js',
  './data/q-1398-tir.js',
  './data/q-1396-mehr.js',
  './data/lectures.js',
  './data/lec-immune-review.js',
  './data/lec-approach.js',
  './data/lec-lbp.js',
  './data/lec-oa.js',
  './data/lec-np.js',
  './data/lec-ra.js',
  './data/lec-fibromyalgia.js',
  './data/lec-periarticular.js',
  './data/lec-spondyloarthritis.js',
  './data/lec-osteoporosis.js',
  './data/lec-crystalopathy.js',
  './data/lec-vasculitis-large-behcet.js',
  './data/lec-vasculitis-small-medium.js',
  './data/lec-lupus.js',
  './data/lec-lupus-2.js',
  './data/lec-scleroderma.js',
  './data/lec-myopathy.js'
];

function isHtmlMismatch(url, res) {
  if (!res) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const p = url.pathname;
  if ((p.endsWith('.js') || p.endsWith('.json') || p.endsWith('.webmanifest') || p.endsWith('.css')) && ct.includes('text/html')) {
    return true;
  }
  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(PRECACHE_URLS.map((u) => {
        const reqUrl = new URL(u, self.location.href);
        return fetch(reqUrl.href, { cache: 'no-cache' }).then((res) => {
          if (res && res.ok && !isHtmlMismatch(reqUrl, res)) {
            return cache.put(reqUrl.href, res);
          }
        }).catch(() => {});
      })))
      .then(() => self.skipWaiting())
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
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.endsWith('/sw.js')
  ) {
    return;
  }
  if (req.mode === 'navigate') {
    const scopeUrl = (self.registration && self.registration.scope) || new URL('./', self.location.href).href;
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(scopeUrl, copy));
          }
          return res;
        })
        .catch(() => caches.match(scopeUrl, { ignoreSearch: true }).then((r) => r || caches.match(new URL('./index.html', self.location.href).href)))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached && !isHtmlMismatch(url, cached)) {
        fetch(req).then((res) => {
          if (res && res.status === 200 && !isHtmlMismatch(url, res)) {
            caches.open(CACHE_NAME).then((cache) => cache.put(req, res.clone()));
          }
        }).catch(() => {});
        return cached;
      }
      return fetch(req).then((res) => {
        if (res && res.status === 200 && !isHtmlMismatch(url, res)) {
          caches.open(CACHE_NAME).then((cache) => cache.put(req, res.clone()));
        }
        return res;
      });
    })
  );
});
