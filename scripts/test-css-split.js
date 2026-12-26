'use strict';
// Опциональные слои подключаются только там, где нужны: node scripts/test-css-split.js
//
// pages.css — общий слой для всех 140 маршрутов, но слой базы знаний (kn-*)
// нужен лишь ленте и заметкам. Если такой файл подключён на странице без его
// классов, страница платит за чужой CSS; если классы есть, а файла нет —
// страница выглядит сломанной. Проверка держит обе стороны.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

/* sheet → префиксы классов, которые он обслуживает */
const OPTIONAL = {
  'assets/knowledge.css': ['kn-'],
  'assets/articles.css': ['art-'],
  'assets/projects.css': ['prj-'],
  'assets/feed.css': ['fd-'],
  'assets/materials.css': ['mt-']
};

/* Слои, которые обязаны остаться в общем файле: мост нужен и заметкам, и стендам. */
const SHARED = {}; // .rel-* теперь генерируется в knowledge.css и course.css.

const SKIP_DIRS = new Set(['.git', 'node_modules', '__pycache__', '.arena', '_site']);

function pages(dir = '.', acc = []) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (dir === '.' && SKIP_DIRS.has(item.name)) continue;
    const relative = dir === '.' ? item.name : dir + '/' + item.name;
    if (item.isDirectory()) pages(relative, acc);
    else if (item.name.endsWith('.html')) acc.push(relative);
  }
  return acc;
}

const problems = [];
let linked = 0;
let skipped = 0;

for (const [sheet, prefixes] of Object.entries(OPTIONAL)) {
  const base = path.basename(sheet);
  const css = read(sheet);
  /* 1. Слой не должен тянуть чужие классы: иначе общий файл его не отпустит. */
  for (const [sharedSheet, sharedPrefixes] of Object.entries(SHARED)) {
    for (const prefix of sharedPrefixes) {
      if (new RegExp('\\.' + prefix).test(css)) problems.push(base + ' содержит классы .' + prefix + '* из ' + path.basename(sharedSheet));
    }
  }
  if (!prefixes.some((prefix) => css.includes('.' + prefix))) problems.push(base + ' не содержит ни одного класса ' + prefixes.join('/'));

  /* 2. Подключение совпадает с использованием. */
  for (const file of pages()) {
    const source = read(file);
    /* .u-art-* (иллюстрации оболочки) — другой класс, не слой статей: проверяем
       токен класса, а не подстроку «art-» внутри другого имени. */
    const uses = prefixes.some((prefix) => new RegExp('class="(?:[^"]*\\s)?' + prefix).test(source));
    const isLinked = source.includes('/' + sheet);
    if (uses && !isLinked) problems.push(file + ': использует .' + prefixes.join('/') + '* без ' + base);
    if (isLinked && !uses) problems.push(file + ': подключает ' + base + ' без единого класса этого файла');
    if (isLinked) linked += 1;
    if (!uses && !isLinked) skipped += 1;
  }
}

/* 3. Общий слой не должен содержать классы опционального: иначе смысла в разделении нет. */
for (const [sheet, prefixes] of Object.entries(OPTIONAL)) {
  const shared = read('assets/pages.css');
  for (const prefix of prefixes) {
    if (new RegExp('^\\s*\\.' + prefix, 'm').test(shared)) problems.push('pages.css всё ещё содержит .' + prefix + '* — слой ' + path.basename(sheet) + ' не разделён');
  }
}

/* Мост на заметках и стендах: один исходник, две генерируемые копии. */
for (const file of pages()) {
  const html = read(file);
  const uses = /class="[^"]*\brel-/.test(html);
  if (uses && !html.includes('/assets/knowledge.css') && !html.includes('/assets/course.css')) problems.push(file + ': нет стилей моста');
  if (uses && html.includes('/assets/knowledge.css') && html.includes('/assets/course.css')) problems.push(file + ': дублируются слои моста');
}
if (/^\s*\.rel-/m.test(read('assets/pages.css'))) problems.push('мост остался в общем слое');
for (const sheet of ['assets/knowledge.css', 'assets/course.css']) {
  if (!/\.rel-block\b/.test(read(sheet))) problems.push(sheet + ': нет стилей моста');
}

/* Семейные файлы: учитываем и DOM из JS, не только классы в HTML. */
const { parse, classesOf, classUsers, routes } = require('./lib/css-split');
for (const sheet of ['assets/home.css', 'assets/cases.css']) {
  const classes = new Set(parse(read(sheet)).units.flatMap((unit) => [...classesOf(unit.selector)]));
  const users = classUsers(ROOT, classes);
  const audience = new Set();
  for (const name of classes) for (const file of users.get(name) || []) audience.add(file);
  for (const file of routes(ROOT)) {
    const linked = read(file).includes('/' + sheet);
    /* Самостоятельные разделы (главная v21, статьи v23) не подключают общие слои
       кейсов и главной: у них свои токены и своя оболочка. */
    if (sheet === 'assets/cases.css' && /^articles\//.test(file) && read(file).includes('/assets/articles.css')) continue;
    /* Раздел проектов v24 — самостоятельная оболочка на assets/projects.css:
       кейсы и витрина используют свои классы и не грузят общие слои кейсов/главной. */
    if ((sheet === 'assets/cases.css' || sheet === 'assets/home.css') && read(file).includes('/assets/projects.css')) continue;
    if (audience.has(file) && !linked) problems.push(file + ': нужны стили ' + sheet);
    if (!audience.has(file) && linked) problems.push(file + ': лишний слой ' + sheet);
  }
}
// Эти классы рождаются в скриптах хабов, а не в HTML главной.
const shared = read('assets/pages.css');
for (const name of ['feed-list', 'feed-note']) {
  if (!new RegExp('\\.' + name + '\\b').test(shared)) problems.push('.' + name + ': нужен в общем слое для скриптов хабов');
}

assert.deepEqual(problems, [], 'разделение слоёв требует правки:\n  ' + problems.join('\n  '));
console.log('CSS split: ' + linked + ' страниц подключают опциональные слои, ' + skipped + ' обходятся общим pages.css');
