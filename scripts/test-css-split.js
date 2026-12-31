'use strict';
// Страницы подключают только активные слои из design-code.json и только те,
// чьи уникальные классы реально используются. Удалённые общие слои запрещены.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const code = require('../design-code.json');
const core = code.canonicalCss;
const pageLayers = Object.values(code.pageLayers);
const ACTIVE = new Set(pageLayers);
const BUNDLES = code.bundles || {};
const BUNDLE_KEYS = new Set(Object.keys(BUNDLES));
const OPTIONAL = pageLayers.filter((file) => file !== core && file !== code.pageLayers.search);
const { parse, classesOf, routes, classUsers } = require('./lib/css-split');

const sheetClasses = new Map(OPTIONAL.map((sheet) => [
  sheet,
  new Set(parse(read(sheet)).units.flatMap((unit) => [...classesOf(unit.selector)]))
]));
const owners = new Map();
for (const [sheet, classes] of sheetClasses) {
  for (const name of classes) {
    if (!owners.has(name)) owners.set(name, new Set());
    owners.get(name).add(sheet);
  }
}
const usersBySheet = new Map();
for (const sheet of OPTIONAL) {
  const unique = new Set([...sheetClasses.get(sheet)].filter((name) => owners.get(name).size === 1));
  const users = classUsers(ROOT, unique);
  const audience = new Set();
  for (const set of users.values()) for (const file of set) audience.add(file);
  usersBySheet.set(sheet, audience);
}

const problems = [];
let linked = 0;
let skipped = 0;
for (const file of routes(ROOT)) {
  const html = read(file);
  if (/http-equiv="refresh"/i.test(html) || /(^|\/)yandex_[^/]+\.html$/.test(file)) continue;
  const rawSheets = new Set([...html.matchAll(/assets\/([\w.-]+\.css)/g)].map((m) => 'assets/' + m[1]));
  const linkedSheets = new Set(rawSheets);
  for (const [bundle, members] of Object.entries(BUNDLES)) {
    if (!rawSheets.has(bundle)) continue;
    if (!fs.existsSync(path.join(ROOT, bundle))) problems.push(file + ': нет файла бандла ' + bundle);
    for (const member of members) {
      if (!ACTIVE.has(member)) problems.push(file + ': бандл ' + bundle + ' содержит слой вне design-code.json — ' + member);
      if (rawSheets.has(member)) problems.push(file + ': подключает ' + member + ' отдельно от бандла ' + bundle);
      linkedSheets.add(member);
    }
  }
  for (const sheet of rawSheets) if (!ACTIVE.has(sheet) && !BUNDLE_KEYS.has(sheet)) problems.push(file + ': подключает слой вне design-code.json — ' + sheet);
  if (!linkedSheets.has(core)) problems.push(file + ': не подключает ядро ' + core);
  if (html.includes('/' + code.pageLayers.search) && !html.includes('/assets/global-search.js')) problems.push(file + ': global-search.css без global-search.js');

  for (const sheet of OPTIONAL) {
    const isLinked = linkedSheets.has(sheet);
    const uses = usersBySheet.get(sheet).has(file);
    if (isLinked && !uses) problems.push(file + ': подключает ' + sheet + ' без уникальных классов этого слоя');
    if (isLinked) linked += 1;
  }
  if (![...OPTIONAL].some((sheet) => linkedSheets.has(sheet))) skipped += 1;
}

assert.deepEqual(problems, [], 'разделение слоёв требует правки:\n  ' + problems.slice(0, 40).join('\n  '));
console.log(`CSS split: ${linked} подключений опциональных слоёв, ${skipped} страниц только на ядре и поиске`);
