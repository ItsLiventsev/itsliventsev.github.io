// Offline cache for the site. Keep cache names scoped to this application.
const CACHE = 'itsliventsev-v96';
const RUNTIME_CACHE = CACHE + '-runtime';
const MATERIALS_CACHE = CACHE + '-materials';
const MAX_RUNTIME_ENTRIES = 120;
// Сеть может «зависнуть» без ошибки: через 4 с отдаём кэш или offline.html.
const NETWORK_TIMEOUT_MS = 4000;
function fetchWithTimeout(request) {
  if (typeof AbortController !== 'function') return fetch(request);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}
// Минимальное ядро для офлайна: оболочка, тема до стилей, шрифты, иконки и
// страница-заглушка. Остальные страницы и ассеты попадают в рантайм-кэш после
// первого визита; ключевые разделы догружаются фоновой предзагрузкой ниже.
const PRECACHE = [
  '/', '/assets/offline.html',
  '/assets/theme-init.js',
  '/assets/home-v19.css', '/assets/home-v19.js', '/assets/sw-register.js',
  '/assets/global-search.css', '/assets/global-search.js',
  '/assets/fonts/golos-text-cyrillic-wght-normal.woff2', '/assets/fonts/golos-text-latin-wght-normal.woff2',
  '/assets/fonts/unbounded-cyrillic-wght.woff2', '/assets/fonts/unbounded-latin-wght.woff2',
  '/assets/icons.svg', '/assets/favicon.svg', '/favicon.ico', '/site.webmanifest',
  '/assets/icon-192.png', '/assets/icon-512.png', '/assets/apple-touch-icon.png'
];
// После первого визита фоново подгружаем основные разделы и их слои, чтобы они
// открывались офлайн: Лента, Материалы, хабы практики и теории, словарь и
// лёгкий поисковый индекс (чанки полного текста не прекешируем — они попадают
// в рантайм-кэш при первом поиске).
const OFFLINE_PREFETCH = [
  '/feed.html', '/feed/page/2.html', '/assets/feed.css', '/assets/feed-page.js',
  '/articles.html', '/assets/materials.css', '/assets/materials.js',
  '/assets/ui-kit.css', '/assets/mt-toast.js',
  '/stands/index.html', '/stands/methodology.html', '/stands/glossary.html', '/explainers/index.html',
  '/assets/course.css', '/assets/course-app.css', '/assets/course-hub.css', '/assets/course-hub-cab.css',
  '/assets/glossary.js', '/assets/explainers.css', '/assets/theory.js',
  '/assets/projects.css', '/assets/projects.js', '/assets/dom-kit.js', '/assets/stands.js',
  '/formulyar/index.html', '/assets/formulyar.css', '/assets/formulyar.js',
  '/assets/search-index.json', '/assets/search/manifest.json'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    Promise.allSettled(PRECACHE.map(url => cache.add(url)))
  ).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('itsliventsev-v') && key !== CACHE && key !== RUNTIME_CACHE && key !== MATERIALS_CACHE).map(key => caches.delete(key))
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
      const response = await fetchWithTimeout(request);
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
      const materials = await caches.open(MATERIALS_CACHE);
      let cached = await runtime.match(request) || await cache.match(request) || await materials.match(request);
      if (!cached && request.mode === 'navigate' && url.pathname === '/index.html') cached = await cache.match('/');
      /* Каталог вида /formulyar/ без завершающего index.html: в прекеше и
         предзагрузке страницы лежат явным файлом /formulyar/index.html. */
      if (!cached && request.mode === 'navigate' && url.pathname.endsWith('/')) {
        cached = await runtime.match(url.pathname + 'index.html') || await cache.match(url.pathname + 'index.html');
      }
      if (!cached) {
        // HTML uses ?v= cache busters while the installation cache uses clean paths.
        if (url.pathname.startsWith('/assets/') && /\.(?:js|css)$/.test(url.pathname) && url.searchParams.has('v') && [...url.searchParams.keys()].every(key => key === 'v')) {
          cached = await runtime.match(url.pathname) || await cache.match(url.pathname);
        }
      }
      if (cached) return cached;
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
    event.waitUntil(Promise.all([caches.open(CACHE), caches.open(RUNTIME_CACHE), caches.open(MATERIALS_CACHE)]).then(cs => Promise.all(cs.map(cache => cache.keys()))).then(keys => event.ports[0].postMessage({count: keys[0].length + keys[1].length + keys[2].length})));

  }
  if (event.data && event.data.type === 'CLEAR_CACHE' && event.ports[0]) {
    event.waitUntil(caches.delete(RUNTIME_CACHE).then(() => event.ports[0].postMessage({cleared: true}))); // Keep the offline shell available.
  }
  if (event.data && event.data.type === 'SAVE_MATERIAL' && Array.isArray(event.data.urls) && event.ports[0]) {
    event.waitUntil((async () => {
      const cache = await caches.open(MATERIALS_CACHE);
      const saved = [], failed = [];
      for (const raw of event.data.urls) {
        try {
          const url = new URL(raw, location.origin).href;
          const res = await fetch(url, { credentials: 'same-origin' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          await cache.put(url, res.clone());
          saved.push(url);
        } catch (error) {
          failed.push(raw);
        }
      }
      event.ports[0].postMessage({ ok: failed.length === 0, saved, failed });
    })());
  }
  if (event.data && event.data.type === 'PREFETCH_OFFLINE') {
    event.waitUntil((async () => {
      const cache = await caches.open(RUNTIME_CACHE);
      const cached = [], failed = [];
      await Promise.all(OFFLINE_PREFETCH.map(async raw => {
        try {
          const url = new URL(raw, location.origin).href;
          if (await cache.match(url)) { cached.push(url); return; }
          const res = await fetch(url, { credentials: 'same-origin' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          await cache.put(url, res.clone());
          cached.push(url);
        } catch (error) { failed.push(raw); }
      }));
      if (event.ports[0]) event.ports[0].postMessage({ ok: failed.length === 0, cached, failed });
    })());
  }
  if (event.data && event.data.type === 'GET_SAVED_MATERIALS' && event.ports[0]) {
    event.waitUntil(caches.open(MATERIALS_CACHE).then(cache => cache.keys()).then(keys => event.ports[0].postMessage({ ok: true, saved: keys.map(key => key.url) })));
  }
  if (event.data && event.data.type === 'REMOVE_MATERIAL' && event.data.url && event.ports[0]) {
    event.waitUntil(caches.open(MATERIALS_CACHE).then(cache => cache.delete(new URL(event.data.url, location.origin).href)).then(() => event.ports[0].postMessage({ ok: true })));
  }
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
