'use strict';
// Проверка единого хаба «Статьи, заметки и учебные материалы»: вкладки разделов,
// общий поиск, фильтр по разделу программы, сброс, пустой результат и старый адрес.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('articles.html');
const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/articles.html' });
const { document, Event } = dom.window;

const notes = [...document.querySelectorAll('#notes .art-note')];
assert.equal(notes.length, 3, 'в хабе должны быть три избранные заметки');
assert(notes.every(a => (a.getAttribute('href') || '').startsWith('/archive/')), 'заметки должны вести в архив');
assert(document.querySelector('#notes a[href="/archive.html"]'), 'из раздела заметок должна быть ссылка на весь архив');

const panels = [...document.querySelectorAll('[data-hub-panel]')];
assert.deepEqual(panels.map(p => p.getAttribute('data-hub-panel')).sort(), ['materials', 'notes', 'publications']);
const materials = [...document.querySelectorAll('#materials [data-hub-item]')];
assert(materials.length >= 24, 'в хабе должны быть все учебные материалы');
const allItems = [...document.querySelectorAll('[data-hub-item]')];
assert.equal(allItems.length, materials.length + notes.length + document.querySelectorAll('#pub-list [data-catalog-tags]').length, 'учёт всех карточек хаба');
assert(document.querySelectorAll('[data-hub-tab]').length === 3, 'три вкладки разделов');
assert(document.querySelector('[data-hub-query]'), 'нет общего поиска');
assert(document.querySelector('[data-hub-clear]'), 'нет кнопки очистки поиска');
assert(document.querySelector('[data-hub-section]'), 'нет фильтра по разделу программы');
assert(document.querySelector('[data-hub-status]'), 'нет общей строки статуса');

dom.window.eval(read('assets/articles.js'));
const visible = () => allItems.filter(item => !item.hasAttribute('hidden'));
const panelVisible = name => !document.querySelector(`[data-hub-panel="${name}"]`).hasAttribute('hidden');
const q = document.querySelector('[data-hub-query]');
const sec = document.querySelector('[data-hub-section]');
const clear = document.querySelector('[data-hub-clear]');
const status = document.querySelector('[data-hub-status]');
const storeStatus = document.querySelector('[data-hub-store-status]');

assert(document.body.classList.contains('art-hub-js'), 'скрипт хаба должен включать режим вкладок');
assert(panelVisible('notes') && !panelVisible('publications') && !panelVisible('materials'), 'по умолчанию открыт раздел заметок');
assert.equal(visible().length, allItems.length, 'по умолчанию показаны все материалы');
assert.equal(status.textContent, 'Показано: ' + allItems.length + ' из ' + allItems.length);
assert.equal(storeStatus.textContent, 'Показано: ' + materials.length + ' из ' + materials.length);

document.querySelector('[data-hub-tab="publications"]').dispatchEvent(new Event('click', { bubbles: true }));
assert(panelVisible('publications') && !panelVisible('notes'), 'вкладка переключает раздел');
assert.equal(document.querySelector('[data-hub-tab="publications"]').getAttribute('aria-selected'), 'true');
assert.equal(document.querySelector('[data-hub-tab-link="publications"]').getAttribute('aria-current'), 'true');

document.querySelector('[data-hub-tab="materials"]').dispatchEvent(new Event('click', { bubbles: true }));
assert(panelVisible('materials'), 'вкладка материалов открывает раздел');

q.value = 'DNS';
q.dispatchEvent(new Event('input', { bubbles: true }));
assert(visible().length > 0 && visible().length < allItems.length, 'общий поиск сужает список по всем разделам');
assert.match(status.textContent, /^Найдено: \d+ из \d+$/);
assert.equal(clear.hidden, false, 'кнопка очистки появляется при поиске');
assert(visible().every(el => (el.textContent || '').toLowerCase().includes('dns')), 'поиск оставляет только совпадения');

sec.value = '7';
sec.dispatchEvent(new Event('change', { bubbles: true }));
assert.match(storeStatus.textContent, /^Показано: \d+ из \d+$/);
assert(visible().length > 0 && visible().length <= materials.length, 'фильтр по разделу программы работает');

clear.click();
assert.equal(q.value, '', 'очистка сбрасывает поиск');
assert.equal(sec.value, 'all', 'очистка сбрасывает раздел');
assert.equal(visible().length, allItems.length, 'очистка возвращает все материалы');
assert.equal(clear.hidden, true, 'после сброса очистка скрыта');
assert.equal(status.textContent, 'Показано: ' + allItems.length + ' из ' + allItems.length);

q.value = 'нет такого материала';
q.dispatchEvent(new Event('input', { bubbles: true }));
assert.equal(visible().length, 0, 'пустой поиск скрывает все материалы');
assert.match(status.textContent, /Ничего не найдено/);
assert.equal(document.querySelector('[data-hub-empty="materials"]').hidden, false, 'заглушка видна при пустом результате');
dom.window.close();

const legacy = read('blog.html');
assert(legacy.includes('http-equiv="refresh"') && legacy.includes('/articles.html#notes'), 'старый адрес должен вести в хаб заметок');
assert(legacy.includes('noindex, follow'), 'редирект должен быть noindex, follow');
console.log('Unified hub: ' + notes.length + ' заметок и ' + materials.length + ' материалов, вкладки, общий поиск, раздел, сброс и старый адрес работают');
