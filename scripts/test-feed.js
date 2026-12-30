'use strict';
// Проверка «Ленты» v2: статические страницы (пагинация, рубрики, теги, годы,
// страницы длинных записей), рубрики/теги/поиск в assets/feed-page.js и RSS.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { loadFeed, FEED_FILTERS, PAGE_SIZE } = require('./lib/feed-data');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const feed = loadFeed();
const html = read('feed.html');
const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/feed.html' });
const { document, Event } = dom.window;
const items = [...document.querySelectorAll('[data-feed-item]')];
const months = [...document.querySelectorAll('[data-feed-month]')];
const rubricLinks = [...document.querySelectorAll('a.fd-chip[href^="/feed/rubric/"]')];
const tags = [...document.querySelectorAll('[data-feed-tag]')];
const query = document.querySelector('[data-feed-query]');
const clear = document.querySelector('[data-feed-clear]');
const status = document.querySelector('[data-feed-status]');
const empty = document.querySelector('[data-feed-empty]');
const pageCount = feed.totalPages;

assert.equal(items.length, Math.min(PAGE_SIZE, feed.entries.length), 'первая страница показывает ровно 12 записей');
assert(months.length >= 1, 'записи сгруппированы по месяцам');
assert(feed.entries.every((entry) => entry.status !== 'draft'), 'черновики не попадают в ленту');
assert(rubricLinks.map((a) => a.getAttribute('href')).sort().join(',') === '/feed/rubric/notes.html,/feed/rubric/reviews.html,/feed/rubric/updates.html', 'ссылки на непустые рубрики');
assert(document.querySelector('.fd-chip--off'), 'пустая рубрика показана неактивной плашкой');
assert(tags.length >= 2, 'нужен фильтр по свободным тегам');
assert(document.querySelector('link[rel="alternate"][href="/feed.xml"]'), 'на странице должна быть ссылка на единый RSS');
assert(document.querySelector('a[href="/articles.html"]'), 'из ленты должна быть ссылка на каталог «Материалы»');
assert(document.querySelector('a[href="/feed/page/2.html"]'), 'статическая пагинация ведёт на feed/page/2.html');
assert(document.querySelector('a[href="/feed/year/2026.html"]'), 'навигация по годам ведёт на feed/year/2026.html');
assert(document.querySelector('a[href="/feed/lenta-kak-ustroena.html"]'), 'длинная запись имеет отдельную страницу');
const shortPage = document.querySelector('#lenta-obnovlenie') ? document : new JSDOM(read('feed/page/2.html')).window.document;
assert(shortPage.querySelector('#lenta-obnovlenie details.fd-details'), 'короткая запись раскрывается прямо в ленте');

if (pageCount > 1) {
  const page2Dom = new JSDOM(read('feed/page/2.html'));
  const page2Items = [...page2Dom.window.document.querySelectorAll('[data-feed-item]')];
  assert.equal(items.length + page2Items.length, feed.entries.length, 'пагинация покрывает все записи без потерь');
  assert(page2Dom.window.document.querySelector('a[href="/feed.html"]'), 'вторая страница ссылается назад на feed.html');
  assert(page2Dom.window.document.querySelectorAll('[data-feed-month]').length >= 2, 'на второй странице несколько месяцев');
}

const rubricNotes = new JSDOM(read('feed/rubric/notes.html')).window.document;
assert.equal([...rubricNotes.querySelectorAll('[data-feed-item]')].length, feed.entries.filter((e) => e.rubric === 'notes').length, 'страница рубрики «Заметки о практике» содержит все записи рубрики');
assert(rubricNotes.querySelector('.fd-chip[aria-current="page"]'), 'активная рубрика отмечена');
assert(rubricNotes.querySelector('a.fd-chip[href="/feed.html"]'), 'со страницы рубрики можно вернуться ко всей ленте');

const entryDom = new JSDOM(read('feed/lenta-kak-ustroena.html')).window.document;
assert(entryDom.querySelector('h1.fd-entry-title'), 'у страницы записи есть заголовок');
assert(entryDom.querySelector('.fd-entry-body h2'), 'тело записи содержит подзаголовки');
assert(entryDom.querySelector('.fd-entry-related a[href="/articles.html"]'), 'у записи есть связанные разделы');
assert(entryDom.querySelector('.fd-entry-back a[href="/feed.html"]'), 'со страницы записи есть возврат в ленту');

const tagDom = new JSDOM(read('feed/tag/seti.html')).window.document;
const tagItems = [...tagDom.querySelectorAll('[data-feed-item]')];
assert(tagItems.length > 0 && tagItems.every((item) => item.getAttribute('data-feed-tags').split('|').includes('сети')), 'страница тега содержит только записи с этим тегом');
const yearDom = new JSDOM(read('feed/year/2024.html')).window.document;
assert.equal([...yearDom.querySelectorAll('[data-feed-item]')].length, feed.entries.filter((e) => e.date.year === '2024').length, 'страница года содержит записи только этого года');

dom.window.eval(read('assets/feed-page.js'));
const visible = () => items.filter((item) => !item.hidden);
assert.equal(visible().length, items.length, 'до фильтра видны все записи страницы');
assert.match(status.textContent, /^Показано: \d+ из \d+$/, 'статус показывает объём');
assert.equal(empty.hidden, true);
assert.equal(clear.hidden, true);

const firstTag = tags[0];
const tagValue = firstTag.getAttribute('data-feed-tag');
firstTag.dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(firstTag.getAttribute('aria-pressed'), 'true');
assert(visible().length > 0 && visible().every((item) => (item.getAttribute('data-feed-tags') || '').split('|').includes(tagValue)), 'фильтр по тегу работает');
assert.match(status.textContent, /^Найдено: \d+ из \d+$/, 'статус сообщает число найденных записей');
assert(months.every((month) => month.hidden === true || month.querySelectorAll('[data-feed-item]:not([hidden])').length > 0), 'пустые месяцы скрываются');
firstTag.dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(firstTag.getAttribute('aria-pressed'), 'false', 'повторное нажатие снимает тег');
assert.equal(visible().length, items.length, 'снятие тега возвращает все записи страницы');

query.value = tagValue;
query.dispatchEvent(new Event('input', { bubbles: true }));
assert(visible().length > 0, 'поиск находит записи по слову с тегом');
assert.equal(clear.hidden, false, 'кнопка очистки видна при запросе');

query.value = 'нет-такой-записи-в-ленте';
query.dispatchEvent(new Event('input', { bubbles: true }));
assert.equal(visible().length, 0);
assert.equal(empty.hidden, false, 'заглушка видна на пустом результате');
assert.equal(status.textContent, 'Ничего не найдено');

clear.dispatchEvent(new Event('click', { bubbles: true }));
assert.equal(query.value, '');
assert.equal(visible().length, items.length);
assert.equal(empty.hidden, true);
assert.equal(clear.hidden, true);

const rss = read('feed.xml');
/* RSS — канал контента: ручные заметки и статьи, без автозаписей из activity.json
   (GitHub-коммиты остаются на feed.html, но в RSS им не место). */
const manualCount = feed.entries.filter((entry) => entry.source !== 'auto').length;
assert((rss.match(/<item>/g) || []).length === manualCount, 'RSS содержит все контентные записи ленты (' + manualCount + ')');
assert(!/github\.com\/ItsLiventsev\/itsliventsev\.github\.io\/commit/.test(rss), 'в RSS не должно быть ссылок на коммиты');
assert(!/undefined|NaN/.test(rss), 'в RSS нет undefined/NaN');
assert(FEED_FILTERS.length === 5, 'рубрик должно быть четыре плюс «Все»');

console.log('Feed: ' + feed.entries.length + ' записей, ' + pageCount + ' стр. ленты, ' + rubricLinks.length + ' рубрики, ' + tags.length + ' тегов, ' + feed.tags.length + ' страниц тегов, ' + feed.years.length + ' года, поиск/теги/рубрики и RSS OK');
