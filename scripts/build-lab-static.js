#!/usr/bin/env node
/* ==========================================================================
   Статический контент учебных работ: node scripts/build-lab-static.js

   Зачем. Теория, задачи, контрольный тест и ситуационная задача каждой
   работы лежат во встроенном JSON (#lab-data / #ops-data / #office-data) и
   рисуются движком в браузере. Для робота страница выглядела как пустой
   каркас: в среднем 81 слово видимого текста на 51 работе, а поисковый трафик
   по «как настроить …» уходил конкурентам. Пользователю при этом хуже не
   становится — движок всё равно строит интерактив.

   Как. Скрипт читает JSON из страницы и вписывает между маркерами
   LAB:STATIC:START / LAB:STATIC:END разметку для чтения и индексации:
   бриф, теория, шпаргалка, бэклог задач, ситуационная задача (или тикет),
   runbook, контрольный тест в <details> и рефлексия. Интерактив остаётся
   прежним: движки при старте заменяют содержимое контейнера целиком.

   --check (CI) ничего не пишет и падает, если страница разошлась с JSON:
   иначе правка JSON тихо оставит в индексе устаревший текст.

   Запуск: node scripts/build-lab-static.js [--check]
   ========================================================================== */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { readRepo } = require('./lib/read-text');

const ROOT = path.resolve(__dirname, '..');
const CHECK = process.argv.includes('--check');
const START = '<!-- LAB:STATIC:START -->';
const END = '<!-- LAB:STATIC:END -->';

/* Контейнер интерактива и имя JSON-острова для каждого движка. */
const KITS = [
  { data: 'lab-data', root: 'lab-root', engine: 'lab', file: 'assets/lab-kit.js' },
  { data: 'ops-data', root: 'ops-root', engine: 'ops', file: 'assets/ops-kit.js' },
  { data: 'office-data', root: 'office-root', engine: 'office', file: 'assets/office-kit.js' },
];

const esc = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* Текст из JSON может содержать простую разметку (<code>, <strong>) —
   она авторская и полезная, поэтому оставляем известные теги, остальное
   экранируем. Так в страницу не попадёт произвольный HTML из чужого файла. */
const ALLOWED = /^<\/?(code|strong|em|b|i|br|span|sub|sup)\b[^>]*>$/i;
function rich(value) {
  return String(value == null ? '' : value).split(/(<[^>]+>)/).map((chunk) => {
    if (!chunk) return '';
    if (chunk.startsWith('<') && ALLOWED.test(chunk)) return chunk;
    return esc(chunk);
  }).join('');
}

const list = (value) => (Array.isArray(value) ? value : []);
const text = (value) => (typeof value === 'string' ? value.trim() : '');

/* Фазы цикла «Понять → Сделать → Проверить → Разобрать»: старые спринты (1–5)
   схлопнуты в четыре фазы. id и href работ не менялись. */
const SPRINT_TO_PHASE = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
const PHASE_TITLE = { 1: 'Понять', 2: 'Сделать', 3: 'Проверить', 4: 'Разобрать' };
const phaseOf = (sprint) => SPRINT_TO_PHASE[sprint] || 1;

function section(id, title, badge, body) {
  if (!body) return '';
  return '\n<section class="lab-panel lab-static-section" id="' + id + '">' +
    '<div class="lp-head"><h2>' + esc(title) + '</h2>' +
    (badge ? '<span class="flat-badge">' + esc(badge) + '</span>' : '') + '</div>' +
    '<div class="lp-body">' + body + '</div></section>';
}

function brief(cfg) {
  if (!text(cfg.story)) return '';
  const who = text(cfg.who);
  return '<p class="lab-static-who">' + (who ? '<strong>' + esc(who) + '</strong> · ' : '') +
    'бриф практики</p><p>' + rich(cfg.story) + '</p>';
}

function theory(cfg) {
  const blocks = list(cfg.theory);
  if (!blocks.length) return '';
  return blocks.map((block, index) => {
    const body = '<article class="theory-block">' +
      '<h3><span class="theory-num">' + String(index + 1).padStart(2, '0') + '</span> ' +
      esc(text(block.h)) + '</h3>' +
      (text(block.p) ? '<p>' + rich(block.p) + '</p>' : '') +
      (text(block.code) ? '<pre class="lab-codeblock"><code>' + esc(block.code) + '</code></pre>' : '') +
      (text(block.note) ? '<p class="lab-note">⚑ ' + esc(block.note) + '</p>' : '') +
      '</article>';
    return body;
  }).join('');
}

function commands(cfg, engine) {
  const rows = list(cfg.commands).filter((row) => row && (row.cisco || row.linux || row.lo || row.ms));
  if (!rows.length) return '';
  const pair = engine === 'office'
    ? ['LibreOffice', 'Microsoft Office']
    : ['Cisco IOS', 'Linux / ALT'];
  const cells = rows.map((row) => '<tr><td><code>' + esc(row.cisco || row.lo || '—') + '</code></td>' +
    '<td><code>' + esc(row.linux || row.ms || '—') + '</code></td>' +
    '<td>' + rich(row.what || '') + '</td></tr>').join('');
  return '<div class="lab-static-tablewrap"><table class="lab-static-table"><caption>Шпаргалка команд и элементов интерфейса</caption>' +
    '<thead><tr><th scope="col">' + pair[0] + '</th><th scope="col">' + pair[1] + '</th>' +
    '<th scope="col">Что делает</th></tr></thead><tbody>' + cells + '</tbody></table></div>';
}

function reference(cfg) {
  const rows = list(cfg.reference);
  if (!rows.length) return '';
  return '<div class="lab-static-tablewrap"><table class="lab-static-table"><thead><tr>' +
    '<th scope="col">LibreOffice</th><th scope="col">Microsoft Office</th><th scope="col">Назначение</th>' +
    '</tr></thead><tbody>' + rows.map((row) => '<tr><td><code>' + esc(row.lo || '—') + '</code></td>' +
      '<td><code>' + esc(row.ms || '—') + '</code></td><td>' + rich(row.what || '') + '</td></tr>').join('') +
    '</tbody></table></div>';
}

function tasks(cfg) {
  const items = list(cfg.tasks);
  if (!items.length) return '';
  return '<ol class="lab-static-tasks">' + items.map((task) =>
    '<li>' + rich(task.text || task) + '</li>').join('') + '</ol>' +
    '<p class="admin-hint">Задача считается выполненной после реальной работы на оборудовании, ' +
    'в эмуляторе или на виртуальной машине. В интерактиве чек-лист сохраняет прогресс.</p>';
}

function situational(cfg) {
  const item = cfg.situational;
  if (!item) return '';
  return '<p><strong>' + esc(text(item.title) || 'Ситуационная задача') + '.</strong> ' +
    rich(item.text || '') + '</p>' +
    (list(item.deliverables).length ? '<p>Что сдать:</p><ul>' +
      list(item.deliverables).map((d) => '<li>' + rich(d) + '</li>').join('') + '</ul>' : '');
}

function ticket(cfg) {
  const item = cfg.ticket;
  if (!item) return '';
  return '<p><strong>' + esc(text(item.title)) + '</strong></p>' +
    '<p class="lab-static-meta">тип: ' + esc(text(item.type) || '—') +
    ' · приоритет: ' + esc(text(item.priority) || '—') + '</p>' +
    '<p>' + rich(item.text || '') + '</p>' +
    (list(item.deliverables).length ? '<p>Что сдать:</p><ul>' +
      list(item.deliverables).map((d) => '<li>' + rich(d) + '</li>').join('') + '</ul>' : '');
}

function runbook(cfg) {
  const item = cfg.runbook;
  if (!item || !list(item.steps).length) return '';
  return '<p><strong>' + esc(text(item.title) || 'Runbook') + '</strong></p><ol>' +
    list(item.steps).map((step) => '<li>' + rich(step) + '</li>').join('') + '</ol>';
}

/* Тест в статике — только вопросы и варианты, без правильных ответов и
   пояснений: проверить себя можно после получения пропуска (E-004). */
function hubFor(engine) {
  return engine === 'ops' || engine === 'office' ? 'index.html' : 'setpolis.html';
}


/* Навигация по курсу: порядок работ берём из каталога направления. */
const NAV_PREFIX = { setpolis: 'stands/', ops: 'stands/ops/', office: 'stands/office/' };
let NAV = {};
try {
  const { catalog } = require('./lib/stand-catalog');
  for (const universe of catalog()) {
    const prefix = NAV_PREFIX[universe.id] || '';
    for (let i = 0; i < universe.quests.length; i += 1) {
      const quest = universe.quests[i];
      NAV[prefix + quest.href] = {
        prev: universe.quests[i - 1] || null,
        next: universe.quests[i + 1] || null,
        num: i + 1,
        total: universe.quests.length
      };
    }
  }
} catch (error) { NAV = {}; }

function neighbours(rel, engine) {
  const info = NAV[rel];
  if (!info) return '';
  const hub = hubFor(engine) + '#stand-catalog';
  const prev = info.prev
    ? '<a class="lab-next-link" href="' + esc(info.prev.href) + '"><span class="lab-next-kicker">← предыдущая</span><strong>' + esc(info.prev.title) + '</strong></a>'
    : '';
  const next = info.next
    ? '<a class="lab-next-link" href="' + esc(info.next.href) + '"><span class="lab-next-kicker">следующая →</span><strong>' + esc(info.next.title) + '</strong></a>'
    : '';
  return '\n<nav class="lab-next" aria-label="Навигация по курсу">' + prev +
    '<a class="lab-next-link" href="' + hub + '"><span class="lab-next-kicker">работа ' + info.num + ' из ' + info.total + '</span><strong>Все работы курса</strong></a>' +
    next + '</nav>';
}

function quiz(cfg, engine) {
  const items = list(cfg.quiz);
  if (!items.length) return '';
  const questions = items.map((item, index) =>
    '<details class="lab-static-quiz"><summary>Вопрос ' + (index + 1) + '. ' +
      esc(text(item.q)) + '</summary>' +
      (list(item.options).length ? '<ul>' + list(item.options).map((option) =>
        '<li>' + rich(option) + '</li>').join('') + '</ul>' : '') +
      '</details>').join('');
  const cta = '<p><a class="hn-btn hn-btn--accent" data-lab-pass-cta href="' + hubFor(engine) +
    '?return=' + encodeURIComponent(cfg.id + '.html') + '">Получить пропуск и пройти с проверкой</a></p>';
  return questions + cta;
}

function reflection(cfg) {
  const items = list(cfg.reflection);
  if (!items.length) return '';
  return '<ul class="lab-static-reflection">' + items.map((item) =>
    '<li>' + rich(item) + '</li>').join('') + '</ul>';
}

function readOnlyNote(cfg, engine) {
  const hub = hubFor(engine);
  const label = engine === 'ops' ? 'консоль сервисного центра'
    : engine === 'office' ? 'кабинет бюро' : 'кабинет Сетевой лаборатории';
  return '\n<p class="lab-static-note" data-lab-readonly-note hidden><strong>Режим чтения.</strong> ' +
    'Текст работы доступен без профиля, а прогресс, автотесты и сдача появляются после входа: ' +
    '<a href="' + hub + '?return=' + encodeURIComponent(cfg.id + '.html') + '">' + label + '</a>.</p>';
}

function articleRoot(cfg, engine, rel) {
  const badge = [];
  if (text(cfg.sprintTitle)) badge.push('фаза ' + phaseOf(cfg.sprint) + ' · ' + PHASE_TITLE[phaseOf(cfg.sprint)]);
  if (text(cfg.hours)) badge.push(esc(cfg.hours));
  if (text(cfg.coins)) badge.push(esc(cfg.coins) + ' неткоинов');
  const heading = '<header class="lab-static-head"><h2>О работе</h2>' +
    (badge.length ? '<p class="lab-static-meta">' + badge.join(' · ') + '</p>' : '') +
    (text(cfg.lead) ? '<p class="lab-static-lead">' + rich(cfg.lead) + '</p>' : '') +
    '</header>';
  const parts = [
    { id: 'lab-static-brief', title: 'Бриф практики', toc: 'Бриф', badge: '', body: brief(cfg) },
    { id: 'lab-static-theory', title: 'Теория', toc: 'Теория', badge: 'опорный конспект', body: theory(cfg) },
    { id: 'lab-static-commands', title: 'Шпаргалка', toc: 'Шпаргалка', badge: 'команды', body: commands(cfg, engine) + reference(cfg) },
    { id: 'lab-static-tasks', title: 'Бэклог задач', toc: 'Задачи', badge: 'чек-лист', body: tasks(cfg) },
    { id: 'lab-static-situation', title: 'Ситуационная задача', toc: 'Ситуация', badge: '', body: situational(cfg) },
    { id: 'lab-static-ticket', title: 'Заявка', toc: 'Заявка', badge: text(cfg.ticket && cfg.ticket.priority), body: ticket(cfg) },
    { id: 'lab-static-runbook', title: 'Runbook', toc: 'Runbook', badge: '', body: runbook(cfg) },
    { id: 'lab-static-quiz', title: 'Проверь себя', toc: 'Тест', badge: 'контрольный тест', body: quiz(cfg, engine) },
    { id: 'lab-static-reflection', title: 'Рефлексия', toc: 'Рефлексия', badge: '', body: reflection(cfg) }
  ];
  const visible = parts.filter((part) => part.body);
  const sections = visible.map((part) => section(part.id, part.title, part.badge, part.body)).join('');
  const toc = visible.length > 2
    ? '<nav class="lab-toc" aria-label="Разделы работы">' + visible.map((part) => '<a href="#' + part.id + '">' + esc(part.toc) + '</a>').join('') + '</nav>'
    : '';
  return '<article class="lab-static" data-lab-static>' + heading + toc + sections +
    neighbours(rel, engine) + readOnlyNote(cfg, engine) + '</article>';
}

function pages() {
  const acc = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = dir === '.' ? entry.name : dir + '/' + entry.name;
      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && entry.name !== 'assets' && entry.name !== '_site') walk(rel);
      } else if (entry.name.endsWith('.html')) acc.push(rel);
    }
  }('.'));
  return acc;
}

const pending = [];
let touched = 0;
let words = 0;

for (const rel of pages()) {
  let html = readRepo(rel);
  const kit = KITS.find((item) => html.includes('id="' + item.data + '"'));
  if (!kit) continue;

  const island = html.match(new RegExp('<script type="application/json" id="' + kit.data + '">([\\s\\S]*?)</script>'));
  const cfg = JSON.parse(island[1]);

  /* Старый статический блок снимаем перед вставкой нового: сборка идемпотентна. */
  html = html.replace(new RegExp('[ \\t]*' + START + '[\\s\\S]*?' + END + '\\n?', 'g'), '');
  const block = articleRoot(cfg, kit.engine, rel);
  const marker = '<div id="' + kit.root + '"></div>';
  if (!html.includes(marker)) {
    console.error('build-lab-static: нет контейнера #' + kit.root + ' в ' + rel);
    process.exitCode = 1;
    continue;
  }
  /* Порядок на странице фиксирован: «Теория по теме» (мост) → статический
     текст работы → интерактивный `#lab-root`. Статика всегда встаёт вплотную
     к контейнеру, а мост — перед ней (`scripts/lib/related.js` знает про
     LAB:STATIC:START). Любая другая комбинация давала «прыгающие» блоки:
     разметка не менялась, а `--check` обоих шагов расходился при пересборке.
     Отступ берём у самого контейнера — иначе блок, вставленный генератором
     стенда с отступом, после пересборки «съезжал» влево. */
  const at = html.indexOf(marker);
  const lineStart = html.lastIndexOf('\n', at) + 1;
  const indent = /^[ \t]*/.exec(html.slice(lineStart))[0];
  html = html.slice(0, at) + START + block + '\n' + indent + END + '\n' + indent + html.slice(at);
  pending.push([rel, html]);
  touched += 1;
  const visible = block.replace(/<[^>]+>/g, ' ');
  words += (visible.match(/[А-Яа-яЁёA-Za-z]{2,}/g) || []).length;
}

if (CHECK) {
  const stale = pending.filter(([rel, body]) => readRepo(rel) !== body)
    .map(([rel]) => rel);
  if (stale.length) {
    console.error('build-lab-static --check: статика отстала от JSON (' + stale.length + '): ' +
      stale.slice(0, 8).join(', '));
    console.error('Запустите: node scripts/build-lab-static.js');
    process.exit(1);
  }
  console.log('lab-static --check: ' + touched + ' работ совпадают с JSON');
} else {
  for (const [rel, body] of pending) fs.writeFileSync(path.join(ROOT, rel), body);
  console.log('lab-static: ' + touched + ' работ, ~' + Math.round(words / Math.max(touched, 1)) +
    ' слов статического текста в среднем');
}
