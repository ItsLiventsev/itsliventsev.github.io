'use strict';
/* Критический CSS главной: node scripts/build-critical-css.js [--check]

   Два контракта:
   - главная v19 «Графит и лайм» — первый экран лежит в разметке между маркерами
     «КРИТИЧЕСКИЕ СТИЛИ», остальные стили (assets/home-v19.css) подключены
     отложенно с noscript-фолбэком; скрипт проверяет этот каркас;
   - прежняя схема (маркеры CRITICAL:START/END) — синхронный каркас собирается
     из tokens.css и правил героя pages.css/home.css, без ручной второй копии. */
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('./lib/css-split');
const { readRepo } = require('./lib/read-text');
const { minifyCss } = require('./lib/minify-css');
const root = path.resolve(__dirname, '..');
const read = (file) => readRepo(file);
const start = '<!-- CRITICAL:START -->';
const end = '<!-- CRITICAL:END -->';
const file = path.join(root, 'index.html');
const html = readRepo('index.html');

function checkV19(source) {
  const v19start = source.indexOf('<!-- КРИТИЧЕСКИЕ СТИЛИ:START -->');
  const v19end = source.indexOf('<!-- КРИТИЧЕСКИЕ СТИЛИ:END -->');
  const block = source.slice(v19start, v19end);
  const problems = [];
  if (v19end < v19start) problems.push('повреждены маркеры критических стилей главной v19');
  if (!/body\.hn\s*\{/.test(block) || !/\.hn-hero\s*\{/.test(block) || !/\.hn-hero-title\s*\{/.test(block)) {
    problems.push('в критическом каркасе нет базовых токенов или первого экрана (.hn-hero)');
  }
  if (!/<link rel="stylesheet" href="\/assets\/home-v19\.css\?v=[^" ]+" media="print" onload="this\.media='all'">/.test(source)) {
    problems.push('home-v19.css должен подключаться отложенно (media="print" + onload)');
  }
  if (!/<noscript><link rel="stylesheet" href="\/assets\/home-v19\.css\?v=[^" ]+"><\/noscript>/.test(source)) {
    problems.push('у home-v19.css нет noscript-фолбэка');
  }
  if (problems.length) {
    console.error('Критический каркас главной v19 требует правки:\n  ' + problems.join('\n  '));
    process.exitCode = 1;
  } else {
    console.log('Критический CSS главной v19: первый экран в разметке, остальные стили отложены с фолбэком');
  }
}

function heroRules(asset) {
  const units = parse(read(asset)).units;
  const selected = units.filter(({ selector }) => /\.home-(?:hero|lede|actions|stats|roles|role|stage|orb|orbit|core|float|chip|paths|path)(?:\b|-)/.test(selector));
  if (!selected.length) throw new Error(asset + ': не найдены правила героя');
  return selected.map(({ selector, body, wrappers }) =>
    wrappers.map((wrapper) => wrapper + ' {\n').join('') + selector + ' {' + body + '}\n' + ' }\n'.repeat(wrappers.length)
  ).join('\n');
}

function buildLegacy(source) {
  const css = read('assets/tokens.css') + '\n' + heroRules('assets/pages.css') + '\n' + heroRules('assets/home.css');
  if (/<\/style/i.test(css)) throw new Error('небезопасный текст внутри критического CSS');
  const block = start + '\n<style id="critical-home">\n' + minifyCss(css) + '\n</style>\n' + end;
  const from = source.indexOf(start), to = source.indexOf(end);
  if ((from < 0) !== (to < 0) || (from >= 0 && (to < from || source.indexOf(start, from + 1) !== -1 || source.indexOf(end, to + 1) !== -1))) throw new Error('повреждены маркеры критического CSS');
  let next;
  if (from < 0) {
    const anchor = '<link rel="stylesheet" href="/assets/tokens.css';
    const pos = source.indexOf(anchor);
    if (pos < 0) throw new Error('нет ссылки на токены');
    next = source.slice(0, pos) + block + '\n' + source.slice(pos);
  } else next = source.slice(0, from) + block + source.slice(to + end.length);
  // Фоновая загрузка не должна лишать страницу оформления без JavaScript.
  for (const name of ['tokens', 'pages', 'home']) {
    const escaped = name + '\\.css';
    const asyncLink = new RegExp('<link rel="stylesheet" href="/assets/' + escaped + '\\?v=[^" ]+" media="print" onload="this\\.media=\'all\'">');
    const fallback = new RegExp('<noscript><link rel="stylesheet" href="/assets/' + escaped + '\\?v=[^" ]+"></noscript>');
    if (!asyncLink.test(next) || !fallback.test(next)) throw new Error(name + ': нужны отложенная загрузка и noscript-фолбэк');
  }
  if (source !== next) {
    if (process.argv.includes('--check')) { console.error('Критический CSS устарел: node scripts/build-critical-css.js'); process.exitCode = 1; }
    else { fs.writeFileSync(file, next); console.log('Критический CSS главной обновлён'); }
  } else console.log('Критический CSS главной совпадает с исходниками');
}

if (html.includes('<!-- КРИТИЧЕСКИЕ СТИЛИ:START -->')) checkV19(html);
else buildLegacy(html);
