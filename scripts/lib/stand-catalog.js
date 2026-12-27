/* ==========================================================================
   Каталог работ — общий источник для разметки и для проверок.

   Списки работ жили только в JS (QUESTS в stands.js, ops-hub.js,
   office-hub.js), поэтому страницы работ не имели ни одной статической
   входящей ссылки: 17 работ были сиротами, а робот не мог пройти от кабинета
   к работе. Здесь те же списки читаются из самих движков (без второй копии),
   чтобы страницы каталогов можно было сверстать статически, а тест — сверить,
   что каждая работа достижима по ссылке.
   ========================================================================== */
'use strict';
const path = require('node:path');
const { readRepo } = require('./read-text');

const ROOT = path.resolve(__dirname, '..', '..');

/* Направление → движок со списком QUESTS и каталог, куда вставляется список. */
const UNIVERSES = [
  {
    id: 'setpolis',
    engine: 'stands.js',
    hrefPrefix: '',
    catalog: 'stands/setpolis.html',
    rootId: 'stand-catalog',
    sprintSource: 'stands.js',
    sprintVar: 'PHASE_STORY',
    title: 'Все работы Сетевой лаборатории',
  },
  {
    id: 'ops',
    engine: 'ops-hub.js',
    hrefPrefix: '',
    catalog: 'stands/ops/index.html',
    rootId: 'stand-catalog',
    sprintSource: 'ops-hub.js',
    sprintVar: 'PHASES',
    title: 'Все работы Серверной лаборатории',
  },
  {
    id: 'office',
    engine: 'office-hub.js',
    hrefPrefix: '',
    catalog: 'stands/office/index.html',
    rootId: 'stand-catalog',
    sprintSource: 'office-hub.js',
    sprintVar: 'PHASES',
    title: 'Все работы Офисной лаборатории',
  },
];

/* QUESTS живёт внутри IIFE движка. Выполнять его целиком в Node нельзя,
   поэтому список достаётся разбором литерала: строки `{ id: '…', … }`
   до закрывающей `];`. Формат одинаковый во всех трёх файлах. */
/* Четыре фазы цикла «Понять → Сделать → Проверить → Разобрать»;
   старые спринты (1–5) схлопнуты в четыре фазы. id и href работ не менялись. */
const SPRINT_TO_PHASE = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
const phaseOf = (sprint) => SPRINT_TO_PHASE[sprint] || 1;

function readQuests(engineFile) {
  const source = readRepo('assets/' + engineFile);
  const start = source.indexOf('var QUESTS = [');
  if (start === -1) throw new Error(engineFile + ': не найден QUESTS');
  const end = source.indexOf('\n  ];', start);
  const block = source.slice(start, end === -1 ? source.length : end);
  const quests = [];
  /* Порядок полей в литералах разный: в stands.js title идёт до href, в
     ops-hub.js — после. Поэтому режем блок на объекты `{ … }` и берём поля
     по отдельности, а не одним регулярным выражением по порядку. */
  for (const chunk of block.split(/\{\s*id:/).slice(1)) {
    const id = (chunk.match(/^\s*'([^']+)'/) || [])[1];
    const sprint = Number((chunk.match(/sprint:\s*(\d+)/) || [])[1]);
    const title = (chunk.match(/title:\s*'([^']+)'/) || [])[1];
    const href = (chunk.match(/href:\s*'([^']+)'/) || [])[1];
    if (!id || !href) continue;
    quests.push({ id, sprint, phase: phaseOf(sprint), title: title || id, href });
  }
  if (!quests.length) throw new Error(engineFile + ': QUESTS не разобран');
  return quests;
}

/* Названия фаз: `var PHASES = { 1: { title: '…' }, … }`. Нужны, чтобы
   статический список группировался по смыслу, а не по номеру. */
function readPhases(engineFile, variable = 'PHASES') {
  const source = readRepo('assets/' + engineFile);
  const start = source.indexOf('var ' + variable + ' = {');
  if (start === -1) return {};
  const block = source.slice(start, source.indexOf('\n  };', start));
  const phases = {};
  for (const match of block.matchAll(/(\d+):\s*\{\s*title:\s*'([^']+)'/g)) {
    phases[Number(match[1])] = match[2];
  }
  return phases;
}

/* Плоский список работ по направления + фазы для подписей. */
function catalog() {
  return UNIVERSES.map((universe) => ({
    ...universe,
    quests: readQuests(universe.engine),
    phases: readPhases(universe.sprintSource, universe.sprintVar || 'PHASES'),
  }));
}

module.exports = { ROOT, UNIVERSES, catalog, readQuests, readPhases };
