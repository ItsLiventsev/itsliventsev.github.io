#!/usr/bin/env node
'use strict';
/* Разово и идемпотентно обновляет шапку всех статических страниц:
   меню логотипа itsliventsev со ссылкой на itsformulyar и плашкой «новое»
   плюс ссылка itsformulyar в мобильной шторке. Генераторы (shell-hn.js,
   build-office.js) выводят ту же разметку из scripts/lib/brand-menu.js.
   Запуск: node scripts/build-brand-menu.js [--check] */
const fs = require('node:fs');
const path = require('node:path');
const { patchHeader, patchFooter } = require('./lib/brand-menu');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', 'node_modules', '_site', '.gigatool', 'repo-site', 'site-audit', 'docs']);
const CHECK = process.argv.includes('--check');

function walk(dir = '.', acc = []) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (dir === '.' && SKIP.has(item.name)) continue;
    const rel = dir === '.' ? item.name : dir + '/' + item.name;
    if (item.isDirectory()) walk(rel, acc);
    else if (item.name.endsWith('.html') && !/^yandex_/.test(item.name)) acc.push(rel);
  }
  return acc;
}

const stale = [];
let patched = 0;
for (const rel of walk()) {
  const file = path.join(ROOT, rel);
  const source = fs.readFileSync(file, 'utf8');
  if (!source.includes('class="hn-header"')) continue;
  const next = patchFooter(patchHeader(source));
  if (next === source) continue;
  stale.push(rel);
  if (!CHECK) {
    fs.writeFileSync(file, next);
    patched += 1;
  }
}

if (CHECK) {
  if (stale.length) {
    console.error('Brand menu --check: шапка отстала на ' + stale.length + ' страницах: ' + stale.slice(0, 10).join(', '));
    process.exitCode = 1;
  } else {
    console.log('Brand menu --check: шапка всех страниц актуальна');
  }
} else {
  console.log('Brand menu: обновлено страниц — ' + patched);
}
