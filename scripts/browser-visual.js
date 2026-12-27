/* Визуальная регрессия ключевых страниц: скриншоты + стабильные метрики макета.
   Запуск: [--update] (обновить эталон) или без флага (сверить с tests/visual-baseline.json).
   Требуется запущенный сервер (BASE_URL, по умолчанию http://127.0.0.1:8000). */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const base = process.env.BASE_URL || 'http://127.0.0.1:8000';
const browserPath = process.env.BROWSER_BIN || undefined;
const args = process.env.BROWSER_ARGS ? JSON.parse(process.env.BROWSER_ARGS) : ['--no-sandbox'];
const update = process.argv.includes('--update');
const ROOT = process.cwd();
const BASELINE = path.join(ROOT, 'tests', 'visual-baseline.json');
const OUT_DIR = process.env.VISUAL_OUT || path.join(ROOT, 'visual-report');
const pages = ['/', '/articles.html', '/feed.html', '/projects.html', '/articles/praktiko-orientirovannoe-obuchenie-i-trudoustroystvo-vypusknikov.html', '/stands/glossary.html'];
const viewports = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
const slug = (route) => (route === '/' ? 'home' : route.replace(/^\//, '').replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/[^a-z0-9]+/gi, '-'));
const TOLERANCE = 24;
/* Высота документа и координата подвала зависят от рендера шрифтов ОС:
   допускаем небольшую относительную разницу (до 6%), но ловим обвалы макета. */
const withinLayoutTolerance = (expected, actual) => Math.abs(actual - expected) <= Math.max(TOLERANCE, Math.round(Math.abs(expected) * 0.06));

(async () => {
  const browser = await chromium.launch({ executablePath: browserPath, args, headless: true });
  const current = {};
  const failures = [];
  try {
    for (const viewport of viewports) {
      for (const route of pages) {
        const context = await browser.newContext({ viewport, reducedMotion: 'reduce', serviceWorkers: 'block' });
        const page = await context.newPage();
        await page.route('https://api.github.com/**', (r) => r.abort());
        const response = await page.goto(base + route, { waitUntil: 'load' });
        assert(response && response.ok(), route + ': navigation failed');
        /* Внешний CSS подключается как media="print" + onload → all. Ждём его
           применения, иначе замер ловит промежуточный макет без основных стилей. */
        await page.waitForFunction(() => Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
          .every((link) => !link.hasAttribute('onload') || link.media !== 'print'));
        /* Секции главной используют content-visibility:auto: пока блок ниже
           экрана не отрендерен, его высота берётся из contain-intrinsic-size
           и «плавает» между прогонами. Делаем все секции видимыми до замера
           и дожидаемся загрузки всех шрифтов, включая нижние секции. */
        await page.evaluate(async () => {
          document.querySelectorAll('main > section').forEach((el) => { el.style.contentVisibility = 'visible'; });
          if (document.fonts) {
            await document.fonts.ready;
            await Promise.all(Array.from(document.fonts).map((f) => f.load().catch(() => null)));
            await document.fonts.ready;
          }
        });
        await page.waitForTimeout(120);
        const metrics = await page.evaluate(() => {
          const box = (selector) => {
            const el = document.querySelector(selector);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
          };
          return {
            title: document.title,
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            scrollHeight: Math.round(document.documentElement.scrollHeight),
            counts: {
              items: document.querySelectorAll('.mt-item, .fd-item, .prj-card, .hn-proj, .art-article').length,
              buttons: document.querySelectorAll('.hn-btn, .art-btn, .prj-btn').length
            },
            boxes: {
              header: box('.hn-header, .art-header, .prj-header'),
              h1: box('h1'),
              footer: box('.hn-footer')
            }
          };
        });
        const key = slug(route) + '@' + viewport.width;
        current[key] = metrics;
        fs.mkdirSync(OUT_DIR, { recursive: true });
        await page.screenshot({ path: path.join(OUT_DIR, key + '.png'), fullPage: false });
        if (metrics.overflow) failures.push(key + ': horizontal overflow');
        await context.close();
      }
    }

    /* Меню и адаптивность на четырёх ключевых ширинах. */
    for (const width of [390, 768, 1024, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const page = await context.newPage();
      await page.goto(base + '/', { waitUntil: 'load' });
      const state = await page.evaluate(() => {
        const visible = (el) => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
        const nav = document.querySelector('.hn-nav');
        const menuBtn = document.querySelector('[data-hn-menu-open]');
        const mobile = document.querySelector('[data-hn-mobile]');
        return {
          navVisible: visible(nav),
          menuVisible: visible(menuBtn),
          navLinks: nav ? nav.querySelectorAll('a').length : 0,
          mobileLinks: mobile ? mobile.querySelectorAll('a').length : 0,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1
        };
      });
      if (state.overflow) failures.push('menu@' + width + ': horizontal overflow');
      if (width >= 1020) {
        if (!state.navVisible) failures.push('menu@' + width + ': desktop nav is hidden');
        if (state.menuVisible) failures.push('menu@' + width + ': hamburger visible on desktop');
        if (state.navLinks < 5) failures.push('menu@' + width + ': expected at least 5 nav links');
      } else {
        if (state.navVisible) failures.push('menu@' + width + ': desktop nav visible on narrow screen');
        if (!state.menuVisible) failures.push('menu@' + width + ': hamburger is hidden');
        await page.locator('[data-hn-menu-open]').click();
        await page.waitForSelector('[data-hn-mobile]:not([hidden])');
        const mobileCount = await page.locator('[data-hn-mobile] a').count();
        if (mobileCount < 5) failures.push('menu@' + width + ': mobile menu has fewer than 5 links');
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-hn-mobile]', { state: 'hidden' });
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }

  if (update) {
    if (failures.length) { console.error('Visual baseline not updated:\n- ' + failures.join('\n- ')); process.exit(1); }
    fs.mkdirSync(path.dirname(BASELINE), { recursive: true });
    fs.writeFileSync(BASELINE, JSON.stringify(current, null, 2) + '\n', 'utf8');
    console.log(`Visual baseline: ${Object.keys(current).length} views updated (${pages.length} pages × 2 viewports)`);
    return;
  }
  if (!fs.existsSync(BASELINE)) { console.error('Visual baseline missing: run node scripts/browser-visual.js --update'); process.exit(1); }
  const baseline = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  for (const [key, expected] of Object.entries(baseline)) {
    const actual = current[key];
    if (!actual) { failures.push(key + ': view missing'); continue; }
    if (actual.title !== expected.title) failures.push(key + ': title changed');
    if (JSON.stringify(actual.counts) !== JSON.stringify(expected.counts)) failures.push(key + ': counts ' + JSON.stringify(expected.counts) + ' → ' + JSON.stringify(actual.counts));
    if (!withinLayoutTolerance(expected.scrollHeight, actual.scrollHeight)) failures.push(key + ': scrollHeight ' + expected.scrollHeight + ' → ' + actual.scrollHeight);
    for (const name of Object.keys(expected.boxes || {})) {
      const a = actual.boxes && actual.boxes[name], e = expected.boxes[name];
      if (e === null && a === null) continue;
      if (!a || !e) { failures.push(key + ': box ' + name + ' missing'); continue; }
      if (a.some((value, i) => !withinLayoutTolerance(e[i], value))) failures.push(key + ': box ' + name + ' ' + JSON.stringify(e) + ' → ' + JSON.stringify(a));
    }
  }
  if (failures.length) { console.error('Visual regression failed:\n- ' + failures.join('\n- ')); process.exit(1); }
  console.log(`Visual regression OK: ${pages.length} pages × 2 viewports + menu at 390/768/1024/1440 · screenshots in ${path.relative(ROOT, OUT_DIR)}`);
})().catch((error) => { console.error(error); process.exit(1); });
