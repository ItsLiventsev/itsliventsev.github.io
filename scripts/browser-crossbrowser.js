'use strict';
/* Базовый кросс-браузерный smoke: Chromium, Firefox и WebKit.
   Требуется запущенный сервер (BASE_URL, по умолчанию http://127.0.0.1:8000)
   и установленные браузеры Playwright:
   npx playwright install chromium firefox webkit */
const { chromium, firefox, webkit } = require('playwright-core');

const base = process.env.BASE_URL || 'http://127.0.0.1:8000';
const engines = [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]];
const routes = ['/', '/articles.html', '/feed.html', '/stands/glossary.html'];
const viewports = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
const failures = [];

async function ready(page) {
  await page.waitForFunction(() => Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
    .every((link) => !link.hasAttribute('onload') || link.media !== 'print'));
  await page.evaluate(() => Promise.resolve(document.fonts && document.fonts.ready));
  await page.waitForTimeout(100);
}

(async () => {
  let checked = 0;
  for (const [name, engine] of engines) {
    let browser;
    try {
      const options = { headless: true };
      if (name === 'chromium') {
        options.args = ['--no-sandbox'];
        if (process.env.BROWSER_BIN) options.executablePath = process.env.BROWSER_BIN;
      }
      browser = await engine.launch(options);
    } catch (error) {
      failures.push(`${name}: не удалось запустить браузер (${error.message.split('\n')[0]})`);
      continue;
    }
    try {
      for (const route of routes) {
        for (const viewport of viewports) {
          const context = await browser.newContext({ viewport, reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'ru-RU' });
          const page = await context.newPage();
          const errors = [];
          page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
          page.on('console', (message) => { if (message.type() === 'error') errors.push('console: ' + message.text()); });
          let response;
          try {
            response = await page.goto(base + route, { waitUntil: 'load' });
            await ready(page);
          } catch (error) {
            failures.push(`${name} ${route}@${viewport.width}: ${error.message.split('\n')[0]}`);
            await context.close();
            continue;
          }
          const state = await page.evaluate(() => ({
            title: document.title,
            h1: document.querySelectorAll('h1').length,
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            header: Boolean(document.querySelector('.hn-header')),
            footer: Boolean(document.querySelector('.hn-footer'))
          }));
          if (!response || !response.ok()) failures.push(`${name} ${route}@${viewport.width}: HTTP ${response ? response.status() : 'нет ответа'}`);
          if (!state.title) failures.push(`${name} ${route}@${viewport.width}: пустой title`);
          if (state.h1 !== 1) failures.push(`${name} ${route}@${viewport.width}: ожидался один h1, найдено ${state.h1}`);
          if (state.overflow) failures.push(`${name} ${route}@${viewport.width}: горизонтальное переполнение`);
          if (!state.header || !state.footer) failures.push(`${name} ${route}@${viewport.width}: нет .hn-header или .hn-footer`);
          for (const error of errors) failures.push(`${name} ${route}@${viewport.width}: ${error}`);

          if (route === '/' && viewport.width === 390) {
            const menu = page.locator('[data-hn-menu-open]').first();
            if (await menu.count()) {
              await menu.click();
              const opened = await page.locator('[data-hn-mobile]').first().evaluate((el) => !el.hidden);
              if (!opened) failures.push(`${name}: мобильное меню не открылось`);
              await page.keyboard.press('Escape');
              const closed = await page.locator('[data-hn-mobile]').first().evaluate((el) => el.hidden);
              if (!closed) failures.push(`${name}: мобильное меню не закрылось по Escape`);
            } else {
              failures.push(`${name}: нет кнопки мобильного меню`);
            }
          }
          if (route === '/' && viewport.width === 1440) {
            const theme = page.locator('[data-hn-theme]').first();
            if (await theme.count()) {
              const before = await page.evaluate(() => document.documentElement.getAttribute('data-theme') === 'dark');
              await theme.click();
              const after = await page.evaluate(() => document.documentElement.getAttribute('data-theme') === 'dark');
              if (before === after) failures.push(`${name}: переключатель темы не изменил тему`);
            } else {
              failures.push(`${name}: нет переключателя темы`);
            }
          }
          checked += 1;
          await context.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
  if (failures.length) {
    console.error('Cross-browser smoke failed:\n- ' + failures.join('\n- '));
    process.exit(1);
  }
  console.log(`Cross-browser smoke OK: ${engines.map((entry) => entry[0]).join(', ')}; ${checked} проверок (${routes.length} страниц × 2 ширины), меню и тема работают`);
})().catch((error) => { console.error(error); process.exit(1); });
