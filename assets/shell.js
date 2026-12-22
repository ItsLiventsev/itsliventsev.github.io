/* ==========================================================================
   itsliventsev · shell.js — the single navigation/behaviour layer (v18 «Импульс», 2026)
   Builds the floating glass masthead, table of contents, mobile drawer and
   tab bar, theme control, scroll progress, kinetic tilt and the live subnet
   demo. The search palette is lazily loaded from assets/search.js on first use.
   No dependencies. Everything degrades to plain HTML without JavaScript.
   Lesson engines keep working: this file only attaches semantic hooks to the
   markup they generate, it never rewrites their state.
   ========================================================================== */
(function () {
  'use strict';
  if (document.documentElement.dataset.uiReady === 'true') return;
  const doc = document;
  const body = doc.body;
  const dcl = doc.documentElement;
  const path = location.pathname.replace(/\/$/, '') || '/';
  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  const THEME_KEY = 'itsliventsev-theme';

  /* ——— area accent for the three learning spaces ——— */
  const area = path.startsWith('/stands/office') ? 'office'
    : path.startsWith('/stands/ops') ? 'operations'
    : path.startsWith('/stands/') && path !== '/stands/index.html' ? 'network'
    : 'general';
  body.dataset.area = area;

  const svg = (name, cls = 'ui-icon') => '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#' + name + '"></use></svg>';

  /* ——— theme ——— */
  const themeMeta = () => doc.querySelector('meta[name="theme-color"]');
  function paintTheme(theme) {
    if (theme === 'dark') dcl.dataset.theme = 'dark'; else delete dcl.dataset.theme;
    const meta = themeMeta();
    /* Цвет оболочки браузера — из токена --u-paper: раньше здесь жили литералы
       #131210 и #f6f2e9, которые разъехались с палитрой (#050810 / #edefec). */
    if (meta) {
      const paper = getComputedStyle(dcl).getPropertyValue('--u-paper').trim();
      meta.setAttribute('content', paper || (theme === 'dark' ? '#050810' : '#edefec'));
    }
    doc.querySelectorAll('[data-ui-theme-toggle]').forEach(button => {
      button.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      const label = theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';
      button.setAttribute('aria-label', label);
      button.title = label;
    });
  }
  function toggleTheme() {
    const next = dcl.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (error) { /* private mode */ }
    paintTheme(next);
    /* Тема применяется сразу (атрибут читается синхронно), а мягкость даёт
       короткий переход цветов: класс u-theme-switch включает его на 340 мс. */
    if (reduceMotion()) return;
    dcl.classList.add('u-theme-switch');
    window.setTimeout(() => dcl.classList.remove('u-theme-switch'), 340);
  }
  paintTheme(dcl.dataset.theme === 'dark' ? 'dark' : 'light');
  window.addEventListener('storage', event => {
    if (event.key === THEME_KEY) paintTheme(event.newValue === 'dark' ? 'dark' : 'light');
  });
  /* Системная тема — тема по умолчанию. Пока пользователь не выбрал свою
     (в localStorage пусто), страница следует за prefers-color-scheme и
     перекрашивается, если ОС переключила режим на ходу. */
  const systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if (systemDark && systemDark.addEventListener) {
    systemDark.addEventListener('change', event => {
      let chosen = '';
      try { chosen = localStorage.getItem(THEME_KEY) || ''; } catch (error) { chosen = ''; }
      if (chosen === 'dark' || chosen === 'light') return;
      paintTheme(event.matches ? 'dark' : 'light');
    });
  }

  /* ——— navigation model (v19 «Четыре коридора») ——— */
  /* Верхнее меню — не больше пяти пунктов, каждый кодирует тип контента:
     обзор, учёба (учебный контент: практика + объяснения + материалы),
     проекты, блог и статьи. «О себе» живёт на отдельной странице и в подвале;
     «Связаться» — отдельная кнопка-действие в шапке. Всё остальное —
     в меню-шторке. Учебные материалы лежат в /blog/materials/ — их тест
     относит к «Учёбе», а не к «Блогу». */
  const isStudy = p => p.startsWith('/stands/') || p === '/explainers.html' || p.startsWith('/explainers/') || p.startsWith('/blog/materials');
  const isBlog = p => p === '/blog.html' || (p.startsWith('/blog/') && !p.startsWith('/blog/materials'));
  const navItems = [
    { label: 'Обзор', href: '/', icon: 'home', test: p => p === '/' || p === '/index.html' },
    { label: 'Обучение', href: '/stands/index.html', icon: 'network', test: isStudy },
    { label: 'Проекты', href: '/projects.html', icon: 'projects', test: p => p === '/projects.html' || p.startsWith('/projects/') },
    { label: 'Блог', href: '/blog.html', icon: 'notes', test: isBlog },
    { label: 'Статьи', href: '/articles.html', icon: 'document', test: p => p === '/articles.html' || p.startsWith('/articles/') }
  ];
  /* Полный перечень разделов для шторки: меню в шапке короче, но в шторке
     на телефоне доступно всё, включая справку, архив, «О себе» и карту сайта. */
  const allSections = [
    { label: 'Обзор', href: '/', icon: 'home', test: p => p === '/' || p === '/index.html' },
    { label: 'Обучение', href: '/stands/index.html', icon: 'network', test: isStudy },
    { label: 'Проекты', href: '/projects.html', icon: 'projects', test: p => p === '/projects.html' || p.startsWith('/projects/') },
    { label: 'Блог', href: '/blog.html', icon: 'notes', test: isBlog },
    { label: 'Статьи', href: '/articles.html', icon: 'document', test: p => p === '/articles.html' || p.startsWith('/articles/') },
    { label: 'Архив', href: '/archive.html', icon: 'archive', test: p => p === '/archive.html' || p.startsWith('/archive/') },
    { label: 'Справка', href: '/faq.html', icon: 'help', test: p => p === '/faq.html' },
    { label: 'О себе', href: '/about.html', icon: 'award', test: p => p === '/about.html' }
  ];
  const spaces = [
    { label: 'СетьПолис', href: '/stands/setpolis.html', tone: 'net', profileKey: 'stands-profile' },
    { label: 'ОфисПолис', href: '/stands/office/index.html', tone: 'office', profileKey: 'office-profile' },
    { label: 'ДатаПолис', href: '/stands/ops/index.html', tone: 'ops', profileKey: 'ops-profile' }
  ];
  const networkResources = [
    { label: 'Тренажёры · 4 практикума', href: 'https://itsliventsev.github.io/netsys_trainer/' },
    { label: 'Сетевой диск · 24 инструкции', href: 'https://itsliventsev.github.io/netsys_drive/' }
  ];
  const isCurrent = test => { try { return test(path); } catch (error) { return false; } };

  /* ——— continue entry point on the home page ———
     «Продолжить» — из localStorage с честным пустым состоянием: пока профиль
     не заполнен, герой предлагает просто открыть практику; с профилем кнопка
     ведёт в последнее учебное пространство. */
  const savedProfile = () => {
    const read = key => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const value = JSON.parse(raw);
        return value && (value.name || value.group) ? value : null;
      } catch (error) { return null; }
    };
    const hit = spaces.find(space => read(space.profileKey));
    return hit || null;
  };
  function initContinue() {
    const cta = doc.querySelector('[data-continue]');
    if (!cta) return;
    const space = savedProfile();
    if (!space) return;
    cta.textContent = 'Продолжить в ' + space.label;
    cta.setAttribute('href', space.href);
  }
  initContinue();

  /* ——— progress of the three spaces on the home page ———
     Движки на главной не грузятся, но их состояние — контракт
     (AGENTS §2.3): labkit:, officekit:, opskit: хранят finished у каждой
     сданной работы. Оболочка читает эти ключи и рисует полосу; без JS
     остаётся честная подпись «прогресс считается в браузере». */
  function initSpaceProgress() {
    doc.querySelectorAll('[data-space-progress]').forEach(node => {
      const prefix = node.getAttribute('data-space-progress');
      const total = Number.parseInt(node.getAttribute('data-works-total'), 10);
      const track = node.querySelector('[data-space-progress-track]');
      const label = node.querySelector('[data-space-progress-label]');
      if (!prefix || !Number.isFinite(total) || total <= 0 || !track || !label) return;
      let done = 0;
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (!key || key.indexOf(prefix) !== 0) continue;
          let value = null;
          try { value = JSON.parse(localStorage.getItem(key)); } catch (error) { value = null; }
          if (value && value.finished) done += 1;
        }
      } catch (error) { return; }
      const percent = Math.round(done / total * 100);
      const bar = track.querySelector('i');
      if (bar) {
        bar.setAttribute('data-ws-value', String(percent));
        bar.style.setProperty('--p', String(percent / 100));
      }
      label.textContent = done === 0
        ? '0 из ' + total + ' работ — начните с первой'
        : done + ' из ' + total + ' работ · ' + percent + '%';
      node.setAttribute('data-progress-ready', 'true');
    });
  }
  initSpaceProgress();

  /* ——— legacy chrome removal ——— */
  doc.querySelectorAll('.site-header, .st-global-header, .bg-glyphs, .floating-elements, .ambient, .giant-word, .title-mark, #title-mark, .scroll-progress, .icon-moon, .site-nav').forEach(node => node.remove());
  // Old page chrome carried stray global navigation; drop it before wrapping.
  doc.querySelectorAll('body > .site-nav, body > .header-actions, body > .theme-toggle, body > .lang-btn').forEach(node => node.remove());

  const mainCandidate = doc.querySelector('main#main-content, main');
  /* Разделы со своей оболочкой (главная v21, статьи v23): у них своя шапка,
     свой сброс стилей и свой слой — общий shell им ничего не строит, чтобы не
     навешивать чужую шапку поверх родной. */
  if ((mainCandidate && mainCandidate.closest('.art-page, .prj-page')) || body.querySelector('main .art-article')) {
    const shellRoot = mainCandidate && mainCandidate.parentElement && mainCandidate.parentElement !== body
      ? mainCandidate.parentElement : mainCandidate;
    shellRoot.dataset.uiRoot = 'true';
    shellRoot.querySelectorAll('footer, .st-footer').forEach(footer => footer.classList.add('ui-footer'));
    const lastModified = new Date(doc.lastModified);
    if (!Number.isNaN(lastModified.getTime())) {
      const pad = value => String(value).padStart(2, '0');
      const iso = lastModified.getFullYear() + '-' + pad(lastModified.getMonth() + 1) + '-' + pad(lastModified.getDate());
      const visible = lastModified.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
      shellRoot.querySelectorAll('time[data-footer-updated]').forEach(el => { el.dateTime = iso; el.textContent = 'Обновлено ' + visible; });
    }
    body.classList.add('ui-ready');
    dcl.dataset.uiReady = 'true';
    return;
  }
  let root = doc.querySelector('[data-ui-root], [data-workspace-root], .page-wrap, .st-wrap');
  if (!root && mainCandidate) {
    const parent = mainCandidate.parentElement;
    root = parent && parent !== body ? parent : mainCandidate;
  }
  if (!root || root === body) {
    // Documents without any wrapper: create one so the grid keeps a column.
    root = doc.createElement('div');
    [...body.children].filter(node => !node.matches('.skip-link, .ui-masthead, script, .ui-drawer, .ui-overlay, .ui-tabbar')).forEach(node => root.append(node));
    body.append(root);
  }
  const main = root.querySelector('main#main-content, main') || mainCandidate;
  if (!root.dataset.uiRoot) root.dataset.uiRoot = 'true';

  /* ——— masthead ——— */
  const masthead = doc.createElement('header');
  masthead.className = 'ui-masthead';
  masthead.innerHTML = [
    '<div class="ui-masthead-inner">',
    '  <a class="ui-brand" href="/">',
    '    <span class="ui-brand-word">itsliventsev</span>',
    '    <span class="ui-brand-role">сети · системы · интерфейсы</span>',
    '    <span class="sr-only">— на главную</span>',
    '  </a>',
    '  <nav class="ui-nav" aria-label="Разделы сайта">',
    navItems.map(item => '<a class="ui-navlink" href="' + item.href + '"' + (isCurrent(item.test) ? ' aria-current="page"' : '') + '>' + item.label + '</a>').join(''),
    '  </nav>',
    '  <div class="ui-actions">',
    '    <a class="ui-nav-cta" href="/#contact">Связаться</a>',
    '    <button class="ui-search-open" type="button" aria-label="Поиск по материалам, Ctrl K" aria-haspopup="dialog">' + svg('search') + '<span>Поиск</span><kbd>Ctrl K</kbd></button>',
    '    <button class="ui-iconbtn ui-theme" type="button" data-ui-theme-toggle aria-pressed="false" aria-label="Включить тёмную тему">' + svg('moon') + '</button>',
    '    <button class="ui-iconbtn ui-menu-open" type="button" aria-label="Открыть меню" aria-expanded="false" aria-controls="ui-drawer">' + svg('menu') + '</button>',
    '  </div>',
    '  <span class="ui-scroll-progress" aria-hidden="true"></span>',
    '</div>'
  ].join('');
  /* Ссылка «перейти к содержанию» — часть баннера, а не «контент вне ориентиров»:
     переносим её в шапку (она там же первая в порядке обхода) и только потом
     ставим шапку в начало документа. */
  const skipLink = body.querySelector('.skip-link');
  if (skipLink) masthead.prepend(skipLink);
  body.prepend(masthead);

  /* ——— breadcrumbs for nested routes ——— */
  const segments = path.split('/').filter(Boolean).filter(part => part !== 'index.html');
  const sectionCrumbs = {
    stands: ['Пространства', '/stands/index.html'],
    projects: ['Проекты', '/projects.html'],
    articles: ['Статьи', '/articles.html'],
    blog: ['Заметки', '/blog.html'],
    archive: ['Архив', '/archive.html'],
    explainers: ['Объяснения', '/explainers.html']
  };
  const h1 = main && main.querySelector('h1');
  const title = clean(h1 ? (h1.innerText || h1.textContent) : '') || clean((doc.title || '').split(/[·|—–]/)[0]);
  if (main && segments.length > 1 && sectionCrumbs[segments[0]] && !main.querySelector('.ui-crumbs')) {
    const crumbs = doc.createElement('nav');
    crumbs.className = 'ui-crumbs';
    crumbs.setAttribute('aria-label', 'Хлебные крошки');
    /* Учебные материалы лежат в /blog/materials, но относятся к «Учёбе»,
       а не к блогу — крошка ведёт в учебный центр, а значение «Заметки»
       берётся только для блог-заметок. */
    const materialCrumb = segments[0] === 'blog' && segments[1] === 'materials'
      ? ['Обучение', '/stands/index.html']
      : sectionCrumbs[segments[0]];
    const [parentLabel, parentHref] = materialCrumb;
    const trail = [['Главная', '/'], [parentLabel, parentHref]];
    if (segments[0] === 'stands' && segments[1] === 'ops') trail.push(['ДатаПолис', '/stands/ops/index.html']);
    if (segments[0] === 'stands' && segments[1] === 'office') trail.push(['ОфисПолис', '/stands/office/index.html']);
    crumbs.innerHTML = trail.map(([label, href]) => '<a href="' + href + '">' + label + '</a><span aria-hidden="true">/</span>').join('')
      + '<span aria-current="page">' + (title.length > 48 ? title.slice(0, 46).trim() + '…' : title) + '</span>';
    main.prepend(crumbs);
  }

  /* ——— editorial margin: table of contents built from real headings ——— */
  const toc = doc.createElement('aside');
  toc.className = 'ui-toc';
  toc.id = 'ui-toc';
  toc.setAttribute('aria-label', 'На этой странице');
  const sectionWord = count => {
    const mod10 = count % 10, mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return 'раздел';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'раздела';
    return 'разделов';
  };
  const slug = value => clean(value).toLocaleLowerCase('ru-RU')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 48);
  const headings = main ? [...main.querySelectorAll('h2')].filter(el => {
    if (el.closest('details, dialog, [role="dialog"], [hidden], [aria-hidden="true"], .ui-toc, nav')) return false;
    return clean(el.textContent).length > 1;
  }) : [];
  const used = new Set([...doc.querySelectorAll('[id]')].map(el => el.id));
  const sectionLinks = [];
  headings.forEach((heading, index) => {
    let id = heading.id;
    if (!id) {
      const base = slug(heading.textContent) || 'razdel-' + (index + 1);
      id = base;
      let suffix = 2;
      while (used.has(id)) { id = base + '-' + suffix++; }
      heading.id = id;
    }
    used.add(id);
    if (sectionLinks.some(link => link.hash === '#' + id)) return;
    const label = [...heading.childNodes]
      .map(node => clean(node.textContent))
      .filter(Boolean)
      .join(' ');
    sectionLinks.push({ id, label: label || clean(heading.textContent), hash: '#' + id });
  });
  /* The home page is a showcase: its own tiles already act as the index. */
  const wantsToc = !main || !main.querySelector('.home-hero');
  if (wantsToc && sectionLinks.length >= 2) {
    toc.innerHTML = '<p class="ui-toc-title">На этой странице</p><ul class="ui-toc-list">'
      + sectionLinks.map(link => '<li><a class="ui-toc-link" href="' + link.hash + '">' + link.label + '</a></li>').join('')
      + '</ul><div class="ui-toc-meta">' + sectionLinks.length + ' ' + sectionWord(sectionLinks.length)
      + '<br><a href="/sitemap.html">Карта сайта →</a></div>';
    body.dataset.hasToc = 'true';
  }

  /* Свернутое на мобильном дерево не отодвигает заметки за пределы экрана;
     без JS оно остаётся обычным управляемым с клавиатуры <details>. */
  const wiki = root.querySelector('.kn-wiki-disclosure');
  if (wiki && window.matchMedia && window.matchMedia('(max-width: 1080px)').matches) wiki.open = false;

  /* ——— shell grid ——— */
  const shell = doc.createElement('div');
  shell.className = 'ui-shell';
  shell.dataset.toc = body.dataset.hasToc === 'true' ? 'true' : 'false';
  const page = doc.createElement('div');
  page.className = 'ui-page';
  body.insertBefore(shell, root);
  shell.append(page);
  if (shell.dataset.toc === 'true') shell.append(toc);
  page.append(root);

  /* ——— contextual sub navigation of a space ——— */
  /* Полоса раздела пространства берётся из запасной шапки страницы: сам <nav>
     становится подбаром. Раньше он заворачивался в новый <nav> с тем же именем
     — два одинаковых ориентира навигации на страницу (landmark-unique). */
  const legacyBar = doc.querySelector('.st-topbar');
  /* Ссылки раздела стендов повторяются в меню: на телефоне подбар скрыт
     (course.css, ≤820 px), чтобы у всех страниц был один сценарий — шапка,
     таббар и меню, — а разделы пространства остаются доступны из «Ещё». */
  let standLinks = [];
  if (legacyBar) {
    const legacyNav = legacyBar.querySelector('nav');
    if (legacyNav) {
      legacyNav.classList.add('ui-subbar', 'ui-subbar-nav');
      legacyNav.dataset.uiSubbar = '';
      if (!legacyNav.getAttribute('aria-label')) legacyNav.setAttribute('aria-label', 'Навигация раздела');
      legacyNav.querySelectorAll('.theme-toggle, .icon-moon, .icon-sun, .st-nav-admin').forEach(node => node.remove());
      standLinks = [...legacyNav.querySelectorAll('a[href]')].map(link => [
        clean(link.textContent),
        link.getAttribute('href'),
        link.getAttribute('aria-current') === 'page'
      ]);
      page.insertBefore(legacyNav, root);
    }
    legacyBar.remove();
  }
  // Old duplicated breadcrumb bars: the shell builds one trail per page.
  root.querySelectorAll('.st-crumbs, .crumbs, [aria-label="Хлебные крошки"]').forEach(node => {
    if (!node.classList.contains('ui-crumbs')) node.remove();
  });

  /* ——— footer ——— */
  root.querySelectorAll('footer, .st-footer').forEach(footer => {
    footer.classList.add('ui-footer');
    footer.querySelectorAll('.ws-inline-icon').forEach(icon => icon.classList.add('ui-inline-icon'));
  });
  const lastModified = new Date(doc.lastModified);
  if (!Number.isNaN(lastModified.getTime())) {
    const pad = value => String(value).padStart(2, '0');
    const iso = lastModified.getFullYear() + '-' + pad(lastModified.getMonth() + 1) + '-' + pad(lastModified.getDate());
    const visible = lastModified.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    root.querySelectorAll('time[data-footer-updated]').forEach(el => {
      el.dateTime = iso;
      el.textContent = 'Обновлено ' + visible;
    });
  }

  /* ——— mobile drawer + tab bar ——— */
  const drawer = doc.createElement('div');
  drawer.className = 'ui-drawer';
  drawer.id = 'ui-drawer';
  drawer.dataset.open = 'false';
  drawer.setAttribute('aria-label', 'Меню сайта');
  const drawerGroups = [
    ...(standLinks.length ? [['Раздел стендов', standLinks]] : []),
    ['Разделы', allSections.map(item => [item.label, item.href, isCurrent(item.test)])],
    ['Практика', spaces.map(item => [item.label, item.href, path.startsWith(item.href.replace(/\/index\.html$/, ''))])],
    ['Сетевые ресурсы', networkResources.map(item => [item.label, item.href, false, true])],
    ['Ещё', [['Карта сайта', '/sitemap.html', path === '/sitemap.html'], ['RSS-лента', '/feed.xml', false], ['Панель преподавателя', '/admin.html', path === '/admin.html']]]
  ];
  drawer.innerHTML = '<div class="ui-drawer-head"><span class="ui-brand-word">itsliventsev</span>'
    + '<button class="ui-iconbtn" type="button" data-ui-drawer-close aria-label="Закрыть меню">' + svg('close') + '</button></div>'
    + drawerGroups.map(([caption, links]) => '<div class="ui-drawer-group"><p class="ui-drawer-caption">' + caption + '</p>'
      + links.map(([label, href, current, external]) => '<a class="ui-drawer-link" href="' + href + '"' + (current ? ' aria-current="page"' : '') + (external ? ' target="_blank" rel="noopener"' : '') + '>' + label + '<span aria-hidden="true">' + (external ? '↗' : '→') + '</span>' + (external ? '<span class="sr-only"> (откроется в новой вкладке)</span>' : '') + '</a>').join('')
      + '</div>').join('');
  const overlay = doc.createElement('div');
  overlay.className = 'ui-overlay';
  overlay.dataset.open = 'false';
  overlay.setAttribute('aria-hidden', 'true');
  body.append(drawer, overlay);

  const tabbar = doc.createElement('nav');
  tabbar.className = 'ui-tabbar';
  tabbar.setAttribute('aria-label', 'Быстрая навигация');
  /* Пять пунктов — один сценарий на всех страницах: ровно один активный.
     То, что живёт только в меню (справка, карта, архив, панель), помечает
     активным «Ещё» — иначе на этих страницах таббар «молчит». Статьи
     вынесены из шторки в таббар, а кнопка «Ещё» открывает полное меню. */
  const morePaths = ['/faq.html', '/sitemap.html', '/archive.html', '/admin.html', '/about.html'];
  const tabs = [
    ['/', 'home', 'Обзор', p => p === '/' || p === '/index.html'],
    ['/stands/index.html', 'network', 'Обучение', isStudy],
    ['/projects.html', 'projects', 'Проекты', p => p === '/projects.html' || p.startsWith('/projects/')],
    ['/blog.html', 'notes', 'Блог', isBlog],
    ['/articles.html', 'document', 'Статьи', p => p === '/articles.html' || p.startsWith('/articles/')]
  ];
  tabbar.innerHTML = tabs.map(([href, icon, label, test]) => '<a href="' + href + '"' + (isCurrent(test) ? ' aria-current="page"' : '') + '>' + svg(icon) + '<span>' + label + '</span></a>').join('');
  body.append(tabbar);
  const menuTab = tabbar.querySelector('a[href="#ui-menu"]');
  if (menuTab) menuTab.addEventListener('click', event => { event.preventDefault(); setDrawer(true); });

  const menuButton = masthead.querySelector('.ui-menu-open');
  let lastFocus = null;
  function setDrawer(open) {
    drawer.dataset.open = open ? 'true' : 'false';
    overlay.dataset.open = open ? 'true' : 'false';
    menuButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    page.toggleAttribute('inert', open);
    tabbar.toggleAttribute('inert', open);
    if (open) {
      lastFocus = doc.activeElement;
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-modal', 'true');
      drawer.querySelector('a[href], button')?.focus();
    } else {
      drawer.removeAttribute('role');
      drawer.removeAttribute('aria-modal');
      if (lastFocus && drawer.contains(doc.activeElement) === false && page.contains(lastFocus)) { /* focus already restored below */ }
      if (lastFocus && !page.contains(doc.activeElement) && doc.activeElement !== menuButton) (lastFocus.focus ? lastFocus : menuButton).focus();
    }
  }
  menuButton.addEventListener('click', () => setDrawer(drawer.dataset.open !== 'true'));
  overlay.addEventListener('click', () => { setDrawer(false); menuButton.focus(); });
  drawer.querySelector('[data-ui-drawer-close]').addEventListener('click', () => { setDrawer(false); menuButton.focus(); });
  drawer.addEventListener('click', event => { if (event.target.closest('a')) setDrawer(false); });
  doc.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drawer.dataset.open === 'true') { setDrawer(false); menuButton.focus(); }
    if (event.key === 'Tab' && drawer.dataset.open === 'true') {
      const focusable = [...drawer.querySelectorAll('a[href], button:not([disabled])')];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 820 && drawer.dataset.open === 'true') setDrawer(false); }, { passive: true });

  /* ——— theme buttons ——— */
  doc.querySelectorAll('[data-ui-theme-toggle], .theme-toggle').forEach(button => {
    button.dataset.uiThemeToggle = '';
    button.classList.add('ui-iconbtn', 'ui-theme');
    button.innerHTML = svg('moon');
    button.addEventListener('click', event => { event.preventDefault(); toggleTheme(); });
  });
  doc.querySelectorAll('.lang-btn').forEach(button => { button.classList.add('ui-btn', 'ui-btn--sm'); masthead.querySelector('.ui-actions').insertBefore(button, masthead.querySelector('.ui-theme')); });

  /* ——— поиск: ленивый загрузчик палитры ———
     Палитра поиска — половина веса оболочки, а нужна она только по клику,
     Ctrl+K или «/». shell.js держит загрузчик и горячие клавиши, сама палитра
     живёт в assets/search.js. Если модуль не загрузился (нет сети и кэша),
     открываем карту сайта: разделы всё равно доступны. */
  window.__uiShell = { doc, body, svg, networkResources, toggleTheme, reduceMotion };
  let searchApi = window.__uiSearch || null;
  let searchLoading = null;
  function loadSearch() {
    searchApi = searchApi || window.__uiSearch || null;
    if (searchApi) return Promise.resolve(searchApi);
    if (searchLoading) return searchLoading;
    searchLoading = new Promise((resolve, reject) => {
      const script = doc.createElement('script');
      script.src = '/assets/search.js';
      script.async = true;
      script.onload = () => {
        searchApi = window.__uiSearch || null;
        if (searchApi) resolve(searchApi); else { searchLoading = null; reject(new Error('search')); }
      };
      script.onerror = () => { searchLoading = null; reject(new Error('search')); };
      doc.head.append(script);
    });
    return searchLoading;
  }
  function openSearch() {
    loadSearch().then(api => api.open()).catch(() => { location.href = '/sitemap.html'; });
  }
  masthead.querySelector('.ui-search-open').addEventListener('click', openSearch);
  /* Кнопка поиска на первом экране главной: тот же палитра-загрузчик. */
  doc.querySelectorAll('[data-ui-search-open]').forEach(button => button.addEventListener('click', openSearch));
  doc.addEventListener('keydown', event => {
    const typing = /input|textarea|select/i.test(event.target.tagName) || event.target.isContentEditable;
    if ((event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) || (event.key === '/' && !typing)) {
      event.preventDefault();
      openSearch();
    }
  });



  /* ——— table of contents: active section ——— */
  if (shell.dataset.toc === 'true' && 'IntersectionObserver' in window) {
    const links = [...toc.querySelectorAll('.ui-toc-link')];
    const mark = id => links.forEach(link => {
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    const targets = links.map(link => doc.getElementById(link.hash.slice(1))).filter(Boolean);
    const spy = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) mark(visible.target.id);
    }, { rootMargin: '-18% 0px -70% 0px', threshold: 0 });
    targets.forEach(target => spy.observe(target));
    if (location.hash) mark(location.hash.slice(1));
  }

  /* ——— back to top ——— */
  let toTop = doc.querySelector('#to-top, [data-ui-to-top]');
  if (!toTop) {
    toTop = doc.createElement('button');
    toTop.type = 'button';
    toTop.className = 'ui-to-top';
    toTop.setAttribute('aria-label', 'Наверх');
    toTop.title = 'Наверх';
    toTop.innerHTML = svg('arrow-up');
    body.append(toTop);
  }
  toTop.classList.add('ui-to-top');
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }));
  let toTopTick = false;
  const mastheadBar = doc.querySelector('.ui-masthead');
  const updateToTop = () => {
    toTop.classList.toggle('show', window.scrollY > 520);
    /* Шапка липкая и стеклянная: при прокрутке кромка становится ярче. */
    if (mastheadBar) mastheadBar.classList.toggle('is-scrolled', window.scrollY > 8);
    const range = dcl.scrollHeight - window.innerHeight;
    const progress = range > 0 ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
    dcl.style.setProperty('--u-scroll', progress.toFixed(4));
    toTopTick = false;
  };
  window.addEventListener('scroll', () => { if (!toTopTick) { toTopTick = true; requestAnimationFrame(updateToTop); } }, { passive: true });
  updateToTop();

  /* ——— counters used on the home page ——— */
  doc.querySelectorAll('[data-count-to]').forEach(node => {
    const target = parseInt(node.dataset.countTo, 10);
    if (!Number.isFinite(target) || reduceMotion()) { node.textContent = String(Number.isFinite(target) ? target : node.textContent); return; }
    const start = performance.now();
    const step = now => {
      const progress = Math.min(1, (now - start) / 700);
      node.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  /* ——— scroll reveal ———
     Лёгкое движение только у блоков ниже первого экрана: сдвиг на 14px без
     изменения прозрачности, поэтому контраст и замеры axe не страдают.
     Блоки с липкими рельсами и первым экраном не трогаем вовсе. */
  if ('IntersectionObserver' in window && !reduceMotion()) {
    const fold = window.innerHeight;
    const explicit = [...doc.querySelectorAll('[data-ui-reveal]')];
    const auto = [...doc.querySelectorAll('main > section, main > article > section')]
      .filter(node => !node.matches('[data-ui-reveal]'))
      .filter(node => !node.querySelector('.ui-rail, .ui-toc, [data-ui-sticky], .sticky'))
      .filter(node => node.getBoundingClientRect().top > fold * 0.9);
    const revealables = [...explicit.slice(0, 3), ...auto.slice(0, 12)];
    if (revealables.length) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-revealed'); io.unobserve(entry.target); } });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.04 });
      revealables.forEach(node => { node.classList.add('ui-reveal'); io.observe(node); });
    }
  }

  /* ——— code blocks: keyboard-focusable, copy action ——— */
  main?.querySelectorAll('pre').forEach(pre => {
    if (!pre.hasAttribute('tabindex')) pre.setAttribute('tabindex', '0');
    if (pre.querySelector('[data-ui-copy]')) return;
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'ui-btn ui-btn--sm ui-copy';
    button.dataset.uiCopy = '';
    button.textContent = 'Копировать';
    button.addEventListener('click', () => {
      const text = pre.querySelector('code')?.innerText ?? pre.innerText;
      const done = () => { button.textContent = 'Скопировано'; window.setTimeout(() => { button.textContent = 'Копировать'; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done).catch(() => {});
    });
    pre.append(button);
  });

  /* ——— wide tables get a labelled scroll container ——— */
  main?.querySelectorAll('table').forEach(table => {
    table.dataset.wsTable = 'true';
    if (table.parentElement?.hasAttribute('data-ui-table-wrap')) return;
    const wrap = doc.createElement('div');
    wrap.dataset.uiTableWrap = 'true';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Таблица, горизонтальная прокрутка');
    table.parentNode.insertBefore(wrap, table);
    wrap.append(table);
  });

  /* ——— prefetch internal documents on intent ——— */
  const prefetched = new Set();
  function prefetch(href) {
    if (!href || prefetched.has(href) || prefetched.size > 24) return;
    try {
      const url = new URL(href, location.origin);
      if (url.origin !== location.origin) return;
      if (!/\.html$/.test(url.pathname) && url.pathname !== '/' && !url.pathname.endsWith('/')) return;
      prefetched.add(href);
      const link = doc.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = url.pathname;
      doc.head.append(link);
    } catch (error) { /* ignore */ }
  }
  doc.addEventListener('pointerover', event => { const a = event.target.closest?.('a[href]'); if (a) prefetch(a.getAttribute('href')); }, { passive: true });
  doc.addEventListener('focusin', event => { const a = event.target.closest?.('a[href]'); if (a) prefetch(a.getAttribute('href')); });

  /* ======================================================================
     Lesson runtime hooks. Engines render their own markup; this adapter only
     names the parts (surface, row, state…) so one stylesheet can theme them.
     ====================================================================== */
  function decorate(scope) {
    if (!scope || scope.nodeType !== 1) return;
    const all = selector => scope.matches(selector) ? [scope, ...scope.querySelectorAll(selector)] : [...scope.querySelectorAll(selector)];
    const attr = (selector, name, value = 'true') => all(selector).forEach(el => el.setAttribute(name, value));
    const surfaces = '.card, .p-card, .pub-card, .note-card, .lab-panel, .st-panel, .op-panel, .office-panel, .admin-card, .quest-card, .esp-section, .wiki-group, .ticket-card, .notice';
    attr(surfaces, 'data-ws-surface');
    attr('#profile-gate', 'data-ws-profile-gate');
    attr('#profile-form', 'data-ws-profile-form');
    all('.flat-field').forEach(el => el.setAttribute('data-ws-field', el.querySelector('#mascot-picker-host') ? 'mascot' : 'true'));
    attr('#profile-form button[type="submit"]', 'data-ws-action', 'primary');
    attr('#cab-dashboard', 'data-ws-dashboard');
    attr('.cab-grid', 'data-ws-dashboard-grid');
    attr('.cab-grid > aside', 'data-ws-profile-summary');
    attr('.cab-grid > section', 'data-ws-quest-panel');
    attr('.roadmap-overview', 'data-ws-roadmap-overview');
    attr('.roadmap-meter', 'data-ws-roadmap-meter');
    attr('.quest-glyph', 'data-ws-quest-icon');
    attr('.quest-side', 'data-ws-quest-meta');
    attr('.greet-card', 'data-ws-greeting');
    attr('.greet-mascot', 'data-ws-greeting-icon');
    attr('.greet-body', 'data-ws-greeting-body');
    attr('.st-hero, .uni-hero', 'data-ws-hero');
    attr('.st-hero-index', 'data-ws-index');
    attr('.flat-profile', 'data-ws-profile');
    attr('.zone-head, .st-section-head', 'data-ws-section-head');
    attr('.bento-grid, .glossary-grid', 'data-ws-grid');
    all('.grid').forEach(el => {
      const tokens = String(el.className || '').split(/\s+/);
      const base = tokens.find(token => token.startsWith('grid-cols-'));
      el.setAttribute('data-ws-grid', 'utility');
      el.style.setProperty('--ws-grid-base', base ? base.slice('grid-cols-'.length) : '1');
    });
    all('.flex').forEach(el => {
      const classes = String(el.className || '');
      el.setAttribute('data-ws-flex', 'true');
      if (/\bflex-col\b/.test(classes)) el.setAttribute('data-ws-direction', 'column');
      if (/\bflex-wrap\b/.test(classes)) el.setAttribute('data-ws-wrap', 'wrap');
      if (/\bjustify-between\b/.test(classes)) el.setAttribute('data-ws-justify', 'between');
      if (/\bjustify-center\b/.test(classes)) el.setAttribute('data-ws-justify', 'center');
      if (/\bitems-center\b/.test(classes)) el.setAttribute('data-ws-align', 'center');
      if (/\bitems-start\b/.test(classes)) el.setAttribute('data-ws-align', 'start');
    });
    attr('.min-w-0', 'data-ws-min-width');
    attr('.shrink-0', 'data-ws-no-shrink');
    all('.notice, .callout').forEach(el => {
      el.dataset.wsCallout = 'true';
      const classes = String(el.className || '');
      el.dataset.wsTone = /error|danger/.test(classes) ? 'danger' : /warn/.test(classes) ? 'warm' : /info/.test(classes) ? 'info' : 'neutral';
    });
    attr('.wiki-layout', 'data-ws-layout', 'wiki');
    attr('.wiki-nav', 'data-ws-wiki-nav');
    attr('.article-meta', 'data-ws-meta');
    attr('.flat-row, .step-card, .mat-row', 'data-ws-row');
    attr('.lab-progress, .xp-bar, .lg-bar, .quest-progress', 'data-ws-progress');
    /* Полосы прогресса получают значение из данных, а не из inline-стиля:
       <i data-ws-value="42"> → --p: 0.42 (наследуется заливкой). Статическая
       проверка запрещает inline-стили в шаблонах, поэтому вход один — атрибут. */
    all('[data-ws-value]').forEach(el => {
      const raw = Number(String(el.getAttribute('data-ws-value')).replace('%', '').replace(',', '.'));
      if (!Number.isFinite(raw)) return;
      el.style.setProperty('--p', String(Math.max(0, Math.min(100, raw)) / 100));
    });
    attr('.lp-head', 'data-ws-panel-head');
    attr('.lp-body', 'data-ws-panel-body');
    attr('.lab-layout, .ops-board, .lab-steps', 'data-ws-grid', 'cards');
    attr('.cmd-duo, .plus-minus, .rca-fields', 'data-ws-grid', 'two');
    attr('.task-list, .lab-checks, .st-goals', 'data-ws-stack');
    attr('.task-item, .cmd-row, .ticket', 'data-ws-row');
    attr('.q-item', 'data-ws-surface');
    attr('.q-opts', 'data-ws-options');
    attr('.q-opt', 'data-ws-option');
    attr('.mc-speech', 'data-ws-message');
    attr('.task-body', 'data-ws-task-body');
    attr('.task-hint', 'data-ws-task-hint');
    attr('.task-title', 'data-ws-task-title');
    attr('.is-active', 'data-ws-active');
    attr('.task-item.is-done, .q-opt.is-ok', 'data-ws-state', 'complete');
    attr('.q-opt.is-bad', 'data-ws-state', 'error');
    attr('.is-disabled', 'data-ws-state', 'locked');
    attr('.theory-block, .reflect-item, .cmd-col', 'data-ws-inset');
    attr('.lab-terminal, .lab-editor, .term-screen, .lt-screen', 'data-ws-console');
    attr('.st-modal, .st-modal-box', 'data-ws-modal');
    attr('.lk-progress-strip, .ops-statusbar', 'data-ws-progress-strip');
    attr('[role="tablist"]', 'data-ws-tabs');
    all('button').forEach(el => {
      el.setAttribute('data-ws-control', 'true');
      if (/\b(btn|flat-btn|primary)\b/.test(el.className)) el.setAttribute('data-ws-action', /\b(btn-primary|btn-main|primary)\b/.test(el.className) ? 'primary' : 'secondary');
    });
    all('a').forEach(el => { if (/\b(btn|flat-btn|quick-bubble|ws-button)\b/.test(el.className)) el.setAttribute('data-ws-action', 'secondary'); });
    all('.pill, .chip, .badge, .p-tag, .kind-badge, .flat-badge, .p-status, .sev, .tag-hash, .ws-tag, .gl-term-tag').forEach(el => {
      const classes = String(el.className || '');
      el.setAttribute('data-ws-tag', 'true');
      if (/green|ok|complete|gl-term-new/.test(classes)) { el.dataset.wsTone = 'success'; el.dataset.wsState = 'complete'; }
      else if (/red|error|danger/.test(classes)) el.dataset.wsTone = 'danger';
      else if (/amber|orange|warm|verm/.test(classes)) el.dataset.wsTone = 'warm';
      else if (/blue|info/.test(classes)) el.dataset.wsTone = 'info';
      else if (/purple|violet/.test(classes)) el.dataset.wsTone = 'accent';
      if (/soon|locked|wait/.test(classes)) el.dataset.wsState = 'locked';
      else if (/active|new/.test(classes)) el.dataset.wsState = 'active';
    });
  }
  decorate(root);
  if ('MutationObserver' in window) {
    const observer = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
      if (node.nodeType === 1) decorate(node);
    })));
    observer.observe(root, { childList: true, subtree: true });
  }

  /* ——— live subnet demo on the home page ———
     A small 2D model: the range input moves the prefix and the mask, network
     and host count update immediately. Markup stays readable without JS. */
  function initSubnetDemo() {
    doc.querySelectorAll('[data-demo-subnet]').forEach(root => {
      const range = root.querySelector('[data-demo-range]');
      if (!range) return;
      const ipInt = [192, 168, 10, 130].reduce((sum, octet) => sum * 256 + octet, 0);
      const intToIp = value => [24, 16, 8, 0].map(shift => Math.floor(value / Math.pow(2, shift)) % 256).join('.');
      const render = () => {
        const prefix = Math.max(0, Math.min(32, Number(range.value) || 24));
        const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
        const network = (ipInt & mask) >>> 0;
        const hosts = prefix >= 31 ? (prefix === 31 ? 2 : 0) : Math.pow(2, 32 - prefix) - 2;
        const set = (selector, text) => { const node = root.querySelector(selector); if (node) node.textContent = text; };
        set('[data-demo-prefix]', '/' + prefix);
        set('[data-demo-mask]', intToIp(mask));
        set('[data-demo-net]', intToIp(network));
        set('[data-demo-hosts]', String(hosts));
        range.setAttribute('aria-valuetext', 'Префикс ' + prefix + ', хостов ' + hosts);
      };
      range.addEventListener('input', render);
      render();
    });
  }
  initSubnetDemo();

  /* ——— Mascot guide on study pages ———
     Only inside educational projects (body.flat-scope): a small companion emoji
     and one practical tip after the hero. Main pages stay restrained. */
  function initAreaMascot() {
    if (!body.classList.contains('flat-scope')) return;
    const mainRoot = doc.querySelector('main');
    if (!mainRoot || mainRoot.querySelector('.st-mascot-note')) return;
    const hero = mainRoot.querySelector('.st-hero, [data-ws-hero]');
    if (!hero) return;
    const area = body.classList.contains('office-scope') ? 'office' : body.classList.contains('ops-scope') ? 'ops' : 'net';
    const guides = {
      net: ['🦝', 'Енот-наставник', 'подсказывает по шагам, но не решает за вас: ошибка в стенде — часть практики.'],
      office: ['🦉', 'Сова-наставник', 'следит за структурой файлов и подписями: проверьте формат перед сдачей.'],
      ops: ['🦀', 'Краб-дежурный', 'держит смену и напоминает о SLA: сначала фиксируем симптом, потом версию.']
    };
    const guide = guides[area] || guides.net;
    const note = doc.createElement('div');
    note.className = 'st-mascot-note';
    note.dataset.mascot = area;
    note.innerHTML = '<span class="st-mascot-emoji" aria-hidden="true">' + guide[0] + '</span>'
      + '<p><strong>' + guide[1] + '.</strong> ' + guide[2] + '</p>';
    hero.insertAdjacentElement('afterend', note);
  }
  initAreaMascot();

  body.classList.add('ui-ready');
  dcl.dataset.uiReady = 'true';

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
  }
})();
