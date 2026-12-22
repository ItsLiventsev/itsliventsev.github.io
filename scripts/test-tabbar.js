'use strict';
// Один сценарий мобильной навигации: node scripts/test-tabbar.js
// Таббар на всех страницах — один и тот же (пять пунктов, одна активная метка),
// а собственная шапка стендов не превращается во вторую навигацию: на телефоне
// подбар скрыт, и его ссылки приходят в меню группой «Раздел стендов».
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(ROOT, 'assets/shell.js'), 'utf8');
const TABS = ['Обзор', 'Обучение', 'Проекты', 'Блог', 'Статьи'];

function render(file, url) {
  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, file), 'utf8'), {
    url: 'https://site.test' + url, runScripts: 'outside-only', pretendToBeVisual: true
  });
  const window = dom.window;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.eval(shell);
  return window.document;
}
const tabs = doc => [...doc.querySelectorAll('.ui-tabbar a')].map(link => link.textContent.trim());
const current = doc => [...doc.querySelectorAll('.ui-tabbar a[aria-current="page"]')].map(link => link.textContent.trim());
const group = (doc, caption) => [...doc.querySelectorAll('.ui-drawer-group')]
  .find(node => node.querySelector('.ui-drawer-caption')?.textContent === caption);
const hrefs = node => [...node.querySelectorAll('a')].map(link => link.getAttribute('href'));

/* 1. Стенд: та же панель, что и на сайте, плюс разделы вселенной в меню */
const stand = render('stands/lab-vlan-cisco.html', '/stands/lab-vlan-cisco.html');
assert.deepEqual(tabs(stand), TABS, 'таббар стенда должен совпадать с общим: ' + tabs(stand).join(', '));
assert.deepEqual(current(stand), ['Обучение'], 'на стенде активен пункт «Обучение»');
assert.equal(stand.querySelectorAll('.ui-tabbar').length, 1, 'таббар на странице ровно один');
assert.equal(stand.querySelector('.ui-tabbar').getAttribute('aria-label'), 'Быстрая навигация',
  'у таббара должно быть имя для скринридера');

const subbar = stand.querySelector('.ui-subbar');
assert(subbar && subbar.hasAttribute('data-ui-subbar'), 'подбар раздела должен быть помечен data-ui-subbar');
const subbarLinks = [...subbar.querySelectorAll('a')];
assert(subbarLinks.length >= 5, 'в подбаре мало ссылок раздела: ' + subbarLinks.length);
const standGroup = group(stand, 'Раздел стендов');
assert(standGroup, 'в меню стенда нет группы «Раздел стендов»');
assert.deepEqual(hrefs(standGroup), hrefs(subbar), 'меню должно повторять ссылки подбара один в один');
assert(group(stand, 'Разделы') && group(stand, 'Практика') && group(stand, 'Сетевые ресурсы') && group(stand, 'Ещё'),
  'общие группы меню должны остаться рядом');
assert(hrefs(group(stand, 'Разделы')).includes('/archive.html')
  && hrefs(group(stand, 'Разделы')).includes('/faq.html'),
  'разделы, скрытые на узкой desktop-шапке, остаются доступны из меню');
const responsiveShell = fs.readFileSync(path.join(ROOT, 'assets/base.css'), 'utf8');
const compactNav = responsiveShell.slice(responsiveShell.indexOf('@media (max-width: 1180px)'), responsiveShell.indexOf('@media (max-width: 1080px)'));
assert(compactNav.includes('.ui-navlink:nth-last-child(-n+2) { display: none; }')
  && compactNav.includes('.ui-menu-open { display: inline-flex; }'),
  'кнопка полного меню должна появляться одновременно со скрытием последних пунктов навигации');
const resourceGroup = group(stand, 'Сетевые ресурсы');
assert.deepEqual(hrefs(resourceGroup), [
  'https://itsliventsev.github.io/netsys_trainer/',
  'https://itsliventsev.github.io/netsys_drive/'
], 'общая оболочка должна открывать оба внешних учебных ресурса');
for (const link of resourceGroup.querySelectorAll('a')) {
  assert.equal(link.target, '_blank', 'внешний ресурс открывается отдельно');
  assert(link.rel.includes('noopener'), 'внешняя вкладка защищена noopener');
  assert(link.querySelector('span[aria-hidden="true"]')?.textContent === '↗',
    'внешний ресурс визуально отмечен стрелкой наружу');
  assert(link.querySelector('.sr-only')?.textContent.includes('новой вкладке'),
    'внешнее открытие должно быть объявлено скринридеру');
}
assert(stand.querySelector('.ui-drawer-link[href="/stands/index.html"] span[aria-hidden="true"]')?.textContent === '→',
  'внутренняя навигация должна показывать внутреннюю стрелку, не внешний ↗');
assert(!subbar.querySelector('.st-nav-admin'), 'служебную ссылку «преподавателю» в меню не тащим');

/* 2. Остальные страницы: тот же таббар, без группы стендов */
for (const [file, url, expected] of [
  ['index.html', '/', 'Обзор'],
  ['blog/kn-vlan.html', '/blog/kn-vlan.html', 'Блог'],
  ['faq.html', '/faq.html', ''],
  ['sitemap.html', '/sitemap.html', ''],
  ['stands/index.html', '/stands/index.html', 'Обучение']
]) {
  const doc = render(file, url);
  assert.deepEqual(tabs(doc), TABS, url + ': таббар должен быть одинаковым на всём сайте');
  assert.deepEqual(current(doc), expected ? [expected] : [], url + ': активный пункт — ' + (expected || 'нет'));
  assert.equal(group(doc, 'Раздел стендов'), undefined, url + ': группы стендов здесь быть не должно');
}

/* Разделы со своей оболочкой (главная v21, статьи v23) строят шапку, меню и
   таббар сами: shell.js для них выключается. У них тот же набор навигации. */
for (const [file, url, active] of [
  ['articles.html', '/articles.html', 'Статьи'],
  ['articles/praktiko-orientirovannoe-obuchenie-i-trudoustroystvo-vypusknikov.html', '/articles/praktiko-orientirovannoe-obuchenie-i-trudoustroystvo-vypusknikov.html', 'Статьи']
]) {
  const doc = render(file, url);
  assert.equal(doc.querySelectorAll('.ui-masthead').length, 0, url + ': чужая шапка shell.js не должна ставиться');
  const own = [...doc.querySelectorAll('.art-nav a')].map(link => link.textContent.trim());
  assert.deepEqual(own, ['Главная', 'Заметки', 'Проекты', 'Статьи', 'Объяснения'], url + ': своя навигация раздела потеряна');
  assert.equal(doc.querySelector('.art-nav a[aria-current="page"]').textContent.trim(), active, url + ': активный пункт раздела');
  assert(doc.querySelector('[data-art-theme]') && doc.querySelector('[data-art-menu-open]'), url + ': нет переключателя темы или меню');
}

/* Раздел проектов v24: витрина, кейсы, объяснения, словарь и архив — тоже своя
   оболочка (.prj-page). Общий shell.js им ничего не строит, навигация — .prj-nav. */
for (const [file, url, active] of [
  ['projects.html', '/projects.html', 'Проекты'],
  ['projects/navigation.html', '/projects/navigation.html', 'Проекты'],
  ['projects/esports.html', '/projects/esports.html', 'Проекты'],
  ['explainers.html', '/explainers.html', 'Объяснения'],
  ['stands/glossary.html', '/stands/glossary.html', 'Словарь'],
  ['archive.html', '/archive.html', '']
]) {
  const doc = render(file, url);
  assert.equal(doc.querySelectorAll('.ui-masthead').length, 0, url + ': чужая шапка shell.js не должна ставиться');
  const own = [...doc.querySelectorAll('.prj-nav a')].map(link => link.textContent.trim());
  assert.deepEqual(own, ['Главная', 'Заметки', 'Проекты', 'Статьи', 'Объяснения', 'Словарь'], url + ': своя навигация раздела потеряна');
  const current = doc.querySelector('.prj-nav a[aria-current="page"]');
  assert.equal(current ? current.textContent.trim() : '', active, url + ': активный пункт раздела');
  assert(doc.querySelector('[data-prj-theme]') && doc.querySelector('[data-prj-menu-open]'), url + ': нет переключателя темы или меню');
}

/* 3. Разметка страниц не дублирует панель: её строит только оболочка */
const pages = fs.readdirSync(ROOT).filter(name => name.endsWith('.html'));
for (const name of pages) {
  assert(!fs.readFileSync(path.join(ROOT, name), 'utf8').includes('class="ui-tabbar"'),
    name + ': таббар захардкожен в разметке, его собирает shell.js');
}

console.log('Tabbar: five destinations, one current mark, stand sections fold into the menu OK');
