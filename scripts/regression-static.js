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
      if (!['.git', 'node_modules', '__pycache__', '.arena', '_site', 'repo-site', 'site-audit'].includes(item.name)) output.push(...walk(relative, pattern));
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
const internalDevPages = new Set(['components.html', 'styleguide.html']);
const contentPages = html.filter(file => file !== 'assets/offline.html' && !verificationFiles.has(file) && !internalDevPages.has(file));
const stands = html.filter(file => file.startsWith('stands/'));

/* 74 базовых маршрута + страницы базы знаний (заметки, указатель рубрик, сами
   рубрики, заглушка графа; §18 pages.css) + страницы учебных материалов
   (blog/materials.html и темы blog/materials/<id>.html) = 164. Число базовых
   маршрутов уменьшилось на один, потому что прежняя одиночная заметка блога
   теперь считается частью базы знаний, а не отдельным документом. */
const materialPages = contentPages.filter(file => file === 'blog/materials.html'
  || /^blog\/materials\/[a-z0-9-]+\.html$/.test(file));
/* blog/materials.html тоже подходит под шаблон заметки верхнего уровня, поэтому
   из базы знаний он исключён явно — иначе страница посчиталась бы дважды. */
const knowledgePages = contentPages.filter(file => (file === 'blog/topics.html'
  || /^blog\/topics\/[a-z-]+\.html$/.test(file) || /^blog\/[a-z0-9-]+\.html$/.test(file))
  && file !== 'blog/materials.html');
const feedSubpages = contentPages.filter(file => file.startsWith('feed/'));
/* +1 — лендинг itsformulyar (/formulyar/): отдельная контентная страница на слое formulyar.css.
   +1 — страница teachers.html (/teachers.html): отдельная контентная страница для преподавателя. */
ok(contentPages.length === 140 + feedSubpages.length + knowledgePages.length + materialPages.length,
  'ожидалось ' + (140 + feedSubpages.length + knowledgePages.length + materialPages.length)
  + ' контентных HTML-страниц, получено ' + contentPages.length);
ok(stands.length === 63, 'ожидалось 63 учебных маршрута, получено ' + stands.length);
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

for (const manifest of ['blog/posts.json', 'articles/posts.json']) {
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
  const isArtV23 = file.startsWith('articles/') && source.includes('/assets/articles.css');
  const isMaterialsV19 = file === 'articles.html' && source.includes('/assets/materials.css');
  const isFeedV19 = (file === 'feed.html' || file.startsWith('feed/')) && source.includes('/assets/feed.css');
  /* Раздел проектов (v24) — третий самостоятельный слой после главной и статей:
     витрина проектов, кейсы, каталог объяснений, словарь и архив живут на
     assets/projects.css, со своей шапкой, темой, меню и подвалом. */
  const isPrjV24 = source.includes('/assets/projects.css');
  /* Страницы интерактивных объяснений переехали на язык главной: home-v19.css + explainers.css. */
const isExplainersV19 = file.startsWith('explainers/') && source.includes('/assets/home-v19.css') && source.includes('/assets/explainers.css');
const isFaqV19 = file === 'faq.html' && source.includes('/assets/home-v19.css') && source.includes('/assets/faq-v19.css');
const isRedirectPage = ['blog.html', 'explainers.html'].includes(file) && /http-equiv="refresh"/i.test(source);
const bundleLayers = JSON.parse(read('design-code.json')).bundles || {};
function hasLayer(source, layer) {
  if (source.includes('/' + layer)) return true;
  return Object.entries(bundleLayers).some(([bundle, members]) => source.includes('/' + bundle) && members.includes(layer));
}
const isStandV19 = ['stands/rewards.html', 'stands/teams.html', 'stands/league.html', 'stands/office/rewards.html', 'stands/ops/rewards.html', 'stands/ops/crew-ops.html'].includes(file) && source.includes('/assets/home-v19.css') && hasLayer(source, 'assets/course.css');
const isServiceV19 = ['404.html', 'assets/offline.html', 'sitemap.html', 'privacy.html', 'terms.html', 'licenses.html', 'projects/glossary.html', 'components.html'].includes(file) && source.includes('/assets/home-v19.css');
const isArchiveV19 = file.startsWith('archive/') && source.includes('/assets/home-v19.css') && source.includes('/assets/about-v19.css');
const isAdminV19 = file === 'admin.html' && source.includes('/assets/home-v19.css') && source.includes('/assets/admin-v19.css');
/* Лендинг приложения itsformulyar (/formulyar/) живёт на языке главной:
   home-v19.css + formulyar.css, шапка hn-header и скрипт formulyar.js. */
const isFormulyar = file === 'formulyar/index.html' && source.includes('/assets/home-v19.css') && source.includes('/assets/formulyar.css');
  /* «О себе» и «Архив» переехали на язык главной: home-v19.css + about-v19.css, своя шапка hn-header без shell.js. */
  const isAboutV19 = ['about.html', 'archive.html', 'teachers.html'].includes(file) && source.includes('/assets/home-v19.css');
  /* Хабы учебных направлений v27 живут на языке главной: home-v19.css + course.css, своя шапка hn-header без shell.js. */
  const HN_WORK_PAGES = ['stands/lab-ios-basics.html', 'stands/lab-alt-basics.html', 'stands/lab-ip-subnet.html', 'stands/lab-cabling.html', 'stands/switch-ovs.html', 'stands/lab-vlan-cisco.html', 'stands/lab-intervlan.html', 'stands/lab-static-cisco.html', 'stands/lab-frr.html', 'stands/lab-nat-firewall.html', 'stands/dhcp-alt.html', 'stands/lab-ssh-sudo.html', 'stands/lab-dns-bind.html', 'stands/lab-netdoc.html', 'stands/lab-final.html', 'stands/office/office-docs.html', 'stands/office/office-scan.html', 'stands/office/office-sheets.html', 'stands/office/office-charts.html', 'stands/office/office-slides.html', 'stands/office/office-animation.html', 'stands/office/office-draw.html', 'stands/office/office-db.html', 'stands/office/office-monitor.html', 'stands/office/office-web.html', 'stands/ops/ops-install-alt.html', 'stands/ops/ops-install-win.html', 'stands/ops/ops-inventory.html', 'stands/ops/ops-samba-ad.html', 'stands/ops/ops-win-ad.html', 'stands/ops/ops-domain-join.html', 'stands/ops/ops-dns-time.html', 'stands/ops/ops-files.html', 'stands/ops/ops-web.html', 'stands/ops/ops-remote.html', 'stands/ops/ops-monitor.html', 'stands/ops/ops-backup.html', 'stands/ops/ops-log-audit.html', 'stands/ops/ops-net-tshoot.html', 'stands/ops/ops-security-change.html', 'stands/ops/ops-final.html'];
  const isHubV27 = ['stands/index.html', 'stands/setpolis.html', 'stands/office/index.html', 'stands/ops/index.html', 'stands/methodology.html', 'stands/ai/index.html', 'stands/ai/m01-01.html', 'stands/ai/m01-02.html', 'stands/ai/m01-03.html', 'stands/ai/m02-01.html', 'stands/ai/m02-02.html', 'stands/ai/m03-01.html', 'stands/ai/m03-02.html', 'stands/ai/m03-03.html', 'stands/netlab/index.html'].concat(HN_WORK_PAGES).includes(file) && source.includes('/assets/home-v19.css');
  if (isHomeV19) {
    ok(source.includes('/assets/home-v19.css'), 'index.html: не подключён слой главной home-v19.css');
    ok(read('assets/home-v19.css').includes('--hn-'), 'home-v19.css: нет собственных токенов главной (--hn-*)');
    ok(source.includes('/assets/home-v19.js'), 'index.html: не подключён скрипт главной home-v19.js');
  } else if (isHubV27) {
    ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
    ok(hasLayer(source, 'assets/course.css'), file + ': учебная страница без course.css');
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
ok(/<main id="content"[ >]/.test(source), file + ': main без id="content"');
} else if (isStandV19) {
ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
ok(hasLayer(source, 'assets/course.css'), file + ': не подключён слой практики course.css');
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
ok(source.includes('<main id="content">') && source.includes('class="hn-crumbs"'), file + ': нет main или хлебных крошек');
} else if (isAdminV19) {
ok(source.includes('/assets/home-v19.css') && source.includes('/assets/admin-v19.css'), file + ': не подключены слои главной и админки');
ok(source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет шапки или подвала главной');
ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': админка тянет старые общие слои');
ok(source.includes('<main id="content">') && source.includes('id="sub-modal"'), file + ': нет main или модального окна');
} else if (isMaterialsV19) {
    ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
    ok(source.includes('/assets/materials.css'), file + ': не подключён слой материалов materials.css');
    ok(source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет шапки или подвала главной');
    ok(source.includes('data-hn-theme') && source.includes('data-hn-menu-open'), file + ': нет переключателя темы или меню');
    ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': страница материалов тянет чужие общие слои');
    ok(source.includes('<main id="content">'), file + ': main без id="content"');
  } else if (isFeedV19) {
    ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
    ok(source.includes('/assets/feed.css'), file + ': не подключён слой ленты feed.css');
    ok(source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет шапки или подвала главной');
    ok(source.includes('data-hn-theme') && source.includes('data-hn-menu-open'), file + ': нет переключателя темы или меню');
    ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': страница ленты тянет чужие общие слои');
    ok(source.includes('<main id="content">'), file + ': main без id="content"');
  } else if (isFaqV19) {
ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
ok(source.includes('/assets/faq-v19.css'), file + ': не подключён слой справки faq-v19.css');
ok(source.includes('class="hn-header'), file + ': нет шапки главной');
ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
ok(source.includes('<main id="content">'), file + ': main без id="content"');
} else if (isRedirectPage) {
ok(/http-equiv="refresh"/i.test(source) && ((file === 'blog.html' && source.includes('url=/feed.html')) || (file === 'explainers.html' && source.includes('url=/explainers/index.html'))), file + ': редирект ведёт не туда');
} else if (isAboutV19) {
    ok(source.includes('/assets/home-v19.css'), file + ': не подключён слой главной home-v19.css');
    ok(source.includes('/assets/about-v19.css'), file + ': не подключён слой страниц about-v19.css');
    ok(read('assets/about-v19.css').includes('--hn-'), 'about-v19.css: нет токенов главной');
    ok(source.includes('data-hn-theme') && source.includes('data-hn-menu-open'), file + ': нет переключателя темы или меню');
    ok(!source.includes('/assets/tokens.css') && !source.includes('/assets/base.css') && !source.includes('/assets/pages.css'), file + ': самостоятельная страница тянет чужие общие слои');
    ok(source.includes('<main id="content">'), file + ': main без id="content"');
  } else if (isFormulyar) {
    ok(source.includes('/assets/home-v19.css') && source.includes('/assets/formulyar.css'), file + ': не подключены слои главной и лендинга');
    ok(exists('assets/formulyar.css') && exists('assets/formulyar.js'), 'нет слоя или скрипта лендинга formulyar');
    ok(source.includes('/assets/formulyar.js'), file + ': не подключён скрипт лендинга formulyar.js');
    ok(source.includes('class="hn-header') && source.includes('class="hn-footer'), file + ': нет шапки или подвала главной');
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
  ok(source.includes('skip-link') || ((isHomeV19 || isHubV27 || isAboutV19 || isMaterialsV19 || isFeedV19 || isFormulyar) && source.includes('hn-skip')) || (isArtV23 && source.includes('art-skip')) || (isPrjV24 && source.includes('prj-skip')) || isExplainersV19 || isFaqV19 || isRedirectPage || isStandV19 || isServiceV19 || isArchiveV19 || isAdminV19,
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
  ok(/http-equiv="refresh"/i.test(source) || source.includes('prefers-color-scheme: dark') || source.includes('/assets/theme-init.js'), file + ': тема не наследует системную настройку');
  for (const match of source.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];
    ok(/\balt="/.test(tag) && /\bwidth="\d+"/.test(tag) && /\bheight="\d+"/.test(tag) && /(\bloading="lazy"|\bfetchpriority="high")/.test(tag), file + ': изображению нужны alt, размеры и lazy loading или fetchpriority=high для LCP');
  }
  if (file.startsWith('stands/') && !isPrjV24) {
    ok(hasLayer(source, 'assets/course.css'), file + ': учебная страница без course.css');
    if (file !== 'stands/index.html' && file !== 'stands/methodology.html' && !file.startsWith('stands/ai/')) ok(/data-ws-|class="(?:st-|ops-|office-|lab-|league-)/.test(source), file + ': учебная страница без хуков course.css');
  }
  /* data-accent — мёртвый атрибут: ни один селектор и ни один скрипт его не
     читает, а значения разъехались (cocoa у двух страниц, amber у десяти). */
  ok(!/data-accent=/.test(source), file + ': мёртвый атрибут data-accent');
  if (file.includes('/') && file !== 'projects/glossary.html') {
    ok(/<time\b[^>]*data-footer-updated/.test(source) || file.startsWith('archive/'), file + ': нет семантической даты обновления');
  }
}

/* ── активные токены из design-code.json ── */
const designCode = JSON.parse(read('design-code.json'));
const activeLayers = [...new Set([designCode.canonicalCss, ...Object.values(designCode.pageLayers)])];
const tokens = read(designCode.canonicalCss);
ok(tokens.includes('prefers-reduced-motion'), 'home-v19.css: нет режима reduced motion');
for (const name of ['--hn-bg', '--hn-surface', '--hn-sunk', '--hn-ink', '--hn-ink-2', '--hn-muted', '--hn-line', '--hn-font', '--hn-display', '--hn-mono', '--hn-fs-hero', '--hn-fs-h2', '--hn-fs-h3', '--hn-sp-1', '--hn-sp-8', '--hn-r-sm', '--hn-r-lg']) {
  ok(tokens.includes(name + ':'), 'home-v19.css: отсутствует токен ' + name);
}
for (const legacy of ['assets/tokens.css', 'assets/base.css', 'assets/pages.css', 'assets/home.css', 'assets/cases.css', 'assets/knowledge.css', 'assets/shell.js', 'assets/search.js', 'assets/knowledge.js']) {
  ok(!exists(legacy), 'удалённый старый слой всё ещё в репозитории: ' + legacy);
}

/* ── слои CSS ──
   Активные слои перечислены в design-code.json; проверяем, что каждый
   представляет собой корректный CSS без потерянных селекторов и висячих скобок. */
function cssStructure(source, label) {
  /* Комментарии выбрасываем: в них живут и «{», и примеры разметки. */
  const clean = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^@layer[^;{\n]*;\s*$/gm, '');
  let depth = 0;
  let line = 1;
  const stray = [];
  const closers = [];
  for (const ch of clean) {
    if (ch === '\n') line++;
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth < 0) { closers.push(line); depth = 0; }
    } else if (ch === ';' && depth === 0) {
      stray.push(line);
    }
  }
  ok(depth === 0, label + ': незакрытых блоков CSS — ' + depth);
  ok(closers.length === 0, label + ': лишняя «}» в строках ' + closers.slice(0, 3).join(', '));
  ok(stray.length === 0, label + ': объявления без селектора в строках ' + stray.slice(0, 3).join(', '));
}
for (const layer of activeLayers) cssStructure(read(layer), layer);
const courseStyles = read('assets/course.css');
ok(courseStyles.includes('[data-ws-hero]') && courseStyles.includes('[data-ws-surface]'), 'course.css не покрывает учебные поверхности');
ok(activeLayers.every((layer) => exists(layer)), 'активный слой из design-code.json отсутствует в репозитории');
ok(!/backdrop-filter/.test(read('assets/home-v19.css')) || /-webkit-backdrop-filter/.test(read('assets/home-v19.css')), 'home-v19.css: у backdrop-filter нет -webkit-префикса');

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
ok(read('assets/home-v19.js').includes('[data-ws-value]'), 'home-v19.js: нет применения data-ws-value к полосам прогресса');
ok(/\[data-ws-progress\]/.test(courseStyles), 'course.css: нет стилизации полос прогресса');

/* ── скрипты ── */
const homeJs = read('assets/home-v19.js');
for (const behavior of ['data-hn-menu-open', 'data-hn-mobile', 'data-hn-theme', 'data-hn-quiz', 'data-hn-filter', 'IntersectionObserver', 'itsliventsev-theme', 'data-ws-value']) {
  ok(homeJs.includes(behavior), 'home-v19.js: отсутствует функциональный контракт ' + behavior);
}
const searchModule = read('assets/global-search.js');
for (const behavior of ['search-index.json', "'Escape'", 'localStorage', 'aria-']) {
  ok(searchModule.includes(behavior), 'global-search.js: отсутствует контракт ' + behavior);
}
/* Снимок активности: 30 дней, 14 последних на графике, только содержательные коммиты */
const activity = JSON.parse(read('assets/data/activity.json'));
ok(activity && Array.isArray(activity.days) && activity.days.length === 30, 'activity.json должен содержать 30 дней истории');
ok(Array.isArray(activity.commits) && activity.commits.length > 0 && activity.commits.length <= 60, 'activity.json хранит 1–60 последних коммитов');
ok(activity.commits.every(c => /^[0-9a-f]{7}$/.test(c.sha) && /^https:\/\/github\.com\//.test(c.url) && c.date && c.title), 'каждый коммит в снимке имеет sha, url, дату и заголовок');
ok(activity.commits.every(c => !/^merge\b/i.test(c.title)), 'в снимке нет merge-коммитов');
ok(activity.days.every(d => /^\d{4}-\d{2}-\d{2}$/.test(d.date) && Number.isInteger(d.count)), 'дни в снимке — ISO-даты со счётчиком');
ok(activity.total >= activity.days.reduce((sum, d) => sum + d.count, 0) - 30, 'total согласован со счётчиками по дням');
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
for (const file of ['projects.html']) {
  const source = read(file);
  ok(source.includes('data-catalog-filter'), file + ': нет чипов фильтра каталога');
  ok(source.includes('data-catalog-tags'), file + ': у элементов каталога нет тегов');
  ok(source.includes('data-catalog-list'), file + ': нет списка каталога');
  ok(source.includes('data-catalog-status'), file + ': нет области статуса фильтра');
  ok(source.includes('data-catalog-empty'), file + ': нет заглушки пустого результата');
}
/* Материалы и Лента: свои страницы на языке главной. */
{
  const hubSource = read('articles.html');
  ok(hubSource.includes('/assets/materials.css') && hubSource.includes('/assets/home-v19.css'), 'articles.html: каталог материалов должен жить на materials.css под оболочкой главной');
  ok(hubSource.includes('data-materials-item') && hubSource.includes('data-materials-query') && hubSource.includes('data-materials-section') && hubSource.includes('data-materials-status') && hubSource.includes('data-materials-empty'), 'articles.html: нет контракта поиска и фильтра материалов');
  ok(hubSource.includes('id="materials"') && hubSource.includes('id="notes"') && hubSource.includes('id="publications"') && hubSource.includes('href="/feed.html"'), 'articles.html: потеряны якоря переезда или ссылка на Ленту');
  ok(exists('assets/materials.css') && exists('assets/materials.js'), 'нет слоя или скрипта материалов');
  const feedPage = read('feed.html');
  ok(feedPage.includes('/assets/feed.css') && feedPage.includes('/assets/feed-page.js'), 'feed.html: нет слоя или скрипта ленты');
  ok(feedPage.includes('data-feed-list') && feedPage.includes('data-feed-filter') && feedPage.includes('data-feed-query') && feedPage.includes('data-feed-pager'), 'feed.html: нет контракта фильтра, поиска и пагинации ленты');
  ok(exists('feed/page/2.html') && exists('feed/lenta-kak-ustroena.html') && exists('feed/tag/seti.html') && exists('feed/year/2024.html') && exists('feed/rubric/notes.html'), 'лента: нет статических страниц пагинации, записей, рубрик, тегов или годов');
  ok(feedPage.includes('href="/feed/page/2.html"') && feedPage.includes('href="/feed/year/2026.html"') && feedPage.includes('href="/feed/tag/sayt.html"') && feedPage.includes('href="/feed/rubric/notes.html"'), 'feed.html: потеряны ссылки на пагинацию, годы, теги или рубрики');
  ok(feedPage.includes('/feed.xml') || feedPage.includes('application/rss+xml'), 'feed.html: нет ссылки на RSS');
  ok(!read('assets/home-v19.css').includes('.hn-mobile a:not(.btn) {') || read('assets/home-v19.css').includes('.hn-mobile-extra'), 'home-v19.css: мобильное меню без группы дополнительных разделов');
  const feedSource = read('articles.html');
  const articleSource = read('articles/praktiko-orientirovannoe-obuchenie-i-trudoustroystvo-vypusknikov.html');
  for (const cls of ['art-cover', 'art-abstract', 'art-toc', 'art-figure', 'art-idea', 'art-list', 'art-etap', 'art-note', 'art-progress']) {
    ok(articleSource.includes(cls), 'статья v23: потерян блок .' + cls);
  }
  ok(articleSource.includes('data-fig-year="2021"') && articleSource.includes('data-fig-year="2024"'), 'статья v23: нет переключателя года у рисунка 1');
  ok(articleSource.includes('data-art-copy') && articleSource.includes('data-art-pct'), 'статья v23: нет кнопки «скопировать ссылку» или прогресса чтения');
  const arts = read('assets/articles.css');
  ok(/\.art-scene \{[\s\S]*?transform-style: preserve-3d/.test(arts) && /perspective: 1100px/.test(arts), 'articles.css: 3D-сцена без perspective/transform-style');
  ok(/prefers-reduced-motion: reduce[\s\S]*?\.art-slab \{ animation: none(?: !important)?; \}/.test(arts), 'articles.css: анимация сцены не отключается при reduced-motion');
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
  ok(/prefers-reduced-motion: reduce[\s\S]*?\.prj-slab \{ animation: none(?: !important)?; \}/.test(prj), 'projects.css: анимация сцены не отключается при reduced-motion');
  ok(!/font-family: var\(--hn-mono\)[^;]*\.prj-eyebrow/.test(prj) && /\.prj-eyebrow \{[\s\S]*?font-family: var\(--hn-font\)/.test(prj), 'projects.css: кикеры должны быть на общем шрифте');
  const js = read('assets/projects.js');
  for (const hook of ['data-prj-theme', 'data-prj-menu-open', 'data-prj-stage', 'IntersectionObserver', 'itsliventsev-theme']) ok(js.includes(hook), 'projects.js: отсутствует ' + hook);
  const nav = read('projects/navigation.html');
  ok(nav.includes('prj-tone--steel') && read('projects/esports.html').includes('prj-tone--clay'), 'кейсы должны быть окрашены в тона своих проектов');
  ok(read('stands/glossary.html').includes('data-ws-glossary-filter') && read('stands/glossary.html').includes('data-drill-zone'), 'словарь v24: потеряны хуки glossary.js');
  ok(read('stands/glossary.html').includes('class="glossary-grid"') && read('stands/glossary.html').includes('glossary-item'), 'словарь v24: потеряна сетка терминов');
  ok(read('archive.html').includes('class="ar-cat"') && (read('archive.html').match(/class="ar-cat"/g) || []).length === 5, 'архив v19: пять категорий должны остаться на месте');
  ok(read('explainers/index.html').includes('href="/explainers/seti/index.html"') && read('explainers/index.html').includes('ex-dir-card'), 'explainers/index.html: витрина направлений теории потеряна');
}
/* ── удалённая база знаний и медиараздел не должны вернуться ── */
{
  ok(!exists('blog'), 'каталог blog/ удалён вместе с базой знаний и не должен вернуться');
  ok(!exists('blog/graph.html') && !exists('blog/materials.html'), 'удалённые страницы базы знаний не должны вернуться');
  ok(!exists('its.html') && !exists('media'), 'медиараздел удалён и не должен вернуться');
  const process = read('stands/setpolis.html');
  ok(process.includes('class="st-process"') && (process.match(/class="st-process-card"/g) || []).length === 4, 'Сетевая лаборатория: четыре этапа работы должны быть карточками');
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

/* ── документация движения не расходится с активными слоями ── */
for (const file of ['DESIGN_SYSTEM.md', 'docs/motion.md', 'docs/design-system.md']) {
  ok(!read(file).includes('animation-timeline'), file + ': описан animation-timeline, которого нет в CSS');
}
ok(read('assets/home-v19.js').includes('IntersectionObserver'), 'home-v19.js: scroll-reveal должен идти через IntersectionObserver');
ok(read('assets/home-v19.css').includes('prefers-reduced-motion'), 'home-v19.css: нет prefers-reduced-motion');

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
  const pagesWorkflow = read('.github/workflows/pages.yml');
  ok(pagesWorkflow.includes('scripts/build-all.js') && pagesWorkflow.includes('scripts/build-activity.js'),
    'pages.yml: генерация сайта и снимок активности должны собираться в deploy');
  for (const wf of fs.readdirSync(path.join(ROOT, '.github/workflows')).filter((n) => /\.ya?ml$/i.test(n))) {
    const text = read('.github/workflows/' + wf);
    ok(!/git\s+push\s+origin\s+HEAD:main/.test(text),
      wf + ': workflow не должен пушить напрямую в защищённую main');
  }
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
   Главная — посадочная для студентов, а не пульт репозитория.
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
  }
}

/* ── мобильная навигация главной (home-v19.js) ── */
{
  const homeJs = read('assets/home-v19.js');
  const homeCss = read('assets/home-v19.css');
  ok(homeJs.includes("'Escape'") && homeJs.includes('data-hn-mobile'), 'мобильное меню главной должно закрываться по Escape');
  ok(/\.hn-mobile\b/.test(homeCss) && /\.hn-menu-btn\b/.test(homeCss), 'home-v19.css: нет мобильного меню');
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
  ok(!/\bactiveLayers\b/.test('') && exists('assets/global-search.css'), 'поиск использует активный слой global-search.css');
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
  ok(home.includes('btn--primary') && home.includes('stands/setpolis.html'), 'главная v19: нет основной кнопки в практику');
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
  ok(home.includes('prefers-color-scheme: dark') || home.includes('/assets/theme-init.js'), 'главная v19: тема не наследует системную настройку');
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
ok(read('stands/index.html').includes('<h1') && (read('stands/index.html').includes('Направления и сервисы') || read('stands/index.html').includes('Три самостоятельные практики')), 'каталог пространств потерял заголовок или вводную');
ok(read('projects.html').includes('data-catalog-list'), 'projects.html: нет каталога карточек');
ok(read('projects.html').includes('data-catalog-status') && read('feed.html').includes('data-feed-status'), 'каталог или лента без области статуса фильтра');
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
ok(read('sitemap.html').includes('map-group') && read('sitemap.html').toLowerCase().includes('учебные направления'), 'карта сайта потеряла группы');
ok(read('404.html').includes('not-found'), 'страница 404 не оформлена');
ok(!exists('agent-plan.html'), 'внутренняя служебная страница плана не должна публиковаться');

/* ── генераторы и SW должны ссылаться на новую систему ── */
const admin = read('assets/admin.js');
ok(!/assets\/(?:tokens|base|pages|home)\.css|assets\/(?:shell|search|knowledge)\.js/.test(admin), 'админка не должна ссылаться на удалённые слои');
const adminHtml = read('admin.html');
ok(['feed-editor', 'feed-form', 'feed-preview', 'feed-import', 'feed-export', 'feed-save', 'feed-list'].every((id) => adminHtml.includes('id="' + id + '"')), 'admin.html: нет контейнеров редактора feed.json');
ok(admin.includes('FEED_PATH') && admin.includes('assets/data/feed.json') && admin.includes('saveFeedRepo') && admin.includes('feed-export') && admin.includes('feed-import') && admin.includes('feed-preview'), 'admin.js: нет логики редактора feed.json');
ok(adminHtml.includes('prefers-color-scheme') || adminHtml.includes('/assets/theme-init.js'), 'админка: тема не наследует системную настройку');
ok(read('assets/theme-init.js').includes('prefers-color-scheme: dark'), 'theme-init.js должен читать системную тему');
const office = read('scripts/build-office.js');
ok(!/assets\/(?:tokens|base|pages|home)\.css|assets\/(?:shell|search|knowledge)\.js/.test(office), 'генератор Офисной лаборатории ссылается на удалённые слои');
ok(office.includes('home-v19.css') && office.includes('home-v19.js') && office.includes('prefers-color-scheme'), 'генератор Офисной лаборатории должен использовать активные слои и системную тему');
const sw = read('sw.js');
ok(sw.includes('/assets/home-v19.css') && sw.includes('/assets/offline.html') && sw.includes('/assets/theme-init.js') && sw.includes('/stands/index.html') && sw.includes('/assets/search-index.json') && !sw.includes('/assets/shell.js') && !/\/assets\/search\/content-/.test(sw), 'service worker: прекеш ядра (тема, оболочка), предзагрузка разделов и лёгкого индекса без чанков поиска');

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
  ok(read('assets/course-widgets.css').includes('.rel-block'), 'стили моста должны находиться в course-widgets.css');
}

/* ── поисковый индекс не должен расходиться с сайтом ──
   Индекс поддерживается вручную, поэтому проверяем его целостность: битые url,
   пустые поля и страницы, которые вообще не попали в поиск. Редиректы-заглушки
   (meta refresh) индексировать не нужно. */
/* Индекс разбит: лёгкие поля — в assets/search-index.json, полные тексты —
   в чанках assets/search/content-N.json (состав — assets/search/manifest.json).
   Проверяем и покрытие записями, и то, что полный текст есть у каждой. */
const searchLight = JSON.parse(read('assets/search-index.json'));
const searchContent = new Map();
const searchManifest = exists('assets/search/manifest.json') ? JSON.parse(read('assets/search/manifest.json')) : { chunks: [] };
ok(Array.isArray(searchManifest.chunks) && searchManifest.chunks.length > 0, 'поисковый индекс: нет чанков полного текста');
for (const chunkEntry of searchManifest.chunks || []) {
  const chunkUrl = typeof chunkEntry === 'string' ? chunkEntry : chunkEntry.url;
  const rel = String(chunkUrl).replace(/^\//, '');
  if (!exists(rel)) { ok(false, 'поисковый индекс: нет файла чанка ' + chunkUrl); continue; }
  for (const pair of JSON.parse(read(rel))) searchContent.set(pair[0], pair[1]);
}
ok(!('content' in searchLight[0]), 'лёгкий индекс не должен хранить полный текст (он в чанках)');
ok(searchLight.length === searchContent.size, 'поисковый индекс: чанки покрывают не все записи (' + searchContent.size + ' из ' + searchLight.length + ')');
const searchIndex = searchLight.map((item) => ({ ...item, content: item.content || searchContent.get(item.url) || '' }));
ok(searchIndex.length >= 70, 'поисковый индекс подозрительно мал: ' + searchIndex.length);
ok(new Set(searchIndex.map(i => i.url)).size === searchIndex.length, 'поисковый индекс: повторяющиеся url');
for (const item of searchIndex) {
  ok(!!item.title && !!item.description && !!item.category, 'поисковый индекс: пустые поля у ' + item.url);
  /* Каталоги (articles.html) собирают список скриптом, поэтому у них самый
     короткий текст — 150 символов хватает, чтобы отличить страницу от пустой.
     Гранулярные записи (материал/термин/модель) могут быть короче. */
  if (item.kind) ok(!!item.content && item.content.length > 20, 'поисковый индекс: слишком короткий текст у ' + item.url);
  else ok(!!item.content && item.content.length > 150, 'поисковый индекс: слишком короткий текст у ' + item.url);
  const target = item.url === '/' ? 'index.html' : item.url.replace(/^\//, '').split('#')[0].split('?')[0];
  ok(exists(target), 'поисковый индекс ведёт на несуществующую страницу: ' + item.url);
}
const indexed = new Set(searchIndex.map(i => (i.url === '/' ? 'index.html' : i.url.replace(/^\//, '').split('#')[0].split('?')[0])));
ok(searchIndex.some(i => i.kind === 'material' && i.url.startsWith('/articles.html#material-')), 'поисковый индекс: нет отдельных материалов');
ok(searchIndex.some(i => i.kind === 'glossary' && i.url.startsWith('/stands/glossary.html#term-')), 'поисковый индекс: нет терминов словаря');
ok(searchIndex.some(i => i.url === '/explainers/seti/01-adressirovanie.html'), 'поисковый индекс: нет страниц теории');
for (const page of contentPages) {
  if (page === 'admin.html' || page === '404.html' || internalDevPages.has(page)) continue;
  if (/http-equiv="refresh"/i.test(read(page))) continue;
  ok(indexed.has(page), 'страница отсутствует в поисковом индексе: ' + page);
}

console.log(`regression-static: ${pass} passed, ${fail} failed`);
if (fail) { for (const f of failures.slice(0, 40)) console.log('  ✗ ' + f); process.exitCode = 1; }
