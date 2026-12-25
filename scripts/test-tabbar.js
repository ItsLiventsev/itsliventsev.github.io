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


function findNavLink(container, href) {
  if (!container) return null;
  return Array.from(container.querySelectorAll('a')).find(a => a.getAttribute('href') === href) || null;
}

function currentLinks(container) {
  return container ? Array.from(container.querySelectorAll('[aria-current]')) : [];
}

function sectionExpectation(file) {
  if (file === 'stands/index.html') return { nav: null, mobile: { href: '/stands/index.html', value: 'page' } };
  if (['stands/office/index.html', 'stands/ops/index.html', 'stands/setpolis.html', 'stands/ai/index.html'].includes(file)) {
    const href = '/' + file;
    return { nav: { href, value: 'true' }, mobile: { href, value: 'true' } };
  }
  if (file.startsWith('stands/')) return { nav: { href: '/stands/index.html', value: 'true' }, mobile: { href: '/stands/index.html', value: 'true' } };
  if (file === 'articles.html') return { nav: { href: '/articles.html', value: 'page' }, mobile: { href: '/articles.html', value: 'page' } };
  if (file.startsWith('articles/')) return { nav: { href: '/articles.html', value: 'true' }, mobile: { href: '/articles.html', value: 'true' } };
  if (file === 'explainers/index.html') return { nav: { href: '/explainers/index.html', value: 'page' }, mobile: { href: '/explainers/index.html', value: 'page' } };
  if (file.startsWith('explainers/')) return { nav: { href: '/explainers/index.html', value: 'true' }, mobile: { href: '/explainers/index.html', value: 'true' } };
  if (file === 'projects.html') return { nav: { href: '/projects.html', value: 'page' }, mobile: { href: '/projects.html', value: 'page' } };
  if (file.startsWith('projects/')) return { nav: { href: '/projects.html', value: 'true' }, mobile: { href: '/projects.html', value: 'true' } };
  if (file === 'archive.html') return { nav: { href: '/articles.html', value: 'true' }, mobile: { href: '/archive.html', value: 'page' }, noCurrent: { mobile: '/articles.html' } };
  if (file.startsWith('archive/')) return { nav: { href: '/articles.html', value: 'true' }, mobile: { href: '/archive.html', value: 'true' }, noCurrent: { mobile: '/articles.html' } };
  return null;
}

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
  const nav = doc.querySelector('.hn-nav'), mobile = doc.querySelector('.hn-mobile');
  assert(currentLinks(nav).length <= 1, file + ': в .hn-nav больше одного aria-current');
  assert(currentLinks(mobile).length <= 1, file + ': в .hn-mobile больше одного aria-current');
  const expected = sectionExpectation(file);
  if (expected) {
    for (const [label, container] of [['.hn-nav', nav], ['.hn-mobile', mobile]]) {
      const spec = label === '.hn-nav' ? expected.nav : expected.mobile;
      if (!spec) continue;
      const link = findNavLink(container, spec.href);
      if (link) {
        assert.equal(link.getAttribute('aria-current'), spec.value, file + ': ' + label + ' ' + spec.href + ' должен иметь aria-current="' + spec.value + '"');
      } else if (label === '.hn-mobile' || file !== 'stands/index.html') {
        assert.fail(file + ': в ' + label + ' нет ссылки ' + spec.href);
      }
    }
    if (expected.noCurrent) {
      const link = findNavLink(mobile, expected.noCurrent.mobile);
      if (link) assert.equal(link.getAttribute('aria-current'), null, file + ': ссылка ' + expected.noCurrent.mobile + ' не должна быть текущей');
    }
  }
  checked += 1;
}
for (const file of ['blog.html', 'explainers.html']) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  assert(!html.includes('/assets/shell.js'), file + ': редирект без legacy shell.js');
}
assert(checked >= 70, 'ожидалось не меньше 70 страниц с единой оболочкой, найдено ' + checked);
console.log('Единая оболочка: ' + checked + ' страниц — одна шапка hn-header, один подвал hn-footer, aria-current разделов согласован');
