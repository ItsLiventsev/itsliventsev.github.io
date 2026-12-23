// Offline cache for the site. Keep cache names scoped to this application.
const CACHE = 'itsliventsev-v78';
const RUNTIME_CACHE = CACHE + '-runtime';
const MAX_RUNTIME_ENTRIES = 120;
const PRECACHE = [
  '/', '/index.html', '/assets/offline.html',
  '/assets/tokens.css', '/assets/base.css', '/assets/pages.css', '/assets/home.css', '/assets/home-v19.css', '/assets/home-v19.js', '/assets/articles.css', '/assets/projects.css', '/assets/projects.js', '/assets/cases.css', '/assets/knowledge.css', '/assets/course.css',
  '/assets/shell.js', '/assets/search.js', '/assets/catalog.js', '/assets/feed.js', '/assets/home-reading.js',
  '/assets/search-index.json', '/assets/data/activity.json', '/articles/posts.json',
  '/assets/fonts/unbounded-cyrillic-wght.woff2', '/assets/fonts/unbounded-latin-wght.woff2',
  '/assets/fonts/golos-text-cyrillic-wght-normal.woff2', '/assets/fonts/golos-text-latin-wght-normal.woff2',
  '/assets/fonts/jetbrains-mono-cyrillic-wght.woff2', '/assets/fonts/jetbrains-mono-latin-wght.woff2',
  '/assets/fonts/media/onest-cyrillic-wght.woff2', '/assets/fonts/media/onest-latin-wght.woff2',
  '/assets/fonts/media/playfair-display-cyrillic-wght.woff2', '/assets/fonts/media/playfair-display-latin-wght.woff2',
  '/assets/fonts/media/playfair-display-italic-cyrillic-wght.woff2', '/assets/fonts/media/playfair-display-italic-latin-wght.woff2',
  '/assets/icons.svg', '/assets/route-field.svg', '/assets/favicon.svg', '/favicon.ico',
  '/projects.html', '/articles.html', '/blog.html', '/archive.html',
  '/stands/index.html', '/faq.html', '/sitemap.html', '/site.webmanifest',
  '/about.html', '/explainers.html', '/explainers/podseti.html', '/explainers/dhcp-dora.html', '/explainers/put-paketa.html',
  '/explainers/tag-8021q.html', '/explainers/tablitsa-marshrutov.html',
  '/assets/explainers.css', '/assets/explainers.js',
  '/assets/blog.css', '/assets/blog.js'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    Promise.allSettled(PRECACHE.map(url => cache.add(url)))
  ).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('itsliventsev-v') && key !== CACHE && key !== RUNTIME_CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

// Network first avoids serving a new document with obsolete scripts and styles.
// Cross-origin requests (including GitHub API) are left to the browser.
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok) {
        const copy = response.clone();
        await caches.open(RUNTIME_CACHE).then(async cache => {
          await cache.put(request, copy);
          const keys = await cache.keys();
          await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_RUNTIME_ENTRIES)).map(key => cache.delete(key)));
        }).catch(() => {});
      }
      return response;
    } catch (_) {
      const cache = await caches.open(CACHE);
      const runtime = await caches.open(RUNTIME_CACHE);
      const cached = await runtime.match(request) || await cache.match(request);
      if (cached) return cached;
      // HTML uses ?v= cache busters while the installation cache uses clean paths.
      if (url.pathname.startsWith('/assets/') && /\.(?:js|css)$/.test(url.pathname) && url.searchParams.has('v') && [...url.searchParams.keys()].every(key => key === 'v')) {
        const versionless = await cache.match(url.pathname);
        if (versionless) return versionless;
      }
      if (request.mode === 'navigate') {
        const offline = await cache.match('/assets/offline.html');
        if (offline) return offline;
      }
      // Never respond to an unavailable JS/CSS/image request with HTML.
      return new Response('Offline', { status: 503, statusText: 'Service Unavailable', headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'GET_CACHE_SIZE' && event.ports[0]) {
    event.waitUntil(Promise.all([caches.open(CACHE), caches.open(RUNTIME_CACHE)]).then(cs => Promise.all(cs.map(cache => cache.keys()))).then(keys => event.ports[0].postMessage({count: keys[0].length + keys[1].length})));

  }
  if (event.data && event.data.type === 'CLEAR_CACHE' && event.ports[0]) {
    event.waitUntil(caches.delete(RUNTIME_CACHE).then(() => event.ports[0].postMessage({cleared: true}))); // Keep the offline shell available.
  }
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
