'use strict';
// Честные числа сайта: node scripts/test-stats.js
// Числа страниц, стендов и словаря считает scripts/lib/site-stats.js; тест сверяет
// их с каталогом проектов, хабом стендов, справкой README и с тем, что в разметке
// главной ручных счётчиков больше нет — их не нужно обновлять после каждой работы.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { stats } = require('./lib/site-stats');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const numbers = stats();

/* 1. Главная: счётчиков в разметке нет, ни плиток чисел, ни бейджей «N работ».
   Числа работ живут только там, где их считает скрипт (статистика каталогов),
   а не на первом экране. */
const index = read('index.html');
assert(!/class="home-stats"/.test(index), 'на главной не должно быть плиток чисел .home-stats');
assert(!/class="hn-space-count"/.test(index), 'у карточек пространств не должно быть счётчиков .hn-space-count');
for (const pattern of [/\b\d+ работ(?:а|ы)?\b/i, /\b\d+ термина?\b/i, /\b\d+ маршрут(?:а|ов)\b/i, /\b\d+ замет(?:ка|ки|ок)\b/i]) {
  const found = index.match(pattern);
  assert(!found, 'на главной остался ручной счётчик: ' + (found && found[0]));
}
assert(index.includes('class="hn-scroll"'), 'на главной должна быть зацепка прокрутки .hn-scroll');

/* 2. Хаб пространств и каталог проектов: одно число работ на всех входах */
const standsHub = read('stands/index.html');
assert(standsHub.includes('<span>' + numbers.works + ' практических работ</span>'),
  'хаб учебных пространств расходится с общим числом заданий');

const projects = read('projects.html');
const catalog = projects.match(/(\d+) пространства<\/span>[\s\S]{0,120}?(\d+) работ[а-яё]*<\/span>/);
assert(catalog, 'в каталоге проектов должна быть пара «пространства · работы»');
assert.equal(Number(catalog[1]), numbers.universes, 'каталог проектов расходится с числом направлений');
assert.equal(Number(catalog[2]), numbers.works, 'каталог проектов расходится с числом работ');

/* 3. README описывает ровно эти числа */
const references = read('README.md');
assert.equal(numbers.directions, 2, 'site-stats должен считать 2 направления');
assert(references.includes('2 направления'), 'README.md должен называть 2 направления');
const flatReferences = references.replace(/\s+/g, ' ');
const doc = flatReferences.match(/(\d+) пространства, (\d+) работ[а-яё]*, (\d+) маршрута, (\d+) термина/);
assert(doc, 'в README.md должны быть перечислены все четыре числа');
assert.deepEqual(doc.slice(1).map(Number), [numbers.universes, numbers.works, numbers.routes, numbers.terms],
  'README.md разошёлся с реальным счётом');
if (numbers.notes === 0) {
  assert(!/\b\d+ заметки\b/.test(flatReferences), 'README.md содержит устаревшее число заметок');
} else {
  const notesMention = flatReferences.match(/(\d+) заметки/);
  assert(notesMention, 'README.md должен называть число заметок');
  assert.equal(Number(notesMention[1]), numbers.notes, 'README.md расходится с числом заметок');
}
assert(references.includes('scripts/lib/site-stats.js'), 'README.md должен называть модуль, который считает числа');

/* 4. Следов старого числа «42 работы» не осталось ни на сайте, ни в справке.
   Разворот «42 против 41» (редизайн 2027, этап 0): crew-ops.html — служебный
   экран командных операций, а не работа, поэтому честное число — 41. */
const stale = [];
for (const file of ['index.html', 'projects.html', 'README.md']) {
  if (/42 работ/.test(read(file))) stale.push(file);
}
assert.deepEqual(stale, [], 'остались старые числа: ' + stale.join(', '));

const plural = (n, one, few, many) => {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
};
console.log('Stats: ' + numbers.universes + ' пространства, ' + numbers.works + ' '
  + plural(numbers.works, 'работа', 'работы', 'работ') + ', ' + numbers.routes + ' маршрута, '
  + numbers.terms + ' термина — числа сходятся, а на главной ручных счётчиков нет');
console.log('Stats (notes): ' + numbers.notes + ' заметки в базе знаний');
