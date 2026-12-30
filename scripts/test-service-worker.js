'use strict';
// Run with Node 18+: node scripts/test-service-worker.js
// Версия кэша и список старых кэшей берутся из sw.js, поэтому апдейт версии
// не требует правок в тесте; документы не должны фиксировать номер вовсе.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const listeners = {};
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const swSource = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
/* Номер кэша, старые версии и пары «-runtime» выводятся из самого sw.js:
   раньше здесь лежал список из сорока имён и три места с текущей версией,
   которые приходилось править при каждом апдейте. */
const current = Number((swSource.match(/CACHE = 'itsliventsev-v(\d+)'/) || [])[1]);
assert(Number.isFinite(current) && current > 0, 'sw.js должен объявлять CACHE = itsliventsev-vNN');
const CURRENT_CACHE = 'itsliventsev-v' + current;
const RUNTIME_CACHE = CURRENT_CACHE + '-runtime';
const stores = new Map([['unrelated-app', new Map()]]);
for (let version = 1; version < current; version += 1) {
  stores.set('itsliventsev-v' + version, new Map());
  stores.set('itsliventsev-v' + version + '-runtime', new Map());
}
stores.set(CURRENT_CACHE, new Map());
stores.set(RUNTIME_CACHE, new Map());
const normalize = request => new URL(typeof request === 'string' ? request : request.url, 'https://site.test').href;
const caches = {
  async open(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      async add(url) { if (url === '/faq.html') throw Error('unavailable'); store.set(normalize(url), new Response(url)); },
      async put(request, response) { store.set(normalize(request), response); },
      async match(request) { const value = store.get(normalize(request)); return value && value.clone(); },
      async keys() { return [...store.keys()].map(url => ({ url })); },
      async delete(request) { return store.delete(normalize(request)); }
    };
  },
  async keys() { return [...stores.keys()]; },
  async delete(name) { return stores.delete(name); }
};
let network = async () => { throw Error('offline'); };
let skipped = false, claimed = false;
const self = { addEventListener(type, fn) { listeners[type] = fn; }, skipWaiting() { skipped = true; }, clients: { claim() { claimed = true; } } };
vm.runInNewContext(fs.readFileSync('sw.js', 'utf8'), { self, caches, URL, Response, location: { origin: 'https://site.test' }, fetch: (...args) => network(...args), Promise, AbortController, setTimeout, clearTimeout });
async function lifecycle(type) { let wait; listeners[type]({ waitUntil(p) { wait = p; } }); await wait; }
async function message(type, extra) {
  let wait, reply;
  listeners.message({ data: Object.assign({type}, extra || {}), ports: [{postMessage(value) {reply = value;}}], waitUntil(p) {wait = p;} });
  await wait;
  return reply;
}
async function request(url, mode = 'cors') {
  let result;
  listeners.fetch({ request: { url, mode, method: 'GET' }, respondWith(p) { result = p; } });
  return result ? await result : null;
}
(async () => {
  await lifecycle('install'); assert(skipped);
  assert(stores.get(CURRENT_CACHE).has(normalize('/'))); // one failed file does not discard the rest
  for (const asset of ['/assets/theme-init.js', '/assets/home-v19.css', '/assets/icon-192.png', '/assets/icon-512.png']) {
    assert(stores.get(CURRENT_CACHE).has(normalize(asset)), asset + ': нет в прекеше офлайн-ядра');
  }
  await lifecycle('activate'); assert(claimed);
  for (let version = 1; version < current; version += 1) {
    assert(!stores.has('itsliventsev-v' + version), 'старый кэш v' + version + ' должен быть удалён');
    assert(!stores.has('itsliventsev-v' + version + '-runtime'), 'старый рантайм-кэш v' + version + ' должен быть удалён');
  }
  assert(stores.has('unrelated-app'), 'чужие кэши не трогаем');
  let response = await request('https://site.test/missing.js');
  assert.equal(response.status, 503); assert.match(response.headers.get('content-type'), /text\/plain/);
  response = await request('https://site.test/assets/home-v19.css?v=1'); assert.equal(await response.text(), '/assets/home-v19.css');
  response = await request('https://site.test/assets/global-search.css?v=hash');
  assert.equal(await response.text(), '/assets/global-search.css', 'global-search.css: офлайн-слой должен быть в прекеше');
  response = await request('https://site.test/assets/offline.html'); assert.equal(await response.text(), '/assets/offline.html');
  response = await request('https://site.test/assets/theme-init.js?v=1'); assert.equal(await response.text(), '/assets/theme-init.js', 'скрипт темы должен отдаваться офлайн');
  response = await request('https://site.test/assets/home-v19.css?v=1&other=2'); assert.equal(response.status, 503);
  response = await request('https://site.test/index.html', 'navigate'); assert.equal(await response.text(), '/');
  response = await request('https://site.test/unknown', 'navigate'); assert.equal(await response.text(), '/assets/offline.html');
  assert.equal(await request('https://api.github.com/repos/example'), null);
  network = async () => new Response('fresh');
  for (let i = 0; i < 130; i++) await request('https://site.test/test-' + i + '.js');
  assert.equal(stores.get(RUNTIME_CACHE).size, 120);
  assert(!stores.get(RUNTIME_CACHE).has(normalize('/test-0.js')));
  network = async () => { throw Error('offline'); };
  response = await request('https://site.test/test-129.js'); assert.equal(await response.text(), 'fresh');
  response = await request('https://site.test/assets/home-v19.js?v=new'); assert.equal(await response.text(), '/assets/home-v19.js');
  response = await request('https://site.test/assets/removed-layer.js?v=new'); assert.equal(response.status, 503);
  response = await request('https://site.test/articles/posts.json'); assert.equal(response.status, 503);
  assert((await message('GET_CACHE_SIZE')).count > 120);
  /* Явное сохранение материала в отдельный кэш и выдача его офлайн. */
  network = async (url) => new Response('material:' + String(url).split('/').pop());
  const savedMaterial = await message('SAVE_MATERIAL', { urls: ['/files/demo.pdf'] });
  assert.equal(savedMaterial.ok, true, 'SAVE_MATERIAL должен сохранить файл');
  assert(savedMaterial.saved[0].endsWith('/files/demo.pdf'));
  const materialStore = stores.get(CURRENT_CACHE + '-materials');
  assert(materialStore && materialStore.has(normalize('/files/demo.pdf')), 'материал должен лежать в кэше материалов');
  const savedList = await message('GET_SAVED_MATERIALS');
  assert(savedList.ok && savedList.saved.includes('https://site.test/files/demo.pdf'), 'GET_SAVED_MATERIALS должен вернуть сохранённый файл');
  network = async () => { throw Error('offline'); };
  const offlineMaterial = await request('https://site.test/files/demo.pdf');
  assert.equal(await offlineMaterial.text(), 'material:demo.pdf', 'сохранённый материал доступен офлайн');
  const removed = await message('REMOVE_MATERIAL', { url: '/files/demo.pdf' });
  assert(removed.ok);
  assert(!stores.get(CURRENT_CACHE + '-materials').has(normalize('/files/demo.pdf')));
  assert((await message('CLEAR_CACHE')).cleared);
  response = await request('https://site.test/unknown', 'navigate'); assert.equal(await response.text(), '/assets/offline.html');
  response = await request('https://site.test/test-129.js'); assert.equal(response.status, 503);
  /* Предзагрузка Ленты и Материалов после первого визита. */
  network = async (url) => new Response('prefetch:' + String(url).split('/').pop());
  const prefetched = await message('PREFETCH_OFFLINE');
  assert.equal(prefetched.ok, true, 'PREFETCH_OFFLINE должен сохранить разделы');
  assert(prefetched.cached.some(url => url.endsWith('/feed.html')), 'Лента должна попасть в офлайн-кэш');
  assert(prefetched.cached.some(url => url.endsWith('/articles.html')), 'Материалы должны попасть в офлайн-кэш');
  for (const page of ['/stands/index.html', '/stands/methodology.html', '/stands/glossary.html', '/explainers/index.html']) {
    assert(prefetched.cached.some(url => url.endsWith(page)), page + ': хаб должен попасть в офлайн-кэш');
    assert(stores.get(RUNTIME_CACHE).has(normalize(page)), page + ': нет в рантайм-кэше');
  }
  for (const asset of ['/assets/course.css', '/assets/course-cabinet.css', '/assets/course-lab.css', '/assets/course-editor.css', '/assets/course-widgets.css', '/assets/cabinet-widgets.css', '/assets/forms-dialogs.css', '/assets/workbench.css', '/assets/course-hub.css', '/assets/course-hub-cab.css', '/assets/glossary.js', '/assets/explainers.css', '/assets/search-index.json', '/assets/search/manifest.json']) {
    assert(prefetched.cached.some(url => url.endsWith(asset)), asset + ': должен попасть в офлайн-кэш');
  }
  assert(!stores.get(RUNTIME_CACHE).has(normalize('/assets/search/content-1.json')), 'чанки полного текста не прекешируются');
  assert(stores.get(RUNTIME_CACHE).has(normalize('/feed.html')));
  assert(stores.get(RUNTIME_CACHE).has(normalize('/assets/feed.css')));
  assert(stores.get(RUNTIME_CACHE).has(normalize('/articles.html')));
  assert(stores.get(RUNTIME_CACHE).has(normalize('/assets/materials.js')));
  network = async () => { throw Error('offline'); };
  response = await request('https://site.test/feed.html', 'navigate'); assert.equal(await response.text(), 'prefetch:feed.html');
  response = await request('https://site.test/articles.html', 'navigate'); assert.equal(await response.text(), 'prefetch:articles.html');
  response = await request('https://site.test/stands/index.html', 'navigate'); assert.equal(await response.text(), 'prefetch:index.html');
  response = await request('https://site.test/assets/course-widgets.css'); assert.equal(await response.text(), 'prefetch:course-widgets.css');
  response = await request('https://site.test/assets/course-hub.css'); assert.equal(await response.text(), 'prefetch:course-hub.css');
  response = await request('https://site.test/assets/search-index.json'); assert.equal(await response.text(), 'prefetch:search-index.json');
  /* Номер кэша живёт в одном файле. Документация не должна фиксировать версию. */
  const docFiles = new Set(fs.readdirSync(ROOT).filter(file => file.endsWith('.md')).map(file => path.join(ROOT, file)));
  const collectDocs = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) collectDocs(full);
      else if (entry.name.endsWith('.md')) docFiles.add(full);
    }
  };
  collectDocs(path.join(ROOT, 'docs'));
  for (const full of docFiles) {
    const relative = path.relative(ROOT, full).replace(/\\/g, '/');
    const stale = fs.readFileSync(full, 'utf8').match(/itsliventsev-v\d+/g);
    assert(!stale, relative + ' фиксирует номер кэша (' + (stale || []).join(', ') + '): номер живёт только в sw.js');
  }
  console.log('Service worker: bounded runtime cache, isolation and offline shell OK (v' + current + ')');
})().catch(error => { console.error(error); process.exitCode = 1; });
