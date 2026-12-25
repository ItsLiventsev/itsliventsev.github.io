#!/usr/bin/env node
/* ==========================================================================
   SEO-сборщик статического сайта.
   Идемпотентно обогащает <head> всех индексируемых HTML и генерирует:
     - sitemap.xml  (абсолютные URL, приоритеты; без lastmod — реальных дат нет)
     - feed.xml     (RSS 2.0: заметки + статьи)
   Встраиваемый блок помечен маркерами SEO:AUTO — повторный запуск
   заменяет блок, а не дублирует теги. Ручные og:/twitter: meta удаляются
   и пересобираются внутри блока.
   Запуск: node scripts/build-seo.js  (локально и в GitHub Actions)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { readRepo } = require('./lib/read-text');

const ROOT = process.cwd();
const SITE_URL = (process.env.SITE_URL || 'https://itsliventsev.github.io').replace(/\/$/, '');
const BLOCK_START = '<!-- SEO:AUTO:START -->';
const BLOCK_END = '<!-- SEO:AUTO:END -->';

// Страницы, которые не должны попадать в индекс и получать разметку
// 404/admin — служебные; projects/glossary.html — редирект-заглушка на единый словарь stands/glossary.html
const NOINDEX = new Set(['404.html', 'admin.html', 'projects/glossary.html']);

// Файлы подтверждения Яндекс.Вебмастера — не страницы сайта: не получают SEO-блок
// и не попадают в sitemap (раньше в них вставлялась пустая разметка с og:title="").
const isYandexVerification = (rel) => /^yandex_[a-f0-9]+\.html$/.test(rel);

// Явный <meta name="robots" content="noindex"> на странице тоже исключает её из индекса и sitemap
function isNoindex(html) {
  return /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html);
}

// Раздел «its — медиа» не афишируется с основного сайта: его страницы не попадают
// в sitemap.xml и feed.xml (сами страницы остаются доступны по прямой ссылке).
const isMediaSection = (rel) => rel === 'its.html' || rel.startsWith('media/');

const read = (p) => readRepo(p);
/* --check ничего не пишет: собирает результат в память и сравнивает с диском.
   Иначе sitemap.xml и feed.xml тихо отстают от контента — их никто не проверял. */
const CHECK = process.argv.includes('--check');
const pending = [];
const write = (p, s) => {
  if (CHECK) { pending.push([p, s]); return; }
  fs.writeFileSync(path.join(ROOT, p), s);
};
const abs = (rel) => SITE_URL + '/' + rel.replace(/^index\.html$/, '');
/* Описания в манифестах приходят из meta-тегов, где часть символов уже
   экранирована — поэтому сначала раскрываем известные сущности, а потом
   экранируем один раз, иначе в RSS появляется «&amp;gt;». */
const unentity = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (m, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[name]));
const esc = (s) => unentity(String(s)).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function walk(dir) {
  if (!fs.existsSync(path.join(ROOT, dir))) return [];
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return (e.name.startsWith('.') || ['_site', 'node_modules', '__pycache__'].includes(e.name)) ? [] : walk(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}

function meta(html, name) {
  const re = new RegExp(
    '<meta\\s+(?:name="' + name + '"\\s+content="([^"]*)"|content="([^"]*)"\\s+name="' + name + '")', 'i'
  );
  const m = html.match(re);
  return m ? (m[1] || m[2] || '').trim() : '';
}

// Даты публикаций из posts.json (+ запасной разбор meta post-date)
function loadPostDates() {
  const map = new Map();
  for (const idx of ['blog/posts.json', 'articles/posts.json', 'media/posts.json']) {
    const fp = path.join(ROOT, idx);
    if (!fs.existsSync(fp)) continue;
    const dir = idx.split('/')[0];
    for (const post of JSON.parse(readRepo(idx))) {
      if (post.status === 'draft' || !post.date) continue;
      map.set(dir + '/' + post.file, { date: String(post.date), tags: post.tags || [], type: post.type || '' });
    }
  }
  return map;
}
const postDates = loadPostDates();

function pageInfo(rel, html) {
  const title = (html.match(/<title>([^<]*)<\/title>/i) || [, ''])[1].trim();
  const headline = title.replace(/\s*·\s*itsliventsev\s*$/, '');
  const description = meta(html, 'description');
  const tags = (meta(html, 'post-tags') || '').split(',').map((s) => s.trim()).filter(Boolean);
  const postDate = meta(html, 'post-date') || (postDates.get(rel) || {}).date || '';
  const normDate = postDate ? (postDate.length === 4 ? postDate + '-01-01' : postDate) : '';
  const dir = rel.includes('/') ? rel.split('/')[0] : '';

  let type = 'website';          // og:type
  let schema = 'CollectionPage'; // JSON-LD
  if (dir === 'blog' || dir === 'media') { type = 'article'; schema = 'BlogPosting'; }
  else if (dir === 'articles' || dir === 'archive' || rel.startsWith('projects/')) {
    type = 'article'; schema = 'Article';
  } else if (dir === 'stands' && rel !== 'stands/index.html') {
    type = 'article'; schema = 'Article'; // лабораторный стенд — материал-инструкция
  } else if (rel === 'index.html') { schema = 'Home'; }

  // Хлебные крошки
  const sectionUrls = { blog: '/blog.html', articles: '/articles.html', archive: '/archive.html', projects: '/projects.html', media: '/its.html' };
  const sectionNames = { blog: 'заметки', articles: 'статьи', archive: 'архив', projects: 'проекты', media: 'медиа' };
  const crumbs = [{ name: 'главная', url: SITE_URL + '/' }];
  if (dir === 'stands') {
    // раздел практик: главная → практика → пространство/направление → страница
    crumbs.push({ name: 'практика', url: SITE_URL + '/stands/index.html' });
    if (rel === 'stands/index.html') {
      // страница раздела: уровень «практика» уже указан выше
    } else if (rel.startsWith('stands/ops/')) {
      crumbs.push({ name: 'ДатаПолис', url: SITE_URL + '/stands/ops/index.html' });
      if (rel !== 'stands/ops/index.html') crumbs.push({ name: headline, url: abs(rel) });
    } else if (rel.startsWith('stands/office/')) {
      crumbs.push({ name: 'ОфисПолис', url: SITE_URL + '/stands/office/index.html' });
      if (rel !== 'stands/office/index.html') crumbs.push({ name: headline, url: abs(rel) });
    } else if (rel.startsWith('stands/ai/')) {
      crumbs.push({ name: 'Искусственный интеллект', url: SITE_URL + '/stands/ai/index.html' });
      if (rel !== 'stands/ai/index.html') crumbs.push({ name: headline, url: abs(rel) });
    } else if (/^stands\/(lab-|dhcp-alt\.html$|switch-ovs\.html$|league\.html$|rewards\.html$|teams\.html$)/.test(rel)) {
      crumbs.push({ name: 'СетьПолис', url: SITE_URL + '/stands/setpolis.html' });
      crumbs.push({ name: headline, url: abs(rel) });
    } else {
      crumbs.push({ name: headline, url: abs(rel) });
    }
  } else if (dir) {
    crumbs.push({ name: sectionNames[dir] || dir, url: SITE_URL + (sectionUrls[dir] || ('/' + dir + '.html')) });
    crumbs.push({ name: headline, url: abs(rel) });
  }
  return { title, headline, description, tags, date: normDate, type, schema, crumbs, dir };
}

function jsonLd(rel, info, html = '') {
  const url = abs(rel);
  const person = {
    '@type': 'Person', name: 'itsliventsev', url: SITE_URL + '/',
    sameAs: ['https://github.com/ItsLiventsev'],
  };
  const graphs = [];

  if (info.schema === 'Home') {
    graphs.push({
      '@context': 'https://schema.org', '@type': 'WebSite',
      name: 'itsliventsev', url: SITE_URL + '/', description: info.description,
      inLanguage: 'ru-RU', publisher: { '@type': 'Person', name: 'itsliventsev' },
    });
    graphs.push({ '@context': 'https://schema.org', ...person, jobTitle: 'мастер производственного обучения' });
  } else if (info.schema === 'CollectionPage') {
    graphs.push({
      '@context': 'https://schema.org', '@type': 'CollectionPage',
      name: info.headline, description: info.description, url, inLanguage: 'ru-RU',
      isPartOf: { '@type': 'WebSite', name: 'itsliventsev', url: SITE_URL + '/' },
    });
  } else {
    const node = {
      '@context': 'https://schema.org', '@type': info.schema,
      headline: info.headline, description: info.description, url,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      inLanguage: 'ru-RU', author: person, publisher: { '@type': 'Person', name: 'itsliventsev' },
      image: ogImage(rel, html),
    };
    if (info.date) { node.datePublished = info.date; node.dateModified = info.date; }
    if (info.tags.length) node.keywords = info.tags.join(', ');
    if (info.schema === 'Article' && rel.startsWith('articles/')) node.articleSection = 'Образование';
    graphs.push(node);
  }

  if (info.crumbs.length > 1) {
    graphs.push({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: info.crumbs.map((c, i) => ({
        '@type': 'ListItem', position: i + 1, name: c.name, item: c.url,
      })),
    });
  }
  return graphs.map((g) => '<script type="application/ld+json">' + JSON.stringify(g, null, 0) + '</script>').join('\n  ');
}

/* OG-картинка выбирается по вселенной: stands/ops → ДатаПолис, stands → СетьПолис,
   корневые страницы → общая карточка. */
function ogImage(rel, html = '') {
  if (rel.startsWith('stands/ops/')) return SITE_URL + '/assets/og-ops.png';
  if (rel.startsWith('stands/office/')) return SITE_URL + '/assets/og-office.png';
  if (rel.startsWith('stands/')) return SITE_URL + '/assets/og-stands.png';
  /* У заметок базы знаний обложек нет: превью в соцсетях — общая
     карточка сайта, для раздела заметок — его собственная. */
  const cover = /<meta\s+property="og:image"\s+content="([^"]+)"/i.exec(html);
  if (cover) return cover[1];
  if (rel === 'its.html' || rel.startsWith('media/')) return SITE_URL + '/assets/og-media.png';
  if (/^blog\/topics\//.test(rel)) return SITE_URL + '/assets/og-notes.png';
  return SITE_URL + '/assets/og.png';
}

/* ---------- Безопасность head (F-001) ----------
   На GitHub Pages заголовки ответа не задать, поэтому referrer и CSP идут meta-тегами.
   CSP считается на каждую страницу: sha256 всех исполняемых инлайн-скриптов и
   inline-обработчиков событий (у них 'unsafe-hashes'). Блок всегда стоит сразу после
   <meta charset>, до скриптов и стилей — иначе CSP не распространяется на них. */
const crypto = require('node:crypto');
const sha256 = (code) => "'sha256-" + crypto.createHash('sha256').update(code, 'utf8').digest('base64') + "'";

function cspFor(html) {
  const scripts = [];
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = scriptRe.exec(html))) {
    const attrs = m[1] || '';
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = ((attrs.match(/\btype\s*=\s*"([^"]*)"/i) || [])[1] || '').trim().toLowerCase();
    if (type && type !== 'text/javascript' && type !== 'application/javascript' && type !== 'module') continue;
    if (!m[2].trim()) continue;
    scripts.push(sha256(m[2]));
  }
  const handlers = [];
  const markup = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
  const handlerRe = /\son[a-z]+\s*=\s*"([^"]*)"/gi;
  while ((m = handlerRe.exec(markup))) {
    if (m[1].trim()) handlers.push(sha256(m[1]));
  }
  const uniq = (arr) => [...new Set(arr)];
  const scriptSrc = ["'self'", ...uniq(scripts), ...(handlers.length ? ["'unsafe-hashes'", ...uniq(handlers)] : [])].join(' ');
  return [
    "default-src 'self'",
    'script-src ' + scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://itsliventsev.github.io",
    "font-src 'self'",
    "connect-src 'self' https://api.github.com https://github.com https://raw.githubusercontent.com",
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}

const SECURITY_LINE = /[ \t]*<meta name="referrer" content="strict-origin-when-cross-origin">\r?\n?[ \t]*<meta http-equiv="Content-Security-Policy" content="[^"]*">\r?\n?/g;
function stripSecurity(html) {
  return html.replace(SECURITY_LINE, '');
}
function injectSecurity(html) {
  const csp = cspFor(html);
  const block = '<meta name="referrer" content="strict-origin-when-cross-origin">\n' +
    '<meta http-equiv="Content-Security-Policy" content="' + csp + '">';
  const anchor = /<meta\s+charset="[^"]+"\s*>/i;
  if (anchor.test(html)) return html.replace(anchor, (tag) => tag + '\n' + block);
  if (html.includes('</head>')) return html.replace('</head>', block + '\n</head>');
  return html;
}

function buildBlock(rel, info, html = '') {
  const url = abs(rel);
  const img = ogImage(rel, html);
  const lines = [BLOCK_START];
  lines.push(`<link rel="canonical" href="${url}">`);
  lines.push('<link rel="icon" type="image/png" sizes="192x192" href="' + SITE_URL + '/assets/icon-192.png">');
  lines.push('<link rel="apple-touch-icon" href="' + SITE_URL + '/assets/apple-touch-icon.png">');
  lines.push('<link rel="manifest" href="' + SITE_URL + '/site.webmanifest">');

  // Open Graph
  lines.push(`<meta property="og:type" content="${info.type}">`);
  lines.push('<meta property="og:site_name" content="itsliventsev">');
  lines.push('<meta property="og:locale" content="ru_RU">');
  lines.push(`<meta property="og:title" content="${esc(info.title)}">`);
  lines.push(`<meta property="og:description" content="${esc(info.description)}">`);
  lines.push(`<meta property="og:url" content="${url}">`);
  lines.push(`<meta property="og:image" content="${img}">`);
  lines.push('<meta property="og:image:type" content="image/png">');
  lines.push('<meta property="og:image:width" content="1200">');
  lines.push('<meta property="og:image:height" content="630">');
  if (info.type === 'article' && info.date) lines.push(`<meta property="article:published_time" content="${info.date}">`);
  info.tags.forEach((t) => lines.push(`<meta property="article:tag" content="${esc(t)}">`));

  // Twitter
  lines.push('<meta name="twitter:card" content="summary_large_image">');
  lines.push(`<meta name="twitter:title" content="${esc(info.title)}">`);
  lines.push(`<meta name="twitter:description" content="${esc(info.description)}">`);
  lines.push(`<meta name="twitter:image" content="${img}">`);

  lines.push(jsonLd(rel, info, html));
  lines.push(BLOCK_END);
  return lines.join('\n  ');
}

function stripAutoAndSocial(html) {
  // Удаляем предыдущий авто-блок
  const reBlock = new RegExp('[ \\t]*' + BLOCK_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
    '[\\s\\S]*?' + BLOCK_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\n?', 'g');
  let out = html.replace(reBlock, '');
  // Удаляем ручные OG/Twitter meta — они полностью пересобираются в блоке
  out = out.replace(/[ \t]*<meta\s+(?:property|name)="(?:og|twitter):[^"]*"[^>]*>\n?/g, '');
  // Старый canonical (если появится при ручной правке)
  out = out.replace(/[ \t]*<link\s+rel="canonical"[^>]*>\n?/g, '');
  return out;
}

const pages = walk('.').map((p) => p.replace(/^\.\//, '').replace(/\\/g, '/'));
const sitemapEntries = [];

for (const rel of pages) {
  let html = read(rel);
  if (isYandexVerification(rel)) {
    /* Убираем ранее вставленный авто-блок, чтобы файл остался чистым токеном. */
    const clean = stripAutoAndSocial(html);
    if (clean !== html) write(rel, clean);
    continue;
  }
  if (NOINDEX.has(rel) || isNoindex(html)) {
    /* Служебные и noindex-страницы не получают SEO-блок, но referrer и CSP им нужны. */
    const secured = injectSecurity(stripSecurity(html));
    if (secured !== html) write(rel, secured);
    continue;
  }

  const info = pageInfo(rel, html);
  if (!info.description) {
    console.warn('! без description:', rel);
  }
  html = stripAutoAndSocial(html);
  html = stripSecurity(html);
  const block = buildBlock(rel, info, html);
  if (!html.includes('</head>')) throw new Error('нет </head>: ' + rel);
  html = html.replace('</head>', '  ' + block + '\n</head>');
  html = injectSecurity(html);
  write(rel, html);

  // Данные для sitemap: приоритет по типу страницы
  const priority = rel === 'index.html' ? '1.0'
    : !rel.includes('/') ? '0.8'
    : '0.7';
  const changefreq = !rel.includes('/') ? 'weekly' : 'yearly';
  if (!isMediaSection(rel)) sitemapEntries.push({ rel, url: abs(rel), date: info.date, priority, changefreq });
}

/* ---------- sitemap.xml ---------- */
/* lastmod не выводится: реальных дат изменения контента в репозитории нет,
   а подставлять дату сборки или 2024-01-01 всем URL недостоверно (аудит F-010).
   Когда появятся даты по разделам — вернуть построчно, только для страниц с датой. */
const sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapEntries
    .sort((a, b) => (a.rel === 'index.html' ? -1 : b.rel === 'index.html' ? 1 : a.rel.localeCompare(b.rel)))
    .map((e) => {
      return [
        '  <url>',
        `    <loc>${esc(e.url)}</loc>`,
        `    <changefreq>${e.changefreq}</changefreq>`,
        `    <priority>${e.priority}</priority>`,
        '  </url>',
      ].join('\n');
    }),
  '</urlset>', ''].join('\n');
write('sitemap.xml', sitemap);

/* ---------- feed.xml (RSS 2.0) ---------- */
function rfc822(d) {
  const raw = String(d || '');
  /* Служебные страницы (graph, topics) живут в манифесте без даты: пустая
     строка давала в RSS «undefined, NaN undefined NaN». Для них дата не
     печатается вовсе — элемент pubDate опускается. */
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(raw)) return '';
  const dt = new Date(raw.length === 4 ? raw + '-01-01T00:00:00Z' : raw + 'T12:00:00Z');
  if (Number.isNaN(dt.getTime())) return '';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[dt.getUTCDay()]}, ${String(dt.getUTCDate()).padStart(2, '0')} ${months[dt.getUTCMonth()]} ${dt.getUTCFullYear()} 12:00:00 GMT`;
}
const feedItems = [];
for (const idx of ['blog/posts.json', 'articles/posts.json']) {
  const fp = path.join(ROOT, idx);
  if (!fs.existsSync(fp)) continue;
  const dir = idx.split('/')[0];
  for (const p of JSON.parse(readRepo(idx))) {
    if (p.status === 'draft') continue;
    /* <category> — это рубрика заметки или тип статьи, а не имя папки:
       читатель ленты фильтрует по смыслу. Для заметок рубрика лежит в
       assets/data/knowledge/registry.json рядом с метаданными. */
    feedItems.push({
      title: p.title, desc: p.excerpt || '', date: String(p.date),
      url: SITE_URL + '/' + dir + '/' + p.file, dir,
      category: (p.tags && p.tags[0]) || (dir === 'media' ? 'медиа' : (dir === 'blog' ? 'заметки' : 'статьи')),
      categories: Array.isArray(p.tags) ? p.tags : [],
    });
  }
}
feedItems.sort((a, b) => b.date.localeCompare(a.date));
const rss = ['<?xml version="1.0" encoding="UTF-8"?>',
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
  '  <channel>',
  '    <title>itsliventsev — заметки и статьи</title>',
  `    <link>${SITE_URL}/</link>`,
  '    <description>Личные заметки и статьи об обучении, практике преподавания и методических подходах.</description>',
  '    <language>ru-RU</language>',
  `    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>`,
  ...feedItems.map((i) => [
    '    <item>',
    `      <title>${esc(i.title)}</title>`,
    `      <link>${esc(i.url)}</link>`,
    `      <guid isPermaLink="true">${esc(i.url)}</guid>`,
    ...(rfc822(i.date) ? [`      <pubDate>${rfc822(i.date)}</pubDate>`] : []),
    ...i.categories.map((tag) => `      <category>${esc(tag)}</category>`),
    `      <description>${esc(i.desc)}</description>`,
    '    </item>',
  ].join('\n')),
  '  </channel>',
  '</rss>', ''].join('\n');
write('feed.xml', rss);

if (CHECK) {
  const stale = pending.filter(([file, body]) => {
    const full = path.join(ROOT, file);
    return !fs.existsSync(full) || readRepo(file) !== body;
  }).map(([file]) => file);
  if (stale.length) {
    console.error('build-seo --check: отстали от контента (' + stale.length + '): ' + stale.slice(0, 10).join(', '));
    console.error('Запустите: node scripts/build-all.js');
    process.exit(1);
  }
  console.log('SEO --check: ' + (pending.length - 2) + ' страниц + sitemap.xml и feed.xml совпадают с контентом');
}

if (!CHECK) {
  console.log(`SEO: обработано страниц ${sitemapEntries.length}, sitemap.xml и feed.xml обновлены (${SITE_URL})`);
}
