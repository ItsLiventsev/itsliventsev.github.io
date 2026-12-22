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
    /* Оболочка (поиск, шторка, таббар) живёт на внутренних страницах;
       главная v19 «Графит и лайм» проверяется отдельно ниже. */
    /* Оболочка shell.js проверяется на странице, которая её использует;
       витрина проектов v24 — своя оболочка .prj-page, её проверки ниже. */
    await page.goto(base + '/faq.html', { waitUntil: 'load' });
    await page.waitForSelector('body.ui-ready');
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
    const drawerLink = page.locator('.ui-drawer a', { hasText: 'Обучение' }).first();
    await drawerLink.click();
    await page.waitForURL('**/stands/index.html');
    assert(await noOverflow(page), overflowMsg('каталог пространств без прокрутки на 390px'));

    /* Один сценарий навигации: на стендах тот же таббар, что и на всём сайте,
       а собственная шапка раздела не добавляет вторую строку — её ссылки
       приходят в меню группой «Раздел стендов». */
    await page.goto(base + '/stands/lab-vlan-cisco.html', { waitUntil: 'load' });
    assert(await page.locator('.ui-tabbar').isVisible(), 'на стендах должен быть общий таббар');
    assert.equal(await page.locator('.ui-tabbar a').count(), 5, 'в таббаре пять пунктов и на стенде');
    assert.equal((await page.locator('.ui-tabbar a[aria-current="page"]').innerText()).trim(), 'Обучение',
      'на стенде активен пункт «Обучение»');
    assert.equal(await page.locator('.ui-subbar').count(), 1, 'подбар раздела должен остаться в разметке');
    assert(!(await page.locator('.ui-subbar').isVisible()), 'на телефоне подбар скрыт — навигация одна');
    const tabbarBox = await page.locator('.ui-tabbar').boundingBox();
    assert(tabbarBox.height >= 44, 'таббар должен быть не ниже 44px: ' + tabbarBox.height);
    /* Таббар ведёт на четыре направления и обзор; полное меню открывает
       кнопка шторки в шапке. */
    await page.locator('.ui-menu-open').click();
    await page.waitForFunction(() => document.querySelector('.ui-drawer')?.dataset.open === 'true');
    assert.equal(await page.locator('.ui-drawer-caption', { hasText: 'Раздел стендов' }).count(), 1,
      'в меню должна быть группа «Раздел стендов»');
    assert(await page.locator('.ui-drawer a', { hasText: 'каталог' }).count() > 0,
      'ссылки раздела должны быть доступны из меню');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.ui-drawer')?.dataset.open === 'false');
    assert(await noOverflow(page), overflowMsg('стенд без прокрутки на 390px'));

    await page.setViewportSize({ width: 1440, height: 900 });
    /* Главная v19: свой переключатель темы и общий ключ высоты цвета. */
    await page.goto(base + '/', { waitUntil: 'load' });
    const toggle = page.locator('[data-hn-theme]').first();
    await toggle.click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await page.reload({ waitUntil: 'load' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'тема переживает перезагрузку');
    await page.locator('[data-hn-theme]').first().click();
    assert.notEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');

    /* Каталог: фильтр, поиск и сброс работают на одной разметке во всех витринах.
       Статьи — единственная витрина, которая рисует и строки, и чипы из JSON уже
       после загрузки: здесь проверяется, что контракт видит новую разметку. */
    await page.goto(base + '/articles.html', { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('[data-catalog-search]')?.hidden === false);
    const articleRows = page.locator('#pub-list [data-catalog-tags]');
    await articleRows.first().waitFor();
    const articleTotal = await articleRows.count();
    const articleChips = page.locator('#pub-filters [data-catalog-filter]');
    const articleStatus = page.locator('[data-catalog-status]');
    if (await articleChips.count() > 1) {
      await articleChips.nth(1).click();
      const narrowed = await page.locator('#pub-list [data-catalog-tags]:visible').count();
      assert(narrowed >= 1 && narrowed <= articleTotal, 'фильтр статей сужает список');
      assert.match(await articleStatus.innerText(), /Найдено: \d+/, 'чип, нарисованный скриптом, обновляет статус');
      assert.equal(await articleChips.nth(1).getAttribute('aria-pressed'), 'true', 'выбранный чип нажат');
      assert.equal(await articleChips.first().getAttribute('aria-pressed'), 'false');
      await articleChips.first().click();
      assert.equal(await page.locator('#pub-list [data-catalog-tags]:visible').count(), articleTotal, 'сброс возвращает все статьи');
      assert.equal(await articleStatus.innerText(), '', 'без фильтра статус пуст');
    }
    await page.locator('[data-catalog-search] input').fill('нет такой статьи');
    assert.equal(await page.locator('#pub-list [data-catalog-tags]:visible').count(), 0, 'поиск по статьям находит пусто');
    assert.match(await articleStatus.innerText(), /Ничего не найдено/, 'пустой результат объяснён');
    assert.equal(await page.locator('[data-catalog-empty]').isVisible(), true, 'заглушка видна на пустом результате');
    await page.locator('[data-catalog-clear]').click();
    assert.equal(await page.locator('#pub-list [data-catalog-tags]:visible').count(), articleTotal, 'очистка возвращает список');
    assert.equal(await page.locator('[data-catalog-empty]').isVisible(), false, 'заглушка снова спрятана');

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
    console.log('Browser smoke: 360/390 overflow, search dialog, drawer, theme persistence, home v19 quiz/filter and targets OK');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
