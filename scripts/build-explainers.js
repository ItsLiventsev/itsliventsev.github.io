#!/usr/bin/env node
/* ==========================================================================
   Генератор интерактивных объяснений: node scripts/build-explainers.js [--check]

   Источник правды: assets/data/explainers.json — контент, цели, квиз и модели.

   Что пишется:
     explainers.html              каталог объяснений (витрина + как это работает)
     explainers/<id>.html         страница модели

   Контракты (AGENTS.md):
     - ноль рантайм-зависимостей: движок explainers.js — прогрессивное
       улучшение, без него остаются читаемый текст, список шагов и поля;
     - только токены и классы ex-*, без инлайн-стилей;
     - одна страница — один h1, skip-link, навигация, время обновления.

   --check (CI) ничего не пишет и падает, если записанные страницы
   разошлись с JSON.
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { stamp } = require('./lib/asset-version');

const ROOT = process.cwd();
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/explainers.json'), 'utf8'));
const CHECK = process.argv.includes('--check');
const YEAR = 2026;
const SITE = 'https://itsliventsev.github.io';

const esc = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* ─────────────────────────── шаблоны ─────────────────────────── */

function head({ title, description }) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#fafaf7">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var s=localStorage.getItem("itsliventsev-theme"),t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");var m=document.querySelector("meta[name=theme-color]");if(m)m.setAttribute("content","#111111");}}catch(e){}})();</script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="preload" href="/assets/fonts/golos-text-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/unbounded-latin-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/unbounded-cyrillic-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/home-v19.css">
<link rel="stylesheet" href="/assets/explainers.css">
<!-- SEO:AUTO:START --><!-- SEO:AUTO:END -->
</head>`;
}

function footer() {
  return `<footer class="hn-footer">
  <div class="hn-wrap">
    <div class="hn-footer-grid">
      <div class="hn-footer-brand">
        <a class="hn-brand" href="/">itsliventsev</a>
        <p>Учебная платформа и портфолио: практика, объяснения, проекты и заметки в одном месте.</p>
      </div>
      <nav aria-label="Учёба">
        <p class="hn-footer-caption">учёба</p>
        <ul>
          <li><a href="/stands/index.html">Практика</a></li>
          <li><a href="/explainers.html">Объяснения</a></li>
          <li><a href="/stands/glossary.html">Словарь</a></li>
        </ul>
      </nav>
      <nav aria-label="Контент">
        <p class="hn-footer-caption">контент</p>
        <ul>
          <li><a href="/projects.html">Проекты</a></li>
          <li><a href="/articles.html">Статьи и заметки</a></li>
          <li><a href="/about.html">О себе</a></li>
        </ul>
      </nav>
      <nav aria-label="Служебные страницы">
        <p class="hn-footer-caption">служебное</p>
        <ul>
          <li><a href="/faq.html">Вопросы и ответы</a></li>
          <li><a href="/sitemap.html">Карта сайта</a></li>
          <li><a href="/feed.xml">RSS</a></li>
          <li><a href="/admin.html" rel="nofollow">Панель преподавателя</a></li>
        </ul>
      </nav>
    </div>
    <div class="hn-footer-bottom">
      <span>© ${YEAR} itsliventsev · интерактивные объяснения</span>
      <time data-footer-updated></time>
    </div>
  </div>
</footer>`;
}

function headerBar() {
  return `<header class="hn-header" data-hn-header>
  <div class="hn-wrap hn-header-inner">
    <a class="hn-brand" href="/">itsliventsev</a>
    <nav class="hn-nav" aria-label="Разделы сайта">
      <a href="/#practice">Практика</a>
      <a href="/#how">Как учиться</a>
      <a href="/explainers.html" aria-current="page">Объяснения</a>
      <a href="/#projects">Проекты</a>
      <a href="/#materials">Материалы</a>
    </nav>
    <div class="hn-header-actions">
      <a class="hn-btn hn-btn--accent hn-btn--sm hn-header-cta hn-tone--ink" href="/stands/setpolis.html">Начать учиться</a>
      <button class="hn-iconbtn hn-theme" type="button" data-hn-theme aria-pressed="false" aria-label="Включить тёмную тему">
        <svg class="hn-icon hn-icon-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#moon"></use></svg>
        <svg class="hn-icon hn-icon-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#sun"></use></svg>
      </button>
      <button class="hn-iconbtn hn-menu-btn" type="button" data-hn-menu-open aria-expanded="false" aria-controls="hn-mobile" aria-label="Открыть меню">
        <svg class="hn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#menu"></use></svg>
      </button>
    </div>
  </div>
  <nav class="hn-mobile" id="hn-mobile" data-hn-mobile aria-label="Разделы сайта" hidden>
    <a href="/#practice">Практика <span aria-hidden="true">→</span></a>
    <a href="/#how">Как учиться <span aria-hidden="true">→</span></a>
    <a href="/explainers.html" aria-current="page">Объяснения <span aria-hidden="true">→</span></a>
    <a href="/#projects">Проекты <span aria-hidden="true">→</span></a>
    <a href="/#materials">Материалы <span aria-hidden="true">→</span></a>
    <a href="/about.html">О себе <span aria-hidden="true">→</span></a>
    <a href="/its.html">its — медиа · альфа <span aria-hidden="true">↗</span></a>
    <a class="hn-btn hn-btn--accent" href="/stands/setpolis.html">Начать учиться</a>
  </nav>
</header>`;
}

function pagehead(kicker, title, lede, emoji) {
  return `<section class="hn-section hn-band--surface hn-tone--steel ex-hero" id="top" aria-labelledby="ex-title">
    <div class="hn-wrap">
      <nav class="ex-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span><a href="/explainers.html">Объяснения</a><span aria-hidden="true">/</span><span aria-current="page">${esc(title)}</span></nav>
      <p class="hn-badge"><i aria-hidden="true"></i>${esc(kicker)}</p>
      <h1 class="ex-title" id="ex-title">${esc(title)}</h1>
      <p class="ex-lede">${esc(lede)}</p>
    </div>
  </section>`;
}

function shell({ title, description, bodyClass, content }) {
  return `${head({ title, description })}
<body class="${bodyClass}">
<a class="hn-skip" href="#content">перейти к содержанию</a>
${headerBar()}
<main id="content">
  ${content}
  ${footer()}
</main>
<script src="/assets/home-v19.js" defer></script>
<script src="/assets/explainers.js" defer></script>
</body>
</html>
`;
}

/* ─────────────────────────── секции страницы модели ─────────────────────────── */

function goalBlock(ex) {
  return `<section class="ex-goal" aria-labelledby="ex-goal-title">
    <h2 id="ex-goal-title">Цель</h2>
    <p>${esc(ex.goal)}</p>
  </section>`;
}

function quizBlock(ex) {
  const items = ex.quiz.map((item) => `<details class="ex-qa">
        <summary>${esc(item.q)}</summary>
        <p>${esc(item.a)}</p>
      </details>`).join('\n      ');
  return `<section class="ex-quiz" aria-labelledby="ex-quiz-title">
    <h2 id="ex-quiz-title">Проверьте себя</h2>
    ${items}
  </section>`;
}

function relatedBlock(ex) {
  const items = ex.related.map((item) => `<li>
        <a href="${esc(item.href)}">
          <strong>${esc(item.title)}</strong>
          <small>${esc(item.note)}</small>
        </a>
      </li>`).join('\n      ');
  return `<section class="ex-related" aria-labelledby="ex-related-title">
    <h2 id="ex-related-title">Что дальше</h2>
    <ul class="ex-related-list">
      ${items}
      <li>
        <a href="/explainers.html">
          <strong>Все объяснения</strong>
          <small>каталог моделей: адресация, службы, маршрутизация</small>
        </a>
      </li>
    </ul>
  </section>`;
}

function configIsland(payload) {
  return `<script type="application/json" data-ex-config>${JSON.stringify(payload).replace(/</g, '\\u003c')}</script>`;
}

function modelHead(ex) {
  return `<div class="ex-model-head">
      <h2>Модель</h2>
      <p class="ex-model-hint">Кликните, потяните, пройдите по шагам — текст под моделью объяснит, что изменилось.</p>
    </div>`;
}

/* ── скраббер: подсети ── */

function ipToInt(ip) {
  return ip.split('.').reduce((sum, octet) => sum * 256 + Number(octet), 0);
}

function intToIp(int) {
  return [24, 16, 8, 0].map((shift) => Math.floor(int / 2 ** shift) % 256).join('.');
}

function subnetState(ip, prefix) {
  const int = ipToInt(ip);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (int & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const hosts = prefix >= 31 ? (prefix === 31 ? 2 : 0) : 2 ** (32 - prefix) - 2;
  return { mask: intToIp(mask), network: intToIp(network), broadcast: intToIp(broadcast), hosts };
}

function captionFor(model, prefix) {
  const entry = model.captions.find((item) => prefix <= item.max) || model.captions[model.captions.length - 1];
  return entry.text;
}

function renderScrubber(ex) {
  const { model } = ex;
  const state = subnetState(model.ip, model.value);
  const bits = ipToInt(model.ip);
  const cells = [];
  for (let i = 0; i < 32; i += 1) {
    const bit = Math.floor(bits / 2 ** (31 - i)) % 2;
    cells.push(`<i class="ex-bit${i < model.value ? ' is-net' : ''}">${bit}</i>`);
  }
  return `<section class="ex-model" data-ex-model="scrubber" aria-labelledby="ex-model-title">
      ${modelHead(ex)}
      <div class="ex-controls">
        <label class="ex-control" for="ex-prefix">
          <span>Длина префикса</span>
          <input id="ex-prefix" type="range" min="${model.min}" max="${model.max}" value="${model.value}" data-ex-prefix aria-describedby="ex-cidr">
        </label>
        <output class="ex-cidr" id="ex-cidr" data-ex-out="cidr" for="ex-prefix">/${model.value}</output>
      </div>
      <p class="ex-bitgrid" data-ex-bits role="img" aria-label="32 бита адреса ${esc(model.ip)}, первые ${model.value} — адрес сети">${cells.join('')}</p>
      <dl class="ex-readouts">
        <div><dt>Маска</dt><dd data-ex-out="mask">${esc(state.mask)}</dd></div>
        <div><dt>Адрес сети</dt><dd data-ex-out="network">${esc(state.network)}</dd></div>
        <div><dt>Broadcast</dt><dd data-ex-out="broadcast">${esc(state.broadcast)}</dd></div>
        <div><dt>Хостов в сети</dt><dd data-ex-out="hosts">${state.hosts}</dd></div>
      </dl>
      <p class="ex-caption" data-ex-caption aria-live="polite">${esc(captionFor(model, model.value))}</p>
      ${configIsland({ ip: model.ip, min: model.min, max: model.max, captions: model.captions })}
    </section>`;
}

/* ── проигрыватель: DHCP DORA ── */

function stepList(steps, extraAttr) {
  const items = steps.map((step, index) => `<li class="ex-step" data-ex-step="${index}">
            <span class="ex-step-num" aria-hidden="true">${esc(step.num)}</span>
            <div class="ex-step-body">
              <h3>${esc(step.title)}</h3>
              <p>${esc(step.text)}</p>
              <dl class="ex-step-fields">${(step.fields || []).map(([key, value]) => `<div><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
            </div>
          </li>`).join('\n          ');
  return `<ol class="ex-steps" data-ex-steps${extraAttr || ''}>
          ${items}
        </ol>`;
}

function renderPlayer(ex) {
  const { model } = ex;
  const dots = model.steps.map((step, index) => `<button class="ex-dot" type="button" data-ex-goto="${index}" aria-label="Шаг ${index + 1}: ${esc(step.title)}"></button>`).join('');
  return `<section class="ex-model" data-ex-model="player" aria-labelledby="ex-model-title">
      ${modelHead(ex)}
      <div class="ex-flow">
        ${stepList(model.steps)}
      </div>
      <div class="ex-controls" data-ex-player hidden>
        <button class="ex-btn" type="button" data-ex-play>Играть</button>
        <div class="ex-dots" role="group" aria-label="Шаги модели">${dots}</div>
        <p class="ex-progress" data-ex-progress>Шаг 1 из ${model.steps.length}</p>
      </div>
      <p class="ex-caption" data-ex-caption aria-live="polite">${esc(model.steps[0].caption)}</p>
      ${configIsland({ captions: model.steps.map((step) => step.caption) })}
    </section>`;
}

/* ── пошагово: путь пакета ── */

function renderStepper(ex) {
  const { model } = ex;
  const hops = model.hops.map((hop, index) => `<li class="ex-hop" data-ex-hop="${index}">
            <span class="ex-hop-num" aria-hidden="true">${esc(hop.num)}</span>
            <strong>${esc(hop.title)}</strong>
            <small>${esc(hop.sub)}</small>
          </li>`).join('\n          ');
  const rows = model.rows.map((row, index) => `<tr data-ex-row="${index}">
              <th scope="row">${esc(row.step)}</th>
              <td>${esc(row.macSrc)}</td>
              <td>${esc(row.macDst)}</td>
              <td>${esc(row.ipSrc)}</td>
              <td>${esc(row.ipDst)}</td>
            </tr>`).join('\n          ');
  return `<section class="ex-model" data-ex-model="stepper" aria-labelledby="ex-model-title">
      ${modelHead(ex)}
      <ol class="ex-hops" data-ex-hops>
          ${hops}
        </ol>
      <div class="ex-table-wrap">
        <table class="ex-table">
          <caption>Кадр на каждом шаге: MAC меняются, IP остаются</caption>
          <thead><tr><th scope="col">Шаг</th><th scope="col">MAC источник</th><th scope="col">MAC назначение</th><th scope="col">IP источник</th><th scope="col">IP назначение</th></tr></thead>
          <tbody>
          ${rows}
          </tbody>
        </table>
      </div>
      <p class="ex-where" data-ex-caption aria-live="polite">${esc(model.rows[0].where)}</p>
      ${stepList(model.steps)}
      <div class="ex-controls" data-ex-stepper hidden>
        <button class="ex-btn" type="button" data-ex-prev>← Назад</button>
        <p class="ex-progress" data-ex-progress>Шаг 1 из ${model.steps.length}</p>
        <button class="ex-btn" type="button" data-ex-next>Дальше →</button>
      </div>
      ${configIsland({ captions: model.rows.map((row) => row.where) })}
    </section>`;
}

const RENDERERS = { scrubber: renderScrubber, player: renderPlayer, stepper: renderStepper };

function modelPage(ex) {
  const render = RENDERERS[ex.type];
  if (!render) throw new Error('неизвестная модель: ' + ex.type);
  return shell({
    title: ex.seoTitle || `${ex.title} — интерактивное объяснение · itsliventsev`,
    description: ex.desc,
    bodyClass: 'hn ex-page',
    content: `${pagehead(ex.kicker, ex.title, ex.lede, ex.emoji)}
  <section class="hn-section ex-section">
    <div class="hn-wrap ex-layout">
      <div class="ex-main">
        ${goalBlock(ex)}
        ${render(ex)}
        ${quizBlock(ex)}
        ${relatedBlock(ex)}
      </div>
    </div>
  </section>`
  });
}

/* ─────────────────────────── каталог ─────────────────────────── */

const CATALOG_NAV = [
  ['/', 'Главная'], ['/projects.html', 'Проекты'],
  ['/articles.html', 'Статьи и заметки'], ['/explainers.html', 'Объяснения'], ['/stands/glossary.html', 'Словарь']
];
const CATALOG_TONES = ['steel', 'clay', 'plum', 'olive', 'ochre'];
const CATALOG_VISUALS = {
  podseti: '<rect x="34" y="26" width="120" height="70" rx="12" fill="currentColor" fill-opacity=".08"/><path d="M52 46 H136 M52 62 H118 M52 78 H100"/><rect x="176" y="34" width="110" height="22" rx="10"/><rect x="176" y="64" width="76" height="22" rx="10"/><circle cx="286" cy="46" r="6"/><path d="M186 45 H250"/>',
  'dhcp-dora': '<rect x="34" y="30" width="58" height="60" rx="12" fill="currentColor" fill-opacity=".08"/><rect x="132" y="30" width="58" height="60" rx="12"/><rect x="230" y="30" width="58" height="60" rx="12"/><path d="M92 60 H132 M190 60 H230"/><path d="M104 52 L114 60 L104 68 M202 52 L212 60 L202 68"/><circle cx="63" cy="60" r="10"/><circle cx="161" cy="60" r="10"/><circle cx="259" cy="60" r="10"/>',
  'put-paketa': '<rect x="26" y="44" width="58" height="42" rx="10" fill="currentColor" fill-opacity=".08"/><rect x="118" y="30" width="58" height="66" rx="10"/><rect x="210" y="44" width="58" height="42" rx="10"/><rect x="272" y="30" width="40" height="66" rx="10"/><path d="M84 64 H118 M176 64 H210 M268 64 H272"/><circle cx="55" cy="88" r="5" fill="currentColor"/>',
  'tag-8021q': '<rect x="30" y="42" width="98" height="44" rx="10" fill="currentColor" fill-opacity=".08"/><path d="M48 64 H110"/><rect x="128" y="42" width="64" height="44" rx="8" stroke-dasharray="6 6"/><path d="M136 56 H184 V72 H136 Z" fill="currentColor" fill-opacity=".2"/><rect x="192" y="42" width="98" height="44" rx="10"/><path d="M210 64 H272"/>',
  'tablitsa-marshrutov': '<rect x="34" y="30" width="104" height="66" rx="10" fill="currentColor" fill-opacity=".08"/><path d="M50 46 H122 M50 60 H112 M50 74 H98"/><path d="M160 44 H250 V84 H160 Z"/><path d="M176 57 H234 M176 70 H216"/><circle cx="276" cy="64" r="14"/><path d="M270 64 L280 54 M280 54 V64"/>'
};
function catalogCard(ex, i) {
  const tone = CATALOG_TONES[i % CATALOG_TONES.length];
  const meta = ex.cardMeta.map((item) => '<span>' + esc(item) + '</span>').join('<span class="prj-dot" aria-hidden="true"></span>');
  const visual = CATALOG_VISUALS[ex.id] || CATALOG_VISUALS.podseti;
  return `<a class="prj-card prj-tone--${tone}" href="/${esc(ex.path)}">
            <span class="prj-card-visual" aria-hidden="true"><svg viewBox="0 0 320 126" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${visual}</svg></span>
            <span class="prj-card-body">
              <span class="prj-card-kicker"><span class="prj-card-index">${String(i + 1).padStart(2, '0')}</span><span>${esc(ex.kicker)}</span></span>
              <span class="prj-card-title">${esc(ex.title)}</span>
              <span class="prj-card-desc">${esc(ex.card)}</span>
              <span class="prj-card-meta">${meta}</span>
            </span>
            <span class="prj-card-foot"><span class="prj-card-status prj-card-status--case">модель</span><span class="prj-card-arrow" aria-hidden="true"><svg class="prj-icon" viewBox="0 0 24 24" focusable="false"><use href="/assets/icons.svg#arrow-up-right"></use></svg></span></span>
          </a>`;
}

function catalogHeader() {
  const links = CATALOG_NAV.map(([href, label]) => '      <a href="' + href + '"' + (label === 'Объяснения' ? ' aria-current="page"' : '') + '>' + label + '</a>').join('\n');
  const mobile = CATALOG_NAV.map(([href, label]) => '    <a href="' + href + '">' + label + ' <span aria-hidden="true">→</span></a>').join('\n');
  return `<header class="prj-header">
  <div class="prj-wrap prj-header-inner">
    <a class="prj-brand" href="/">itsliventsev</a>
    <nav class="prj-nav" aria-label="Разделы сайта">
${links}
    </nav>
    <div class="prj-header-actions">
      <a class="prj-btn prj-btn--accent prj-btn--sm prj-header-cta" href="/projects.html">Смотреть проекты</a>
      <button class="prj-iconbtn prj-theme" type="button" data-prj-theme aria-pressed="false" aria-label="Включить тёмную тему">
        <svg class="prj-icon prj-icon-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#moon"></use></svg>
        <svg class="prj-icon prj-icon-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#sun"></use></svg>
      </button>
      <button class="prj-iconbtn prj-menu-btn" type="button" data-prj-menu-open aria-expanded="false" aria-controls="prj-mobile" aria-label="Открыть меню">
        <svg class="prj-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#menu"></use></svg>
      </button>
    </div>
  </div>
  <nav class="prj-mobile" id="prj-mobile" data-prj-mobile aria-label="Разделы сайта" hidden>
${mobile}
    <a class="prj-btn prj-btn--accent" href="/projects.html">Смотреть проекты</a>
  </nav>
</header>`;
}

function catalogFooter() {
  return `<footer class="prj-footer">
  <div class="prj-wrap">
    <div class="prj-foot-grid">
      <div class="prj-foot-brand">
        <a class="prj-brand" href="/">itsliventsev</a>
        <p>Учебные материалы, кейсы и личные инструменты: то, что сделано руками и доведено до результата.</p>
      </div>
      <nav aria-label="Разделы сайта">
        <p class="prj-foot-caption">разделы</p>
        <ul>
          <li><a href="/">Главная</a></li>
          <li><a href="/blog.html">Заметки</a></li>
          <li><a href="/articles.html">Статьи</a></li>
          <li><a href="/explainers.html">Объяснения</a></li>
        </ul>
      </nav>
      <nav aria-label="Информация">
        <p class="prj-foot-caption">информация</p>
        <ul>
          <li><a href="/about.html">О себе</a></li>
          <li><a href="/#contact">Контакты</a></li>
          <li><a href="/sitemap.html">Карта сайта</a></li>
          <li><a href="/feed.xml">RSS</a></li>
        </ul>
      </nav>
      <nav aria-label="Служебное">
        <p class="prj-foot-caption">служебное</p>
        <ul>
          <li><a href="/archive.html">Архив</a></li>
          <li><a href="/stands/glossary.html">Словарь практик</a></li>
          <li><a href="/admin.html">Кабинет</a></li>
        </ul>
      </nav>
    </div>
    <div class="prj-foot-bottom">
      <span>© 2026 itsliventsev · Проекты</span>
      <time data-footer-updated></time>
    </div>
  </div>
</footer>`;
}

function catalogPage(explainers) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#fafaf7">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var s=localStorage.getItem("itsliventsev-theme"),t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");var m=document.querySelector("meta[name=theme-color]");if(m)m.setAttribute("content","#111111");}else{var c=document.querySelector("meta[name=theme-color]");if(c)c.setAttribute("content","#fafaf7");}}catch(e){}})();</script>
<title>Интерактивные объяснения · itsliventsev</title>
<meta name="description" content="Пять интерактивных моделей: подсети, DHCP DORA, путь пакета, тег 802.1Q и таблица маршрутизации. С клавиатуры, без скриптов остаётся текст.">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="preload" href="/assets/fonts/unbounded-latin-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/golos-text-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/projects.css">
<!-- SEO:AUTO:START --><!-- SEO:AUTO:END -->
</head>
<body class="hn prj-page prj-how-page prj-tone--olive">
<a class="prj-skip" href="#content">перейти к содержанию</a>

${catalogHeader()}

<div data-ui-page>
<main id="content">

  <section class="prj-hero prj-tone--olive" id="top" aria-labelledby="ex-title">
    <div class="prj-wrap prj-hero-inner">
      <div class="prj-hero-grid prj-hero-grid--solo">
        <div class="prj-hero-copy">
          <p class="prj-badge"><i aria-hidden="true"></i>объяснения · интерактивные модели</p>
          <h1 class="prj-title" id="ex-title">Интерактивные <span class="prj-title-mark">объяснения</span></h1>
          <p class="prj-lede">Пять моделей, в которых параметр можно изменить и сразу увидеть результат. У каждой есть цель, шаги и вопросы для самопроверки.</p>
          <div class="prj-hero-actions">
            <a class="prj-btn prj-btn--accent prj-btn--lg prj-tone--olive" href="/explainers/podseti.html">Открыть первую модель <svg class="prj-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#arrow-right"></use></svg></a>
            <a class="prj-btn prj-btn--ghost prj-btn--lg prj-tone--ink" href="#models">Все модели</a>
          </div>
          <ul class="prj-hero-points" aria-label="Коротко о разделе">
            <li><svg class="prj-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#check"></use></svg>ползунок, проигрыватель, шаги</li>
            <li><svg class="prj-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#check"></use></svg>с клавиатуры</li>
            <li><svg class="prj-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#check"></use></svg>без скриптов остаётся текст</li>
          </ul>
          <a class="prj-scroll" href="#models">
            <span class="prj-scroll-dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <span>Дальше — модели</span>
            <svg class="prj-icon prj-scroll-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#arrow-down"></use></svg>
          </a>
        </div>
      </div>
    </div>
  </section>

  <section class="prj-section prj-band prj-tone--olive" id="models" aria-labelledby="models-title">
    <div class="prj-wrap">
      <div class="prj-head">
        <div>
          <p class="prj-eyebrow">01 · модели</p>
          <h2 class="prj-h2" id="models-title">Пять моделей — <span class="prj-mark">по одной идее</span></h2>
          <p class="prj-lede">Каждая меняет один параметр или шаг за раз и подписывает, что изменилось. Начните с любой — или с первой.</p>
        </div>
        <a class="prj-link" href="/projects.html">В каталог проектов <span aria-hidden="true">→</span></a>
      </div>
      <div class="prj-grid">
      ${explainers.map(catalogCard).join('\n      ')}
      </div>
    </div>
  </section>

  <section class="prj-section prj-tone--olive" id="how" aria-labelledby="ex-how-title">
    <div class="prj-wrap">
      <div class="prj-head">
        <div>
          <p class="prj-eyebrow">02 · как устроено</p>
          <h2 class="prj-h2" id="ex-how-title">Как устроено <span class="prj-mark">объяснение</span></h2>
          <p class="prj-lede">Одна идея — одна модель. Внутри каждой: цель, шаги, живая подпись и два вопроса для самопроверки.</p>
        </div>
      </div>
      <ol class="prj-how">
        <li><b>01</b><span><strong>Цель.</strong> Что вы сможете объяснить после модели — одной строкой, до начала взаимодействия.</span></li>
        <li><b>02</b><span><strong>Модель.</strong> Один параметр или один шаг за раз: ползунок, проигрыватель или пошаговый переход.</span></li>
        <li><b>03</b><span><strong>Что изменилось.</strong> Под моделью — живая подпись к состоянию, чтобы движение не превращалось в шум.</span></li>
        <li><b>04</b><span><strong>Проверьте себя.</strong> Два вопроса с ответами: закройте — и сначала ответьте сами.</span></li>
      </ol>
      <p class="prj-how-note">Без скриптов остаётся текст: цель, шаги, вопросы и ссылки на работу и материал. Модель — улучшение, а не условие чтения.</p>
    </div>
  </section>

  <section class="prj-section prj-tone--clay" id="start" aria-labelledby="cta-title">
    <div class="prj-wrap">
      <div class="prj-cta">
        <div>
          <h2 id="cta-title">Нужна модель <span class="prj-mark">под свою тему</span>?</h2>
          <p>Интерактивные объяснения — часть каталога проектов. Посмотрите другие работы или напишите, если хотите разобрать тему так же.</p>
        </div>
        <a class="prj-btn prj-btn--accent prj-btn--lg prj-tone--clay" href="/projects.html">Смотреть проекты <svg class="prj-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#arrow-right"></use></svg></a>
      </div>
    </div>
  </section>

</main>

${catalogFooter()}
</div>

<script src="/assets/shell.js" defer></script>
<script src="/assets/projects.js" defer></script>
</body>
</html>
`;
}

/* ─────────────────────────── запись ─────────────────────────── */

const files = new Map();
files.set('explainers.html', catalogPage(DATA.explainers));
for (const ex of DATA.explainers) files.set(ex.path, modelPage(ex));

/* SEO-блок между маркерами пишет build-seo уже после генератора —
   при сверке его содержимое не учитываем. */
const stripSeo = (html) => {
  const start = '<!-- SEO:AUTO:START -->';
  const end = '<!-- SEO:AUTO:END -->';
  const from = html.indexOf(start);
  const to = html.indexOf(end);
  if (from < 0 || to < 0 || to < from) return html;
  let begin = from;
  while (begin > 0 && ' \n\r'.indexOf(html[begin - 1]) >= 0) begin -= 1;
  return html.slice(0, begin) + start + end + html.slice(to + end.length);
};

let problems = [];
for (const [rel, source] of files) {
  /* Версии статики проставляются тем же штампом, что и в остальных генераторах:
     страница на диске всегда совпадает с хэшами assets/*.css|js. */
  const html = stamp(source);
  const abs = path.join(ROOT, rel);
  if (CHECK) {
    const onDisk = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
    if (stripSeo(onDisk) !== stripSeo(html)) problems.push(rel + ': записанная страница разошлась с explainers.json');
  } else {
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, html);
  }
}

if (CHECK) {
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('Explainers: ' + files.size + ' страниц совпадают с explainers.json');
} else {
  console.log('Explainers: записано ' + files.size + ' страниц (' + [...files.keys()].join(', ') + ')');
}
