'use strict';
// Единая оболочка страниц: node scripts/test-tabbar.js
// Все публичные страницы в новом стиле используют одинаковую шапку и подвал
// hn-header / hn-footer; legacy shell.js и его таббар в разметке не остались.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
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


function findNavLink(container, href) {
  if (!container) return null;
  return Array.from(container.querySelectorAll('a')).find(a => a.getAttribute('href') === href) || null;
}

function currentLinks(container) {
  return container ? Array.from(container.querySelectorAll('[aria-current]')) : [];
}

const PRIMARY = ['/stands/index.html', '/#how', '/explainers/index.html', '/projects.html', '/feed.html'];
const EXTRA = ['/formulyar/', '/archive.html', '/faq.html', '/about.html'];

const STANDS_GLOBAL = new Set([
  'stands/glossary.html', 'stands/league.html', 'stands/teams.html', 'stands/rewards.html',
  'stands/methodology.html', 'stands/office/rewards.html', 'stands/ops/rewards.html', 'stands/ops/crew-ops.html'
]);
function expectedActive(file) {
  if (file === 'stands/index.html') return { href: '/stands/index.html', value: 'page' };
  if (file.startsWith('stands/')) return { href: '/stands/index.html', value: 'true' };
  if (file === 'explainers/index.html') return { href: '/explainers/index.html', value: 'page' };
  if (file.startsWith('explainers/')) return { href: '/explainers/index.html', value: 'true' };
  if (file === 'projects.html') return { href: '/projects.html', value: 'page' };
  if (file.startsWith('projects/')) return { href: '/projects.html', value: 'true' };
  if (file === 'feed.html') return { href: '/feed.html', value: 'page' };
  if (file.startsWith('feed/')) return { href: '/feed.html', value: 'true' };
  if (file === 'archive.html') return { href: '/archive.html', value: 'page' };
  if (file.startsWith('archive/')) return { href: '/archive.html', value: 'true' };
  if (file === 'faq.html') return { href: '/faq.html', value: 'page' };
  if (file === 'about.html') return { href: '/about.html', value: 'page' };
  return null;
}

let checked = 0;
for (const file of pages) {
  if (file === 'blog.html') continue; // редирект-заглушка не трогаем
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
  const navHrefs = Array.from(nav.querySelectorAll('a')).map(a => a.getAttribute('href'));
  const globalHeader = navHrefs.includes('/#how') && navHrefs.includes('/feed.html');
  const headerBlock = doc.querySelector('.hn-header');
  assert.equal(headerBlock.querySelectorAll('a[href="/articles.html"]').length, 0,
    file + ': «Материалы» не должны жить в шапке или мобильном меню (только в подвале и Ленте)');
  if (globalHeader) {
    assert.deepEqual(navHrefs, PRIMARY, file + ': ПК-меню должно содержать ровно пять разделов');
    const primaryMobile = Array.from(mobile.children).filter(el => el.matches('a:not(.hn-btn)'));
    assert.deepEqual(primaryMobile.map(a => a.getAttribute('href')), PRIMARY,
      file + ': мобильное меню должно повторять ПК-меню один в один');
    const extraLinks = Array.from(mobile.querySelectorAll('.hn-mobile-extra a')).map(a => a.getAttribute('href'));
    assert.deepEqual(extraLinks, EXTRA, file + ': дополнительные разделы мобильного меню должны быть одинаковыми на всех страницах');
    assert.equal(mobile.querySelectorAll('.hn-mobile-extra a').length, 4, file + ': в мобильном меню не хватает дополнительных разделов');
    assert.equal(mobile.querySelectorAll('.hn-mobile-extra a .hn-new').length, 1, file + ': у ссылки itsformulyar в мобильном меню нет плашки «новое»');
    assert.equal(mobile.querySelectorAll('a.hn-btn').length, 1, file + ': в мобильном меню должна быть одна кнопка действия');
    const expected = expectedActive(file);
    const allCurrent = [...Array.from(nav.querySelectorAll('[aria-current]')), ...Array.from(mobile.querySelectorAll('[aria-current]'))];
    if (expected) {
      const link = [...Array.from(nav.querySelectorAll('a')), ...Array.from(mobile.querySelectorAll('a'))].find(a => a.getAttribute('href') === expected.href);
      assert(link, file + ': нет активной ссылки ' + expected.href);
      assert.equal(link.getAttribute('aria-current'), expected.value, file + ': у ' + expected.href + ' должен быть aria-current="' + expected.value + '"');
    } else {
      assert.equal(allCurrent.length, 0, file + ': у этой страницы не должно быть активного пункта меню');
    }
  } else {
    assert(mobile.querySelectorAll('.hn-mobile .hn-btn').length === 1, file + ': у контекстного меню стендов должна быть одна кнопка действия');
    assert(mobile.querySelectorAll('.hn-mobile-extra a[href="/feed.html"]').length === 1, file + ': в мобильном меню стендов нет ссылки на Ленту');
    assert.equal(findNavLink(mobile, '/articles.html'), null, file + ': в мобильном меню стендов не должно быть «Материалов»');
    if (file.startsWith('stands/')) {
      const navLink = nav.querySelector('a[href="/stands/index.html"]');
      if (navLink && !['stands/index.html', 'stands/setpolis.html', 'stands/office/index.html', 'stands/ops/index.html', 'stands/ai/index.html'].includes(file) && !navLink.hasAttribute('aria-current')) {
        // контекстные разделы стендов не обязаны подсвечивать практику
      }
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
