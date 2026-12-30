'use strict';
// Единая оболочка страниц: node scripts/test-tabbar.js
// 5 разделов из assets/data/site-nav.json, мобильный sheet с группами, один активный пункт.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const nav = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/site-nav.json'), 'utf8'));
const SKIP = new Set(['.git', 'node_modules', '_site', 'docs', 'assets', 'repo-site', 'site-audit', 'visual-report']);
const pages = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const rel = dir === '.' ? entry.name : dir + '/' + entry.name;
    if (entry.isDirectory()) walk(rel);
    else if (entry.name.endsWith('.html') && !entry.name.startsWith('yandex_')) pages.push(rel);
  }
})('.');
const PRIMARY = nav.primary.map((x) => x.href);
const MOBILE_GROUP_LINKS = nav.mobileGroups.flatMap((g) => g.links.map((l) => l.href));
function expectedActive(file) {
  if (file === 'stands/index.html') return { href: '/stands/index.html', value: 'page' };
  if (file.startsWith('stands/')) return { href: '/stands/index.html', value: 'true' };
  if (file === 'explainers/index.html') return { href: '/explainers/index.html', value: 'page' };
  if (file.startsWith('explainers/')) return { href: '/explainers/index.html', value: 'true' };
  if (file === 'projects.html') return { href: '/projects.html', value: 'page' };
  if (file.startsWith('projects/')) return { href: '/projects.html', value: 'true' };
  if (file === 'feed.html') return { href: '/feed.html', value: 'page' };
  if (file.startsWith('feed/')) return { href: '/feed.html', value: 'true' };
  if (file === 'articles.html') return { href: '/articles.html', value: 'page' };
  if (file.startsWith('articles/') || file === 'archive.html' || file.startsWith('archive/')) return { href: '/articles.html', value: 'true' };
  return null;
}
let checked = 0;
for (const file of pages) {
  if (file === 'blog.html') continue;
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (!html.includes('class="hn-header')) continue;
  const doc = new JSDOM(html).window.document;
  assert.equal(doc.querySelectorAll('.hn-header').length, 1, file + ': должна быть одна шапка');
  assert.equal(doc.querySelectorAll('.hn-footer').length, 1, file + ': должен быть один подвал');
  const brand = doc.querySelector('.hn-header .hn-brand');
  assert(brand && brand.textContent.trim() === 'itsliventsev', file + ': нет бренда');
  assert(doc.querySelector('[data-hn-theme]') && doc.querySelector('[data-hn-menu-open]'), file + ': нет темы или меню');
  assert(doc.querySelector('.hn-header .site-search-open'), file + ': кнопка поиска должна быть в разметке шапки');
  const navEl = doc.querySelector('.hn-nav'), mobile = doc.querySelector('.hn-mobile');
  const navHrefs = Array.from(navEl.querySelectorAll('a')).map((a) => a.getAttribute('href'));
  assert.deepEqual(navHrefs, PRIMARY, file + ': ПК-меню должно содержать 5 разделов из site-nav.json');
  assert(doc.querySelectorAll('.hn-nav [aria-current]').length <= 1, file + ': >1 активного пункта в nav');
  assert(doc.querySelectorAll('.hn-mobile [aria-current]').length <= 1, file + ': >1 активного пункта в mobile');
  assert(mobile.querySelectorAll('.hn-mobile-group').length === nav.mobileGroups.length, file + ': мобильные группы не совпадают с site-nav.json');
  const mobileLinks = Array.from(mobile.querySelectorAll('.hn-mobile-group a')).map((a) => a.getAttribute('href'));
  assert.deepEqual(mobileLinks, MOBILE_GROUP_LINKS, file + ': ссылки мобильных групп разошлись с site-nav.json');
  assert(mobile.querySelectorAll('a.btn').length === 1, file + ': одна CTA-кнопка в мобильном меню');
  const expected = expectedActive(file);
  if (expected) {
    const link = Array.from(navEl.querySelectorAll('a')).find((a) => a.getAttribute('href') === expected.href);
    assert(link, file + ': нет активной ссылки ' + expected.href);
    assert.equal(link.getAttribute('aria-current'), expected.value, file + ': неверный aria-current у ' + expected.href);
  } else {
    assert.equal(doc.querySelectorAll('.hn-nav [aria-current], .hn-mobile [aria-current]').length, 0, file + ': не должно быть активного пункта');
  }
  checked += 1;
}
for (const file of ['blog.html', 'explainers.html']) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  assert(!html.includes('/assets/shell.js'), file + ': редирект без legacy shell.js');
}
assert(checked >= 150, 'ожидалось не меньше 150 страниц с единой оболочкой, найдено ' + checked);
console.log('Единая оболочка: ' + checked + ' страниц — 5 разделов, поиск в разметке, сайднавигация из site-nav.json');
