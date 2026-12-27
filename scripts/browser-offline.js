/* Browser offline regression test. Requires playwright-core and a Chromium binary:
 * NODE_PATH=/path/to/node_modules BROWSER_BIN=/path/to/chromium node scripts/browser-offline.js
 * BROWSER_ARGS may contain a JSON array of additional Chromium flags.
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (error, data) => {
    res.setHeader('Connection', 'close');
    if (error) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(data);
  });
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://localhost:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_BIN, args: process.env.BROWSER_ARGS ? JSON.parse(process.env.BROWSER_ARGS) : ['--no-sandbox'], headless: true });
  try {
    const page = await browser.newPage();
    await page.route('https://api.github.com/**', route => route.abort());
    await page.goto(base + '/projects.html', { waitUntil: 'load' });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!window.__offlinePrefetchReady, null, { timeout: 15000 });
    const prefetch = await page.evaluate(() => window.__offlinePrefetchReady);
    assert(prefetch && prefetch.ok, 'Лента и Материалы должны предзагрузиться после первого визита');
    await page.reload({ waitUntil: 'load' });
    assert(await page.evaluate(() => !!navigator.serviceWorker.controller));
    await new Promise(resolve => server.close(resolve)); // no network, not merely a mocked fetch
    const response = await page.goto(base + '/', { waitUntil: 'load' });
    assert.equal(response.status(), 200);
    /* Главная v19 «Графит и лайм» в офлайне: свой слой и свой скрипт, без
       старой оболочки. Прекеш service worker несёт оба файла. */
    await page.waitForSelector('.hn-hero');
    assert.equal(await page.locator('.hn-btn--accent').count() > 0, true, 'первый экран v19 на месте');
    await page.locator('[data-hn-filter="all"]').waitFor({ state: 'visible' });
    const cards = await page.locator('[data-hn-project]').count();
    assert(cards >= 5, 'витрина проектов v19 отрисована офлайн');
    await page.locator('[data-hn-filter="case"]').click();
    const narrowed = await page.locator('[data-hn-project]:visible').count();
    assert(narrowed >= 1 && narrowed < cards, 'фильтр проектов сужает витрину офлайн');
    await page.locator('[data-hn-filter="all"]').click();
    assert.equal(await page.locator('[data-hn-project]:visible').count(), cards, 'сброс возвращает все проекты');
    const assets = await page.evaluate(async () => ({
      homeCss: (await fetch('/assets/home-v19.css')).status,
      homeJs: (await fetch('/assets/home-v19.js')).status,
      searchCss: (await fetch('/assets/global-search.css')).status,
      searchJs: (await fetch('/assets/global-search.js')).status,
      themeInit: (await fetch('/assets/theme-init.js')).status,
      icons: (await fetch('/assets/icons.svg')).status,
      missing: (await fetch('/assets/missing.js')).status
    }));
    assert.deepEqual(assets, { homeCss: 200, homeJs: 200, searchCss: 200, searchJs: 200, themeInit: 200, icons: 200, missing: 503 });
    const feedOffline = await page.goto(base + '/feed.html', { waitUntil: 'load' });
    assert.equal(feedOffline.status(), 200);
    await page.waitForSelector('.fd-feed');
    assert((await page.locator('.fd-item').count()) > 0, 'Лента открывается офлайн после предзагрузки');
    const materialsOffline = await page.goto(base + '/articles.html', { waitUntil: 'load' });
    assert.equal(materialsOffline.status(), 200);
    await page.waitForSelector('.mt-list');
    assert((await page.locator('.mt-item').count()) > 0, 'Материалы открываются офлайн после предзагрузки');
    /* Хабы практики и теории — в расширенной предзагрузке. */
    const hubOffline = await page.goto(base + '/stands/index.html', { waitUntil: 'load' });
    assert.equal(hubOffline.status(), 200, 'хаб практики открывается офлайн');
    await page.waitForSelector('.hub-card');
    /* Поиск офлайн работает по лёгкому индексу из предзагрузки. */
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#site-search-input');
    await page.fill('#site-search-input', 'словарь');
    await page.waitForFunction(() => document.querySelectorAll('.site-search-result').length > 0, null, { timeout: 5000 });
    assert.match(await page.locator('.site-search-results').textContent(), /Словарь/, 'поиск офлайн находит словарь по лёгкому индексу');
    await page.keyboard.press('Escape');
    const theoryOffline = await page.goto(base + '/explainers/index.html', { waitUntil: 'load' });
    assert.equal(theoryOffline.status(), 200, 'хаб теории открывается офлайн');
    await page.evaluate(() => new Promise(resolve => {
      const channel = new MessageChannel();
      channel.port1.onmessage = resolve;
      navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHE' }, [channel.port2]);
    }));
    await page.goto(base + '/not-cached.html', { waitUntil: 'load' });
    assert.equal(await page.locator('h1').textContent(), 'Нет соединения');
    console.log('Browser offline: v19 shell, cached assets and fallback after cache clear OK');
  } finally { server.close(); await browser.close(); }
})().catch(error => { server.close(); console.error(error); process.exitCode = 1; });
