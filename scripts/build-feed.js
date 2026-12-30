#!/usr/bin/env node
/* ==========================================================================
   Генератор «Ленты» и её страниц: node scripts/build-feed.js [--check]

   Что пишется:
     feed.html                 первая страница ленты (12 записей)
     feed/page/<n>.html        следующие страницы ленты
     feed/tag/<slug>.html      страницы свободных тегов
     feed/year/<yyyy>.html     годовой архив
     feed/<id>.html            отдельные страницы длинных записей
     feed.xml                  единый RSS (собирает build-seo.js из lib/feed-data)

   Источники: assets/data/feed.json (ручные записи с рубриками, тегами,
   черновиками/отложенной публикацией и обложками) + отфильтрованные значимые
   обновления сайта из assets/data/activity.json.
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { stamp } = require('./lib/asset-version');
const shell = require('./lib/shell-hn');
const { patchHeader, patchFooter } = require('./lib/brand-menu');
const { loadFeed, FEED_FILTERS, PAGE_SIZE } = require('./lib/feed-data');

const ROOT = process.cwd();
const CHECK = process.argv.includes('--check');

const esc = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const attr = esc;

function head({ title, description, robots }) {
  return `<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var s=localStorage.getItem("itsliventsev-theme"),t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");var m=document.querySelector("meta[name=theme-color]");if(m)m.setAttribute("content","#000000");}}catch(e){}})();</script>
<title>${esc(title)}</title>
<meta name="description" content="${attr(description)}">${robots ? `\n<meta name="robots" content="${attr(robots)}">` : ''}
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

function pageId(rel) {
  return rel.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\//g, '-');
}
function finalisePage(rel, html) {
  let out = html.replace(/<body\b([^>]*)>/i, (match, attrs) => {
    const clean = attrs.replace(/\sdata-section="[^"]*"/g, '').replace(/\sdata-page-id="[^"]*"/g, '');
    return `<body${clean} data-section="feed" data-page-id="${pageId(rel)}">`;
  });
  out = patchHeader(patchFooter(out));
  /* Вкладки Библиотеки добавляет build-library-tabs после генератора; вставляем
     ту же разметку здесь, чтобы build-feed --check сравнивал финальные страницы. */
  const tabCurrent = rel === 'feed.html' ? 'page' : 'true';
  const tabs = `<nav class="lib-tabs" aria-label="Библиотека">
      <a href="/articles.html">Материалы</a>
      <a href="/archive.html">Архив</a>
      <a href="/feed.html" aria-current="${tabCurrent}">Лента</a>
    </nav>`;
  if (out.includes('<main id="content">')) out = out.replace('<main id="content">', `<main id="content">\n    ${tabs}`);
  return stamp(out);
}
function pageShell({ rel, title, description, main, active, includeFeedScript = false, robots = '' }) {
  const scripts = [
    '<script src="/assets/home-v19.js" defer></script>',
    includeFeedScript ? '<script src="/assets/feed-page.js" defer></script>' : '',
    '<script src="/assets/sw-register.js" defer></script>',
    '<script src="/assets/global-search.js" defer></script>'
  ].filter(Boolean).join('\n');
  const html = `<!DOCTYPE html>
<html lang="ru">
${head({ title, description, robots })}
<body class="hn fd-page">
<a class="hn-skip" href="#content">перейти к содержанию</a>
${shell.headerHtml(active)}
${main}
${shell.footerHtml()}
${scripts}
</body>
</html>
`;
  return finalisePage(rel, html);
}

function blockHtml(block) {
  if (block.kind === 'h2') return `<h2 class="fd-entry-h2">${esc(block.text)}</h2>`;
  if (block.kind === 'quote') return `<blockquote class="fd-entry-quote"><p>${esc(block.text)}</p></blockquote>`;
  return `<p>${esc(block.text)}</p>`;
}

function linkFor(entry) {
  if (entry.pageUrl) {
    return `<a class="fd-card-link" href="${attr(entry.pageUrl)}">Читать <span class="fd-sr">«${esc(entry.title)}»</span><span aria-hidden="true"> →</span></a>`;
  }
  if (entry.url) {
    if (entry.external) {
      return `<a class="fd-card-link" href="${attr(entry.url)}" target="_blank" rel="noopener">${esc(entry.cta || 'Открыть')} <span aria-hidden="true">↗</span><span class="fd-sr"> (откроется в новой вкладке)</span></a>`;
    }
    const cta = entry.cta || (entry.type === 'article' || entry.type === 'note' ? 'Читать' : 'Подробнее');
    return `<a class="fd-card-link" href="${attr(entry.url)}">${esc(cta)} <span class="fd-sr">«${esc(entry.title)}»</span><span aria-hidden="true"> →</span></a>`;
  }
  return '';
}

function tagsLinks(entry, tagMap) {
  return entry.tags.map((tag) => {
    const info = tagMap.get(tag);
    return info
      ? `<a class="fd-tag-link" href="${attr(info.href)}">#${esc(tag)}</a>`
      : `<span class="fd-tag-link">#${esc(tag)}</span>`;
  }).join(' ');
}

function cardHtml(entry, tagMap) {
  const readBits = [entry.authorShort, entry.readtime].filter(Boolean).join(' · ');
  const readHtml = readBits ? `<span class="fd-card-read">${esc(readBits)}</span>` : '';
  const details = (!entry.long && !entry.url && entry.body.length)
    ? `<details class="fd-details"><summary class="fd-details-toggle">Читать полностью</summary><div class="fd-body-text">${entry.body.map(blockHtml).join('')}</div></details>`
    : '';
  const tagsHtml = tagsLinks(entry, tagMap);
  const cta = linkFor(entry);
  return `        <li class="fd-item" id="${attr(entry.id)}" data-feed-item data-feed-rubric="${attr(entry.rubric)}" data-feed-tags="${attr(entry.tags.join('|'))}">
          <article class="card fd-card">
            <span class="fd-cover fd-cover--${attr(entry.cover)}" aria-hidden="true"><span class="fd-cover-mark">${esc(entry.coverMark)}</span></span>
            <div class="fd-card-main">
              <div class="fd-card-head">
                <span class="fd-type fd-type--${attr(entry.rubric)}">${esc(entry.label)}</span>
                <a class="fd-date" href="/feed/year/${attr(entry.date.year)}.html"><time datetime="${attr(entry.date.iso)}">${esc(entry.date.display)}</time></a>
              </div>
              <h3 class="fd-card-title">${esc(entry.title)}</h3>
              <p class="fd-card-text">${esc(entry.excerpt)}</p>
              ${details}
              <div class="fd-card-foot">
                <span class="fd-card-tags">${tagsHtml}</span>
                ${readHtml}
                ${cta}
              </div>
            </div>
          </article>
        </li>`;
}

function feedListHtml(entries, tagMap) {
  if (!entries.length) return '';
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
  return groups.map((group) => `      <section class="fd-month" data-feed-month>
        <div class="fd-month-head">
          <h2 class="fd-month-title">${esc(group.label)}</h2>
          <span class="fd-month-count" data-feed-month-count>${group.items.length}</span>
        </div>
        <ol class="fd-list">
${group.items.map((entry) => cardHtml(entry, tagMap)).join('\n')}
        </ol>
      </section>`).join('\n');
}

function pagerHtml(page, totalPages) {
  if (totalPages <= 1) return '';
  const href = (n) => (n === 1 ? '/feed.html' : `/feed/page/${n}.html`);
  const nums = Array.from({ length: totalPages }, (_, i) => i + 1).map((n) =>
    n === page
      ? `<span class="fd-pager-num" aria-current="page">${n}</span>`
      : `<a class="fd-pager-num" href="${href(n)}">${n}</a>`
  ).join('');
  const prev = page > 1 ? `<a class="fd-pager-link" href="${href(page - 1)}">← Назад</a>` : '<span class="fd-pager-link fd-pager-link--off" aria-hidden="true">← Назад</span>';
  const next = page < totalPages ? `<a class="fd-pager-link" href="${href(page + 1)}">Вперёд →</a>` : '<span class="fd-pager-link fd-pager-link--off" aria-hidden="true">Вперёд →</span>';
  return `          <nav class="fd-pager" data-feed-pager aria-label="Страницы ленты">
            ${prev}
            <span class="fd-pager-list">${nums}</span>
            ${next}
          </nav>`;
}

function yearsNav(feed, currentYear = '') {
  const links = feed.years.map((y) =>
    y === currentYear
      ? `<span class="fd-year-link" aria-current="page">${esc(y)}</span>`
      : `<a class="fd-year-link" href="/feed/year/${attr(y)}.html">${esc(y)}</a>`
  ).join(' ');
  return `<nav class="fd-years" aria-label="Архив по годам"><span class="fd-years-label">Годы:</span>${links}</nav>`;
}

function rubricCounts(feed) {
  const counts = {};
  for (const [value] of FEED_FILTERS) if (value !== 'all') counts[value] = 0;
  for (const entry of feed.entries) counts[entry.rubric] = (counts[entry.rubric] || 0) + 1;
  return counts;
}

function chipsHtml(activeRubric, counts, isRubricPage = false) {
  return FEED_FILTERS.map(([value, label]) => {
    if (value === 'all') {
      if (!isRubricPage) {
        return `            <button class="fd-chip" type="button" data-feed-filter="all" aria-pressed="${activeRubric === 'all' ? 'true' : 'false'}">${esc(label)}</button>`;
      }
      return `            <a class="fd-chip" href="/feed.html">${esc(label)}</a>`;
    }
    const active = activeRubric === value;
    if (!counts[value]) {
      return `            <span class="fd-chip fd-chip--off" aria-disabled="true" title="В рубрике пока нет записей">${esc(label)}</span>`;
    }
    return `            <a class="fd-chip${active ? ' fd-chip--active' : ''}" href="/feed/rubric/${attr(value)}.html"${active ? ' aria-current="page"' : ''}>${esc(label)}</a>`;
  }).join('\n');
}

function feedPage(feed, page, tagMap) {
  const rel = page === 1 ? 'feed.html' : `feed/page/${page}.html`;
  const slice = feed.entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const filtersHtml = chipsHtml('all', rubricCounts(feed));
  const tagsHtml = feed.tags.map((t) =>
    `            <button class="fd-tag" type="button" data-feed-tag="${attr(t.tag)}" aria-pressed="false">#${esc(t.tag)}</button>`
  ).join('\n');
  const latest = feed.entries.length ? feed.entries[0].date.display : '—';
  const pageChip = page > 1 ? `<span class="hn-chip">страница ${page} из ${feed.totalPages}</span>` : '';
  const title = page === 1 ? 'Лента — обновления, заметки и статьи · itsliventsev' : `Лента — страница ${page} · itsliventsev`;
  const description = page === 1
    ? 'Лента сайта: обновления курсов и стендов, новые заметки, статьи и проекты. Хронология, поиск по записям, теги и RSS.'
    : `Страница ${page} ленты itsliventsev: обновления курсов, заметки о практике, разборы и проекты. Архив записей по месяцам.`;
  const crumbs = page > 1
    ? `<a href="/">Главная</a><span aria-hidden="true">/</span><a href="/feed.html">Лента</a><span aria-hidden="true">/</span><span aria-current="page">Страница ${page}</span>`
    : '<span aria-current="page">Лента</span>';
  const main = `    <main id="content">
      <section class="hn-section hn-band--surface hn-tone--steel fd-hero" id="top" aria-labelledby="fd-title">
        <div class="hn-wrap">
          <nav class="hn-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span>${page > 1 ? crumbs.replace('<a href="/">Главная</a><span aria-hidden="true">/</span>', '') : crumbs}</nav>
<p class="hn-eyebrow">лента · обновления и заметки</p>
<h1 class="hn-h2 fd-title" id="fd-title">${page > 1 ? `Лента — страница ${page}` : 'Лента'}</h1>
          <p class="hn-lede fd-lede">Хронология изменений: обновления курсов и сайта, новые заметки, статьи и проекты. Учебные PDF-инструкции собраны в каталоге <a class="fd-link" href="/articles.html">«Материалы»</a>.</p>
          <div class="fd-meta">
            <span class="hn-chip">записей: ${feed.entries.length}</span>
            <span class="hn-chip">обновлено: ${esc(latest)}</span>
            ${pageChip}
            <a class="fd-rss" href="/feed.xml">RSS <span aria-hidden="true">↗</span><span class="fd-sr"> (откроется в новой вкладке)</span></a>
          </div>
          ${yearsNav(feed)}
        </div>
      </section>
      <section class="hn-section fd-body" aria-labelledby="fd-feed-title">
        <div class="hn-wrap fd-layout">
          <h2 class="fd-sr" id="fd-feed-title">Записи ленты</h2>
          <div class="fd-controls">
            <div class="fd-search-row">
              <label class="fd-search">
                <svg class="hn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#search"></use></svg>
                <input id="fd-query" type="search" data-feed-query placeholder="Найти запись: сети, лента, разбор…" autocomplete="off" spellcheck="false" aria-label="Поиск по ленте">
              </label>
              <button class="fd-clear" type="button" data-feed-clear hidden>Очистить</button>
            </div>
            <div class="fd-chips" role="group" aria-label="Рубрики">
${filtersHtml}
            </div>
            <div class="fd-tags" role="group" aria-label="Теги записей">
              <span class="fd-tags-label">Теги:</span>
${tagsHtml}
            </div>
            <p class="fd-status" data-feed-status role="status" aria-live="polite">Показано: ${slice.length} из ${feed.entries.length}</p>
          </div>
          <div class="fd-feed" data-feed-list data-feed-total="${feed.entries.length}">
${feedListHtml(slice, tagMap)}
          </div>
          <p class="lib-empty fd-empty" data-feed-empty hidden>Ничего не найдено. Измените запрос или сбросьте фильтры.</p>
${pagerHtml(page, feed.totalPages)}
        </div>
      </section>
    </main>`;
  return pageShell({
    rel,
    title,
    description,
    main,
    active: page === 1 ? { href: '/feed.html', value: 'page' } : { href: '/feed.html', value: 'true' },
    includeFeedScript: true
  });
}

function rubricPage(value, label, feed, tagMap) {
  const rel = `feed/rubric/${value}.html`;
  const entries = feed.entries.filter((entry) => entry.rubric === value);
  const counts = rubricCounts(feed);
  const title = `${label} — Лента · itsliventsev`;
  const description = `Лента itsliventsev, рубрика «${label}»: ${entries.length === 1 ? 'запись' : 'записи'} в хронологическом порядке — обновления курсов, заметки о практике, разборы и проекты.`;
  const main = `    <main id="content">
      <section class="hn-section hn-band--surface hn-tone--steel fd-hero" id="top" aria-labelledby="fd-title">
        <div class="hn-wrap">
          <nav class="hn-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span><a href="/feed.html">Лента</a><span aria-hidden="true">/</span><span aria-current="page">${esc(label)}</span></nav>
          <p class="hn-eyebrow">лента · рубрика</p>
          <h1 class="hn-h2 fd-title" id="fd-title">${esc(label)}</h1>
          <p class="hn-lede fd-lede">Записи рубрики «${esc(label)}»: ${entries.length} ${entries.length === 1 ? 'запись' : (entries.length < 5 ? 'записи' : 'записей')} в хронологическом порядке.</p>
          <div class="fd-meta"><a class="fd-link" href="/feed.html">← Вся лента</a></div>
        </div>
      </section>
      <section class="hn-section fd-body" aria-labelledby="fd-list-title">
        <div class="hn-wrap fd-layout">
          <h2 class="fd-sr" id="fd-list-title">Записи рубрики «${esc(label)}»</h2>
          <div class="fd-controls">
            <div class="fd-chips" role="group" aria-label="Рубрики">
${chipsHtml(value, counts, true)}
            </div>
          </div>
          <div class="fd-feed">
${feedListHtml(entries, tagMap)}
          </div>
          <div class="fd-meta"><a class="fd-link" href="/feed.html">← Вся лента</a></div>
        </div>
      </section>
    </main>`;
  return pageShell({ rel, title, description, main, active: { href: '/feed.html', value: 'true' }, robots: 'noindex, follow' });
}

function tagPage(tagInfo, feed, tagMap) {
  const rel = `feed/tag/${tagInfo.slug}.html`;
  const entries = feed.entries.filter((entry) => entry.tags.includes(tagInfo.tag));
  const title = `#${tagInfo.tag} — Лента · itsliventsev`;
  const description = `Записи ленты с тегом «${tagInfo.tag}»: обновления курсов, заметки о практике, разборы и проекты сайта.`;
  const main = `    <main id="content">
      <section class="hn-section hn-band--surface hn-tone--steel fd-hero" id="top" aria-labelledby="fd-title">
        <div class="hn-wrap">
          <nav class="hn-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span><a href="/feed.html">Лента</a><span aria-hidden="true">/</span><span aria-current="page">Тег</span></nav>
          <p class="hn-eyebrow">лента · тег</p>
          <h1 class="hn-h2 fd-title" id="fd-title">#${esc(tagInfo.tag)}</h1>
          <p class="hn-lede fd-lede">Записи с тегом «${esc(tagInfo.tag)}»: ${entries.length} ${entries.length === 1 ? 'запись' : (entries.length < 5 ? 'записи' : 'записей')} в хронологическом порядке.</p>
          <div class="fd-meta"><a class="fd-link" href="/feed.html">← Вся лента</a></div>
        </div>
      </section>
      <section class="hn-section fd-body" aria-labelledby="fd-list-title">
        <div class="hn-wrap fd-layout">
          <h2 class="fd-sr" id="fd-list-title">Записи с тегом «${esc(tagInfo.tag)}»</h2>
          <div class="fd-feed">
${feedListHtml(entries, tagMap)}
          </div>
          <div class="fd-meta"><a class="fd-link" href="/feed.html">← Вся лента</a></div>
        </div>
      </section>
    </main>`;
  return pageShell({ rel, title, description, main, active: { href: '/feed.html', value: 'true' }, robots: 'noindex, follow' });
}

function yearPage(year, feed, tagMap) {
  const rel = `feed/year/${year}.html`;
  const entries = feed.entries.filter((entry) => entry.date.year === year);
  const title = `Лента за ${year} год · itsliventsev`;
  const description = `Архив ленты за ${year} год: обновления курсов, заметки о практике, разборы и проекты учебной платформы.`;
  const main = `    <main id="content">
      <section class="hn-section hn-band--surface hn-tone--steel fd-hero" id="top" aria-labelledby="fd-title">
        <div class="hn-wrap">
          <nav class="hn-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span><a href="/feed.html">Лента</a><span aria-hidden="true">/</span><span aria-current="page">${esc(year)}</span></nav>
          <p class="hn-eyebrow">лента · архив по годам</p>
          <h1 class="hn-h2 fd-title" id="fd-title">Лента за ${esc(year)} год</h1>
          <p class="hn-lede fd-lede">Все записи ${esc(year)} года: обновления курсов и сайта, заметки о практике, разборы и проекты.</p>
          <div class="fd-meta"><a class="fd-link" href="/feed.html">← Вся лента</a></div>
          ${yearsNav(feed, year)}
        </div>
      </section>
      <section class="hn-section fd-body" aria-labelledby="fd-list-title">
        <div class="hn-wrap fd-layout">
          <h2 class="fd-sr" id="fd-list-title">Записи за ${esc(year)} год</h2>
          <div class="fd-feed">
${feedListHtml(entries, tagMap)}
          </div>
          <div class="fd-meta"><a class="fd-link" href="/feed.html">← Вся лента</a></div>
        </div>
      </section>
    </main>`;
  return pageShell({ rel, title, description, main, active: { href: '/feed.html', value: 'true' }, robots: 'noindex, follow' });
}

function entryHref(entry, feed) {
  if (entry.pageUrl) return entry.pageUrl;
  const index = feed.entries.findIndex((item) => item.id === entry.id);
  const page = index >= 0 ? Math.floor(index / PAGE_SIZE) + 1 : 1;
  return (page > 1 ? `/feed/page/${page}.html` : '/feed.html') + '#' + entry.id;
}

function prevNextHtml(entry, feed) {
  const index = feed.entries.findIndex((item) => item.id === entry.id);
  if (index < 0) return '';
  const older = feed.entries[index + 1] || null;
  const newer = feed.entries[index - 1] || null;
  if (!older && !newer) return '';
  const item = (target, dir, rel, label) => `<a class="fd-prevnext-link fd-prevnext-link--${dir}" href="${attr(entryHref(target, feed))}" rel="${rel}"><span class="fd-prevnext-label">${label}</span><span class="fd-prevnext-title">${esc(target.title)}</span></a>`;
  return `<nav class="fd-prevnext" aria-label="Соседние записи">${older ? item(older, 'prev', 'prev', '← Предыдущая запись') : '<span></span>'}${newer ? item(newer, 'next', 'next', 'Следующая запись →') : ''}</nav>`;
}

function entryPage(entry, feed, tagMap) {
  const rel = entry.pageUrl.slice(1);
  const title = `${entry.title} · itsliventsev`;
  const description = entry.excerpt;
  const metaBits = [
    `<span>${esc(entry.author)}</span>`,
    `<a class="fd-link" href="/feed/year/${attr(entry.date.year)}.html"><time datetime="${attr(entry.date.iso)}">${esc(entry.date.display)}</time></a>`,
    entry.readtime ? `<span>${esc(entry.readtime)}</span>` : ''
  ].filter(Boolean).join(' · ');
  const tagsHtml = tagsLinks(entry, tagMap);
  const related = entry.related.length
    ? `<section class="fd-entry-related" aria-labelledby="fd-related-title"><h2 class="fd-entry-related-title" id="fd-related-title">Связанные разделы</h2><ul class="fd-related-list">${entry.related.map((item) => `<li><a class="fd-link" href="${attr(item.href)}">${esc(item.title)} <span aria-hidden="true">→</span></a></li>`).join('')}</ul></section>`
    : '';
  const main = `    <main id="content">
      <article class="fd-entry">
        <header class="hn-section hn-band--surface hn-tone--steel fd-entry-hero">
          <div class="hn-wrap">
            <nav class="hn-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span><a href="/feed.html">Лента</a><span aria-hidden="true">/</span><span aria-current="page">${esc(entry.title)}</span></nav>
            <p class="hn-eyebrow">${esc(entry.label)}</p>
            <h1 class="hn-h2 fd-entry-title">${esc(entry.title)}</h1>
            <p class="hn-lede fd-lede">${esc(entry.excerpt)}</p>
            <p class="fd-entry-meta">${metaBits}</p>
            <div class="fd-entry-tags">${tagsHtml}</div>
          </div>
        </header>
        <div class="hn-section fd-body">
          <div class="hn-wrap fd-entry-layout">
            <div class="fd-entry-cover fd-cover--${attr(entry.cover)}" aria-hidden="true"><span class="fd-entry-cover-mark">${esc(entry.coverMark)}</span></div>
            <div class="fd-entry-body">
${entry.body.map(blockHtml).join('\n')}
            </div>
            ${related}
            ${prevNextHtml(entry, feed)}
            <p class="fd-entry-back"><a class="fd-link" href="/feed.html">← Вся лента</a></p>
          </div>
        </div>
      </article>
    </main>`;
  return pageShell({ rel, title, description, main, active: { href: '/feed.html', value: 'true' } });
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

function walkFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.relative(ROOT, path.join(dir, item.name)).replace(/\\/g, '/');
    if (item.isDirectory()) walkFiles(path.join(dir, item.name), acc);
    else acc.push(rel);
  }
  return acc;
}

const feed = loadFeed();
const tagMap = new Map(feed.tags.map((tag) => [tag.tag, tag]));
const files = new Map();
for (let page = 1; page <= feed.totalPages; page += 1) {
  files.set(page === 1 ? 'feed.html' : `feed/page/${page}.html`, feedPage(feed, page, tagMap));
}
const counts = rubricCounts(feed);
let rubricPages = 0;
for (const [value, label] of FEED_FILTERS) {
  if (value === 'all' || !counts[value]) continue;
  files.set(`feed/rubric/${value}.html`, rubricPage(value, label, feed, tagMap));
  rubricPages += 1;
}
for (const tagInfo of feed.tags) {
  files.set(`feed/tag/${tagInfo.slug}.html`, tagPage(tagInfo, feed, tagMap));
}
for (const year of feed.years) {
  files.set(`feed/year/${year}.html`, yearPage(year, feed, tagMap));
}
for (const entry of feed.entries) {
  if (entry.pageUrl) files.set(entry.pageUrl.slice(1), entryPage(entry, feed, tagMap));
}

const expectedFeedFiles = new Set(Array.from(files.keys()).filter((rel) => rel.startsWith('feed/')));
const existingFeedFiles = new Set(walkFiles(path.join(ROOT, 'feed')));

if (CHECK) {
  const problems = [];
  for (const [rel, html] of files) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) { problems.push(rel + ': файла нет'); continue; }
    const onDisk = fs.readFileSync(abs, 'utf8');
    if (stripSeo(onDisk) !== stripSeo(html)) problems.push(rel + ': страница разошлась с feed.json/activity.json');
  }
  for (const rel of existingFeedFiles) {
    if (!expectedFeedFiles.has(rel)) problems.push(rel + ': лишний файл в feed/');
  }
  if (problems.length) {
    console.error('build-feed --check: ' + problems.length + ' проблем:\n  ' + problems.slice(0, 12).join('\n  '));
    process.exit(1);
  }
  console.log('Feed: ' + files.size + ' страниц ленты совпадают с feed.json и историей сайта');
} else {
  for (const [rel, html] of files) {
    const abs = path.join(ROOT, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, html, 'utf8');
  }
  for (const rel of existingFeedFiles) {
    if (!expectedFeedFiles.has(rel)) fs.rmSync(path.join(ROOT, rel), { force: true });
  }
  console.log('Feed: записано страниц — ' + files.size + ' (записей: ' + feed.entries.length + ', страниц ленты: ' + feed.totalPages + ', рубрик: ' + rubricPages + ', тегов: ' + feed.tags.length + ', лет: ' + feed.years.length + ')');
}
