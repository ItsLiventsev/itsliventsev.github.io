#!/usr/bin/env node
/* ==========================================================================
   Генератор страницы «Лента»: node scripts/build-feed.js [--check]

   Источник данных:
     assets/data/feed.json       ручные записи (заметки, статьи, обновления, проекты)
     assets/data/activity.json   снимок истории сайта — только значимые обновления

   Страница статична: без JS видны все записи, группы по месяцам и ссылки.
   assets/feed-page.js добавляет поиск, фильтры по типу и тегам и порции по 12 записей.
   RSS для всей ленты собирает scripts/build-seo.js из того же lib/feed-data.
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { stamp } = require('./lib/asset-version');
const shell = require('./lib/shell-hn');
const { loadFeed, FEED_FILTERS } = require('./lib/feed-data');

const ROOT = process.cwd();
const CHECK = process.argv.includes('--check');
const SITE = 'https://itsliventsev.github.io';
const FILE = 'feed.html';

const esc = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const attr = esc;

function head() {
  return `<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var s=localStorage.getItem("itsliventsev-theme"),t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");var m=document.querySelector("meta[name=theme-color]");if(m)m.setAttribute("content","#000000");}}catch(e){}})();</script>
<title>Лента — обновления, заметки и статьи · itsliventsev</title>
<meta name="description" content="Лента сайта: обновления курсов и стендов, новые заметки, статьи и проекты. Хронология, поиск по записям, теги и RSS.">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="preload" href="/assets/fonts/golos-text-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/unbounded-cyrillic-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/home-v19.css">
<link rel="stylesheet" href="/assets/feed.css">
<link rel="stylesheet" href="/assets/global-search.css">
<link rel="alternate" type="application/rss+xml" title="Лента itsliventsev" href="/feed.xml">
<!-- SEO:AUTO:START --><!-- SEO:AUTO:END -->
</head>`;
}

function shellPage(headHtml, mainHtml) {
  const html = `<!DOCTYPE html>
<html lang="ru">
${headHtml}
<body class="hn fd-page">
<a class="hn-skip" href="#content">перейти к содержанию</a>
${shell.headerHtml({ href: '/feed.html', value: 'page' })}
${mainHtml}
${shell.footerHtml()}
<script src="/assets/home-v19.js" defer></script>
<script src="/assets/feed-page.js" defer></script>
<script src="/assets/sw-register.js" defer></script>
<script src="/assets/global-search.js" defer></script>
</body>
</html>
`;
  return stamp(html);
}

function itemHtml(entry) {
  const tags = entry.tags.map((tag) => '#' + tag).join(' ');
  const readBits = [entry.origin, entry.readtime].filter(Boolean);
  const readHtml = readBits.length ? `<span class="fd-card-read">${esc(readBits.join(' · '))}</span>` : '';
  let linkHtml = '';
  if (entry.url) {
    if (entry.external) {
      linkHtml = `<a class="fd-card-link" href="${attr(entry.url)}" target="_blank" rel="noopener">${esc(entry.cta || 'Открыть')} <span aria-hidden="true">↗</span><span class="fd-sr"> (откроется в новой вкладке)</span></a>`;
    } else {
      const cta = entry.cta || (entry.type === 'article' || entry.type === 'note' ? 'Читать' : 'Подробнее');
      linkHtml = `<a class="fd-card-link" href="${attr(entry.url)}">${esc(cta)} <span class="fd-sr">«${esc(entry.title)}»</span><span aria-hidden="true"> →</span></a>`;
    }
  }
  return `        <li class="fd-item" data-feed-item data-feed-type="${attr(entry.type)}" data-feed-tags="${attr(entry.tags.join('|'))}" data-feed-id="${attr(entry.id)}">
          <article class="fd-card">
            <div class="fd-card-head">
              <span class="fd-type fd-type--${attr(entry.type)}">${esc(entry.label)}</span>
              <time class="fd-date" datetime="${attr(entry.date.iso)}">${esc(entry.date.display)}</time>
            </div>
            <h3 class="fd-card-title">${esc(entry.title)}</h3>
            <p class="fd-card-text">${esc(entry.excerpt)}</p>
            <div class="fd-card-foot">
              <span class="fd-card-tags">${esc(tags)}</span>
              ${readHtml}
              ${linkHtml}
            </div>
          </article>
        </li>`;
}

function buildPage() {
  const { entries, tags } = loadFeed();
  const groups = [];
  const byKey = new Map();
  for (const entry of entries) {
    const key = entry.date.groupKey;
    if (!byKey.has(key)) {
      const group = { key, label: entry.date.groupLabel, items: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    byKey.get(key).items.push(entry);
  }
  const latest = entries.length ? entries[0].date.display : '—';
  const filtersHtml = FEED_FILTERS.map(([value, label]) =>
    `        <button class="fd-chip" type="button" data-feed-filter="${attr(value)}" aria-pressed="${value === 'all' ? 'true' : 'false'}">${esc(label)}</button>`
  ).join('\n');
  const tagsHtml = tags.map((tag) =>
    `        <button class="fd-tag" type="button" data-feed-tag="${attr(tag)}" aria-pressed="false">#${esc(tag)}</button>`
  ).join('\n');
  const monthsHtml = groups.map((group) => `      <section class="fd-month" data-feed-month>
        <div class="fd-month-head">
          <h2 class="fd-month-title">${esc(group.label)}</h2>
          <span class="fd-month-count" data-feed-month-count>${group.items.length}</span>
        </div>
        <ol class="fd-list">
${group.items.map(itemHtml).join('\n')}
        </ol>
      </section>`).join('\n');

  const main = `    <main id="content">
      <section class="hn-section hn-band--surface hn-tone--steel fd-hero" id="top" aria-labelledby="fd-title">
        <div class="hn-wrap">
          <nav class="fd-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span><span aria-current="page">Лента</span></nav>
          <p class="hn-eyebrow">лента · обновления и заметки</p>
          <h1 class="hn-h2 fd-title" id="fd-title">Лента</h1>
          <p class="hn-lede fd-lede">Хронология изменений: обновления курсов и сайта, новые заметки, статьи и проекты. Учебные PDF-инструкции собраны в каталоге <a class="fd-link" href="/articles.html">«Материалы»</a>.</p>
          <div class="fd-meta">
            <span class="hn-chip">записей: ${entries.length}</span>
            <span class="hn-chip">обновлено: ${esc(latest)}</span>
            <a class="fd-rss" href="/feed.xml">RSS <span aria-hidden="true">↗</span><span class="fd-sr"> (откроется в новой вкладке)</span></a>
          </div>
        </div>
      </section>
      <section class="hn-section fd-body" aria-labelledby="fd-feed-title">
        <div class="hn-wrap fd-layout">
          <h2 class="fd-sr" id="fd-feed-title">Записи ленты</h2>
          <div class="fd-controls">
            <div class="fd-search-row">
              <label class="fd-search">
                <svg class="hn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#search"></use></svg>
                <input id="fd-query" type="search" data-feed-query placeholder="Найти запись: сети, обновление, статья…" autocomplete="off" spellcheck="false" aria-label="Поиск по ленте">
              </label>
              <button class="fd-clear" type="button" data-feed-clear hidden>Очистить</button>
            </div>
            <div class="fd-chips" role="group" aria-label="Тип записей">
${filtersHtml}
            </div>
            <div class="fd-tags" role="group" aria-label="Теги записей">
              <span class="fd-tags-label">Теги:</span>
${tagsHtml}
            </div>
            <p class="fd-status" data-feed-status role="status" aria-live="polite">Всего записей: ${entries.length}</p>
          </div>
          <div class="fd-feed" data-feed-list>
${monthsHtml}
          </div>
          <p class="fd-empty" data-feed-empty hidden>Ничего не найдено. Измените запрос или сбросьте фильтры.</p>
          <div class="fd-more-wrap">
            <button class="hn-btn hn-btn--ghost fd-more" type="button" data-feed-more hidden>Показать ещё</button>
          </div>
        </div>
      </section>
    </main>`;

  return shellPage(head(), main);
}

const stripSeo = (html) => {
  let out = html.replace(/[ \t]*<meta name="referrer" content="strict-origin-when-cross-origin">\r?\n?[ \t]*<meta http-equiv="Content-Security-Policy" content="[^"]*">\r?\n?/g, '');
  const start = '<!-- SEO:AUTO:START -->';
  const end = '<!-- SEO:AUTO:END -->';
  const from = out.indexOf(start);
  const to = out.indexOf(end);
  if (from < 0 || to < 0 || to < from) return out;
  let begin = from;
  while (begin > 0 && ' \n\r'.indexOf(out[begin - 1]) >= 0) begin -= 1;
  return out.slice(0, begin) + start + end + out.slice(to + end.length);
};

const html = buildPage();
const abs = path.join(ROOT, FILE);
if (CHECK) {
  const onDisk = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
  if (stripSeo(onDisk) !== stripSeo(html)) {
    console.error('build-feed --check: feed.html разошёлся с feed.json и activity.json');
    process.exit(1);
  }
  console.log('Feed: feed.html совпадает с feed.json и отфильтрованной историей сайта');
} else {
  fs.writeFileSync(abs, html, 'utf8');
  console.log('Feed: записана страница feed.html');
}
