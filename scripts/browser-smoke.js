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
    /* Шапка v19: поиск, мобильное меню и отсутствие сдвига страницы. */
    await page.goto(base + '/faq.html', { waitUntil: 'load' });
    await page.waitForSelector('body.hn');
    await page.locator('.site-search-open').waitFor();
    assert(await noOverflow(page), overflowMsg('нет горизонтальной прокрутки на 390px'));
    assert((await page.locator('.hn-header').boundingBox()).height < 120, 'шапка компактна на мобильном');
    assert.equal(await page.locator('.site-search-open').getAttribute('aria-label'), 'Поиск по сайту, Ctrl K');

    const beforeSearch = await page.evaluate(() => ({
      width: Math.round(document.documentElement.getBoundingClientRect().width),
      headerWidth: Math.round(document.querySelector('.hn-header').getBoundingClientRect().width),
      scrollX: window.scrollX
    }));
    await page.locator('.site-search-open').click();
    await page.waitForSelector('.site-search:not([hidden])');
    await page.locator('#site-search-input').fill('сети');
    await page.waitForSelector('.site-search-result');
    const firstResultHref = await page.locator('.site-search-result a').first().getAttribute('href');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), firstResultHref, 'стрелка вниз переводит фокус на первый результат поиска');
    await page.keyboard.press('ArrowDown');
    assert.notEqual(await page.evaluate(() => document.activeElement?.getAttribute('href')), firstResultHref, 'повторная стрелка вниз переходит к следующему результату');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), firstResultHref, 'стрелка вверх возвращает фокус к первому результату');
    const afterSearch = await page.evaluate(() => ({
      width: Math.round(document.documentElement.getBoundingClientRect().width),
      headerWidth: Math.round(document.querySelector('.hn-header').getBoundingClientRect().width),
      scrollX: window.scrollX
    }));
    assert.deepEqual(afterSearch, beforeSearch, 'открытие поиска не сдвигает и не сжимает страницу');
    const beforeClose = page.url();
    await page.keyboard.press('Escape');
    await page.waitForSelector('.site-search', { state: 'hidden' });
    assert.equal(page.url(), beforeClose, 'закрытие поиска не меняет адрес');

    await page.locator('[data-hn-menu-open]').click();
    await page.waitForSelector('[data-hn-mobile]:not([hidden])');
    assert.equal(await page.locator('[data-hn-menu-open]').getAttribute('aria-expanded'), 'true', 'меню сообщает об открытии');
    await page.locator('[data-hn-mobile] a[href="/stands/index.html"]').click();
    await page.waitForURL('**/stands/index.html');
    assert(await noOverflow(page), overflowMsg('каталог пространств без прокрутки на 390px'));

    await page.goto(base + '/stands/league.html', { waitUntil: 'load' });
    await page.waitForSelector('body.hn');
    assert(await page.locator('.hn-header').isVisible(), 'на стенде общая шапка v19');
    assert.equal(await page.locator('.hn-mobile').count(), 1, 'мобильное меню одно');
    await page.locator('[data-hn-menu-open]').click();
    await page.waitForSelector('[data-hn-mobile]:not([hidden])');
    await page.keyboard.press('Escape');
    await page.waitForSelector('[data-hn-mobile]', { state: 'hidden' });
    assert(await noOverflow(page), overflowMsg('стенд без прокрутки на 390px'));

    /* Главная v19: свой переключатель темы и общий ключ высоты цвета. */
    await page.goto(base + '/', { waitUntil: 'load' });
    const toggle = page.locator('[data-hn-theme]').first();
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    assert.equal(await toggle.getAttribute('aria-label'), 'Включить светлую тему', 'смена темы ОС обновляет подпись кнопки темы');
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.waitForFunction(() => document.documentElement.dataset.theme !== 'dark');
    assert.equal(await toggle.getAttribute('aria-label'), 'Включить тёмную тему', 'возврат светлой темы ОС обновляет подпись кнопки темы');
    await toggle.click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await page.reload({ waitUntil: 'load' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'тема переживает перезагрузку');
    await page.locator('[data-hn-theme]').first().click();
    assert.notEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');

    /* Хаб статей: вкладки разделов, фильтр типа публикаций, общий поиск и сброс. */
    await page.goto(base + '/articles.html', { waitUntil: 'load' });
    await page.waitForFunction(() => document.body.classList.contains('art-hub-js'));
    assert.equal(await page.locator('#notes').isVisible(), true, 'по умолчанию виден раздел заметок');
    assert.equal(await page.locator('#publications').isVisible(), false, 'другие разделы скрыты до переключения вкладки');
    await page.locator('#tab-publications').click();
    const articleRows = page.locator('#pub-list [data-catalog-tags]');
    await articleRows.first().waitFor();
    const articleTotal = await articleRows.count();
    const articleChips = page.locator('#pub-filters [data-catalog-filter]');
    const articleStatus = page.locator('[data-catalog-status]');
    if (await articleChips.count() > 1) {
      await articleChips.nth(1).click();
      const narrowed = await page.locator('#pub-list [data-catalog-tags]:visible').count();
      assert(narrowed >= 1 && narrowed <= articleTotal, 'фильтр статей сужает список');
      assert.match(await articleStatus.innerText(), /Найдено: \d+/, 'чип обновляет статус публикаций');
      assert.equal(await articleChips.nth(1).getAttribute('aria-pressed'), 'true', 'выбранный чип нажат');
      assert.equal(await articleChips.first().getAttribute('aria-pressed'), 'false');
      await articleChips.first().click();
      assert.equal(await page.locator('#pub-list [data-catalog-tags]:visible').count(), articleTotal, 'сброс возвращает все статьи');
      assert.equal(await articleStatus.innerText(), '', 'без фильтра статус пуст');
    }
    await page.locator('[data-hub-query]').fill('нет такой статьи');
    assert.equal(await page.locator('#pub-list [data-catalog-tags]:visible').count(), 0, 'общий поиск находит пусто');
    assert.match(await page.locator('[data-hub-status]').innerText(), /Ничего не найдено/, 'пустой результат объяснён');
    assert.match(await articleStatus.innerText(), /Ничего не найдено/, 'статус публикаций объясняет пустой результат');
    assert.equal(await page.locator('[data-catalog-empty]').isVisible(), true, 'заглушка видна на пустом результате');
    await page.locator('[data-hub-clear]').click();
    assert.equal(await page.locator('#pub-list [data-catalog-tags]:visible').count(), articleTotal, 'очистка возвращает список');
    assert.equal(await page.locator('[data-catalog-empty]').isVisible(), false, 'заглушка снова спрятана');
    await page.locator('#tab-materials').click();
    assert.equal(await page.locator('#materials').isVisible(), true, 'вкладка учебных материалов открывает раздел');

    /* Проекты v24: три раздела, фильтр по типу, пустой раздел сворачивается.
       Карточки — на контракте data-catalog-tags, а не на старом классе. */
    await page.goto(base + '/projects.html', { waitUntil: 'load' });
    const projectRows = page.locator('[data-catalog-list] [data-catalog-tags]');
    const projectTotal = await projectRows.count();
    /* Число разделов берём из разметки: витрина выросла до трёх групп
       («Свои проекты»), литерал в ассерте устарел и рвался на сбросе. */
    const projectGroupsVisible = await page.locator('[data-catalog-group]:not([hidden])').count();
    await page.locator('[data-catalog-filter="case"]').click();
    assert(await page.locator('[data-catalog-list] [data-catalog-tags]:visible').count() < projectTotal, 'фильтр проектов сужает список');
    assert.equal(await page.locator('[data-catalog-group]:not([hidden])').count(), 1, 'пустой раздел сворачивается');
    await page.locator('[data-catalog-filter="all"]').click();
    assert.equal(await page.locator('[data-catalog-list] [data-catalog-tags]:visible').count(), projectTotal, 'сброс возвращает все проекты');
    assert.equal(await page.locator('[data-catalog-group]:not([hidden])').count(), projectGroupsVisible, 'сброс возвращает все разделы');

    /* Материалы и заметки: единый хаб, старый адрес ведёт в него, без JS навигация и контент доступны. */
    await page.goto(base + '/articles.html', { waitUntil: 'load' });
    await page.waitForFunction(() => document.body.classList.contains('art-hub-js'));
    assert(await page.locator('#notes .art-note').count() >= 3, 'заметки из архива видны в хабе');
    assert(await page.locator('#materials [data-hub-item]').count() >= 25, 'учебные материалы видны в хабе');
    assert.equal(await page.locator('#notes').isVisible(), true, 'раздел заметок виден по умолчанию');
    assert.equal(await page.locator('#materials').isVisible(), false, 'материалы скрыты до переключения вкладки');
    await page.goto(base + '/blog.html', { waitUntil: 'load' });
    await page.waitForURL('**/articles.html#notes');
    assert(await page.locator('#notes').isVisible(), 'старый адрес ленты ведёт к заметкам');

    const noJs = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
    try {
      const plain = await noJs.newPage();
      await plain.goto(base + '/articles.html', { waitUntil: 'load' });
      assert(await plain.locator('.hn-nav a').count() >= 4, 'навигация существует без JS');
      assert(await plain.locator('#materials [data-hub-item]').count() >= 25, 'учебные материалы видны без JS');
      assert(await noOverflow(plain), overflowMsg('без JS хаб не создаёт горизонтальную прокрутку'));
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

    for (const path of ['/', '/projects.html', '/articles.html', '/faq.html', '/about.html', '/explainers/index.html', '/stands/index.html', '/stands/league.html', '/stands/setpolis.html', '/stands/glossary.html', '/stands/lab-vlan-cisco.html', '/archive.html', '/articles/praktiko-orientirovannoe-obuchenie-i-trudoustroystvo-vypusknikov.html', '/projects/esports.html']) {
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
          const head = document.querySelector('.hn-head');
          const section = head && head.closest('.hn-section');
          return {
            outliers,
            scrollW: document.documentElement.scrollWidth,
            html: fmt(document.documentElement), body: fmt(document.body), main: fmt(document.querySelector('main')),
            section: fmt(section), head: fmt(head),
            mast: fmt(document.querySelector('.hn-header-inner')), brand: fmt(document.querySelector('.hn-brand'))
          };
        });
        assert.fail('горизонтальная прокрутка на 360px: ' + path + ': ' + diag.outliers.join(' | ')
          + ' :: scrollW=' + diag.scrollW + ' html' + diag.html + ' body' + diag.body + ' main' + diag.main
          + ' section' + diag.section + ' head' + diag.head + ' mast' + diag.mast + ' brand' + diag.brand);
      }
      const smallTargets = await page.evaluate(() => [...document.querySelectorAll('button, .hn-btn, .hn-nav a, .hn-mobile a, .site-search-open')]
        .filter(el => el.offsetParent && el.getBoundingClientRect().height < 27)
        .map(el => el.className || el.tagName));
      assert.deepEqual(smallTargets, [], 'слишком мелкие кнопки и навигационные цели на ' + path + ': ' + smallTargets.join(' | '));
    }
    /* Главная v19 «Графит и лайм»: квиз-тизер, фильтр проектов, тёмный герой
       и появление блоков — в отдельном контексте без reduced-motion. */
    const liveContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    const livePage = await liveContext.newPage(), liveErrors = [];
    livePage.on('pageerror', error => liveErrors.push(error.message));
    await livePage.goto(base + '/', { waitUntil: 'load' });
    /* Секции ниже первого экрана проявляются при прокрутке (IntersectionObserver). */
    await livePage.locator('#practice').scrollIntoViewIfNeeded();
    await livePage.waitForSelector('.hn-reveal.is-in');
    /* Квиз-тизер: выбор направления показывает результат со ссылкой. */
    await livePage.locator('.hn-quiz-opt[data-quiz-key="net"]').click();
    await livePage.waitForSelector('[data-quiz-result]:not([hidden])');
    assert.match(await livePage.locator('[data-quiz-title]').innerText(), /СетьПолис/, 'подбор направления советует СетьПолис');
    assert.equal(await livePage.locator('[data-quiz-link]').getAttribute('href'), 'stands/setpolis.html');
    assert.equal(await livePage.locator('.hn-quiz-opt[data-quiz-key="net"]').getAttribute('aria-pressed'), 'true');
    /* Фильтр проектов: «кейсы» оставляют два кейса, сброс возвращает все. */
    const homeProjects = await livePage.locator('[data-hn-project]').count();
    await livePage.locator('[data-hn-filter="case"]').click();
    assert.equal(await livePage.locator('[data-hn-project]:visible').count(), 2, 'фильтр «кейсы» оставляет два проекта');
    assert.equal(await livePage.locator('[data-hn-filter="case"]').getAttribute('aria-pressed'), 'true');
    await livePage.locator('[data-hn-filter="all"]').click();
    assert.equal(await livePage.locator('[data-hn-project]:visible').count(), homeProjects, 'сброс возвращает все проекты');
    /* Герой и тёмные панели живут на токене --hn-dark в обеих темах. */
    const probeColor = token => livePage.evaluate((name) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(' + name + ')';
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    }, token);
    for (const theme of ['light', 'dark']) {
      await livePage.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
      await livePage.waitForTimeout(350);
      /* Светлый класс: герой на почти белом фоне, панель «как учиться» мятная,
         подвал на светлой панели — чёрных подложек в обеих темах нет. */
      const sameColor = async (selector, token, what) => {
        const expected = await probeColor(token);
        const actual = await livePage.evaluate((sel) => getComputedStyle(document.querySelector(sel)).backgroundColor, selector);
        const parts = value => (String(value).match(/\d+/g) || []).slice(0, 3).map(Number);
        const [a, e] = [parts(actual), parts(expected)];
        /* При смене темы у кнопки идёт 180-мс transition цвета — ждём его. */
        assert(a.length === 3 && e.length === 3 && a.every((n, i) => Math.abs(n - e[i]) <= 2),
          theme + ': ' + what + ' (' + actual + ' vs ' + expected + ')');
      };
      await sameColor('.hn-hero', '--hn-bg', 'первый экран на светлом фоне --hn-bg');
      await sameColor('.hn-panel', '--hn-olive-soft', 'панель «как учиться» на мягкой оливковой --hn-olive-soft');
      await sameColor('.hn-footer', '--hn-paper', 'подвал на бумажной подложке --hn-paper');
      await sameColor('.hn-btn--accent', '--hn-ink', 'главная кнопка в герое — графитовая --hn-ink');
      await sameColor('.hn-space--net .hn-space-visual', '--hn-clay-soft', 'иллюстрация сети на мягкой терракоте');
      const heroLum = await livePage.evaluate(() => {
        const [r, g, b] = (getComputedStyle(document.querySelector('.hn-hero')).backgroundColor.match(/\d+/g) || []).slice(0, 3).map(Number);
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      });
      assert(heroLum > 0.8 || theme === 'dark', theme + ': герой не должен быть чёрным в светлой теме');
    }
    await livePage.setViewportSize({ width: 360, height: 800 });
    await livePage.waitForTimeout(150);
    assert(await noOverflow(livePage), overflowMsg('главная не даёт горизонтальной прокрутки на 360px'));
    assert.deepEqual(liveErrors, [], 'на главной нет ошибок в консоли');
    await liveContext.close();

    await page.setViewportSize({ width: 1440, height: 900 });
    assert.deepEqual(errors, []);
    console.log('Browser smoke: 360/390 overflow, search without shift, mobile menu, theme persistence, materials hub, setpolis and home v19 OK');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
