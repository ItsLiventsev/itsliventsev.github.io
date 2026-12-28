'use strict';
// Проверка каталога «Материалы» (articles.html): 25 карточек, поиск, фильтр по
// разделу программы, пустое состояние, сброс и якоря переезда заметок в «Ленту».
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('articles.html');
const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/articles.html' });
const { document, Event } = dom.window;

const items = [...document.querySelectorAll('[data-materials-item]')];
assert.equal(items.length, 25, 'в каталоге материалов должно быть 25 карточек');
const groups = [...document.querySelectorAll('[data-materials-group]')];
assert.equal(groups.length, 15, 'должно быть 15 разделов программы');
assert(items.every((item) => item.querySelector('a[target="_blank"][rel="noopener"]')), 'каждая карточка ведёт во внешний PDF в новой вкладке');
assert(document.querySelector('#materials'), 'нет якоря #materials');
assert(document.querySelector('#notes'), 'старый якорь #notes должен остаться');
assert(document.querySelector('#publications'), 'старый якорь #publications должен остаться');
assert(document.querySelector('a[href="/feed.html"]'), 'со страницы материалов должна быть ссылка на Ленту');
assert(!document.querySelector('[data-hub-panel]'), 'вкладки старого хаба должны быть убраны');
assert(document.querySelector('[data-materials-query]'), 'нет поиска');
assert(document.querySelector('[data-materials-clear]'), 'нет кнопки очистки');
assert(document.querySelector('[data-materials-section]'), 'нет фильтра по разделу');
assert(document.querySelector('[data-materials-status]'), 'нет строки статуса');
assert(document.querySelector('[data-materials-empty]'), 'нет заглушки пустого результата');
assert(document.querySelectorAll('[data-materials-save]').length === 25, 'у каждого материала должна быть кнопка «Сохранить офлайн»');
assert(items.every((item) => item.querySelector('.mt-history summary') && /обновлено 2026-12-26/.test(item.textContent)), 'у карточек нет отметки «обновлено» и истории');
assert(document.querySelector('[data-materials-id="material-01"] .mt-work-link'), 'у материала нет связи с работами стендов');
assert(document.querySelector('[data-site-search-open]'), 'нет кнопки единого поиска по материалам, словарю и объяснениям');
assert(document.querySelector('[data-materials-global-hint]'), 'нет подсказки сквозного поиска по сайту');

dom.window.eval(read('assets/materials.js'));
const visible = () => items.filter((item) => !item.hidden);
const visibleGroups = () => groups.filter((group) => !group.hidden);
const query = document.querySelector('[data-materials-query]');
const section = document.querySelector('[data-materials-section]');
const clear = document.querySelector('[data-materials-clear]');
const status = document.querySelector('[data-materials-status]');
const empty = document.querySelector('[data-materials-empty]');
const globalHint = document.querySelector('[data-materials-global-hint]');
let opened = '';
dom.window.SiteSearch = { open: (value) => { opened = value; } };

assert.equal(status.textContent, 'Показано: 25 из 25', 'в начале видны все материалы');
assert.equal(visible().length, 25);
assert.equal(visibleGroups().length, 15);

query.value = 'Zabbix';
query.dispatchEvent(new Event('input', { bubbles: true }));
assert(visible().length > 0 && visible().length < 25, 'поиск сужает список материалов');
assert.match(status.textContent, /^Найдено: \d+ из 25$/, 'статус объясняет поиск');
assert.equal(clear.hidden, false, 'кнопка очистки появляется при запросе');
assert.equal(globalHint.hidden, false, 'подсказка сквозного поиска появляется при запросе');
assert.match(globalHint.textContent, /Zabbix.*по всему сайту/, 'подсказка называет запрос и сквозной поиск');
globalHint.dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(opened, 'Zabbix', 'подсказка открывает сквозной поиск с тем же запросом');

query.value = 'нет такого материала';
query.dispatchEvent(new Event('input', { bubbles: true }));
assert.equal(visible().length, 0, 'пустой поиск не оставляет карточек');
assert.equal(empty.hidden, false, 'заглушка видна на пустом результате');
assert.equal(status.textContent, 'Ничего не найдено', 'статус сообщает пустой результат');

clear.dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(query.value, '');
assert.equal(section.value, 'all');
assert.equal(visible().length, 25);
assert.equal(empty.hidden, true);
assert.equal(status.textContent, 'Показано: 25 из 25');
assert.equal(globalHint.hidden, true, 'подсказка скрывается после очистки');

section.value = '10';
section.dispatchEvent(new Event('change', { bubbles: true }));
assert.equal(visible().length, 3, 'раздел «Мониторинг» содержит три материала');
assert.match(status.textContent, /^Найдено: 3 из 25$/);
assert.equal(visibleGroups().length, 1, 'при фильтре по разделу остаётся одна группа');

query.value = 'zabbix-agent';
query.dispatchEvent(new Event('input', { bubbles: true }));
assert.equal(visible().length, 1, 'поиск и раздел работают вместе');

query.value = '';
query.dispatchEvent(new Event('input', { bubbles: true }));
section.value = 'all';
section.dispatchEvent(new Event('change', { bubbles: true }));
assert.equal(visible().length, 25);

console.log('Materials hub: 25 материалов, 15 разделов, поиск, фильтр, пустое состояние и якоря переезда OK');
