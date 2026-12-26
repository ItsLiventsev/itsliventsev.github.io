'use strict';
// Проверка «Ленты» (feed.html) и assets/feed.js: хронологические группы,
// порции по 12 записей, фильтры типов и тегов, поиск, пустое состояние и RSS.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('feed.html');
const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/feed.html' });
const { document, Event } = dom.window;

const items = [...document.querySelectorAll('[data-feed-item]')];
const months = [...document.querySelectorAll('[data-feed-month]')];
const chips = [...document.querySelectorAll('[data-feed-filter]')];
const tags = [...document.querySelectorAll('[data-feed-tag]')];
const query = document.querySelector('[data-feed-query]');
const clear = document.querySelector('[data-feed-clear]');
const status = document.querySelector('[data-feed-status]');
const empty = document.querySelector('[data-feed-empty]');
const more = document.querySelector('[data-feed-more]');

assert(items.length >= 8, 'в ленте должно быть не меньше восьми записей, найдено ' + items.length);
assert(months.length >= 2, 'записи должны быть сгруппированы по месяцам');
assert(chips.map((chip) => chip.getAttribute('data-feed-filter')).join(',') === 'all,note,article,update,project', 'фильтры типов записей должны быть полными');
assert(tags.length >= 2, 'нужен фильтр по свободным тегам');
assert(document.querySelector('link[rel="alternate"][href="/feed.xml"]'), 'на странице должна быть ссылка на единый RSS');
assert(document.querySelector('a[href="/articles.html"]'), 'из ленты должна быть ссылка на каталог «Материалы»');
assert(items.some((item) => item.getAttribute('data-feed-type') === 'note') &&
  items.some((item) => item.getAttribute('data-feed-type') === 'article') &&
  items.some((item) => item.getAttribute('data-feed-type') === 'update'),
  'в ленте должны быть заметки, статья и обновления сайта');

dom.window.eval(read('assets/feed-page.js'));
const visible = () => items.filter((item) => !item.hidden);
const total = items.length;
const pageSize = 12;

assert.equal(visible().length, Math.min(pageSize, total), 'первая порция — 12 записей');
assert.match(status.textContent, /^(Показано: \d+ из \d+|Всего записей: \d+)$/, 'статус показывает объём');
if (total > pageSize) {
  assert.equal(more.hidden, false, 'кнопка «Показать ещё» видна, когда есть скрытые записи');
  more.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(visible().length, Math.min(pageSize * 2, total), 'кнопка открывает следующую порцию');
} else {
  assert.equal(more.hidden, true, 'если записей мало, кнопка не нужна');
}

const noteChip = chips.find((chip) => chip.getAttribute('data-feed-filter') === 'note');
noteChip.dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(noteChip.getAttribute('aria-pressed'), 'true', 'выбранный тип записи нажат');
assert(visible().length > 0 && visible().every((item) => item.getAttribute('data-feed-type') === 'note'), 'фильтр оставляет только заметки');
assert.match(status.textContent, /^Найдено: \d+ из \d+/, 'статус сообщает число найденных записей');
assert(months.every((month) => month.hidden === true || month.querySelectorAll('[data-feed-item]:not([hidden])').length > 0), 'пустые месяцы скрываются');

chips.find((chip) => chip.getAttribute('data-feed-filter') === 'all').dispatchEvent(new Event('click', { bubbles: true }));
const firstTag = tags[0];
const tagValue = firstTag.getAttribute('data-feed-tag');
firstTag.dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(firstTag.getAttribute('aria-pressed'), 'true');
assert(visible().length > 0 && visible().every((item) => (item.getAttribute('data-feed-tags') || '').split('|').includes(tagValue)), 'фильтр по тегу работает');
firstTag.dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(firstTag.getAttribute('aria-pressed'), 'false', 'повторное нажатие снимает тег');

chips.find((chip) => chip.getAttribute('data-feed-filter') === 'all').dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(visible().length, Math.min(pageSize, total), 'сброс типа возвращает первую порцию');

query.value = 'сети';
query.dispatchEvent(new Event('input', { bubbles: true }));
assert(visible().length > 0, 'поиск находит записи по слову «сети»');
assert.equal(clear.hidden, false, 'кнопка очистки видна при запросе');

query.value = 'нет-такой-записи-в-ленте';
query.dispatchEvent(new Event('input', { bubbles: true }));
assert.equal(visible().length, 0);
assert.equal(empty.hidden, false, 'заглушка видна на пустом результате');
assert.equal(status.textContent, 'Ничего не найдено');

clear.dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(query.value, '');
assert.equal(visible().length, Math.min(pageSize, total));
assert.equal(empty.hidden, true);
assert.equal(clear.hidden, true);

console.log('Feed: ' + total + ' записей, ' + months.length + ' месяцев, порции, типы, теги, поиск и RSS OK');
