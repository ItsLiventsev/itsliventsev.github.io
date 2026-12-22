'use strict';
// Честные числа главной: node scripts/test-stats.js
// Каждое число на главной — не «написано руками», а посчитано scripts/lib/site-stats.js
// и сверено здесь с разметкой, каталогом проектов и справкой по оформлению.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { stats } = require('./lib/site-stats');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const numbers = stats();

/* 1. Плитки героя: четыре числа и их подписи */
const index = read('index.html');
const statsOpen = index.indexOf('<ul class="home-stats"');
const tilesBlock = index.slice(statsOpen, index.indexOf('</ul>', statsOpen));
/* Плитки в разметке могут занимать несколько строк: проверяем каждый <li>
   с числом и подписью, без привязки к пробелам и переносам строк. */
const tiles = [...tilesBlock.matchAll(/<li>\s*<a\b[^>]*href="([^"]+)"[^>]*>\s*<b>(\d+)<\/b>\s*<span>([^<]+)<\/span>\s*<\/a>\s*<\/li>/g)]
  .map(match => ({ href: match[1], value: Number(match[2]), label: match[3].trim() }));
assert.equal(tiles.length, 5, 'в герое ровно пять плиток: числа практики и база знаний, получено ' + tiles.length);
assert.deepEqual(tiles.map(item => item.href).sort(), [...new Set(tiles.map(item => item.href))].sort(),
  'каждая плитка ведёт на свою страницу, без дублей');
for (const item of tiles) {
  assert(item.href.startsWith('/') && item.href.endsWith('.html'), 'плитка «' + item.label + '» должна вести на страницу сайта, а не ' + item.href);
  assert(fs.existsSync(path.join(ROOT, item.href)), 'плитка «' + item.label + '» ведёт на несуществующую страницу ' + item.href);
}

const tile = keyword => {
  const found = tiles.filter(item => item.label.startsWith(keyword));
  assert.equal(found.length, 1, 'в герое ровно одна плитка «' + keyword + '…»');
  return found[0];
};
assert.equal(tile('пространств').value, numbers.universes, 'плитка «пространства» должна совпадать с числом вселенных');
assert.equal(tile('работ').value, numbers.works, 'плитка «работы» должна совпадать со страницами-заданиями');
assert.equal(tile('маршрут').value, numbers.routes, 'плитка «маршруты» должна совпадать со страницами стендов');
assert.equal(tile('термин').value, numbers.terms, 'плитка «термины» должна совпадать со словарём');
assert.equal(tile('заметк').value, numbers.notes, 'плитка «заметки» должна совпадать с базой знаний');

/* 2. Те же числа в текстах рядом: лид практики и ссылка на все маршруты */
const lede = index.match(/(\d+) работ[аы] в трёх пространствах/);
assert(lede, 'в лиде практики должно быть число работ');
assert.equal(Number(lede[1]), numbers.works, 'лид практики расходится со счётом работ');
const routesLink = index.match(/Все маршруты · (\d+)/);
assert(routesLink, 'ссылка «Все маршруты» должна показывать число');
assert.equal(Number(routesLink[1]), numbers.routes, 'ссылка «Все маршруты» расходится со счётом страниц стендов');

/* 3. Хаб пространств и каталог проектов: одно число работ на всех входах */
const standsHub = read('stands/index.html');
assert(standsHub.includes('<span>' + numbers.works + ' практических работ</span>'),
  'хаб учебных пространств расходится с общим числом заданий');

const projects = read('projects.html');
const catalog = projects.match(/(\d+) пространства<\/span>[\s\S]{0,120}?(\d+) работ[а-яё]*<\/span>/);
assert(catalog, 'в каталоге проектов должна быть пара «пространства · работы»');
assert.equal(Number(catalog[1]), numbers.universes, 'каталог проектов расходится с числом вселенных');
assert.equal(Number(catalog[2]), numbers.works, 'каталог проектов расходится с числом работ');

/* 4. Справка по оформлению описывает ровно эти числа */
const references = read('README.md');
const flatReferences = references.replace(/\s+/g, ' ');
const doc = flatReferences.match(/(\d+) пространства, (\d+) работ[а-яё]*, (\d+) маршрута, (\d+) термина/);
assert(doc, 'в README.md должны быть перечислены все четыре числа');
assert.deepEqual(doc.slice(1).map(Number), [numbers.universes, numbers.works, numbers.routes, numbers.terms],
  'README.md разошёлся с реальным счётом');
const notesMention = flatReferences.match(/(\d+) заметки/);
assert(notesMention, 'README.md должен называть число заметок');
assert.equal(Number(notesMention[1]), numbers.notes, 'README.md расходится с числом заметок');
assert(references.includes('scripts/lib/site-stats.js'), 'README.md должен называть модуль, который считает числа');

/* 5. Следов старого числа «42 работы» не осталось ни на сайте, ни в справке.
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
  + numbers.terms + ' термина — разметка совпадает со скриптом');
console.log('Stats (notes): ' + numbers.notes + ' заметки ведут с главной на /blog.html');
