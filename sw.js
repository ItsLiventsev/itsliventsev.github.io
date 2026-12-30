// Offline cache for the site. Keep cache names scoped to this application.
const CACHE = 'itsliventsev-v127';
const RUNTIME_CACHE = CACHE + '-runtime';
const MATERIALS_CACHE = CACHE + '-materials';
const MAX_RUNTIME_ENTRIES = 120;
// РЎРµС‚СЊ РјРѕР¶РµС‚ В«Р·Р°РІРёСЃРЅСѓС‚СЊВ» Р±РµР· РѕС€РёР±РєРё: С‡РµСЂРµР· 4 СЃ РѕС‚РґР°С‘Рј РєСЌС€ РёР»Рё offline.html.
const NETWORK_TIMEOUT_MS = 4000;
function fetchWithTimeout(request) {
  if (typeof AbortController !== 'function') return fetch(request);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}
// РњРёРЅРёРјР°Р»СЊРЅРѕРµ СЏРґСЂРѕ РґР»СЏ РѕС„Р»Р°Р№РЅР°: РѕР±РѕР»РѕС‡РєР°, С‚РµРјР° РґРѕ СЃС‚РёР»РµР№, С€СЂРёС„С‚С‹, РёРєРѕРЅРєРё Рё
// СЃС‚СЂР°РЅРёС†Р°-Р·Р°РіР»СѓС€РєР°. РћСЃС‚Р°Р»СЊРЅС‹Рµ СЃС‚СЂР°РЅРёС†С‹ Рё Р°СЃСЃРµС‚С‹ РїРѕРїР°РґР°СЋС‚ РІ СЂР°РЅС‚Р°Р№Рј-РєСЌС€ РїРѕСЃР»Рµ
// РїРµСЂРІРѕРіРѕ РІРёР·РёС‚Р°; РєР»СЋС‡РµРІС‹Рµ СЂР°Р·РґРµР»С‹ РґРѕРіСЂСѓР¶Р°СЋС‚СЃСЏ С„РѕРЅРѕРІРѕР№ РїСЂРµРґР·Р°РіСЂСѓР·РєРѕР№ РЅРёР¶Рµ.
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
// РџРѕСЃР»Рµ РїРµСЂРІРѕРіРѕ РІРёР·РёС‚Р° С„РѕРЅРѕРІРѕ РїРѕРґРіСЂСѓР¶Р°РµРј РѕСЃРЅРѕРІРЅС‹Рµ СЂР°Р·РґРµР»С‹ Рё РёС… СЃР»РѕРё, С‡С‚РѕР±С‹ РѕРЅРё
// РѕС‚РєСЂС‹РІР°Р»РёСЃСЊ РѕС„Р»Р°Р№РЅ: Р›РµРЅС‚Р°, РњР°С‚РµСЂРёР°Р»С‹, С…Р°Р±С‹ РїСЂР°РєС‚РёРєРё Рё С‚РµРѕСЂРёРё, СЃР»РѕРІР°СЂСЊ Рё
// Р»С‘РіРєРёР№ РїРѕРёСЃРєРѕРІС‹Р№ РёРЅРґРµРєСЃ (С‡Р°РЅРєРё РїРѕР»РЅРѕРіРѕ С‚РµРєСЃС‚Р° РЅРµ РїСЂРµРєРµС€РёСЂСѓРµРј вЂ” РѕРЅРё РїРѕРїР°РґР°СЋС‚
// РІ СЂР°РЅС‚Р°Р№Рј-РєСЌС€ РїСЂРё РїРµСЂРІРѕРј РїРѕРёСЃРєРµ).
const OFFLINE_PREFETCH = [
  '/feed.html', '/feed/page/2.html', '/assets/feed.css', '/assets/feed-page.js',
  '/articles.html', '/assets/materials.css', '/assets/materials.js',
  '/assets/ui-kit.css', '/assets/mt-toast.js',
  '/assets/ui-components.css', '/assets/ui-components.js',
  '/assets/progress.js', '/assets/lab-assistant.js',
  '/stands/index.html', '/stands/methodology.html', '/stands/glossary.html', '/explainers/index.html',
  '/assets/course.css', '/assets/course-cabinet.css', '/assets/course-lab.css', '/assets/course-editor.css', '/assets/course-widgets.css', '/assets/cabinet-widgets.css', '/assets/forms-dialogs.css', '/assets/workbench.css', '/assets/course-hub.css', '/assets/course-hub-cab.css',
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
      /* РљР°С‚Р°Р»РѕРі РІРёРґР° /formulyar/ Р±РµР· Р·Р°РІРµСЂС€Р°СЋС‰РµРіРѕ index.html: РІ РїСЂРµРєРµС€Рµ Рё
         РїСЂРµРґР·Р°РіСЂСѓР·РєРµ СЃС‚СЂР°РЅРёС†С‹ Р»РµР¶Р°С‚ СЏРІРЅС‹Рј С„Р°Р№Р»РѕРј /formulyar/index.html. */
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





