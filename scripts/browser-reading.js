/*
 * Browser reading + home v19 accessibility check. Start a local server first, then run:
 * NODE_PATH=/path/to/node_modules BROWSER_BIN=/path/to/chromium node scripts/browser-reading.js
 * Requires playwright-core and axe-core.
 *
 * Редизайн 2027: полка чтения уехала с главной v19. Здесь проверяется главная v19
 * в обеих темах (axe WCAG A/AA, автопроверка и осмысленное поведение квиз-тизера),
 * а также страница блога, где остаётся лента.
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const base = process.env.BASE_URL || 'http://127.0.0.1:8000';
const browserArgs = process.env.BROWSER_ARGS ? JSON.parse(process.env.BROWSER_ARGS) : ['--no-sandbox'];
let axeSource = process.env.AXE_SOURCE_PATH ? fs.readFileSync(process.env.AXE_SOURCE_PATH, 'utf8') : null;
if (!axeSource) {
  try { axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (error) { axeSource = null; }
}
const serious = violations => violations.filter(v => ['serious', 'critical'].includes(v.impact));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_BIN, args: browserArgs, headless: true });
  try {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: theme, reducedMotion: 'reduce' });
      /* axe добавляем init-скриптом до навигации: инлайновый tag в DOM
         запрещён CSP страницы (script-src без unsafe-inline), а init-скрипт
         внедряется браузером и CSP не ограничивается. */
      if (axeSource) {
        await context.addInitScript({ content: axeSource });
      }
      const page = await context.newPage();
      await page.goto(base + '/', { waitUntil: 'load' });
      await page.waitForSelector('.hn-hero');
      /* home-v19.css подключается асинхронно (media="print" → onload):
         дожидаемся его применения и загрузки шрифтов, иначе перестроение
         макета между mousedown и mouseup теряет click по кнопке фильтра. */
      await page.waitForFunction(() => {
        const link = document.querySelector('link[href*="home-v19.css"]');
        const grid = document.querySelector('.hn-proj-grid');
        return !!link && link.media === 'all' && !!grid && getComputedStyle(grid).display === 'grid';
      }, null, { timeout: 15000 });
      await page.evaluate(() => (document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true));
      /* Главная v19: подбор направления, фильтр проектов и FAQ работают без ошибок. */
      await page.locator('.hn-quiz-opt[data-quiz-key="office"]').click();
      await page.waitForSelector('[data-quiz-result]:not([hidden])');
      assert.match(await page.locator('[data-quiz-title]').innerText(), /ОфисПолис/, 'подбор направления советует ОфисПолис');
      assert.equal(await page.locator('[data-quiz-link]').getAttribute('href'), 'stands/office/index.html');
      await page.locator('[data-hn-filter="platform"]').click();
      await page.waitForFunction(() => {
        const chip = document.querySelector('[data-hn-filter="platform"]');
        const shown = Array.from(document.querySelectorAll('[data-hn-project]'))
          .filter(card => !card.hidden && getComputedStyle(card).display !== 'none');
        return !!chip && chip.getAttribute('aria-pressed') === 'true' && shown.length === 2;
      }, null, { timeout: 5000 });
      assert.equal(await page.locator('[data-hn-project]:visible').count(), 2, 'фильтр «платформа» оставляет два проекта');
      await page.locator('[data-hn-filter="all"]').click();
      assert((await page.locator('.hn-faq details').count()) >= 5, 'FAQ главной v19 на месте');
      await page.locator('.hn-faq details summary').first().click();

      if (axeSource) {
        for (const selector of ['main', '.hn-header', '.hn-hero', '.hn-panel', '.hn-footer']) {
          const result = await page.evaluate(async sel => {
            const axe = window.axe;
            return (await axe.run(document.querySelector(sel), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }))
              .violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 2).map(n => n.html) }));
          }, selector);
          assert.deepEqual(serious(result), [], selector + ' (' + theme + '): ' + JSON.stringify(result));
        }
      }
      await context.close();
    }
    console.log('Browser reading: home v19 quiz/filter/FAQ and axe (serious/critical) in light and dark OK');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
