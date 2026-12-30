#!/usr/bin/env node
/* ==========================================================================
   Генератор каталога «Материалы» (articles.html): node scripts/build-materials-hub.js [--check]

   Источник правды: assets/data/materials.json — 25 учебных материалов
   и 15 разделов программы. Заметки и статьи живут в «Ленте» (feed.html);
   старые якоря #notes и #publications сохранены в примечании о переезде.
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { stamp } = require('./lib/asset-version');
const shell = require('./lib/shell-hn');
const { patchHeader, patchFooter } = require('./lib/brand-menu');

const ROOT = process.cwd();
const CHECK = process.argv.includes('--check');
const FILE = 'articles.html';
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/materials.json'), 'utf8'));
const WORKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/works.json'), 'utf8')).works || {};

const esc = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const attr = esc;

function buildPage() {
  const sections = DATA.sections || [];
  const items = DATA.items || [];
  const sectionById = new Map(sections.map((s, i) => [s.id, { ...s, order: i + 1 }]));

  const groupsHtml = sections.map((sec) => {
    const groupItems = items.filter((item) => item.section === sec.id);
    if (!groupItems.length) return '';
    const info = sectionById.get(sec.id) || { ...sec, order: 0 };
    const num = /^guide$/.test(sec.id) ? '' : String(info.order).padStart(2, '0');
    const title = /^guide$/.test(sec.id) ? sec.title : `${info.order}. ${sec.title}`;
    const cards = groupItems.map((item) => {
      const index = items.indexOf(item) + 1;
      const id = item.id || ('material-' + String(index).padStart(2, '0'));
      const version = item.version || '1.0';
      const updated = item.updated || '';
      const worksList = (item.works || []).map((wid) => WORKS[wid]).filter(Boolean);
      const changelog = Array.isArray(item.changelog) ? item.changelog : [];
      const search = [item.title, item.desc, title, ...(item.meta || []), ...worksList.map((w) => w.title), 'v' + version, updated, 'обновлено'].join(' ');
      const worksHtml = worksList.length
        ? `<p class="mt-works"><strong>Нужен в работах:</strong> ${worksList.map((w) => `<a class="mt-work-link" href="${attr(w.href)}">${esc(w.title)}</a>`).join(' ')}</p>`
        : '<p>Отдельный материал — без привязки к работам стендов.</p>';
      /* История нужна только тогда, когда версий действительно несколько.
         Одиночная запись дублировала бы версию и дату из карточки (аудит:
         «добавления ради добавлений» — одна и та же строка в 25 карточках). */
      const historyHtml = changelog.length > 1
        ? `<ul class="mt-changelog">${changelog.map((c) => `<li><span class="mt-changelog-ver">v${esc(c.version || version)}</span><span class="mt-changelog-date">${esc(c.date || updated)}</span><span>${esc(c.note || '')}</span></li>`).join('')}</ul>`
        : '';
      const extras = item.offlineExtra && item.offlineExtra.length ? ` data-save-extra="${attr(encodeURIComponent(JSON.stringify(item.offlineExtra)))}"` : '';
      return `            <li class="mt-item" id="${attr(id)}" data-materials-item data-materials-id="${attr(id)}" data-materials-part="${attr(sec.id)}" data-materials-order="${index}" data-materials-title="${attr(item.title)}" data-materials-updated="${attr(updated)}" data-materials-search="${attr(search)}">
              <a class="card mt-card" href="${attr(item.href)}" target="_blank" rel="noopener">
                <span class="mt-card-num" aria-hidden="true">${String(index).padStart(2, '0')}</span>
                <span class="mt-card-body">
                  <span class="mt-card-title">${esc(item.title)}</span>
                  <span class="mt-card-desc">${esc(item.desc)}</span>
                  <span class="mt-card-meta">${(item.meta || []).map((m) => `<span>${esc(m)}</span>`).join('')}<span>v${esc(version)} · обновлено ${esc(updated)}</span></span>
                </span>
                <span class="mt-card-arrow" aria-hidden="true">↗</span>
              </a>
              <div class="mt-item-bar">
                <button class="mt-save" type="button" data-materials-save data-save-url="${attr(item.href)}"${extras} aria-pressed="false">Сохранить офлайн</button>
                <span class="mt-save-status" data-save-status></span>
              </div>
              <details class="mt-history">
                <summary>${worksList.length ? 'Работы по материалу' : 'О материале'}${historyHtml ? ' и история' : ''}</summary>
                <div class="mt-history-body">
                  ${historyHtml}
                  ${worksHtml}
                </div>
              </details>
            </li>`;
    }).join('\n');
    return `        <details class="mt-group" data-materials-group data-materials-group-id="${attr(sec.id)}" open>
          <summary class="mt-group-summary"><h2 class="mt-group-title"><span class="mt-group-name"><span class="mt-group-num" aria-hidden="true">${num}</span>${esc(title)}</span><span class="mt-group-count" data-materials-count aria-hidden="true">${groupItems.length}</span></h2></summary>
          <ul class="mt-list">
${cards}
          </ul>
        </details>`;
  }).filter(Boolean).join('\n');

  const options = ['<option value="all">Все разделы</option>'].concat(sections.map((sec) => {
    const info = sectionById.get(sec.id) || { ...sec, order: 0 };
    const label = /^guide$/.test(sec.id) ? sec.title : `${info.order}. ${sec.title}`;
    return `<option value="${attr(sec.id)}">${esc(label)}</option>`;
  })).join('');

  const main = `    <main id="content">
      <section class="hn-section hn-band--surface hn-tone--olive mt-hero" id="top" aria-labelledby="mt-title">
        <div class="hn-wrap">
          <nav class="hn-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span><span aria-current="page">Материалы</span></nav>
          <p class="hn-eyebrow">материалы · PDF-инструкции</p>
          <h1 class="hn-h2 mt-title" id="mt-title">Материалы</h1>
          <p class="hn-lede mt-lede">24 PDF-инструкции и руководство по отчёту — 25 материалов по сборке стенда «Альт Виртуализация» и оформлению отчёта. У каждого — версия, дата обновления, связь с работами стендов и сохранение для офлайна.</p>
          <p class="mt-moved"><span id="notes"></span><span id="publications"></span>Заметки, статьи и обновления — в <a class="mt-link" href="/feed.html">Ленте</a> <span aria-hidden="true">→</span></p>
          <div class="mt-meta">
            <span class="hn-chip">24 PDF + 1 руководство</span>
            <span class="hn-chip">15 разделов</span>
            <span class="hn-chip">25 материалов</span>
          </div>
        </div>
      </section>
      <section class="hn-section mt-body" id="materials" aria-labelledby="mt-materials-title">
        <div class="hn-wrap mt-layout">
          <h2 class="mt-h2" id="mt-materials-title">Учебные материалы</h2>
          <div class="mt-controls">
            <div class="mt-search-row">
              <label class="mt-search">
                <svg class="hn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#search"></use></svg>
                <input id="mt-query" type="search" data-materials-query placeholder="Найти материал: DNS, Zabbix, Docker…" autocomplete="off" spellcheck="false" aria-label="Поиск по материалам">
              </label>
              <button class="mt-clear" type="button" data-materials-clear hidden>Очистить</button>
            </div>
            <button class="mt-global-hint" type="button" data-materials-global-hint hidden></button>
            <div class="mt-select-row">
              <label class="mt-select-label" for="mt-section">Раздел программы</label>
              <select class="mt-select" id="mt-section" data-materials-section>
                ${options}
              </select>
            </div>
            <div class="mt-select-row">
              <label class="mt-select-label" for="mt-sort">Порядок</label>
              <select class="mt-select" id="mt-sort" data-materials-sort>
                <option value="default">По программе</option>
                <option value="title">По названию</option>
                <option value="updated">Сначала обновлённые</option>
                <option value="saved">Сохранённые сначала</option>
              </select>
            </div>
            <p class="mt-status" data-materials-status role="status" aria-live="polite">Показано: ${items.length} из ${items.length}</p>
            <p class="mt-unified-hint">Документы открываются в новой вкладке.</p>
            <div class="mt-unified-row">
              <button class="mt-unified" type="button" data-site-search-open>Сквозной поиск по сайту</button>
              <span class="mt-unified-hint">Ctrl + K — сквозной поиск по сайту</span>
            </div>
          </div>
          <div class="mt-groups" data-materials-list>
${groupsHtml}
          </div>
          <p class="lib-empty mt-empty" data-materials-empty hidden>Ничего не найдено. Измените запрос или выберите «Все разделы».</p>
          <div class="mt-next">
            <p class="mt-next-title">Куда дальше</p>
            <div class="mt-next-links">
              <a class="btn btn--ghost btn--sm" href="/feed.html">Лента <span aria-hidden="true">→</span></a>
              <a class="btn btn--ghost btn--sm" href="/stands/index.html">Практика и стенды <span aria-hidden="true">→</span></a>
              <a class="btn btn--ghost btn--sm" href="/stands/glossary.html">Словарь терминов</a>
              <a class="btn btn--ghost btn--sm" href="/faq.html">Частые вопросы</a>
            </div>
          </div>
        </div>
      </section>
    </main>`;

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var s=localStorage.getItem("itsliventsev-theme"),t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");var m=document.querySelector("meta[name=theme-color]");if(m)m.setAttribute("content","#000000");}}catch(e){}})();</script>
<title>Материалы — учебные PDF-инструкции · itsliventsev</title>
<meta name="description" content="Учебные материалы: 24 PDF-инструкции по сборке стенда «Альт Виртуализация» и руководство по отчёту. Поиск и фильтр по разделам программы.">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="preload" href="/assets/fonts/golos-text-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/unbounded-cyrillic-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/home-v19.css">
<link rel="stylesheet" href="/assets/materials.css">
<link rel="stylesheet" href="/assets/ui-kit.css">
<link rel="stylesheet" href="/assets/global-search.css">
<!-- SEO:AUTO:START --><!-- SEO:AUTO:END -->
</head>
<body class="hn mt-page">
<a class="hn-skip" href="#content">перейти к содержанию</a>
${shell.headerHtml({ href: '/articles.html', value: 'page' })}
${main}
${shell.footerHtml()}
<script src="/assets/home-v19.js" defer></script>
<div class="ui-toast-region" data-ui-toast-region role="region" aria-label="Уведомления" aria-live="polite" aria-atomic="false"></div>
<script src="/assets/materials.js" defer></script>
<script src="/assets/mt-toast.js" defer></script>
<script src="/assets/sw-register.js" defer></script>
<script src="/assets/global-search.js" defer></script>
</body>
</html>
`;
  /* Синхронизируем вывод с build-all: метаданные страницы, шапка из site-nav
     и вкладки Библиотеки добавляются после генератора, поэтому применяем их здесь. */
  let out = html.replace('<body class="hn mt-page">', '<body class="hn mt-page" data-section="materials" data-page-id="articles">');
  out = patchHeader(patchFooter(out));
  /* canonical на этапе генератора ещё не добавлен SEO-сборкой, поэтому
     patchHeader ставит 'true'; для самой страницы каталога нужен 'page'. */
  out = out.replace(/href="\/articles\.html" aria-current="true"/g, 'href="/articles.html" aria-current="page"');
  const tabs = `<nav class="lib-tabs" aria-label="Библиотека">
      <a href="/articles.html" aria-current="page">Материалы</a>
      <a href="/archive.html">Архив</a>
      <a href="/feed.html">Лента</a>
    </nav>`;
  if (out.includes('<main id="content">')) out = out.replace('<main id="content">', `<main id="content">\n    ${tabs}`);
  return stamp(out);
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
    console.error('build-materials-hub --check: articles.html разошёлся с materials.json');
    process.exit(1);
  }
  console.log('Materials hub: articles.html совпадает с materials.json');
} else {
  fs.writeFileSync(abs, html, 'utf8');
  console.log('Materials hub: записана страница articles.html');
}
