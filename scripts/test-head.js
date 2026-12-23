'use strict';
// <head> без дублей: node scripts/test-head.js
//
// На главной жили два набора служебных ссылок и два набора JSON-LD: руками
// написанный блок и сгенерированный SEO:AUTO. Браузер молча берёт первый,
// поисковик читает оба, а правка «одного из них» ничего не меняет. Проверка
// держит head в одном экземпляре каждой сущности.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', '__pycache__', '.arena', 'assets', '_site']);

function pages(dir = '.', acc = []) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (dir === '.' && SKIP_DIRS.has(item.name)) continue;
    const relative = dir === '.' ? item.name : dir + '/' + item.name;
    if (item.isDirectory()) pages(relative, acc);
    else if (item.name.endsWith('.html') && !/^yandex_[a-f0-9]+\.html$/.test(relative)) acc.push(relative);
  }
  return acc;
}

function head(source) {
  const end = source.indexOf('</head>');
  return end === -1 ? '' : source.slice(0, end);
}

/* Цвет оболочки браузера и порядок color-scheme сверяются с токенами:
   на сайте жили три разных значения theme-color (два старых и одно «своё»
   у офисных стендов) и перевёрнутый color-scheme «dark light» — браузер
   красил статус-бар мимо палитры, а тёмные виджеты включал по ошибке. */
const { toHex } = require('./lib/color');

/* Главная v19 «Светлый класс» живёт на собственной палитре (assets/home-v19.css):
   theme-color здесь — цвет фона страницы, а не бумага старой темы.
   Значения берём из токена --hn-bg, чтобы они не разъехались. */
let HOME_META = null;
{
  const homeCss = fs.readFileSync(path.join(ROOT, 'assets/home-v19.css'), 'utf8');
  const light = homeCss.match(/body\.hn \{([\s\S]*?)\n\}/);
  const dark = homeCss.match(/html\[data-theme="dark"\] body\.hn \{([\s\S]*?)\n\}/);
  const pick = src => (src && src.match(/--hn-bg:\s*(#[0-9a-fA-F]{6})/) || [])[1];
  const lightMeta = pick(light && light[1]);
  const darkMeta = pick(dark && dark[1]);
  if (lightMeta && darkMeta) HOME_META = { light: lightMeta, dark: darkMeta };
}
/* Раздел статей (v23) живёт на том же слое токенов --hn-bg: витрина и статьи
   берут theme-color из своего слоя assets/articles.css. */
let ART_META = null;
{
  const artCss = fs.readFileSync(path.join(ROOT, 'assets/articles.css'), 'utf8');
  const light = artCss.match(/body\.hn \{([\s\S]*?)\n\}/);
  const dark = artCss.match(/html\[data-theme="dark"\] body\.hn \{([\s\S]*?)\n\}/);
  const pick = src => (src && src.match(/--hn-bg:\s*(#[0-9a-fA-F]{6})/) || [])[1];
  const lightMeta = pick(light && light[1]);
  const darkMeta = pick(dark && dark[1]);
  if (lightMeta && darkMeta) ART_META = { light: lightMeta, dark: darkMeta };
}

/* Раздел проектов (v24) живёт на том же слое токенов --hn-bg: витрина, кейсы,
   объяснения, словарь и архив берут theme-color из своего слоя assets/projects.css. */
let PRJ_META = null;
{
  const prjCss = fs.readFileSync(path.join(ROOT, 'assets/projects.css'), 'utf8');
  const light = prjCss.match(/body\.hn \{([\s\S]*?)\n\}/);
  const dark = prjCss.match(/html\[data-theme="dark"\] body\.hn \{([\s\S]*?)\n\}/);
  const pick = src => (src && src.match(/--hn-bg:\s*(#[0-9a-fA-F]{6})/) || [])[1];
  const lightMeta = pick(light && light[1]);
  const darkMeta = pick(dark && dark[1]);
  if (lightMeta && darkMeta) PRJ_META = { light: lightMeta, dark: darkMeta };
}
/* Раздел «its — медиа» (blog.html) живёт на своём слое assets/blog.css:
   база у него тёмная, поэтому исходный theme-color — тёмный --med-bg, а не
   светлый. Светлая тема включается переключателем и берёт свой --med-bg. */
let BLOG_META = null;
{
  const blogCss = fs.readFileSync(path.join(ROOT, 'assets/blog.css'), 'utf8');
  const light = blogCss.match(/body\.med-page \{([\s\S]*?)\n\}/);
  const dark = blogCss.match(/html\[data-theme="dark"\] body\.med-page \{([\s\S]*?)\n\}/);
  const pick = src => (src && src.match(/--med-bg:\s*(#[0-9a-fA-F]{6})/) || [])[1];
  const lightMeta = pick(light && light[1]);
  const darkMeta = pick(dark && dark[1]);
  if (lightMeta && darkMeta) BLOG_META = { light: lightMeta, dark: darkMeta };
}

const tokens = fs.readFileSync(path.join(ROOT, 'assets/tokens.css'), 'utf8');
const lightBlock = tokens.match(/:root\[data-theme="light"\]\s*\{/);
const darkBlock = tokens.match(/:root\[data-theme="dark"\]\s*\{/);
assert(lightBlock && darkBlock && lightBlock.index < darkBlock.index, 'в tokens.css нет блоков :root[data-theme="light"] и :root[data-theme="dark"]');
const paperOf = (block) => { const m = block.match(/--u-paper:\s*([^;]+);/); return m ? toHex(m[1].trim()) : null; };
const LIGHT_PAPER = paperOf(tokens.slice(lightBlock.index, darkBlock.index));
const DARK_PAPER = paperOf(tokens.slice(darkBlock.index));
assert(LIGHT_PAPER && DARK_PAPER, 'в tokens.css должны быть --u-paper для светлой и тёмной темы');

const problems = [];
let checked = 0;
for (const file of pages()) {
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (/http-equiv="refresh"/i.test(source)) continue; // редирект-заглушка
  const headHtml = head(source);
  checked += 1;

  const count = (pattern) => (headHtml.match(pattern) || []).length;
  if (count(/<title[ >]/g) !== 1) problems.push(file + ': <title> должен быть один, найдено ' + count(/<title[ >]/g));
  const description = count(/<meta name="description"/g);
  if (description > 1) problems.push(file + ': несколько meta description (' + description + ')');
  const canonical = count(/rel="canonical"/g);
  if (canonical > 1) problems.push(file + ': несколько canonical (' + canonical + ')');
  const viewport = count(/name="viewport"/g);
  if (viewport !== 1) problems.push(file + ': мета viewport должна быть ровно одна (' + viewport + ')');
  const charset = count(/<meta charset/gi);
  if (charset !== 1) problems.push(file + ': мета charset должна быть ровно одна (' + charset + ')');

  /* Одинаковые <link> в head — это всегда дубль: повторный preload или icon
     ничего не ускоряет, но маскирует второй, «ручной» набор ссылок. */
  const links = new Map();
  for (const tag of headHtml.match(/<link[^>]*>/g) || []) {
    const key = tag.replace(/\s+/g, ' ').trim();
    links.set(key, (links.get(key) || 0) + 1);
  }
  for (const [tag, times] of links) {
    if (times > 1) problems.push(file + ': дубль ссылки ' + tag.slice(0, 90));
  }

  /* Продублированный JSON-LD — двойная разметка для поисковика. */
  const blocks = [...headHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => match[1].replace(/\s+/g, ' ').trim());
  for (const block of new Set(blocks)) {
    if (blocks.filter(item => item === block).length > 1) problems.push(file + ': дубль JSON-LD ' + block.slice(0, 60) + '…');
  }

  /* Порядок: тема ставится инлайновым скриптом до таблиц стилей, иначе тёмная
     тема мигает светлой на первой отрисовке. */
  const HUB_FILES = ['stands/index.html', 'stands/setpolis.html', 'stands/office/index.html', 'stands/ops/index.html',
    'stands/lab-ios-basics.html', 'stands/lab-alt-basics.html', 'stands/lab-ip-subnet.html', 'stands/lab-cabling.html', 'stands/switch-ovs.html', 'stands/lab-vlan-cisco.html', 'stands/lab-intervlan.html', 'stands/lab-static-cisco.html', 'stands/lab-frr.html', 'stands/lab-nat-firewall.html', 'stands/dhcp-alt.html', 'stands/lab-ssh-sudo.html', 'stands/lab-dns-bind.html', 'stands/lab-netdoc.html', 'stands/lab-final.html', 'stands/office/office-docs.html', 'stands/office/office-scan.html', 'stands/office/office-sheets.html', 'stands/office/office-charts.html', 'stands/office/office-slides.html', 'stands/office/office-animation.html', 'stands/office/office-draw.html', 'stands/office/office-db.html', 'stands/office/office-monitor.html', 'stands/office/office-web.html', 'stands/ops/ops-install-alt.html', 'stands/ops/ops-install-win.html', 'stands/ops/ops-inventory.html', 'stands/ops/ops-samba-ad.html', 'stands/ops/ops-win-ad.html', 'stands/ops/ops-domain-join.html', 'stands/ops/ops-dns-time.html', 'stands/ops/ops-files.html', 'stands/ops/ops-web.html', 'stands/ops/ops-remote.html', 'stands/ops/ops-monitor.html', 'stands/ops/ops-backup.html', 'stands/ops/ops-log-audit.html', 'stands/ops/ops-net-tshoot.html', 'stands/ops/ops-security-change.html', 'stands/ops/ops-final.html'];
  /* Справка faq.html переехала на палитру главной (home-v19.css + faq-v19.css):
     её theme-color тоже берётся из --hn-bg, а не из старой --u-paper. */
  const isHome = !!HOME_META && (file === 'index.html'
    || ((HUB_FILES.includes(file) || source.includes('/assets/faq-v19.css')) && source.includes('/assets/home-v19.css')));
  const isArt = (file === 'articles.html' || file.startsWith('articles/')) && source.includes('/assets/articles.css') && !!ART_META;
  const isPrj = source.includes('/assets/projects.css') && !!PRJ_META;
  const isBlog = file === 'blog.html' && source.includes('/assets/blog.css') && !!BLOG_META;
  const expectedLight = isBlog ? BLOG_META.dark : isHome ? HOME_META.light : isArt ? ART_META.light : isPrj ? PRJ_META.light : LIGHT_PAPER;
  const expectedDark = isBlog ? BLOG_META.dark : isHome ? HOME_META.dark : isArt ? ART_META.dark : isPrj ? PRJ_META.dark : DARK_PAPER;
  const sourceNote = isBlog ? '--med-bg раздела «its — медиа» (тёмная база) ' : isHome ? '--hn-bg главной ' : isArt ? '--hn-bg раздела статей ' : isPrj ? '--hn-bg раздела проектов ' : '--u-paper ';
  const themeColor = headHtml.match(/name="theme-color" content="([^"]+)"/);
  if (themeColor && themeColor[1].toLowerCase() !== expectedLight.toLowerCase()) {
    problems.push(file + ': theme-color ' + themeColor[1] + ' не совпадает с ' + sourceNote + expectedLight);
  }
  const scheme = headHtml.match(/name="color-scheme" content="([^"]+)"/);
  if (scheme && scheme[1] !== 'light dark') {
    problems.push(file + ': color-scheme должен быть «light dark», а не «' + scheme[1] + '»');
  }
  const themeScript = headHtml.indexOf('itsliventsev-theme');
  const firstStyle = headHtml.indexOf('rel="stylesheet"');
  if (themeScript !== -1 && firstStyle !== -1 && themeScript > firstStyle) {
    problems.push(file + ': скрипт темы должен идти до таблиц стилей');
  }
  /* Скрипт темы перекрашивает статус-бар в тёмной теме — значение тоже из токенов. */
  const darkLiteral = headHtml.match(/m\.setAttribute\("content",\s*"(#[0-9a-fA-F]{6})"\)/);
  if (darkLiteral && darkLiteral[1].toLowerCase() !== expectedDark.toLowerCase()) {
    problems.push(file + ': тёмный theme-color ' + darkLiteral[1] + ' не совпадает с ' + sourceNote + expectedDark);
  }
}

assert.deepEqual(problems, [], 'head требует правки:\n  ' + problems.join('\n  '));
console.log('Head: ' + checked + ' страниц без дублей title/description/canonical/viewport, ссылок и JSON-LD');
