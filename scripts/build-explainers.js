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
<meta name="theme-color" content="#edefec">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var s=localStorage.getItem("itsliventsev-theme"),t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");var m=document.querySelector("meta[name=theme-color]");if(m)m.setAttribute("content","#050810");}}catch(e){}})();</script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="preload" href="/assets/fonts/unbounded-cyrillic-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/golos-text-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/tokens.css">
<link rel="stylesheet" href="/assets/base.css">
<link rel="stylesheet" href="/assets/pages.css">
<link rel="stylesheet" href="/assets/explainers.css">
<!-- SEO:AUTO:START --><!-- SEO:AUTO:END -->
</head>`;
}

function footer() {
  return `<footer class="ui-footer">
    <span>© ${YEAR} itsliventsev · Интерактивные объяснения</span>
    <nav aria-label="Служебная навигация">
      <a href="/about.html">О себе</a>
      <a href="/explainers.html">Объяснения</a>
      <a href="/sitemap.html">Карта сайта</a>
      <a href="/feed.xml">RSS</a>
      <a href="/admin.html" rel="nofollow">Панель преподавателя</a>
    </nav>
    <time data-footer-updated></time>
  </footer>`;
}

function crumbs(current) {
  return `<nav class="ui-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span><a href="/explainers.html">Объяснения</a>${current ? `<span aria-hidden="true">/</span><span aria-current="page">${esc(current)}</span>` : ''}</nav>`;
}

function pagehead(kicker, title, lede, emoji) {
  return `<header class="ui-pagehead ex-pagehead">
    ${emoji ? `<span class="ex-pagehead-badge" aria-hidden="true">${esc(emoji)}</span>` : ''}
    <p class="ui-eyebrow">${esc(kicker)}</p>
    <h1>${esc(title)}</h1>
    <p class="ui-lede">${esc(lede)}</p>
  </header>`;
}

function shell({ title, description, bodyClass, crumbsHtml, content }) {
  return `${head({ title, description })}
<body class="${bodyClass}">
<a class="skip-link" href="#main-content">перейти к содержанию</a>
<main id="main-content">
  ${crumbsHtml}
  ${content}
  ${footer()}
</main>
<script src="/assets/shell.js" defer></script>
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
    bodyClass: 'ui-page ex-page',
    crumbsHtml: crumbs(ex.title),
    content: `  ${pagehead(ex.kicker, ex.title, ex.lede, ex.emoji)}
  <div class="ex-layout">
    <div class="ex-main">
      ${goalBlock(ex)}
      ${render(ex)}
      ${quizBlock(ex)}
      ${relatedBlock(ex)}
    </div>
  </div>`
  });
}

/* ─────────────────────────── каталог ─────────────────────────── */

function card(ex) {
  const meta = ex.cardMeta.map((item) => `<span>${esc(item)}</span>`).join('<span aria-hidden="true">·</span>');
  return `<a class="ex-card" href="/${esc(ex.path)}">
        <span class="ex-card-head"><span class="ex-card-kicker">${esc(ex.kicker)}</span><span class="ex-card-emoji" aria-hidden="true">${esc(ex.emoji || '✦')}</span></span>
        <span class="ex-card-title">${esc(ex.title)}</span>
        <span class="ex-card-desc">${esc(ex.card)}</span>
        <span class="ex-card-meta">${meta}</span>
      </a>`;
}

function catalogPage(explainers) {
  return shell({
    title: 'Интерактивные объяснения · itsliventsev',
    description: 'Пять интерактивных моделей: подсети, DHCP DORA, путь пакета, тег 802.1Q и таблица маршрутизации. С клавиатуры, без скриптов остаётся текст.',
    bodyClass: 'ui-page ex-catalog',
    crumbsHtml: crumbs(''),
    content: `  ${pagehead('объяснения', 'Интерактивные объяснения', 'Пять моделей, в которых параметр можно изменить и сразу увидеть результат. У каждой есть цель, шаги и вопросы для самопроверки.', '🧩')}
  <div class="ex-grid">
      ${explainers.map(card).join('\n      ')}
    </div>
  <section class="ex-how" aria-labelledby="ex-how-title">
    <h2 id="ex-how-title">Как устроено объяснение</h2>
    <ol class="ex-how-list">
      <li><strong>Цель.</strong><span>Что вы сможете объяснить после модели — одной строкой, до начала взаимодействия.</span></li>
      <li><strong>Модель.</strong><span>Один параметр или один шаг за раз: ползунок, проигрыватель или пошаговый переход.</span></li>
      <li><strong>Что изменилось.</strong><span>Под моделью — живая подпись к состоянию, чтобы движение не превращалось в шум.</span></li>
      <li><strong>Проверьте себя.</strong><span>Два вопроса с ответами: закройте — и сначала ответьте сами.</span></li>
    </ol>
    <p class="ex-how-note">Без скриптов остаётся текст: цель, шаги, вопросы и ссылки на работу и материал. Модель — улучшение, а не условие чтения.</p>
  </section>`
  });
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
