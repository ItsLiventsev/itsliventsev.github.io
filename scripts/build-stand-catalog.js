#!/usr/bin/env node
/* ==========================================================================
   Статический список работ в каталогах направлений: node scripts/build-stand-catalog.js

   Зачем. Списки работ жили только в JS (`QUESTS` в движках), поэтому из
   кабинета нельзя было перейти на работу без JavaScript, а робот видел
   страницы-сироты: у 17 работ не было ни одной входящей ссылки. Здесь тот же
   список (scripts/lib/stand-catalog.js читает движки, второй копии нет)
   вписывается между маркерами STAND:CATALOG:START / END как обычный <ul>
   по фазам цикла «Понять → Сделать → Проверить → Разобрать».
   Интерактивные карточки остаются на месте — это дополнение,
   а не замена: студент видит привычный роадмап.

   --check (CI) падает, если список отстал от движка.

   Запуск: node scripts/build-stand-catalog.js [--check]
   ========================================================================== */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, readRepo } = require('./lib/read-text');
const { catalog } = require('./lib/stand-catalog');

const CHECK = process.argv.includes('--check');
const START = '<!-- STAND:CATALOG:START -->';
const END = '<!-- STAND:CATALOG:END -->';

const esc = (value) => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function render(universe) {
  const groups = new Map();
  for (const quest of universe.quests) {
    if (!groups.has(quest.phase)) groups.set(quest.phase, []);
    groups.get(quest.phase).push(quest);
  }
  const sections = [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([phase, quests]) => {
    const name = universe.phases[phase] || ('фаза ' + phase);
    return '<section class="stand-catalog-group">' +
      '<h3><span class="stand-catalog-num">' + String(phase).padStart(2, '0') + '</span> ' +
      esc(name) + ' <span class="stand-catalog-count">' + quests.length + '</span></h3>' +
      '<ul class="stand-catalog-list">' +
      quests.map((quest) => '<li><a href="' + esc(quest.href) + '">' + esc(quest.title) + '</a></li>').join('') +
      '</ul></section>';
  }).join('');

  return '<nav class="stand-catalog" id="' + universe.rootId + '" aria-labelledby="' + universe.rootId + '-title">' +
    '<details class="stand-catalog-fold" open>' +
    '<summary class="stand-catalog-summary">' +
    '<h2 id="' + universe.rootId + '-title">' + esc(universe.title) + '</h2>' +
    '<span class="stand-catalog-meta">' + universe.quests.length + ' работ · по фазам</span></summary>' +
    '<div class="stand-catalog-groups">' + sections + '</div>' +
    '<p class="stand-catalog-note">Каждая работа открывается без входа в кабинет — прогресс и сдача включатся после получения пропуска.</p>' +
    '</details>' +
    '</nav>';
}

const universes = catalog();
const pending = [];
const works = {};
for (const universe of universes) {
  let html = readRepo(universe.catalog);
  html = html.replace(new RegExp('[ \\t]*' + START + '[\\s\\S]*?' + END + '\\n?', 'g'), '');

  /* Список ставим в конец <main>: он дополняет интерактив, а не спорит с ним
     за первый экран. Если якоря нет — сборка падает, а не молчит. */
  const anchor = '</main>';
  const at = html.lastIndexOf(anchor);
  if (at === -1) throw new Error(universe.catalog + ': нет </main>');
  html = html.slice(0, at) + START + render(universe) + '\n' + END + '\n  ' + html.slice(at);
  pending.push([universe.catalog, html]);
  if (!CHECK) fs.writeFileSync(path.join(ROOT, universe.catalog), html);

  for (const quest of universe.quests) {
    const prefix = universe.id === 'setpolis' ? '' : universe.id + '/';
    works[quest.id] = {
      title: quest.title,
      href: '/stands/' + prefix + quest.href,
      universe: universe.id,
    };
  }
}
/* Компактный указатель работ для персонального CTA «Продолжить» на главной и
   в хабе (E-007): id работы → название и путь. Источник тот же — движки. */
const worksFile = 'assets/data/works.json';
const worksJson = JSON.stringify({ works }, null, 2) + '\n';
const currentWorks = fs.existsSync(path.join(ROOT, worksFile)) ? readRepo(worksFile) : '';
if (!CHECK) fs.writeFileSync(path.join(ROOT, worksFile), worksJson);
else if (currentWorks !== worksJson) pending.push([worksFile, worksJson]);

if (CHECK) {
  const stale = pending.filter(([rel, body]) => readRepo(rel) !== body)
    .map(([rel]) => rel);
  if (stale.length) {
    console.error('build-stand-catalog --check: список отстал от движка: ' + stale.join(', '));
    console.error('Запустите: node scripts/build-stand-catalog.js');
    process.exit(1);
  }
  console.log('stand-catalog --check: ' + pending.length + ' файла совпадают с движками');
} else {
  console.log('stand-catalog: ' + universes.length + ' каталога, ' +
    universes.reduce((sum, u) => sum + u.quests.length, 0) + ' работ в статических списках, works.json обновлён');
}
