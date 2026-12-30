/* CI-скриншоты ключевых страниц в 390/1440 и двух темах.
   Требует playwright (устанавливается в CI). Пишет PNG в screenshots/. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.BASE_URL || 'http://127.0.0.1:8000';
const out = process.env.SCREENSHOTS_DIR || path.join(process.cwd(), 'screenshots');
const routes = ['/', '/stands/index.html', '/stands/ai/index.html', '/stands/setpolis.html', '/explainers/seti/01-adressirovanie.html', '/styleguide.html'];
const viewports = [{ width: 390, height: 844, name: '390' }, { width: 1440, height: 900, name: '1440' }];
let chromium;
try { chromium = require('playwright').chromium; }
catch (error) {
  try { chromium = require('playwright-core').chromium; }
  catch (err) { console.error('screenshots: нужен playwright — npm ci'); process.exit(2); }
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox'], headless: true });
  try {
    let count = 0;
    for (const theme of ['light', 'dark']) {
      for (const vp of viewports) {
        const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: theme, reducedMotion: 'reduce' });
        const page = await context.newPage();
        for (const route of routes) {
          const response = await page.goto(base + route, { waitUntil: 'load' });
          if (!response || !response.ok()) throw new Error(route + ': navigation failed');
          const name = (route === '/' ? 'home' : route.replace(/^\//, '').replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/[^a-z0-9]+/gi, '-'));
          await page.screenshot({ path: path.join(out, name + '-' + vp.name + '-' + theme + '.png'), fullPage: false });
          count += 1;
        }
        await context.close();
      }
    }
    console.log('Screenshots OK: ' + count + ' PNG в ' + out);
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
