/* Static regression harness for the v18 «Импульс» shell. Zero dependencies, Node >= 18.
   It asserts the contracts the rest of the project relies on: one shell, one token layer,
   no legacy assets, accessible landmarks and honest data components. */
'use strict';
const fs = require('fs');
const path = require('path');
const { LAYERS } = require('./lib/css-layers');
const { readRepo } = require('./lib/read-text');
const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
const failures = [];
function ok(value, message) { if (value) pass++; else { fail++; failures.push(message); } }
function read(file) { return readRepo(file); }
function exists(file) { return fs.existsSync(path.join(ROOT, file)); }
function walk(dir, pattern) {
  const output = [];
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const relative = path.join(dir, item.name);
    if (item.isDirectory()) {
      if (!['.git', 'node_modules', '__pycache__', '.arena', '_site'].includes(item.name)) output.push(...walk(relative, pattern));
    } else if (pattern.test(item.name)) output.push(relative.replace(/\\/g, '/'));
  }
  return output;
}
const html = walk('.', /\.html$/);
/* Yandex ownership challenges are plain-text tokens served at the site root,
   not web pages. Keep them in the repository, but outside page contracts. */
const verificationFiles = new Set([
  'yandex_74e6f2b7e422703c.html',
  'yandex_be1b9be51092fcd8.html'
]);
const contentPages = html.filter(file => file !== 'assets/offline.html' && !verificationFiles.has(file));
const stands = html.filter(file => file.startsWith('stands/'));

/* 74 базовых маршрута + страницы базы знаний (заметки, указатель рубрик, сами
   рубрики, заглушка графа; §18 pages.css) + страницы учебных материалов
   (blog/materials.html и темы blog/materials/<id>.html) = 164. Число базовых
   маршрутов уменьшилось на один, потому что прежняя одиночная заметка блога
   теперь считается частью базы знаний, а не отдельным документом. */
const materialPages = contentPages.filter(file => file === 'blog/materials.html'
  || /^blog\/materials\/[a-z0-9-]+\.html$/.test(file));
/* its — медиа: 13 материалов в media/ — отдельный массив, как статьи базы знаний. */
const mediaPages = contentPages.filter(file => file.startsWith('media/') && file.endsWith('.html'));
/* blog/materials.html тоже подходит под шаблон заметки верхнего уровня, поэтому
   из базы знаний он исключён явно — иначе страница посчиталась бы дважды. */
const knowledgePages = contentPages.filter(file => (file === 'blog/topics.html'
  || /^blog\/topics\/[a-z-]+\.html$/.test(file) || /^blog\/[a-z0-9-]+\.html$/.test(file))
  && file !== 'blog/materials.html');
ok(contentPages.length === 94 + knowledgePages.length + materialPages.length + mediaPages.length,
  'ожидалось ' + (94 + knowledgePages.length + materialPages.length + mediaPages.length)
  + ' контентных HTML-страниц, получено ' + contentPages.length);
ok(stands.length === 62, 'ожидалось 62 учебных маршрута, получено ' + stands.length);
ok(exists('assets/offline.html'), 'нет автономной страницы для офлайн-перехода');

/* Лента не должна показывать редирект-заглушки: их файлы живут, чтобы старый
   URL не отдавал 404, но в манифесте это не публикации. Регрессия уже
   случалась — бот build-post-index.js возвращал их после пересборки. */
/* RSS: в feed.xml не должно быть «undefined»/NaN в датах и двойного
   экранирования сущностей («&amp;gt;») — оба случая уже выходили на сайт. */
{
  const feed = read('feed.xml');
  ok(!/undefined|NaN/.test(feed), 'feed.xml: в ленте литерал undefined или NaN');
  ok(!/&amp;(amp|lt|gt|quot|#39);/.test(feed), 'feed.xml: двойное экранирование сущностей');
  ok((feed.match(/<item>/g) || []).length > 0, 'feed.xml: лента пуста');
}

for (const manifest of ['blog/posts.json', 'articles/posts.json', 'media/posts.json']) {
  if (!exists(manifest)) continue;
  const posts = JSON.parse(read(manifest));
  const stubs = posts.filter((post) => {
    const file = path.join(manifest.split('/')[0], post.file || '');
    return exists(file) && /http-equiv="refresh"/i.test(read(file));
  });
  ok(stubs.length === 0, manifest + ': в ленте редирект-заглушки — '
    + stubs.map((post) => post.slug).join(', '));
}

/* ── каждая страница: один shell, одни токены, никакого legacy ── */
for (const file of contentPages) {
  const source = read(file);
  /* Главная v19 «Графит и лайм» — самостоятельный слой: свои токены и базовые
     правила в assets/home-v19.css, своя шапка и свой скрипт. Контракт старой
     оболочки (tokens/base/pages/shell) к ней не применяется. */
  const isHomeV19 = file === 'index.html' && source.includes('home-v19.css');
  /* Раздел статей (v23) — такой же самостоятельный слой, как главная: витрина
     /articles.html и страницы /articles/*.html живут на assets/articles.css,
     своих токенах и своей шапке; общий shell подключается только ради поиска. */
  const isArtV23 = (file === 'articles.html' || file.startsWith('articles/')) && source.includes('/assets/articles.css');
  /* Раздел проектов (v24) — третий самостоятельный слой после главной и статей:
     витрина проектов, кейсы, каталог объяснений, словарь и архив живут на
     assets/projects.css, со своей шапкой, темой, меню и подвалом. */
  const isPrjV24 = source.includes('/assets/projects.css');
  /* Страницы интерактивных объяснений переехали на язык главной: home-v19.css + explainers.css. */
const isExplainersV19 = file.startsWith('explainers/') && source.includes('/assets/home-v19.css') && source.includes('/assets/explainers.css');
const isFaqV19 = file === 'faq.html' && source.includes('/assets/home-v19.css') && source.includes('/assets/faq-v19.css');
const isRedirectPage = ['blog.html', 'explainers.html'].includes(file) && /http-equiv="refresh"/i.test(source);
const isStandV19 = ['stands/rewards.html', 'stands/teams.html', 'stands/league.html', 'stands/office/rewards.html', 'stands/ops/rewards.html', 'stands/ops/crew-ops.html'].includes(file) && source.includes('/assets/home-v19.css') && source.includes('/assets/course.css');
const isServiceV19 = ['404.html', 'assets/offline.html', 'sitemap.html', 'privacy.html', 'projects/glossary.html'].includes(file) && source.includes('/assets/home-v19.css');
const isArchiveV19 = file.startsWith('archive/') && source.includes('/assets/home-v19.css') && source.includes('/assets/about-v19.css');
const isAdminV19 = file === 'admin.html' && source.includes('/assets/home-v19.css') && source.includes('/assets/admin-v19.css');
/* «its — медиа» (blog.html) — четвёртый самостоятельный слой: тёмная база,
     своя шапка, логотип с перебором слов и форма «прислать своё» на
     assets/blog.css (классы .med-*). */
  const isBlogMed = file === 'its.html' && source.includes('/assets/blog.css');
  /* Материалы медиараздела (media/*.html) — те же токены blog.css, но другая разметка:
     shell со своей шапкой med-header, без data-catalog-filter и без data-med-menu-open. */
  const isMediaPage = file.startsWith('media/') && source.includes('/assets/blog.css');
  /* «О себе» и «Архив» переехали на язык главной: home-v19.css + about-v19.css, своя шапка hn-header без shell.js. */
  const isAboutV19 = ['about.html', 'archive.html'].includes(file) && source.includes('/assets/home-v19.css');
  /* Хабы учебных вселенных v27 живут на языке главной: home-v19.css + course.css, своя шапка hn-header без shell.js. */
  const HN_WORK_PAGES = ['stands/lab-ios-basics.html', 'stands/lab-alt-basics.html', 'stands/lab-ip-subnet.html', 'stands/lab-cabling.html', 'stands/switch-ovs.html', 'stands/lab-vlan-cisco.html', 'stands/lab-intervlan.html', 'stands/lab-static-cisco.html', 'stands/lab-frr.html', 'stands/lab-nat-firewall.html', 'stands/dhcp-alt.html', 'stands/lab-ssh-sudo.html', 'stands/lab-dns-bind.html', 'stands/lab-netdoc.html', 'stands/lab-final.html', 'stands/office/office-docs.html', 'stands/office/office-scan.html', 'stands/office/office-sheets.html', 'stands/office/office-charts.html', 'stands/office/office-slides.html', 'stands/office/office-animation.html', 'stands/office/office-draw.html', 'stands/office/office-db.html', 'stands/office/office-monitor.html', 'stands/office/office-web.html', 'stands/ops/ops-install-alt.html', 'stands/ops/ops-install-win.html', 'stands/ops/ops-inventory.html', 'stands/ops/ops-samba-ad.html', 'stands/ops/ops-win-ad.html', 'stands/ops/ops-domain-join.html', 'stands/ops/ops-dns-time.html', 'stands/ops/ops-files.html', 'stands/ops/ops-web.html', 'stands/ops/ops-remote.html', 'stands/ops/ops-monitor.html', 'stands/ops/ops-backup.html', 'stands/ops/ops-log-audit.html', 'stands/ops/ops-net-tshoot.html', 'stands/ops/ops-security-change.html', 'stands/ops/ops-final.html'];
  const isHubV27 = ['stands/index.html', 'stands/setpolis.html', 'stands/office/index.html', 'stands/ops/index.html', 'stands/methodology.html', 'stands/ai/index.html', 'stands/ai/m01-01.html', 'stands/ai/m01-02.html', 'stands/ai/m01-03.html', 'stands/ai/m02-01.html', 'stands/ai/m02-02.html', 'stands/ai/m03-01.html', 'stands/ai/m03-02.html', 'stands/ai/m03-03.html'].concat(HN_WORK_PAGES).includes(file) && source.includes('/assets/home-v19.css');
  if (isHomeV19) {
    ok(source.includes('/assets/home-v19.css'), 'index.html: не подключён слой главной home-v19.css');
    ok(read('assets/home-v19.css').includes('--hn-'), 'home-v19.css: нет собственных токенов главной (--hn-*)');
    ok(source.includes('/assets/home-v19.js'), 'index.html: не подключён скрипт главной home-v19.js');
  } else if (isHubV27) {
    ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
    ok(source.includes('/assets/course.css'), file + ': учебная страница без course.css');
    ok(source.includes('data-hn-theme') && source.includes('data-hn-menu-open'), file + ': у хаба нет переключателя темы или меню');
  } else if (isArtV23) {
    ok(source.includes('/assets/articles.css'), file + ': не подключён слой статей articles.css');
    ok(read('assets/articles.css').includes('--hn-bg'), 'articles.css: нет собственных токенов раздела (--hn-*)');
    ok(source.includes('/assets/home-v19.css') && source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет общей шапки или подвала главной');
    ok(source.includes('data-hn-theme') && source.includes('data-hn-menu-open'), file + ': нет переключателя темы или меню');
    ok(exists('assets/articles.css'), 'нет слоя assets/articles.css');
  } else if (isExplainersV19) {
ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
ok(source.includes('/assets/explainers.css'), file + ': не подключён слой объяснений explainers.css');
ok(source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет шапки или подвала главной');
ok(source.includes('data-hn-theme') && source.includes('data-hn-menu-open'), file + ': нет переключателя темы или меню');
ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
ok(source.includes('<main id="content">'), file + ': main без id="content"');
} else if (isStandV19) {
ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
ok(source.includes('/assets/course.css'), file + ': не подключён слой практики course.css');
ok(source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет шапки или подвала главной');
ok(source.includes('data-hn-theme') && source.includes('data-hn-menu-open'), file + ': нет переключателя темы или меню');
ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
ok(source.includes('<main id="content">'), file + ': main без id="content"');
} else if (isServiceV19) {
ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': служебная страница тянет чужие общие слои');
ok(/<main id="content">/.test(source), file + ': main без id="content"');
} else if (isArchiveV19) {
ok(source.includes('/assets/home-v19.css') && source.includes('/assets/about-v19.css'), file + ': не подключены слои главной и архива');
ok(source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет шапки или подвала главной');
ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
ok(source.includes('<main id="content">') && source.includes('class="ar-crumbs"'), file + ': нет main или хлебных крошек');
} else if (isAdminV19) {
ok(source.includes('/assets/home-v19.css') && source.includes('/assets/admin-v19.css'), file + ': не подключены слои главной и админки');
ok(source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет шапки или подвала главной');
ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': админка тянет старые общие слои');
ok(source.includes('<main id="content">') && source.includes('id="sub-modal"'), file + ': нет main или модального окна');
} else if (isFaqV19) {
ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
ok(source.includes('/assets/faq-v19.css'), file + ': не подключён слой справки faq-v19.css');
ok(source.includes('class="hn-header'), file + ': нет шапки главной');
ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
ok(source.includes('<main id="content">'), file + ': main без id="content"');
} else if (isRedirectPage) {
ok(/http-equiv="refresh"/i.test(source) && (source.includes('url=/articles.html') || source.includes('url=/explainers/index.html')), file + ': редирект ведёт не туда');
} else if (isBlogMed) {
    ok(source.includes('/assets/blog.css'), file + ': не подключён слой раздела «its — медиа» blog.css');
    ok(read('assets/blog.css').includes('--med-'), 'blog.css: нет собственных токенов раздела (--med-*)');
    ok(source.includes('class="med-header'), file + ': у страницы медиа нет своей шапки med-header');
    ok(source.includes('data-med-menu-open') && source.includes('data-catalog-search'), file + ': нет меню или поиска по ленте');
    ok(exists('assets/blog.js'), 'нет скрипта assets/blog.js');
    ok(source.includes('/assets/blog.js'), file + ': не подключён скрипт раздела blog.js');
    ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
    ok(source.includes('<main id="content">'), file + ': main без id="content"');
  } else if (isMediaPage) {
    ok(source.includes('/assets/blog.css'), file + ': не подключён слой раздела «its — медиа» blog.css');
    ok(read('assets/blog.css').includes('--med-'), 'blog.css: нет собственных токенов раздела (--med-*)');
    ok(source.includes('class="med-header'), file + ': у страницы медиа нет своей шапки med-header');
    ok(source.includes('class="med-skip"'), file + ': нет ссылки перехода к содержанию med-skip');
    ok(exists('assets/blog.js'), 'нет скрипта assets/blog.js');
    ok(source.includes('/assets/blog.js'), file + ': не подключён скрипт раздела blog.js');
    ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
    ok(/<main id="content"/.test(source), file + ': main без id="content"');
  } else if (isAboutV19) {
    ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
    ok(source.includes('/assets/about-v19.css'), file + ': не подключён слой страниц about-v19.css');
    ok(read('assets/about-v19.css').includes('--hn-'), 'about-v19.css: нет токенов главной');
    ok(source.includes('data-hn-theme') && source.includes('data-hn-menu-open'), file + ': нет переключателя темы или меню');
    ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
    ok(source.includes('<main id="content">'), file + ': main без id="content"');
  } else if (isPrjV24) {
    ok(source.includes('/assets/projects.css'), file + ': не подключён слой раздела проектов projects.css');
    ok(read('assets/projects.css').includes('--hn-bg'), 'projects.css: нет собственных токенов раздела (--hn-*)');
    ok(source.includes('/assets/home-v19.css') && source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет общей шапки или подвала главной');
    ok(source.includes('data-hn-theme') && source.includes('data-hn-menu-open'), file + ': нет переключателя темы или меню');
    ok(exists('assets/projects.css'), 'нет слоя assets/projects.css');
    ok(exists('assets/projects.js'), 'нет скрипта assets/projects.js');
    ok(source.includes('/assets/projects.js'), file + ': не подключён скрипт раздела проектов projects.js');
    ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
    ok(source.includes('<main id="content">'), file + ': main без id="content"');
  } else {
    ok(source.includes('/assets/tokens.css'), file + ': не подключены дизайн-токены');
    ok(source.includes('/assets/base.css'), file + ': не подключён базовый слой');
    ok(source.includes('/assets/pages.css'), file + ': не подключён слой страниц');
    ok(source.includes('/assets/shell.js'), file + ': не подключён общий shell');
  }
  /* Литерал undefined в разметке — всегда баг сборки: шаблон получил
     отсутствующее значение и напечатал его. Ловится здесь, а не глазами. */
  ok(!/undefined/.test(source.replace(/<script[\\s\\S]*?<\/script>/g, '')), file + ': в разметке литерал «undefined»');
  ok((source.match(/<main\b/g) || []).length === 1, file + ': ожидался ровно один main');
  ok((source.match(/<h1\b/g) || []).length === 1, file + ': ожидался ровно один H1');
  ok(source.includes('lang="ru"'), file + ': не задан язык документа');
  if (isArtV23) ok(source.includes('class="art-skip"'), file + ': нет ссылки перехода к содержанию art-skip');
  ok(source.includes('skip-link') || ((isHomeV19 || isHubV27 || isAboutV19) && source.includes('hn-skip')) || (isArtV23 && source.includes('art-skip')) || (isPrjV24 && source.includes('prj-skip')) || isExplainersV19 || isFaqV19 || isRedirectPage || isStandV19 || isServiceV19 || isArchiveV19 || isAdminV19 || (isBlogMed && source.includes('med-skip')) || (isMediaPage && source.includes('med-skip')),
    file + ': нет ссылки перехода к содержимому');
  ok(/<nav\b/.test(source), file + ': нет семантической навигации');
  ok(!/\sstyle="/.test(source), file + ': остались inline-стили');
  ok(!/assets\/(?:workspace[^"']*|site\.js|shared-chrome\.js|i18n\.js|home-activity\.js|catalog\.css|stands\.css|ops\.css|office\.css)/.test(source), file + ': подключён удалённый legacy-ассет');
  ok(!source.includes('fonts.googleapis.com') && !source.includes('DM+Serif+Display'), file + ': осталась внешняя загрузка шрифтов');
  ok(source.includes('/assets/fonts/golos-text-cyrillic-wght-normal.woff2'), file + ': не предзагружен Golos Text');
  ok(!source.includes('literata-'), file + ': остался прелоад или @font-face удалённой Literata');
  ok(!source.includes('class="ambient"') && !source.includes('class="floating-elements"') && !source.includes('scroll-progress'), file + ': осталась декоративная разметка старого дизайна');
  ok(!/class="[^"]*\b(?:glass|backdrop-blur)\b/.test(source), file + ': glassmorphism в разметке');
  /* Тема по умолчанию — системная: без этого скрипта в <head> пользователь с
     тёмной ОС получает светлый экран до первого клика. Редиректы не в счёт. */
  ok(/http-equiv="refresh"/i.test(source) || source.includes('prefers-color-scheme: dark'), file + ': тема не наследует системную настройку');
  for (const match of source.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];
    ok(/\balt="/.test(tag) && /\bwidth="\d+"/.test(tag) && /\bheight="\d+"/.test(tag) && /(\bloading="lazy"|\bfetchpriority="high")/.test(tag), file + ': изображению нужны alt, размеры и lazy loading или fetchpriority=high для LCP');
  }
  if (file.startsWith('stands/') && !isPrjV24) {
    ok(source.includes('/assets/course.css'), file + ': учебная страница без course.css');
    if (file !== 'stands/index.html' && file !== 'stands/methodology.html' && !file.startsWith('stands/ai/')) ok(/data-ws-|class="(?:st-|ops-|office-|lab-|league-)/.test(source), file + ': учебная страница без хуков course.css');
  }
  /* data-accent — мёртвый атрибут: ни один селектор и ни один скрипт его не
     читает, а значения разъехались (cocoa у двух страниц, amber у десяти). */
  ok(!/data-accent=/.test(source), file + ': мёртвый атрибут data-accent');
  if (file.includes('/') && file !== 'projects/glossary.html') {
    ok(/<time\b[^>]*data-footer-updated/.test(source) || file.startsWith('archive/'), file + ': нет семантической даты обновления');
  }
}

/* ── токены ── */
const tokens = read('assets/tokens.css');
ok(tokens.includes('prefers-reduced-motion'), 'token layer: нет режима reduced motion');
for (const name of ['--u-paper', '--u-surface', '--u-ink', '--u-ink-2', '--u-muted', '--u-accent', '--u-line', '--u-font-display', '--u-font-ui', '--u-font-mono', '--u-fs-4xl', '--u-s4', '--u-s8', '--u-r-xs', '--u-r-md', '--u-r-lg']) {
  ok(tokens.includes(name), 'token layer: отсутствует ' + name);
}
ok(!/--u-font-(?:ui|display):[^;]*(Inter|Roboto|Arial|system-ui)/i.test(tokens), 'в качестве основных шрифтов выбран запрещённый стек');
ok(/--u-font-display:\s*"Golos Text"/.test(tokens), 'заголовки v18.2 набраны Golos Text');
ok(/--u-font-brand:\s*"Unbounded"/.test(tokens), 'словесный знак v18.2 набран Unbounded');
ok(/--u-font-ui:\s*"Golos Text"/.test(tokens) && /--u-font-serif:\s*"Golos Text"/.test(tokens), 'интерфейс и длинное чтение остаются на Golos Text');
ok(/--u-font-mono:\s*"JetBrains Mono"/.test(tokens), 'машинные метки и код набраны JetBrains Mono');
ok(!/Literata/.test(tokens), 'в токенах осталась удалённая Literata');
ok(!tokens.includes('workspace.css'), 'в токенах остались ссылки на удалённый файл');
const colorLib = require('./lib/color');
function tokenColor(name) { return tokens.match(new RegExp(name + ':\\s*([^;]+);'))?.[1]?.trim(); }
function contrast(a, b) { return colorLib.ratio(a, b); }
for (const [fg, bg] of [['--u-ink', '--u-paper'], ['--u-ink-2', '--u-paper'], ['--u-muted', '--u-paper'], ['--u-faint', '--u-paper'], ['--u-accent', '--u-paper'], ['--u-ok', '--u-ok-soft'], ['--u-info', '--u-info-soft'], ['--u-warn', '--u-warn-soft'], ['--u-danger', '--u-danger-soft'], ['--u-net', '--u-net-soft'], ['--u-office', '--u-office-soft'], ['--u-ops', '--u-ops-soft']]) {
  const a = tokenColor(fg), b = tokenColor(bg);
  ok(a && b && contrast(a, b) >= 4.5, 'контраст пары ' + fg + ' / ' + bg + ' ниже WCAG AA');
}

/* ── слои CSS ── */
const base = read('assets/base.css');
const pages = read('assets/pages.css');
/* Семейные слои: главная и кейсы вынесены из pages.css, контракты дизайн-системы
   живут в них — проверять только общий файл теперь мало. */
const homeCss = read('assets/home.css');
const casesCss = read('assets/cases.css');

/* ── CSS: правила без селекторов и висячие скобки ──
   Такой дефект уже случался: при вырезании блока комментарий остался, а
   селектор исчез — объявления повисли без правила. Браузер молча проглатывает
   эту часть файла, и целый слой компонентов перестаёт применяться. Поэтому
   вложенность скобок проверяется по файлу целиком, а каждый блок обязан
   начинаться с селектора или ат-правила. */
function cssStructure(source, label) {
  /* Комментарии выбрасываем: в них живут и «{», и примеры разметки. */
  const clean = source.replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  let line = 1;
  const stray = [];
  const closers = [];
  for (const ch of clean) {
    if (ch === '\n') line++;
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      /* Закрывающая скобка без открывающей — хвост блока, у которого
         потерялся селектор. */
      if (depth < 0) { closers.push(line); depth = 0; }
    } else if (ch === ';' && depth === 0) {
      /* Точка с запятой вне блока — объявление без правила: селектор
         потерялся, а тело осталось. Браузер молча выбрасывает такие
         объявления вместе с соседним правилом. */
      stray.push(line);
    }
  }
  ok(depth === 0, label + ': незакрытых блоков CSS — ' + depth);
  ok(closers.length === 0, label + ': лишняя «}» в строках ' + closers.slice(0, 3).join(', '));
  ok(stray.length === 0, label + ': объявления без селектора в строках ' + stray.slice(0, 3).join(', '));
}
cssStructure(pages, 'pages.css');
cssStructure(base, 'base.css');
cssStructure(read('assets/articles.css'), 'articles.css');
cssStructure(read('assets/projects.css'), 'projects.css');

for (const contract of ['.ui-masthead', '.ui-navlink', '.ui-drawer', '.ui-tabbar', 'dialog.ui-search', '.ui-crumbs', '.ui-footer', '.ui-btn', '.skip-link', ':focus-visible']) {
  ok(base.includes(contract), 'base.css: отсутствует контракт ' + contract);
}
const familyCss = pages + '\n' + homeCss + '\n' + casesCss;
for (const contract of ['.home-hero', '.bento', '.catalog-row', '.editorial', '.faq', '.map-grid', '.archive-cat', '.glossary-grid', '.case-facts', '.feed-item', '.ui-section']) {
  ok(familyCss.includes(contract), 'слои страниц: отсутствует контракт ' + contract);
}
ok(!/!important/.test(base) || (base.match(/!important/g) || []).length < 12, 'в базовом слое слишком много !important');
ok(tokens.includes('--u-section') && tokens.includes('--u-area'), 'токены v18.2: нет ролей акцента раздела или пространства');
ok(!/backdrop-filter/.test(base + pages + homeCss + casesCss), 'оболочка v18.2 не использует blur и backdrop-filter');
ok(!base.includes('ui-brand-mark'), 'оболочка v18.2 оставляет только словесный знак без логотипа-знака');
ok(!/linear-gradient\([^)]*(?:#6d28d9|#7c3aed|#8b5cf6|#4f46e5)/i.test(base + pages), 'фиолетово-синие градиенты запрещены');
const courseStyles = read('assets/course.css');
ok(courseStyles.includes('[data-ws-hero]') && courseStyles.includes('[data-ws-surface]'), 'course.css не покрывает учебные поверхности');

/* ── контракт «стили только в CSS» ──
   Инлайн-стили ломают темы, reduced motion и axe; значения передаются данными
   (data-ws-value → --p). Блюр-стекло запрещено по дизайн-коду: оно превращает
   интерфейс в «стеклянные карточки» и убивает контраст в тёмной теме. */
for (const file of walk('assets', /\.js$/)) {
  const source = read(file);
  ok(!/\sstyle="/.test(source), file + ': inline-стиль в шаблоне — передайте значение через data-ws-value');
  ok(!/setAttribute\(\s*['"]style['"]/.test(source), file + ': setAttribute("style") вместо CSS-переменной');
}
for (const file of walk('assets', /\.css$/)) {
  const source = read(file);
  if (source.includes('backdrop-filter')) ok(source.includes('-webkit-backdrop-filter') || file === 'assets/explainers.css', file + ': у backdrop-filter нет -webkit-префикса для Safari');
}
ok(read('assets/shell.js').includes("'[data-ws-value]'"), 'shell.js: нет применения data-ws-value к полосам прогресса');
ok(/\[data-ws-progress\]/.test(courseStyles), 'course.css: нет стилизации полос прогресса');

/* ── скрипты ── */
const shell = read('assets/shell.js');
for (const behavior of ['aria-current', 'aria-expanded', 'IntersectionObserver', "'Escape'", 'data-ui-theme-toggle', 'ui-toc', 'ui-drawer', 'ui-tabbar', 'matchMedia']) {
  ok(shell.includes(behavior), 'shell.js: отсутствует функциональный контракт ' + behavior);
}
/* Поиск вынесен в ленивый модуль: оболочка держит загрузчик, палитра и индекс
   живут в search.js и скачиваются по первому обращению. */
ok(exists('assets/search.js'), 'нет ленивого модуля поиска assets/search.js');
ok(shell.includes('/assets/search.js') && shell.includes('__uiSearch'), 'shell.js: нет загрузчика палитры поиска');
const searchModule = read('assets/search.js');
for (const behavior of ['search-index.json', "'Escape'", 'ui-search-input', 'Возможно, вы имели в виду', 'Ничего не найдено', 'Индекс недоступен', 'withinOneEdit', 'go-practice']) {
  ok(searchModule.includes(behavior), 'search.js: отсутствует контракт ' + behavior);
}
/* Верхнее меню — не больше пяти пунктов; «Связаться» — отдельное действие.
   Редизайн 2027: «О себе» переехало на /about.html, «Объяснения» —
   первый пункт после практики. */
{
  const navBlock = shell.slice(shell.indexOf('const navItems = ['), shell.indexOf('const allSections = ['));
  ok((navBlock.match(/\{ label: '/g) || []).length === 4, 'в верхнем меню должно быть четыре пункта');
  for (const label of ["'Обзор'", "'Обучение'", "'Проекты'", "'Статьи'"]) ok(navBlock.includes('label: ' + label), 'в меню нет пункта ' + label);
  ok(!navBlock.includes("'О себе'"), '«О себе» живёт на /about.html, а не в верхнем меню');
  ok(!navBlock.includes("'Заметки'") && !navBlock.includes("'Архив'") && !navBlock.includes("'Справка'"), 'меню в шапке должно остаться коротким');
  ok(shell.includes('class="ui-nav-cta"') && shell.includes('href="/#contact"'), 'в шапке нет действия «Связаться»');
  ok(shell.includes("'Обучение'") && shell.includes("'Статьи'") && !shell.includes('/its.html'), 'в оболочке нет пункта «its» — медиараздел не афишируется с основного сайта');
  ok(shell.includes("'/explainers/index.html'"), 'оболочка не ссылается на каталог объяснений');
}
ok(!read('assets/shell.js').includes('ui-emoji'), 'в оболочке остались эмодзи-акценты');
ok(shell.includes("doc.querySelector('.st-topbar')") && !/root\.querySelector\('\.st-topbar'\)/.test(shell), 'shell.js должен искать верхнюю полосу в документе, а не в контенте');
const feed = read('assets/feed.js');
for (const behavior of ['/assets/data/activity.json', 'api.github.com/repos/ItsLiventsev/itsliventsev.github.io/commits', "per_page', '100'", 'sessionStorage', 'itsliventsev:activity:v2', 'data-activity-chart', 'data-activity-commit', 'data-activity-count', 'data-activity-total']) {
  ok(feed.includes(behavior), 'feed.js: отсутствует контракт ' + behavior);
}
ok(feed.includes("since") && feed.includes('Date.now'), 'feed.js должен запрашивать скользящее окно, а не всю историю');
ok(feed.indexOf('/assets/data/activity.json') < feed.indexOf('api.github.com'), 'feed.js должен сначала читать снимок, а к API идти только как к фолбэку');

/* Снимок активности: 30 дней, 14 последних на графике, только содержательные коммиты */
const activity = JSON.parse(read('assets/data/activity.json'));
ok(activity && Array.isArray(activity.days) && activity.days.length === 30, 'activity.json должен содержать 30 дней истории');
ok(Array.isArray(activity.commits) && activity.commits.length > 0 && activity.commits.length <= 60, 'activity.json хранит 1–60 последних коммитов');
ok(activity.commits.every(c => /^[0-9a-f]{7}$/.test(c.sha) && /^https:\/\/github\.com\//.test(c.url) && c.date && c.title), 'каждый коммит в снимке имеет sha, url, дату и заголовок');
ok(activity.commits.every(c => !/^merge\b/i.test(c.title)), 'в снимке нет merge-коммитов');
ok(activity.days.every(d => /^\d{4}-\d{2}-\d{2}$/.test(d.date) && Number.isInteger(d.count)), 'дни в снимке — ISO-даты со счётчиком');
ok(activity.total >= activity.days.reduce((sum, d) => sum + d.count, 0) - 30, 'total согласован со счётчиками по дням');
const reading = read('assets/home-reading.js');
for (const behavior of ['data-reading-shelf', 'data-reading-list', 'data-reading-filter', 'published']) {
  ok(reading.includes(behavior), 'home-reading.js: отсутствует контракт ' + behavior);
}
ok(reading.includes("const sources = ['blog', 'articles']") && reading.includes("/^[a-z0-9][a-z0-9-]*\\.html$/i"), 'home-reading.js должен валидировать источник и имя файла');
const catalog = read('assets/catalog.js');

/* ── один контракт каталога на «Проектах», «Статьях» и «Заметках» ──
   Раньше фильтры жили в трёх реализациях: поиск в catalog.js, тип публикации —
   инлайновым скриптом статей, рубрика — кодом ленты в knowledge.js. Теперь
   разметка объявляет данные (чипы, теги, списки), а показывает их один файл. */
for (const hook of ['[data-catalog-search]', '[data-catalog-filter]', '[data-catalog-list]', '[data-catalog-tags]', '[data-catalog-status]', '[data-catalog-empty]', '[data-catalog-group]']) {
  ok(catalog.includes(hook), 'catalog.js: нет хука контракта ' + hook);
}
/* Чипы и списки «Статей» рисует инлайновый скрипт после загрузки, поэтому
   обработчики обязаны висеть на документе: привязка к найденным узлам делала
   такие чипы мёртвыми, и это уже ломалось в CI. */
ok(/addEventListener\('click'/.test(catalog) && catalog.includes('closest(\'[data-catalog-filter]\')'),
  'catalog.js: чипы должны обрабатываться делегированием, а не привязкой к найденным узлам');
for (const file of ['projects.html', 'articles.html', 'its.html']) {
  const source = read(file);
  ok(source.includes('data-catalog-filter'), file + ': нет чипов фильтра каталога');
  if (file !== 'articles.html') ok(source.includes('data-catalog-tags'), file + ': у элементов каталога нет тегов');
  ok(source.includes('data-catalog-list'), file + ': нет списка каталога');
  ok(source.includes('data-catalog-status'), file + ': нет области статуса фильтра');
  ok(source.includes('data-catalog-empty'), file + ': нет заглушки пустого результата');
}
/* Статьи v23: витрина сама рисует карточки из posts.json — теги data-catalog-tags
   уходят в шаблон art-paper, а не в статическую разметку. */
{
  const feedSource = read('articles.html');
  ok(/data-catalog-tags=/.test(feedSource), 'articles.html: шаблон карточки не отдаёт data-catalog-tags');
  ok(!feedSource.includes('art-stage') && !feedSource.includes('data-art-scene'), 'articles.html: 3D-сцена должна быть убрана со страницы');
  ok(feedSource.includes('class="art-hero') && feedSource.includes('art-scroll'), 'articles.html: потерян герой или зацепка прокрутки');
  ok(/articles\.css/.test(feedSource) && /home-v19\.css/.test(feedSource), 'articles.html: витрина должна жить на своём слое articles.css под оболочкой главной');
  const articleSource = read('articles/praktiko-orientirovannoe-obuchenie-i-trudoustroystvo-vypusknikov.html');
  for (const cls of ['art-cover', 'art-abstract', 'art-toc', 'art-figure', 'art-idea', 'art-list', 'art-etap', 'art-note', 'art-progress']) {
    ok(articleSource.includes(cls), 'статья v23: потерян блок .' + cls);
  }
  ok(articleSource.includes('data-fig-year="2021"') && articleSource.includes('data-fig-year="2024"'), 'статья v23: нет переключателя года у рисунка 1');
  ok(articleSource.includes('data-art-copy') && articleSource.includes('data-art-pct'), 'статья v23: нет кнопки «скопировать ссылку» или прогресса чтения');
  const arts = read('assets/articles.css');
  ok(/\.art-scene \{[\s\S]*?transform-style: preserve-3d/.test(arts) && /perspective: 1100px/.test(arts), 'articles.css: 3D-сцена без perspective/transform-style');
  ok(/prefers-reduced-motion: reduce[\s\S]*?\.art-slab \{ animation: none !important; \}/.test(arts), 'articles.css: анимация сцены не отключается при reduced-motion');
  ok(!/style="/.test(articleSource) && !/style="/.test(feedSource), 'страницы статей v23: остались inline-стили');
}
ok((read('projects.html').match(/data-catalog-group/g) || []).length === 3, 'projects.html: три раздела должны сворачиваться при пустом фильтре');

/* ── раздел проектов v24: витрина-мини-лендинг, 3D-сцена, карточки, кейсы в тонах ── */
{
  for (const file of ['projects.html', 'projects/navigation.html', 'projects/esports.html', 'stands/glossary.html']) {
    const src = read(file);
    ok(src.includes('/assets/projects.css'), file + ': не подключён слой раздела проектов');
    ok(src.includes('/assets/home-v19.css') && src.includes('class="hn-header') && src.includes('class="hn-footer'), file + ': нет общей шапки или подвала главной');
    ok(src.includes('data-hn-theme') && src.includes('data-hn-menu-open'), file + ': нет переключателя темы или меню');
    ok(src.includes('data-hn-mobile'), file + ': нет мобильного меню');
    ok(!src.includes('/assets/cases.css') && !src.includes('/assets/explainers.css'), file + ': лишний слой на самостоятельной странице');
  }
  const landing = read('projects.html');
  ok(!landing.includes('prj-stage') && !landing.includes('data-prj-scene'), 'projects.html: 3D-сцена должна быть убрана со страницы');
  ok(landing.includes('class="prj-scroll"'), 'projects.html: потеряна зацепка прокрутки');
  ok((landing.match(/class="prj-card prj-tone--/g) || []).length >= 9, 'projects.html: карточек витрины меньше девяти');
  ok(landing.includes('class="prj-pick"') && landing.includes('class="prj-facts"'), 'projects.html: потерян выбор маршрута или факты');
  ok(landing.includes('class="prj-search"') && landing.includes('data-catalog-search'), 'projects.html: потерян поиск по каталогу');
  const prj = read('assets/projects.css');
  ok(/\.prj-scene \{[\s\S]*?transform-style: preserve-3d/.test(prj) && /perspective: 1100px/.test(prj), 'projects.css: 3D-сцена без perspective/transform-style');
  ok(/prefers-reduced-motion: reduce[\s\S]*?\.prj-slab \{ animation: none !important; \}/.test(prj), 'projects.css: анимация сцены не отключается при reduced-motion');
  ok(!/font-family: var\(--hn-mono\)[^;]*\.prj-eyebrow/.test(prj) && /\.prj-eyebrow \{[\s\S]*?font-family: var\(--hn-font\)/.test(prj), 'projects.css: кикеры должны быть на общем шрифте');
  const js = read('assets/projects.js');
  for (const hook of ['data-prj-theme', 'data-prj-menu-open', 'data-prj-stage', 'IntersectionObserver', 'itsliventsev-theme']) ok(js.includes(hook), 'projects.js: отсутствует ' + hook);
  const nav = read('projects/navigation.html');
  ok(nav.includes('prj-tone--steel') && read('projects/esports.html').includes('prj-tone--clay'), 'кейсы должны быть окрашены в тона своих проектов');
  ok(read('stands/glossary.html').includes('data-ws-glossary-filter') && read('stands/glossary.html').includes('data-drill-zone'), 'словарь v24: потеряны хуки glossary.js');
  ok(read('stands/glossary.html').includes('class="glossary-grid"') && read('stands/glossary.html').includes('glossary-item'), 'словарь v24: потеряна сетка терминов');
  ok(read('archive.html').includes('class="ar-cat"') && (read('archive.html').match(/class="ar-cat"/g) || []).length === 5, 'архив v19: пять категорий должны остаться на месте');
  ok(read('explainers/index.html').includes('href="/explainers/podseti.html"') && read('explainers/index.html').includes('ex-hub-card'), 'explainers/index.html: витрина моделей на карточках потеряна');
}
ok(!read('assets/knowledge.js').includes('data-kn-filters') && !read('assets/knowledge.js').includes('data-kn-stream'),
  'knowledge.js: фильтр ленты должен жить в catalog.js, а не в базе знаний');
/* ── «its — медиа»: блог — самостоятельный медиараздел, а не база знаний ──
   Каталог blog/ (заметки, рубрики, материалы и граф) убран вместе с базой
   знаний. blog.html — лента медиараздела на своём тёмном слое assets/blog.css:
   логотип с перебором слов, шапка с рубриками и поиском, ведущие материалы,
   сетка карточек на общем контракте каталога и форма «прислать своё».
   Проверяем, что концепция на месте и удалённая база знаний не проросла. */
{
  const page = read('its.html');
  const blogJs = read('assets/blog.js');
  ok(!exists('blog'), 'каталог blog/ удалён вместе с базой знаний и не должен вернуться');
  ok(!exists('blog/graph.html') && !exists('blog/materials.html'), 'удалённые страницы базы знаний не должны вернуться');
  ok(page.includes('class="med-header'), 'its: нет шапки медиараздела med-header');
  ok(page.includes('data-med-logo') && page.includes('data-med-words="liventsev|новости|игры|кино|сериалы|аниме|медиа"'),
    'блог: потерян логотип с перебором слов (its + liventsev → новости/игры/кино/сериалы/аниме/медиа)');
  ok(page.includes('id="feed"') && page.includes('data-catalog-filter') && page.includes('data-catalog-search'),
    'блог: нет ленты с фильтром по рубрикам и поиском');
  ok((page.match(/data-catalog-tags="/g) || []).length >= 12, 'блог: в ленте должно быть не меньше 12 материалов');
  ok((page.match(/class="med-cover med-cover--/g) || []).length >= 12, 'блог: у карточек пропали обложки рубрик');
  ok((page.match(/med-tone--(?:lime|yellow|orange|red|pink|violet|blue|cyan|mint)/g) || []).length >= 20,
    'блог: в разметке должно быть много акцентных тонов');
  ok(page.includes('id="submit"') && page.includes('data-med-submit') && page.includes('data-med-submit-state'),
    'блог: нет блока «прислать своё» с формой');
  ok(!page.includes('class="kn-wiki-layout'), 'блог: вернулась сетка удалённой базы знаний');
  ok(!page.includes('href="/blog/materials.html"') && !page.includes('/blog/topics.html'), 'блог: ссылки на удалённую базу знаний');
  for (const hook of ['data-med-logo', 'data-med-menu-open', 'data-med-submit', 'IntersectionObserver', 'prefers-reduced-motion']) {
    ok(blogJs.includes(hook), 'blog.js: отсутствует ' + hook);
  }
  ok(blogJs.includes('mailto:') && blogJs.includes('livencev01@ya.ru'), 'blog.js: форма «прислать своё» должна собирать письмо на почту редакции');
  ok(page.includes('data-med-robots') && page.includes('data-med-robots-ok'), 'its: нет плашки «Тут используют роботов»');
  ok(page.includes('class="med-alpha"') && page.includes('>альфа<'), 'its: нет бейджа «альфа»');
  const noRobots = mediaPages.filter(file => !read(file).includes('data-med-robots') || !read(file).includes('data-med-robots-ok'));
  ok(noRobots.length === 0, 'медиа: нет плашки «Тут используют роботов» — ' + noRobots.join(', '));
  ok(blogJs.includes('data-med-robots-ok') && blogJs.includes('itsliventsev-robots-ok') && blogJs.includes('CONFIG.robotsOkKey'),
    'blog.js: нет закрытия плашки «Тут используют роботов» или ключ localStorage не вынесен в CONFIG');
  const process = read('stands/setpolis.html');
  ok(process.includes('class="st-process"') && (process.match(/class="st-process-card"/g) || []).length === 4, 'СетьПолис: четыре этапа работы должны быть карточками');
}

/* ── страницы-кейсы собраны по одному шаблону ──
   Раньше два кейса выглядели по-разному: у одного в герое бейджи и разбор в две
   колонки, у другого пилюли и безымянная <section> перед подвалом. Шаблон один:
   герой с фактами → разделы → «Честный разбор» в три колонки → итог. */
for (const file of ['projects/esports.html', 'projects/navigation.html']) {
  const source = read(file);
  ok(source.includes('class="editorial case-study"'), file + ': нет обёртки кейса');
  ok(source.includes('class="esp-hero"'), file + ': нет героя кейса');
  ok(source.includes('esp-hero-main'), file + ': герой без .esp-hero-main');
  ok((source.match(/class="case-fact"/g) || []).length === 4, file + ': в фактах кейса не четыре пункта');
  ok((source.match(/<section class="esp-section/g) || []).length >= 4, file + ': меньше четырёх разделов кейса');
  ok(source.includes('id="verdict"'), file + ': нет раздела «Честный разбор»');
  ok((source.match(/class="verdict-col/g) || []).length === 3, file + ': разбор должен быть в три колонки');
  ok(/class="verdict-col">[\s\S]*class="verdict-col is-growth">[\s\S]*class="verdict-col is-future">/.test(source),
    file + ': колонки разбора должны идти в порядке «получилось → слабо → куда»');
  ok(source.includes('class="case-outcome"'), file + ': нет итоговой плашки');
  ok(source.includes('class="mono is-info">итог'), file + ': в итоговой плашке нет подписи «итог»');
  ok(!/<section>/.test(source), file + ': безымянная <section> без класса');
}

/* ── счётчик раздела считается по публикациям, а не по файлам ──
   В blog/ лежат редирект-заглушки переехавших заметок; подсчёт по файлам
   давал 59 вместо 45 и менял число в навигации на каждой сборке. */
{
  /* Каталог блога убран вместе с базой знаний: манифест может отсутствовать,
     и тогда публикаций в ленте ноль. */
  const posts = exists('blog/posts.json') ? JSON.parse(read('blog/posts.json')) : [];
  const counts = JSON.parse(read('feed-counts.json'));
  ok(counts.blog === posts.length, 'feed-counts.blog=' + counts.blog + ', а публикаций в blog/posts.json ' + posts.length);
}

/* ── документация не расходится с кодом ──
   DESIGN_SYSTEM.md, docs/design-system.md и docs/motion.md описывают токены и
   тайминги словами, и уже разъезжались: в справке была шкала «11–64» при
   максимальном кегле 52, тайминги 120–240 ms при токенах 120/200/320 и
   `animation-timeline: view()` для reveal, которого в CSS нет вовсе. */
{
  const tokens = read('assets/tokens.css');
  const defined = new Set([...tokens.matchAll(/(--u-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  for (const file of ['DESIGN_SYSTEM.md', 'docs/design-system.md', 'docs/motion.md']) {
    const doc = read(file);
    const referenced = new Set([...doc.matchAll(/--u-[a-z0-9-]+/g)].map((m) => m[0]));
    /* `--u-lh-` в тексте — это семейство (`--u-lh-tight` и т. д.), а не имя токена. */
    for (const raw of referenced) {
      const name = raw.replace(/-+$/, '');
      const found = raw.endsWith('-')
        ? [...defined].some((token) => token.startsWith(name + '-'))
        : defined.has(name);
      ok(found, file + ': упомянут токен ' + name + ', которого нет в tokens.css');
    }
  }
  /* Reveal сделан на IntersectionObserver, а не на animation-timeline: если
     в документации снова появится второе объяснение, оно разойдётся с кодом. */
  for (const file of ['DESIGN_SYSTEM.md', 'docs/motion.md', 'docs/design-system.md']) {
    ok(!read(file).includes('animation-timeline'), file + ': описан animation-timeline, которого нет в CSS');
  }
  ok(read('assets/shell.js').includes('IntersectionObserver'), 'shell.js: scroll-reveal должен идти через IntersectionObserver');
  /* Каждое число «N ms» из motion.md обязано существовать в коде: либо токеном,
     либо литералом, либо параметром счётной анимации в JS. */
  const motionDoc = read('docs/motion.md');
  const codeTimes = new Set();
  for (const file of ['assets/tokens.css', 'assets/base.css', 'assets/pages.css', 'assets/knowledge.css', 'assets/course.css', 'assets/shell.js', 'assets/feed.js']) {
    const source = read(file);
    for (const match of source.matchAll(/(\d+(?:\.\d+)?)ms\b/g)) codeTimes.add(Number(match[1]));
    for (const match of source.matchAll(/(?:duration|delay):\s*(\d+)\b/g)) codeTimes.add(Number(match[1]));
    /* Счётные анимации задают темп арифметикой: `(now - start) / 700` в shell.js,
       `delay: index * 24` в feed.js. */
    for (const match of source.matchAll(/[\/,{;]\s*(\d{2,4})\s*[)}]/g)) codeTimes.add(Number(match[1]));
    for (const match of source.matchAll(/\*\s*(\d{1,4})\b/g)) codeTimes.add(Number(match[1]));
  }
  codeTimes.add(120); codeTimes.add(200); codeTimes.add(320); // --u-dur-1…3
  for (const match of motionDoc.matchAll(/(\d+)\s*ms/g)) {
    ok(codeTimes.has(Number(match[1])), 'docs/motion.md: ' + match[1] + ' ms нет ни в CSS, ни в счётных анимациях');
  }
  /* Токены времени не переименовывались: значения держим в одном месте. */
  for (const value of ['120ms', '200ms', '320ms']) {
    ok(tokens.includes('--u-dur-' + (['120ms', '200ms', '320ms'].indexOf(value) + 1) + ': ' + value),
      'tokens.css: сломана шкала --u-dur (ожидалось ' + value + ')');
  }
}

/* ── OG-карточки: один шаблон, честные размеры, живая картинка в каждой странице ──
   Пять PNG рисовались руками в старом тёмно-синем языке, а скрипт умел три.
   Теперь шаблон один (герой кейса: бумага, чернила, глина), собирает его CI,
   а здесь проверяется то, что видно без resvg: формат, размер и ссылки. */
{
  const cards = ['og.png', 'og-notes.png', 'og-stands.png', 'og-ops.png', 'og-office.png'];
  for (const file of cards) {
    const target = path.join(ROOT, 'assets', file);
    ok(fs.existsSync(target), 'OG-карточка отсутствует: ' + file);
    if (!fs.existsSync(target)) continue;
    const buf = fs.readFileSync(target);
    ok(buf.slice(1, 4).toString('latin1') === 'PNG', file + ': это не PNG');
    ok(buf.readUInt32BE(16) === 1200 && buf.readUInt32BE(20) === 630, file + ': размер не 1200×630');
    ok(buf.length > 20000, file + ': карточка подозрительно пустая');
    ok(exists('assets/' + file.replace(/\.png$/, '.svg')), file + ': нет SVG-источника рядом с PNG');
  }
  const og = read('scripts/build-og.js');
  ok(og.includes('--check'), 'build-og.js: нет режима --check для сверки карточек');
  ok(og.includes('registry.json') && og.includes('topics.json'),
    'build-og.js: числа на карточках должны приходить из данных, а не быть вписаны руками');
  ok(read('.github/workflows/post-index.yml').includes('scripts/build-og.js'),
    'post-index.yml: OG-карточки должны собираться в CI');
  /* Ссылки og:image в разметке обязаны вести на существующий файл: молча
     битая картинка в соцсетях — это пустая карточка при репосте. */
  const referenced = new Set();
  for (const file of contentPages) {
    for (const match of read(file).matchAll(/property="og:image"\s+content="https:\/\/itsliventsev\.github\.io(\/assets\/[^"]+)"/g)) referenced.add(match[1]);
  }
  for (const url of referenced) {
    ok(exists(url.slice(1)), 'og:image ведёт на несуществующий файл: ' + url);
  }
  ok(referenced.size >= 4, 'og:image: используется меньше четырёх карточек — шаблон разъехался');
}

/* ── Главная v19 «Графит и лайм»: журнал и лента активности уехали с главной ──
   Редизайн 2027: главная — посадочная для студентов, а не пульт репозитория.
   Лента коммитов и полка чтения остаются своими страницами, а на главной их
   хуков быть не должно — иначе старые виджеты вернутся и потянут свои скрипты. */
{
  const journalIndex = read('index.html');
  const isV19 = journalIndex.includes('home-v19.css');
  if (isV19) {
    ok(!journalIndex.includes('data-activity') && !journalIndex.includes('data-reading-shelf'),
      'главная v19: виджеты ленты активности и полки чтения не возвращаются на первый экран');
    ok(!journalIndex.includes('/assets/feed.js') && !journalIndex.includes('/assets/home-reading.js'),
      'главная v19: скрипты ленты и полки не подключаются');
    const homeStyles = read('assets/home-v19.css');
    ok(/\.hn-hero \{[\s\S]*?background: var\(--hn-bg\)/.test(homeStyles), 'главная v21: первый экран на почти белом фоне');
    ok(/\.hn-panel \{[\s\S]*?background: var\(--hn-tone-soft\)/.test(homeStyles), 'главная v21: панель «как учиться» на мягком тоне секции');
    ok(/\.hn-cta \{[\s\S]*?background: var\(--hn-tone-soft\)/.test(homeStyles), 'главная v21: финальный призыв на мягком тоне секции');
    ok(/\.hn-footer \{[\s\S]*?background: var\(--hn-paper\)/.test(homeStyles), 'главная v21: подвал на бумажной подложке');
    ok(!/--hn-dark\b/.test(homeStyles), 'главная v21: чёрных панелей в светлой теме быть не должно');
    ok(!/#3a4cf0|#9aa6ff/i.test(homeStyles), 'главная v21: индиго из палитры убран');
    ok(/\.hn-tone--clay \{ --hn-tone: var\(--hn-clay\)/.test(homeStyles) && /\.hn-tone--olive \{ --hn-tone: var\(--hn-olive\)/.test(homeStyles) && /\.hn-tone--steel \{ --hn-tone: var\(--hn-steel\)/.test(homeStyles) && /\.hn-tone--plum \{ --hn-tone: var\(--hn-plum\)/.test(homeStyles) && /\.hn-tone--ochre \{ --hn-tone: var\(--hn-ochre\)/.test(homeStyles), 'главная v21: тоновые акценты блоков');
    ok(/\.hn-mark \{[\s\S]*?linear-gradient\(180deg, transparent 60%, var\(--hn-tone-soft\) 60%\)/.test(homeStyles), 'главная v21: выделение маркером');
    ok(/\.hn-eyebrow \{[\s\S]*?background: var\(--hn-tone\)/.test(homeStyles), 'главная v21: кикер-плашка на акценте секции');
    ok(/\.hn-header \{[\s\S]*?backdrop-filter: blur\(12px\)/.test(homeStyles), 'главная v19: стеклянная шапка с blur(12px)');
    ok(/-webkit-backdrop-filter/.test(homeStyles), 'главная v19: у backdrop-filter нет -webkit-префикса');
    ok(/--hn-ink: #161616/.test(homeStyles) && /--hn-bg: #ffffff/.test(homeStyles), 'главная v21: основа «Чёрно-белый класс»');
    ok(/--hn-clay:/.test(homeStyles) && /--hn-olive:/.test(homeStyles) && /--hn-steel:/.test(homeStyles) && /--hn-plum:/.test(homeStyles) && /--hn-ochre:/.test(homeStyles) && /--hn-green-soft:/.test(homeStyles) && /--hn-panel:/.test(homeStyles), 'главная v21: акценты блоков');
    ok((journalIndex.match(/class="hn-(?:space-visual|ex-art|proj-visual)"/g) || []).length >= 12, 'главная v19: иллюстрации карточек на месте');
  } else {
    ok(journalIndex.includes('<section class="ui-section journal" id="activity"'),
      'секция журнала должна быть инверсной панелью (класс journal)');
    ok(/\.journal \{[^}]*background: var\(--u-inverse\)/.test(pages + '\n' + homeCss), 'журнал: подложка должна быть инверсной');
  }
}

/* ── Один сценарий мобильной навигации: таббар одинаковый, подбар уходит в меню ── */
{
  const navShell = read('assets/shell.js');
  const navCourse = read('assets/course.css');
  ok(/const tabs = \[[\s\S]{0,500}('Обзор'|'Обучение')/.test(navShell), 'таббар должен собираться в shell.js');
  ok((navShell.match(/\['[^']*', '[a-z]+', '[^']+', /g) || []).length === 4, 'в таббаре должно остаться ровно четыре пункта');
  ok(navShell.includes("['/stands/index.html', 'network', 'Обучение'") && navShell.includes("['/projects.html', 'projects', 'Проекты'"), 'таббар должен вести на четыре направления и обзор');
  ok(!navShell.includes("'#ui-menu', 'menu', 'Ещё'"), 'таббар не должен содержать «Ещё» — все четыре направления видны');
  ok(!/const tabs = \[[\s\S]{0,800}\['\/its\.html'/.test(navShell), 'в таббаре не должно быть пункта «its» — медиараздел не афишируется с основного сайта');
  ok(/const tabs = \[[\s\S]{0,800}\['\/articles\.html'/.test(navShell), 'в таббаре есть пункт «Статьи»');
  ok(navShell.includes("'Раздел стендов'"), 'ссылки собственной шапки стендов должны попадать в меню');
  ok(/legacyNav\.dataset\.uiSubbar = ''/.test(navShell), 'подбар раздела должен быть помечен data-ui-subbar');
  ok(/@media \(max-width: 820px\) \{\s*\.ui-subbar,[\s\S]{0,80}display: none;/.test(navCourse),
    'на телефоне подбар должен скрываться — иначе две навигации');
  ok(/\.ui-subbar\.ui-subbar-nav \{ display: none; \}/.test(navCourse),
    'подбар — это <nav> с двумя классами: без составного селектора правило не сработает');
  ok(!html.some(file => read(file).includes('class="ui-tabbar"')), 'таббар не должен быть захардкожен в разметке страниц');
  ok(read('DESIGN_SYSTEM.md').includes('### 3.11 Мобильный таббар'), 'в дизайн-системе должен быть раздел про таббар');
}

/* ── Мёртвые классы: удалены, но не должны вернуться ──
   Правила без единого потребителя в разметке и JS раздували CSS и путали
   аудит классов. Список зафиксирован, чтобы «на всякий случай» не отрастало. */
{
  const layers = LAYERS.map(read).join('\n');
  for (const legacy of ['ui-btn--ghost', 'ui-meta-row', 'ui-hairline', 'ui-grid-2', 'ui-grid-3', 'ui-stack',
    'ui-field', 'ui-label', 'ui-input', 'ui-select', 'ui-textarea', 'catalog-stat', 'editorial-meta',
    'pill-rose', 'pill-red', 'pill-blue', 'pill-green', 'pill-amber', 'is-danger', 'fs-105',
    'kn-graph-fallback', 'kn-graph-stage', 'kn-node', 'kn-card--lead', 'kn-card--tall', 'kn-card--text', 'is-now', 'flat-btn--block', 'notice-rose']) {
    ok(!new RegExp('\\.' + legacy.replace(/-/g, '\\-') + '\\b').test(layers), 'мёртвый класс .' + legacy + ' вернулся в CSS');
  }
  ok(read('assets/base.css').includes('.ui-search-field input'), 'поле поиска должно остаться единственным стилизованным input');
}

/* ── удалённые ассеты не должны существовать ── */
for (const dead of ['assets/workspace.css', 'assets/workspace-tokens.css', 'assets/workspace-home.css', 'assets/workspace-learning.css', 'assets/catalog.css', 'assets/shared-chrome.js', 'assets/site.js', 'assets/home-activity.js', 'assets/workspace.js', 'assets/i18n.js']) {
  ok(!exists(dead), 'удалённый ассет всё ещё в репозитории: ' + dead);
}

/* ── шрифты ── */
/* Бюджет v18: три гарнитуры (Unbounded — дисплей, Golos Text — текст,
   JetBrains Mono — метки), шесть файлов WOFF2, не больше 240 КБ. */
let fontBytes = 0;
for (const font of ['unbounded-cyrillic-wght.woff2', 'unbounded-latin-wght.woff2', 'golos-text-cyrillic-wght-normal.woff2', 'golos-text-latin-wght-normal.woff2', 'jetbrains-mono-cyrillic-wght.woff2', 'jetbrains-mono-latin-wght.woff2']) {
  ok(exists('assets/fonts/' + font), 'локальный набор шрифтов неполон: ' + font);
  fontBytes += fs.statSync(path.join(ROOT, 'assets/fonts', font)).size;
}
ok(fontBytes <= 240 * 1024, 'шрифты превышают бюджет 240 КБ: ' + fontBytes);
const fontFiles = fs.readdirSync(path.join(ROOT, 'assets/fonts')).filter(name => name.endsWith('.woff2'));
ok(fontFiles.length <= 6, 'в раздаче больше шести файлов шрифтов: ' + fontFiles.join(', '));
for (const license of ['OFL-Golos-Text.txt', 'OFL-Unbounded.txt', 'OFL-JetBrains-Mono.txt']) {
  ok(exists('assets/fonts/' + license), 'нет лицензии OFL: ' + license);
}
for (const gone of ['literata-cyrillic-wght-normal.woff2', 'literata-latin-wght-normal.woff2', 'literata-cyrillic-wght-italic.woff2', 'OFL-Literata.txt']) {
  ok(!exists('assets/fonts/' + gone), 'удалённый шрифт вернулся в раздачу: ' + gone);
}
ok(exists('favicon.ico'), 'в корне нет favicon.ico');

/* ── содержимое ключевых страниц ── */
const home = read('index.html');
const homeCss22 = read('assets/home-v19.css');
const homeIsV19 = home.includes('home-v19.css');
if (homeIsV19) {
  /* Главная v19 «Графит и лайм»: посадочная для студентов — оффер, подбор
     направления, три пространства, процесс, объяснения, проекты, материалы,
     аудитория, о себе и контакты, FAQ. Журнал и полка чтения — на своих страницах. */
  for (const id of ['practice', 'how', 'explainers', 'projects', 'materials', 'audience', 'experience', 'contact', 'faq', 'content']) {
    ok(home.includes('id="' + id + '"'), 'главная v19: отсутствует секция #' + id);
  }
  ok(home.includes('class="hn-hero-copy"') && home.includes('hn-mark') && home.includes('hn-tone--clay') && home.includes('hn-band--surface'), 'главная v21: тональные классы и маркер потеряны');
  {
    /* Меньше акцента на технике: в первом экране и «как учиться» нет слов
       про автопроверки и CI, а карточки проектов рассказывают результат. */
    const heroHead = home.indexOf('class="hn-hero"'), statsHead = home.indexOf('class="home-stats"');
    const heroBlock = heroHead >= 0 && statsHead > heroHead ? home.slice(heroHead, statsHead) : '';
    ok(!/автопровер|CI|стенд|браузере/i.test(heroBlock), 'главная v19: первый экран ушёл в технику вместо учёбы');
    const howBlock = home.slice(home.indexOf('id="how"'), home.indexOf('id="explainers"'));
    ok(!/автопровер|бэклог|тест с разбором|70\s*%/i.test(howBlock), 'главная v19: секция «как учиться» говорит про оценку, а не про учёбу');
    const outcomes = home.match(/class="hn-proj-outcome"/g) || [];
    ok(outcomes.length >= 2, 'главная v19: у проектов-кейсов нет строки результата');
  }
  ok(home.includes('hn-btn--accent') && home.includes('stands/setpolis.html'), 'главная v19: нет основной кнопки в практику');
  ok(home.includes('data-hn-quiz') && home.includes('data-quiz-key'), 'главная v19: нет подбора направления в герое');
  ok(home.includes('data-hn-filter') && home.includes('data-hn-project'), 'главная v19: нет фильтра проектов');
  ok(home.includes('class="hn-faq"'), 'главная v19: нет FAQ');
  /* Счётчики убраны: числа не живут в разметке главной, их не нужно обновлять
     после каждой новой работы или заметки. */
  ok(!/home-stats|hn-space-count|41\s+работ|74\s+термин|52\s+маршрут/i.test(home),
    'главная v22: счётчики вернулись в разметку — числа не должны быть на первом плане');
  {
    /* Зацепка прокрутки: в герое и в конце секций — ссылка на следующий блок
       с подписью, чтобы было понятно, что ниже есть продолжение. */
    const cues = [...home.matchAll(/<a class="hn-scroll" href="#([a-z-]+)">([\s\S]*?)<\/a>/g)];
    ok(cues.length >= 8, 'главная v22: потеряны зацепки прокрутки hn-scroll (' + cues.length + ')');
    const missingTarget = cues.filter(match => !home.includes('id="' + match[1] + '"'));
    ok(missingTarget.length === 0, 'главная v22: ссылка прокрутки ведёт в несуществующий блок: ' + missingTarget.map(m => m[1]).join(', '));
    ok(cues.every(match => match[2].includes('hn-scroll-dots') && /<span>[^<]{3,}<\/span>/.test(match[2])),
      'главная v22: у зацепки прокрутки нет точек или подписи');
    ok(home.includes('class="hn-hero hn-tone--ink hn-has-next"'), 'главная v22: герой потерял класс продолжения hn-has-next');
    ok((home.match(/hn-section [^"]*hn-has-next/g) || []).length >= 6, 'главная v22: секции потеряли класс продолжения hn-has-next');
  }
  ok(home.includes('id="start"'), 'главная v22: у финального призыва нет якоря #start');
  ok(/\.hn-scroll \{[\s\S]*?border-radius: var\(--hn-r-pill\)/.test(homeCss22), 'главная v22: пилюля зацепки прокрутки потеряна');
  ok(/@keyframes hn-dot[\s\S]*?@keyframes hn-bob/.test(homeCss22) && /prefers-reduced-motion: reduce[\s\S]*?\.hn-scroll-arrow \{ animation: none; \}/.test(homeCss22),
    'главная v22: анимация зацепки должна отключаться при reduced-motion');
  ok(/\.hn-iconbtn \{[\s\S]*?background: var\(--hn-surface\); border: 1px solid var\(--hn-line\)/.test(homeCss22), 'главная v22: кнопка темы должна быть видимой поверхностью с рамкой');
  ok(/html\[data-theme="dark"\] \.hn-iconbtn \{[^}]*background: var\(--hn-panel\)/.test(homeCss22), 'главная v22: у кнопки темы нет тёмной пары');
  ok(!/\.hn-eyebrow \{[^}]*var\(--hn-mono\)/.test(homeCss22) && !/font-family: var\(--hn-mono\)/.test(homeCss22), 'главная v22: мелкие подписи должны быть на общем шрифте, а не моноширинном');
  ok(/--hn-section: clamp\(24px, 2\.8vw, 44px\)/.test(homeCss22), 'главная v22: отступы секций снова раздуты');
  ok((home.match(/<details\b/g) || []).length >= 5, 'главная v19: FAQ потерял вопросы');
  ok(home.includes('data-hn-mobile') && home.includes('data-hn-theme') && home.includes('data-hn-menu-open'), 'главная v19: меню или переключатель темы потеряны');
  ok(home.includes('<footer class="hn-footer"') && (home.match(/<nav\b/g) || []).length >= 4, 'главная v19: подвал должен содержать навигацию без JS');
  ok(!/<img\b/.test(home), 'главная v19: изображения не нужны — только SVG и локальные шрифты');
  ok(home.includes('class="hn-skip"'), 'главная v19: нет ссылки перехода к содержанию');
  ok(home.includes('prefers-color-scheme: dark'), 'главная v19: тема не наследует системную настройку');
} else {
  ok(home.includes('data-activity') && home.includes('data-activity-list') && home.includes('data-activity-chart'), 'на главной нет живой ленты активности');
  ok(home.includes('data-reading-shelf') && home.includes('data-reading-list'), 'на главной нет полки чтения');
  for (const id of ['about', 'projects', 'practice', 'education', 'contact', 'activity', 'experience']) ok(home.includes('id="' + id + '"'), 'главная: отсутствует секция #' + id);
  ok(!home.includes('ui-emoji') && !home.includes('checks-grid'), 'главная: вернулись эмодзи-акценты или блок «Проверки»');
  ok(home.includes('href="#contact"') && home.includes('data-continue'), 'главная: в герое нужны два действия — практика и связь');
}
/* Секция «Студентам и преподавателям» делит материалы по роли и сохраняет
   все внешние учебные ссылки, которые были в прежнем блоке ресурсов. */
for (const href of ['netsys_trainer', 'articles.html#materials', 'buildin.ai', 'boards.yandex.ru', 'admin.html', 'faq.html', 'articles.html', 'projects/esports.html']) {
  ok(home.includes(href), 'главная: потеряна ссылка ' + href);
}
ok(home.includes('Студентам') && home.includes('Преподавателям'), 'главная: блок «Студентам и преподавателям» потерял одну из ролей');
ok(read('stands/index.html').includes('<h1') && (read('stands/index.html').includes('Два направления') || read('stands/index.html').includes('Три самостоятельные практики')), 'каталог пространств потерял заголовок или вводную');
ok(read('projects.html').includes('data-catalog-list'), 'projects.html: нет каталога карточек');
ok(read('projects.html').includes('data-catalog-status') || read('articles.html').includes('data-catalog-status'), 'каталог без области статуса фильтра');
ok(read('faq.html').includes('01 · С чего начать'), 'FAQ потерял нумерованные разделы');
/* Справка: каждый <details> обязан иметь настоящий текст ответа и свой id для деплинка.
   Пустые аккордеоны уже случались — теперь это ловится тестом, а не глазами. */
{
  const faq = read('faq.html');
  const items = [...faq.matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/g)];
  ok(items.length >= 17, 'справка: потерялись вопросы (найдено ' + items.length + ')');
  const stripped = items.map(([, attrs, body]) => ({
    id: (/id="([^"]+)"/.exec(attrs) || [])[1] || '',
    summary: ((/<summary>([\s\S]*?)<\/summary>/.exec(body) || [])[1] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    answer: body.replace(/<summary>[\s\S]*?<\/summary>/, '').replace(/<p class="faq-anchor">[\s\S]*?<\/p>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  }));
  for (const item of stripped) {
    ok(item.id.startsWith('faq-'), 'справка: вопрос без id для деплинка — ' + item.summary.slice(0, 40));
    ok(item.summary.length > 6, 'справка: пустой вопрос в аккордеоне');
    ok(item.answer.length > 80, 'справка: пустой или слишком короткий ответ — ' + item.summary.slice(0, 40));
  }
  ok(new Set(stripped.map(i => i.id)).size === stripped.length, 'справка: повторяющиеся id вопросов');
  ok(faq.includes('FAQ:LD:START') && faq.includes('"@type":"FAQPage"'), 'справка: нет FAQPage-разметки');
  const ld = JSON.parse(/FAQ:LD:START -->\n  <script type="application\/ld\+json">(.*?)<\/script>/.exec(faq)[1]);
  ok(ld.mainEntity.length === stripped.length, 'справка: FAQPage размечен не для всех вопросов');
  ok(ld.mainEntity.every(q => q.acceptedAnswer.text.length > 80), 'справка: в FAQPage пустые ответы');
  ok(ld.mainEntity.every(q => stripped.some(i => i.summary.startsWith(q.name.slice(0, 30)))), 'справка: FAQPage спрашивает не о том, что на странице');
  ok(faq.includes('id="faq-filter"') && faq.includes('assets/faq.js'), 'справка: пропал фильтр вопросов или его скрипт');
}
ok(read('archive.html').includes('Учебные программы и методика') && read('archive.html').includes('поз.'), 'архив должен сохранять категории и счётчики позиций');
ok(read('sitemap.html').includes('map-group') && read('sitemap.html').includes('учебные вселенные'), 'карта сайта потеряла группы');
ok(read('404.html').includes('not-found'), 'страница 404 не оформлена');
ok(!exists('agent-plan.html'), 'внутренняя служебная страница плана не должна публиковаться');

/* ── генераторы и SW должны ссылаться на новую систему ── */
const admin = read('assets/admin.js');
ok(admin.includes('assets/tokens.css') && admin.includes('assets/shell.js') && !admin.includes('workspace.css'), 'генератор постов не переведён на новую систему');
ok(admin.includes('prefers-color-scheme'), 'генератор постов: тема не наследует системную настройку');
const office = read('scripts/build-office.js');
ok(office.includes('assets/tokens.css') && office.includes('assets/shell.js') && !office.includes('workspace.css'), 'генератор ОфисПолиса не переведён на новую систему');
ok(office.includes('prefers-color-scheme'), 'генератор ОфисПолиса: тема не наследует системную настройку');
const sw = read('sw.js');
ok(sw.includes('/assets/home-v19.css') && sw.includes('/assets/offline.html') && !sw.includes('/assets/shell.js') && !sw.includes('/assets/search-index.json'), 'service worker кэширует только ядро офлайн-оболочки');

/* ── мост «теория ↔ практика» ──
   Связи хранятся в assets/data/topics.json, страницы собирает build-related.js.
   Проверяем обе стороны: заметка ведёт на стенд, стенд — на заметку, и блоков
   ровно столько, сколько страниц в таблице связей. */
{
  /* Мост «теория ↔ практика» выведен вместе с базой знаний: таблица связей
     осталась пустой, а блоки RELATED:START из страниц удалены. */
  const topics = JSON.parse(read('assets/data/topics.json'));
  ok(Array.isArray(topics.pairs), 'topics.json: pairs должен остаться массивом');
  ok(topics.pairs.length === 0, 'topics.json: мост выведен — связей быть не должно (найдено ' + topics.pairs.length + ')');
  const linkedNotes = new Set(), linkedPractices = new Set();
  for (const pair of topics.pairs) {
    ok(exists('blog/' + pair.note + '.html'), 'topics.json: нет страницы заметки ' + pair.note);
    ok(exists(pair.practice), 'topics.json: нет страницы стенда ' + pair.practice);
    linkedNotes.add(pair.note);
    linkedPractices.add(pair.practice);
  }
  for (const slug of linkedNotes) {
    const source = read('blog/' + slug + '.html');
    ok(source.includes('RELATED:START') && /class="rel-block"/.test(source), 'blog/' + slug + '.html: нет блока «Практика по теме»');
    ok(source.includes('id="rel-practice"'), 'blog/' + slug + '.html: блок без заголовка для aria-labelledby');
    ok(source.includes('href="/stands/'), 'blog/' + slug + '.html: блок не ведёт на стенд');
  }
  for (const file of linkedPractices) {
    const source = read(file);
    ok(source.includes('RELATED:START') && /class="rel-block"/.test(source), file + ': нет блока «Теория по теме»');
    ok(source.includes('id="rel-theory"'), file + ': блок без заголовка для aria-labelledby');
    ok(source.includes('href="/blog/kn-'), file + ': блок не ведёт на заметку');
  }
  const marked = contentPages.filter(file => read(file).includes('RELATED:START'));
  ok(marked.length === linkedNotes.size + linkedPractices.size, 'мост стоит не на всех страницах: ' + marked.length + ' из ' + (linkedNotes.size + linkedPractices.size));
  ok(read('assets/course.css').includes('.rel-block') && read('assets/knowledge.css').includes('.rel-block') && !pages.includes('.rel-block'), 'стили моста должны находиться в course.css и knowledge.css, но не в общем слое');
}

/* ── поисковый индекс не должен расходиться с сайтом ──
   Индекс поддерживается вручную, поэтому проверяем его целостность: битые url,
   пустые поля и страницы, которые вообще не попали в поиск. Редиректы-заглушки
   (meta refresh) индексировать не нужно. */
const searchIndex = JSON.parse(read('assets/search-index.json'));
ok(searchIndex.length >= 70, 'поисковый индекс подозрительно мал: ' + searchIndex.length);
ok(new Set(searchIndex.map(i => i.url)).size === searchIndex.length, 'поисковый индекс: повторяющиеся url');
for (const item of searchIndex) {
  ok(!!item.title && !!item.description && !!item.category, 'поисковый индекс: пустые поля у ' + item.url);
  /* Каталоги (articles.html) собирают список скриптом, поэтому у них самый
     короткий текст — 150 символов хватает, чтобы отличить страницу от пустой. */
  ok(!!item.content && item.content.length > 150, 'поисковый индекс: слишком короткий текст у ' + item.url);
  const target = item.url === '/' ? 'index.html' : item.url.replace(/^\//, '');
  ok(exists(target), 'поисковый индекс ведёт на несуществующую страницу: ' + item.url);
}
const indexed = new Set(searchIndex.map(i => (i.url === '/' ? 'index.html' : i.url.replace(/^\//, ''))));
for (const page of contentPages) {
  if (page === 'admin.html' || page === '404.html') continue;
  /* Медиараздел не афишируется с основного сайта: в глобальный поиск его страницы не входят. */
  if (page === 'its.html' || page.startsWith('media/')) continue;
  if (/http-equiv="refresh"/i.test(read(page))) continue;
  ok(indexed.has(page), 'страница отсутствует в поисковом индексе: ' + page);
}

console.log(`regression-static: ${pass} passed, ${fail} failed`);
if (fail) { for (const f of failures.slice(0, 40)) console.log('  ✗ ' + f); process.exitCode = 1; }
