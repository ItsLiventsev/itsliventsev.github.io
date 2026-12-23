'use strict';
// Единая оболочка страниц: node scripts/test-tabbar.js
// Все публичные страницы в новом стиле используют одинаковую шапку и подвал
// hn-header / hn-footer; legacy shell.js и его таббар в разметке не остались.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', 'node_modules', '_site', 'docs', 'assets']);
const pages = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const rel = dir === '.' ? entry.name : dir + '/' + entry.name;
    if (entry.isDirectory()) walk(rel);
    else if (entry.name.endsWith('.html') && !entry.name.startsWith('yandex_')) pages.push(rel);
  }
})('.');

let checked = 0;
for (const file of pages) {
  if (file === 'its.html' || file === 'blog.html') continue; // медиа и его редирект не трогаем
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (!html.includes('class="hn-header')) continue;
  const doc = new JSDOM(html).window.document;
  assert.equal(doc.querySelectorAll('.hn-header').length, 1, file + ': должна быть ровно одна шапка hn-header');
  assert.equal(doc.querySelectorAll('.hn-footer').length, 1, file + ': должен быть ровно один подвал hn-footer');
  const brand = doc.querySelector('.hn-header .hn-brand');
  assert(brand && brand.textContent.trim() === 'itsliventsev', file + ': нет бренда в шапке');
  assert(doc.querySelectorAll('.hn-header .hn-nav a').length >= 4, file + ': в шапке мало пунктов навигации');
  assert(doc.querySelector('[data-hn-theme]') && doc.querySelector('[data-hn-menu-open]'), file + ': нет переключателя темы или меню');
  assert(!html.includes('class="ui-tabbar"'), file + ': таббар не должен быть захардкожен');
  assert(!html.includes('/assets/shell.js'), file + ': legacy shell.js не должен подключаться');
  checked += 1;
}
for (const file of ['blog.html', 'explainers.html']) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  assert(!html.includes('/assets/shell.js'), file + ': редирект без legacy shell.js');
}
assert(checked >= 70, 'ожидалось не меньше 70 страниц с единой оболочкой, найдено ' + checked);
console.log('Единая оболочка: ' + checked + ' страниц — одна шапка hn-header, один подвал hn-footer, без legacy shell.js');
