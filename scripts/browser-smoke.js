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
    /* В шапке две кнопки поиска: видимая в .hn-brand-wrap и запасная в скрытом
       мобильном меню. Строгий локатор должен указывать на видимую кнопку. */
    const headerSearch = page.locator('.site-search-open:not(.hn-mobile-search)');
    await headerSearch.waitFor();
    assert(await noOverflow(page), overflowMsg('нет горизонтальной прокрутки на 390px'));
    assert((await page.locator('.hn-header').boundingBox()).height < 120, 'шапка компактна на мобильном');
    assert.equal(await headerSearch.getAttribute('aria-keyshortcuts'), 'Control+K Meta+K');
    /* На 390px подпись кнопки скрыта CSS, поэтому проверяем текст в разметке. */
    assert.match(await headerSearch.textContent(), /Поиск/);

    const beforeSearch = await page.evaluate(() => ({
      width: Math.round(document.documentElement.getBoundingClientRect().width),
      headerWidth: Math.round(document.querySelector('.hn-header').getBoundingClientRect().width),
      scrollX: window.scrollX
    }));
    await headerSearch.click();
    await page.waitForSelector('.site-search:not([hidden])');
    await page.locator('#site-search-input').fill('сети');
    await page.waitForSelector('.site-search-result a.is-active');
    const firstResultHref = await page.locator('.site-search-result a').first().getAttribute('href');
    const activeResultHref = () => page.evaluate(() => document.querySelector('.site-search-result a.is-active')?.getAttribute('href'));
    assert.equal(await activeResultHref(), firstResultHref, 'первый результат подсвечен после ввода запроса');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'site-search-input', 'фокус остаётся в поле поиска');
    await page.keyboard.press('ArrowDown');
    assert.notEqual(await activeResultHref(), firstResultHref, 'стрелка вниз выделяет следующий результат');
    await page.keyboard.press('ArrowUp');
    assert.equal(await activeResultHref(), firstResultHref, 'стрелка вверх возвращает выделение к первому результату');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'site-search-input', 'стрелки не уводят фокус из поля ввода');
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

    /* Материалы: каталог PDF-инструкций, поиск, фильтр по разделу и сброс. */
    await page.goto(base + '/articles.html', { waitUntil: 'load' });
    const matItems = page.locator('[data-materials-item]');
    const matTotal = await matItems.count();
    assert(matTotal >= 25, 'в каталоге материалов все карточки');
    assert.equal(await page.locator('[data-materials-status]').innerText(), 'Показано: ' + matTotal + ' из ' + matTotal, 'статус материалов в начале');
    await page.locator('[data-materials-query]').fill('нет такого материала');
    assert.equal(await page.locator('[data-materials-item]:visible').count(), 0, 'поиск материалов находит пусто');
    assert.match(await page.locator('[data-materials-status]').innerText(), /Ничего не найдено/, 'пустой результат материалов объяснён');
    assert.equal(await page.locator('[data-materials-empty]').isVisible(), true, 'заглушка материалов видна');
    await page.locator('[data-materials-clear]').click();
    assert.equal(await page.locator('[data-materials-item]:visible').count(), matTotal, 'очистка возвращает материалы');
    await page.locator('[data-materials-section]').selectOption('10');
    assert.equal(await page.locator('[data-materials-item]:visible').count(), 3, 'раздел «Мониторинг» показывает три материала');
    await page.locator('[data-materials-clear]').click();
    await page.locator('[data-materials-query]').fill('Zabbix');
    const searchHint = page.locator('[data-materials-global-hint]');
    assert.equal(await searchHint.isVisible(), true, 'подсказка сквозного поиска видна при запросе');
    assert.match(await searchHint.innerText(), /Zabbix.*по всему сайту/, 'подсказка называет запрос и сквозной поиск');
    await searchHint.click();
    await page.waitForSelector('.site-search:not([hidden])');
    assert.equal(await page.locator('#site-search-input').inputValue(), 'Zabbix', 'подсказка открывает сквозной поиск с запросом');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.site-search', { state: 'hidden' });
    await page.locator('[data-materials-clear]').click();

    /* Страница преподавателя: один H1, крошки, вход в панель, нет переполнения. */
    await page.goto(base + '/teachers.html', { waitUntil: 'load' });
    assert.equal(await page.locator('h1').count(), 1, 'на странице преподавателя один H1');
    assert(await page.locator('.hn-crumbs').isVisible(), 'у страницы преподавателя есть хлебные крошки');
    assert(await page.locator('main a[href="/admin.html"]').count() >= 1, 'со страницы преподавателя есть вход в панель');
    assert(await noOverflow(page), overflowMsg('страница преподавателя без горизонтальной прокрутки'));

    /* Лента v2: статическая страница из 12 записей, рубрики — отдельные
       страницы, теги и поиск работают на текущей странице. */
    await page.goto(base + '/feed.html', { waitUntil: 'load' });
    const feedItems = page.locator('[data-feed-item]');
    const feedTotal = await feedItems.count();
    assert(feedTotal >= 8, 'в ленте есть записи');
    assert.equal(await page.locator('[data-feed-item]:visible').count(), feedTotal, 'первая страница показывает все свои записи');
    await page.locator('a.fd-chip[href="/feed/rubric/notes.html"]').click();
    await page.waitForURL('**/feed/rubric/notes.html');
    const noteVisible = await page.locator('[data-feed-item]:visible').count();
    assert(noteVisible > 0, 'страница рубрики «Заметки о практике» показывает записи');
    await page.goto(base + '/feed.html', { waitUntil: 'load' });
    const tagBtn = page.locator('[data-feed-tag]').first();
    await tagBtn.click();
    assert.equal(await tagBtn.getAttribute('aria-pressed'), 'true', 'тег нажат');
    const tagVisible = await page.locator('[data-feed-item]:visible').count();
    assert(tagVisible > 0 && tagVisible <= feedTotal, 'фильтр по тегу сужает ленту');
    await tagBtn.click();
    await page.locator('[data-feed-query]').fill('нет такой записи');
    assert.equal(await page.locator('[data-feed-item]:visible').count(), 0, 'поиск по ленте находит пусто');
    assert.equal(await page.locator('[data-feed-empty]').isVisible(), true, 'заглушка ленты видна');
    await page.locator('[data-feed-clear]').click();
    assert((await page.locator('[data-feed-item]:visible').count()) > 0, 'очистка возвращает ленту');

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

    /* Старые адреса, Лента без JS и доступность меню. */
    await page.goto(base + '/blog.html', { waitUntil: 'load' });
    await page.waitForURL('**/feed.html');
    assert(await page.locator('[data-feed-item]').first().isVisible(), 'старый адрес заметок ведёт в Ленту');
    {
      const headerCta = page.locator('.hn-header .hn-header-cta');
      const ctaDisplay = await headerCta.evaluate((el) => getComputedStyle(el).display);
      assert.equal(ctaDisplay, 'none', 'на телефоне дублирующая кнопка CTA в шапке скрыта');
      await page.locator('[data-hn-menu-open]').click();
      await page.waitForSelector('[data-hn-mobile]:not([hidden])');
      assert(await page.locator('.hn-mobile .hn-mobile-cta').isVisible(), 'кнопка действия видна в мобильном меню');
      assert.equal(await page.locator('.hn-mobile a[href="/articles.html"]').count(), 1, 'Материалы есть в мобильном меню');
    }

    const noJs = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
    try {
      const plain = await noJs.newPage();
      await plain.goto(base + '/articles.html', { waitUntil: 'load' });
      assert(await plain.locator('.hn-nav a').count() >= 4, 'навигация существует без JS');
      assert(await plain.locator('[data-materials-item]').count() >= 25, 'учебные материалы видны без JS');
      await plain.goto(base + '/feed.html', { waitUntil: 'load' });
      assert(await plain.locator('[data-feed-item]').count() >= 8, 'лента видна без JS');
      assert(await noOverflow(plain), overflowMsg('без JS лента не создаёт горизонтальную прокрутку'));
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

    for (const path of ['/', '/projects.html', '/articles.html', '/feed.html', '/faq.html', '/about.html', '/explainers/index.html', '/stands/index.html', '/stands/league.html', '/stands/setpolis.html', '/stands/glossary.html', '/stands/lab-vlan-cisco.html', '/archive.html', '/articles/praktiko-orientirovannoe-obuchenie-i-trudoustroystvo-vypusknikov.html', '/projects/esports.html']) {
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
      const smallTargets = await page.evaluate(() => [...document.querySelectorAll('button, .btn, .hn-nav a, .hn-mobile a, .site-search-open')]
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
    assert.match(await livePage.locator('[data-quiz-title]').innerText(), /Сетевая лаборатория/, 'подбор направления советует Сетевая лаборатория');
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
      await sameColor('.btn--primary', '--hn-ink', 'главная кнопка в герое — графитовая --hn-ink');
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
