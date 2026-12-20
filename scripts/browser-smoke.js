/*
 * Browser interaction smoke test. Start a local server first, then run:
 * NODE_PATH=/path/to/node_modules BROWSER_BIN=/path/to/chromium node scripts/browser-smoke.js
 * Requires playwright-core. BASE_URL defaults to http://127.0.0.1:8000.
 */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const base = process.env.BASE_URL || 'http://127.0.0.1:8000';
const browserArgs = process.env.BROWSER_ARGS ? JSON.parse(process.env.BROWSER_ARGS) : ['--no-sandbox'];
const iso = offset => new Date(Date.now() - offset).toISOString();
const snapshot = {
  generated: iso(0),
  total: 3,
  window: 30,
  days: Array.from({ length: 30 }, (_, index) => ({ date: iso((29 - index) * 86400e3).slice(0, 10), count: index === 29 ? 1 : 0 })),
  commits: [
    { sha: 'aaaaaaa', title: 'feat: навигация', date: iso(3600e3), url: 'https://github.com/x/commit/a' },
    { sha: 'bbbbbbb', title: 'fix: контраст кнопок', date: iso(86400e3), url: 'https://github.com/x/commit/b' },
    { sha: 'ccccccc', title: 'docs: материалы', date: iso(2 * 86400e3), url: 'https://github.com/x/commit/c' }
  ]
};
let lastOverflow = '';
/* Кроме булева ответа запоминаем, какой элемент вылез: падение в CI
   должно называть виновника, а не только факт прокрутки. */
const noOverflow = page => page.evaluate(() => {
  const doc = document.documentElement;
  if (doc.scrollWidth <= window.innerWidth + 1) return '';
  const offenders = [...document.querySelectorAll('body *')]
    .map(el => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ el, r }) => r.width > 0 && r.right > window.innerWidth + 1)
    .slice(0, 6)
    .map(({ el, r }) => {
      const cls = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '';
      return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls}→${Math.round(r.right)}`;
    });
  return `scrollWidth=${doc.scrollWidth}>${window.innerWidth}: ${offenders.join(' | ')}`;
}).then(detail => { lastOverflow = detail; return detail === ''; });
const overflowMsg = prefix => prefix + (lastOverflow ? ' — ' + lastOverflow : '');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_BIN, args: browserArgs, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await context.route('**/assets/data/activity.json', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify(snapshot) }));
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForSelector('.feed-item');
    assert(await noOverflow(page), overflowMsg('нет горизонтальной прокрутки на 390px'));
    assert((await page.locator('.ui-masthead').boundingBox()).height < 120, 'шапка компактна на мобильном');
    assert.equal(await page.locator('.ui-search-open').getAttribute('aria-label'), 'Поиск по материалам, Ctrl K');

    await page.locator('.ui-search-open').click();
    await page.locator('.ui-search-input').fill('сети');
    await page.waitForSelector('.ui-search-result');
    const before = page.url();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog.ui-search')?.open);
    assert.equal(page.url(), before, 'закрытие поиска не меняет адрес');

    await page.locator('.ui-menu-open').click();
    await page.waitForSelector('.ui-drawer.is-open', { state: 'visible' }).catch(() => null);
    const drawerLink = page.locator('.ui-drawer a', { hasText: 'Практика' }).first();
    await drawerLink.click();
    await page.waitForURL('**/stands/index.html');
    assert(await noOverflow(page), overflowMsg('каталог пространств без прокрутки на 390px'));

    /* Один сценарий навигации: на стендах тот же таббар, что и на всём сайте,
       а собственная шапка раздела не добавляет вторую строку — её ссылки
       приходят в меню группой «Раздел стендов». */
    await page.goto(base + '/stands/lab-vlan-cisco.html', { waitUntil: 'load' });
    assert(await page.locator('.ui-tabbar').isVisible(), 'на стендах должен быть общий таббар');
    assert.equal(await page.locator('.ui-tabbar a').count(), 5, 'в таббаре пять пунктов и на стенде');
    assert.equal((await page.locator('.ui-tabbar a[aria-current="page"]').innerText()).trim(), 'Практика',
      'на стенде активен пункт «Практика»');
    assert.equal(await page.locator('.ui-subbar').count(), 1, 'подбар раздела должен остаться в разметке');
    assert(!(await page.locator('.ui-subbar').isVisible()), 'на телефоне подбар скрыт — навигация одна');
    const tabbarBox = await page.locator('.ui-tabbar').boundingBox();
    assert(tabbarBox.height >= 44, 'таббар должен быть не ниже 44px: ' + tabbarBox.height);
    await page.locator('.ui-tabbar a[href="#ui-menu"]').click();
    await page.waitForFunction(() => document.querySelector('.ui-drawer')?.dataset.open === 'true');
    assert.equal(await page.locator('.ui-drawer-caption', { hasText: 'Раздел стендов' }).count(), 1,
      'в меню должна быть группа «Раздел стендов»');
    assert(await page.locator('.ui-drawer a', { hasText: 'каталог' }).count() > 0,
      'ссылки раздела должны быть доступны из меню');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.ui-drawer')?.dataset.open === 'false');
    assert(await noOverflow(page), overflowMsg('стенд без прокрутки на 390px'));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(base + '/', { waitUntil: 'load' });
    const toggle = page.locator('[data-ui-theme-toggle]').first();
    await toggle.click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await page.reload({ waitUntil: 'load' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'тема переживает перезагрузку');
    await page.locator('[data-ui-theme-toggle]').first().click();
    assert.notEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');

    await page.waitForSelector('.feed-item');
    assert.equal(await page.locator('[data-activity-chart] i').count(), 14, 'график из 14 столбцов');
    await page.locator('[data-impact="fix"]').click();
    assert.equal(await page.locator('.feed-item').count(), 1, 'фильтр по тегу');
    assert.match(await page.locator('.feed-item h3').first().innerText(), /контраст/);
    assert.notEqual(await page.locator('[data-activity-count]').innerText(), '—');

    /* Каталог: фильтр, поиск и сброс работают на одной разметке во всех витринах.
       Статьи — единственная витрина, которая рисует и строки, и чипы из JSON уже
       после загрузки: здесь проверяется, что контракт видит новую разметку. */
    await page.goto(base + '/articles.html', { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('[data-catalog-search]')?.hidden === false);
    const articleRows = page.locator('#pub-list .catalog-row');
    await articleRows.first().waitFor();
    const articleTotal = await articleRows.count();
    const articleChips = page.locator('#pub-filters [data-catalog-filter]');
    const articleStatus = page.locator('[data-catalog-status]');
    if (await articleChips.count() > 1) {
      await articleChips.nth(1).click();
      const narrowed = await page.locator('#pub-list .catalog-row:visible').count();
      assert(narrowed >= 1 && narrowed <= articleTotal, 'фильтр статей сужает список');
      assert.match(await articleStatus.innerText(), /Найдено: \d+/, 'чип, нарисованный скриптом, обновляет статус');
      assert.equal(await articleChips.nth(1).getAttribute('aria-pressed'), 'true', 'выбранный чип нажат');
      assert.equal(await articleChips.first().getAttribute('aria-pressed'), 'false');
      await articleChips.first().click();
      assert.equal(await page.locator('#pub-list .catalog-row:visible').count(), articleTotal, 'сброс возвращает все статьи');
      assert.equal(await articleStatus.innerText(), '', 'без фильтра статус пуст');
    }
    await page.locator('[data-catalog-search] input').fill('нет такой статьи');
    assert.equal(await page.locator('#pub-list .catalog-row:visible').count(), 0, 'поиск по статьям находит пусто');
    assert.match(await articleStatus.innerText(), /Ничего не найдено/, 'пустой результат объяснён');
    assert.equal(await page.locator('[data-catalog-empty]').isVisible(), true, 'заглушка видна на пустом результате');
    await page.locator('[data-catalog-clear]').click();
    assert.equal(await page.locator('#pub-list .catalog-row:visible').count(), articleTotal, 'очистка возвращает список');
    assert.equal(await page.locator('[data-catalog-empty]').isVisible(), false, 'заглушка снова спрятана');

    /* Проекты: два раздела, фильтр по типу, пустой раздел сворачивается. */
    await page.goto(base + '/projects.html', { waitUntil: 'load' });
    const projectRows = page.locator('.catalog-row');
    const projectTotal = await projectRows.count();
    /* Число разделов берём из разметки: витрина выросла до трёх групп
       («Свои проекты»), литерал в ассерте устарел и рвался на сбросе. */
    const projectGroupsVisible = await page.locator('[data-catalog-group]:not([hidden])').count();
    await page.locator('[data-catalog-filter="case"]').click();
    assert(await page.locator('.catalog-row:visible').count() < projectTotal, 'фильтр проектов сужает список');
    assert.equal(await page.locator('[data-catalog-group]:not([hidden])').count(), 1, 'пустой раздел сворачивается');
    await page.locator('[data-catalog-filter="all"]').click();
    assert.equal(await page.locator('.catalog-row:visible').count(), projectTotal, 'сброс возвращает все проекты');
    assert.equal(await page.locator('[data-catalog-group]:not([hidden])').count(), projectGroupsVisible, 'сброс возвращает все разделы');

    /* Единая база знаний: wiki не перекрывает ленту и темы на десктопе,
       на мобильном её можно раскрыть. Проверяем и старый адрес. */
    for (const width of [1440, 1100]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of ['/blog.html', '/blog/materials/vlan-i-trunk.html']) {
        await page.goto(base + route, { waitUntil: 'load' });
        const nav = page.locator('.kn-wiki'), content = page.locator('.kn-wiki-doc').first();
        assert(await nav.isVisible(), route + ': дерево видно');
        assert(await page.locator('.kn-wiki-tree a').count() >= 20, route + ': дерево должно содержать все темы');
        const left = await nav.boundingBox(), right = await content.boundingBox();
        assert(left.x + left.width <= right.x + 1, width + ' ' + route + ': дерево не должно перекрывать контент');
        assert(right.width >= 250 && await noOverflow(page), width + ' ' + route + ': контент не должен сжиматься или вылезать');
      }
    }
    assert.equal(await page.locator('.kn-wiki-tree a[aria-current="page"]').count(), 1, 'в дереве ровно одна активная тема');
    assert.equal(await page.locator('.kn-goal').count(), 1, 'у темы есть блок цели');
    assert(await page.locator('.kn-code').count() > 0, 'у темы есть блок кода');
    await page.goto(base + '/blog.html', { waitUntil: 'load' });
    /* Числа берём из данных, а не из литералов: каждая новая тема ломала
       проверку, хотя лента собиралась правильно. */
    const materialTotal = await page.locator('[data-catalog-list] a[href^="/blog/materials/"]').count();
    const noteTotal = await page.locator('[data-catalog-list] a[href^="/blog/kn-"]').count();
    assert.equal(await page.locator('[data-catalog-list] .kn-card').count(), materialTotal + noteTotal,
      'один список из заметок и материалов');
    assert(materialTotal >= 24, 'в общей ленте все учебные темы: ' + materialTotal);
    assert(noteTotal >= 43, 'в общей ленте все заметки: ' + noteTotal);
    await page.locator('#note-query').fill('VLAN');
    assert(await page.locator('[data-catalog-list] a[href^="/blog/materials/"]:visible').count() > 0, 'поиск находит материалы');
    assert(await page.locator('[data-catalog-list] a[href^="/blog/kn-"]:visible').count() > 0, 'поиск находит заметки');
    await page.locator('[data-catalog-filter="network"]').click();
    assert(await page.locator('[data-catalog-list] a[href^="/blog/materials/"]:visible').count() > 0, 'фильтр и поиск работают вместе для материалов');
    await page.locator('[data-catalog-filter="all"]').click();
    await page.locator('[data-catalog-clear]').click();
    await page.evaluate(() => window.scrollTo(0, document.querySelector('[data-catalog-list]').offsetTop + 800));
    const pinned = await page.locator('.kn-wiki').boundingBox();
    assert(pinned && pinned.y >= 0 && pinned.y < 220, 'дерево остаётся слева при прокрутке общей ленты');
    await page.goto(base + '/blog/materials.html#networks', { waitUntil: 'domcontentloaded' });
    await page.waitForURL('**/blog.html#networks');
    await page.goto(base + '/blog/graph.html', { waitUntil: 'domcontentloaded' });
    await page.waitForURL('**/blog.html#materials');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base + '/blog.html', { waitUntil: 'load' });
    assert.equal(await page.locator('.kn-wiki-disclosure').getAttribute('open'), null, 'на телефоне меню изначально свёрнуто');
    await page.locator('.kn-wiki-home').click();
    assert.notEqual(await page.locator('.kn-wiki-disclosure').getAttribute('open'), null, 'дерево открывается на телефоне');
    assert(await noOverflow(page), overflowMsg('дерево не вызывает горизонтальную прокрутку'));

    const noJs = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
    try {
      const plain = await noJs.newPage();
      await plain.goto(base + '/blog.html', { waitUntil: 'load' });
      assert(await plain.locator('.kn-wiki-tree a').count() >= 20, 'навигация существует без JS');
      await plain.locator('.kn-wiki-home').click();
      await plain.locator('.kn-wiki-home').click();
      assert(await plain.locator('.kn-wiki-disclosure').evaluate(el => el.open), 'дерево открывается без JS');
      assert(await noOverflow(plain), overflowMsg('без JS дерево не создаёт горизонтальную прокрутку'));
    } finally { await noJs.close(); }

    await page.goto(base + '/stands/setpolis.html', { waitUntil: 'load' });
    await page.locator('#p-name').fill('Тестовый участник');
    await page.locator('#p-group').fill('ТЕСТ-1');
    await page.locator('#profile-form button[type="submit"]').click();
    await page.locator('#cab-dashboard').waitFor({ state: 'visible' });
    if (await page.locator('#tour-skip').isVisible()) await page.locator('#tour-skip').click();
    const processCards = page.locator('.st-process-card');
    assert.equal(await processCards.count(), 4, 'четыре этапа работы');
    for (let i = 0; i < 4; i++) {
      const card = processCards.nth(i);
      assert.equal(await card.evaluate(el => getComputedStyle(el).display), 'grid');
      const box = await card.boundingBox();
      assert(box && box.width > 240, 'карточка этапа читаема на телефоне');
    }
    assert(await noOverflow(page), overflowMsg('этапы работы без горизонтальной прокрутки'));
    await page.setViewportSize({ width: 1440, height: 900 });
    const boxes = await Promise.all([0, 1, 2, 3].map(i => processCards.nth(i).boundingBox()));
    assert(boxes.every(box => box && box.width > 150), 'карточки видимы и читаемы на десктопе');
    assert(boxes.every((box, i) => i === 0 || boxes[i - 1].x + boxes[i - 1].width <= box.x + 1), 'карточки не перекрываются');

    for (const path of ['/', '/projects.html', '/blog.html', '/blog/materials/vlan-i-trunk.html', '/stands/setpolis.html', '/stands/glossary.html', '/stands/net/net-web.html', '/archive.html', '/faq.html', '/articles/praktiko-orientirovannoe-obuchenie-i-trudoustroystvo-vypusknikov.html', '/projects/esports.html']) {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(base + path, { waitUntil: 'load' });
      if (!(await noOverflow(page))) {
        const diag = await page.evaluate(() => {
          const fmt = el => {
            if (!el) return '-';
            const r = el.getBoundingClientRect();
            const cls = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '';
            return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls + '[w=' + Math.round(r.width) + ' right=' + Math.round(r.right) + ' display=' + getComputedStyle(el).display + ']';
          };
          const outliers = [...document.querySelectorAll('body *')]
            .filter(el => { const r = el.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && getComputedStyle(el).position !== 'fixed'; })
            .slice(0, 12).map(el => el.tagName + '.' + el.className + ' (' + Math.round(el.getBoundingClientRect().right) + ')');
          const head = document.querySelector('.ui-section-head');
          const section = head && head.closest('.ui-section');
          return {
            outliers,
            scrollW: document.documentElement.scrollWidth,
            html: fmt(document.documentElement), body: fmt(document.body), main: fmt(document.querySelector('main')),
            section: fmt(section), head: fmt(head),
            mast: fmt(document.querySelector('.ui-masthead-inner')), brand: fmt(document.querySelector('.ui-brand'))
          };
        });
        assert.fail('горизонтальная прокрутка на 360px: ' + path + ': ' + diag.outliers.join(' | ')
          + ' :: scrollW=' + diag.scrollW + ' html' + diag.html + ' body' + diag.body + ' main' + diag.main
          + ' section' + diag.section + ' head' + diag.head + ' mast' + diag.mast + ' brand' + diag.brand);
      }
      const smallTargets = await page.evaluate(() => [...document.querySelectorAll('.ui-btn, button, .ui-navlink, .ui-tabbar a, .ui-search-open')]
        .filter(el => el.offsetParent && el.getBoundingClientRect().height < 27)
        .map(el => el.className || el.tagName));
      assert.deepEqual(smallTargets, [], 'слишком мелкие кнопки и навигационные цели на ' + path + ': ' + smallTargets.join(' | '));
    }
    await page.goto(base + '/blog.html', { waitUntil: 'load' });
    const materialPaths = await page.locator('.kn-wiki-tree a').evaluateAll(links => [...new Set(links.map(a => new URL(a.href).pathname).filter(path => path.startsWith('/blog/materials/')))]);
    assert(materialPaths.length >= 24, 'все учебные темы доступны через дерево: ' + materialPaths.length);
    for (const path of materialPaths) {
      await page.goto(base + path, { waitUntil: 'load' });
      if (!(await noOverflow(page))) {
        const outliers = await page.evaluate(() => [...document.querySelectorAll('body *')]
          .filter(el => { const r = el.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && getComputedStyle(el).position !== 'fixed'; })
          .slice(0, 12).map(el => el.tagName + '.' + el.className + ' (' + Math.round(el.getBoundingClientRect().right) + ')'));
        assert.fail('горизонтальная прокрутка учебной темы на 360px: ' + path + ': ' + outliers.join(' | '));
      }
    }
    /* Журнал изменений и тема: отдельный контекст без reduced-motion, чтобы
       проверить инверсную панель и переключение темы. */
    const liveContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    const livePage = await liveContext.newPage(), liveErrors = [];
    livePage.on('pageerror', error => liveErrors.push(error.message));
    await livePage.goto(base + '/', { waitUntil: 'load' });
    /* Отложенные стили подключаются после load, а у чипа 120-мс transition
       фона: без паузы успевает сняться стартовое значение кнопки. */
    await livePage.waitForTimeout(500);
    /* Журнал изменений — инверсная панель: тёмная в светлой теме,
       светлая в тёмной, активный чип глиняный. */
    const journal = await livePage.evaluate(() => {
      const section = getComputedStyle(document.querySelector('#activity'));
      const card = getComputedStyle(document.querySelector('#activity .feed-main'));
      const chip = getComputedStyle(document.querySelector('#activity .feed-filter[aria-pressed="true"]'));
      const title = getComputedStyle(document.querySelector('#activity h2'));
      return { bg: section.backgroundColor, card: card.backgroundColor, chipBg: chip.backgroundColor, chipText: chip.color, title: title.color };
    });
    /* Chromium возвращает oklch(...) как есть — сверяемся со строкой из токена,
       а не с sRGB-литералом: палитра живёт в tokens.css в OKLCH. */
    const cssVar = (page, name) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
    const token = async (name) => normalize(await cssVar(livePage, name));
    /* Chromium нормализует числа: «0.20» → «0.2», а после transition может
       вернуть тот же OKLCH как OKLAB — сравниваем цвета по значению, а не строкой. */
    const normalize = (value) => String(value).replace(/\s+/g, ' ').trim()
      .replace(/\d*\.\d+/g, (n) => String(Number(n)));
    const colorParts = (value) => {
      const s = normalize(value);
      const lch = s.match(/^oklch\(\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)(?:\s*\/\s*[\d.]+)?\s*\)$/);
      if (lch) return { l: Number(lch[1]), c: Number(lch[2]), h: Number(lch[3]) };
      const lab = s.match(/^oklab\(\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)(?:\s*\/\s*[\d.]+)?\s*\)$/);
      if (!lab) return null;
      const l = Number(lab[1]), a = Number(lab[2]), b = Number(lab[3]);
      let h = Math.atan2(b, a) * 180 / Math.PI;
      if (h < 0) h += 360;
      return { l, c: Math.hypot(a, b), h };
    };
    const assertColor = (actual, expected, message) => {
      if (normalize(actual) === normalize(expected)) return;
      const a = colorParts(actual), e = colorParts(expected);
      const close = a && e && Math.abs(a.l - e.l) <= 0.01 && Math.abs(a.c - e.c) <= 0.015
        && Math.min(Math.abs(a.h - e.h), 360 - Math.abs(a.h - e.h)) <= 2;
      assert(close, message + ': ' + actual + ' != ' + expected);
    };
    assertColor(journal.bg, await token('--u-inverse'), 'светлая тема: журнал на тёмной панели --u-inverse');
    assert.notEqual(journal.card, journal.bg, 'карточки журнала должны быть на тон светлее панели');
    assertColor(journal.chipBg, await token('--u-inverse-accent'), 'активный фильтр журнала — бирюзовый сигнал');
    assertColor(journal.chipText, await token('--u-inverse'), 'текст активного фильтра — тёмный');
    assertColor(journal.title, await token('--u-inverse-ink'), 'заголовок журнала — инверсные чернила');

    await livePage.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await livePage.waitForTimeout(350);
    assertColor(await livePage.evaluate(() => getComputedStyle(document.querySelector('#activity')).backgroundColor),
      await token('--u-inverse'), 'тёмная тема: журнал тоже становится светлым');
    assertColor(await livePage.evaluate(() => getComputedStyle(document.querySelector('#activity .feed-filter[aria-pressed="true"]')).backgroundColor),
      await token('--u-inverse-accent'), 'тёмная тема: активный чип — бирюзовый');
    await livePage.setViewportSize({ width: 360, height: 800 });
    await livePage.waitForTimeout(150);
    assert(await noOverflow(livePage), overflowMsg('главная не даёт горизонтальной прокрутки на 360px'));
    assert.deepEqual(liveErrors, [], 'на главной нет ошибок в консоли');
    await liveContext.close();

    await page.setViewportSize({ width: 1440, height: 900 });
    assert.deepEqual(errors, []);
    console.log('Browser smoke: 360/390 overflow, search dialog, drawer, theme persistence, feed and targets OK');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
