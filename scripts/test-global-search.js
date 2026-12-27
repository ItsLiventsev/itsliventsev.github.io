/* DOM-тест действующей палитры global-search.js: быстрые переходы, группы, команды > и недавние запросы.
   Запуск: NODE_PATH=... node scripts/test-global-search.js (нужен jsdom). */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const script = fs.readFileSync('assets/global-search.js', 'utf8');
const wait = () => new Promise((resolve) => setTimeout(resolve, 30));
/* Лёгкий индекс: без content — как в assets/search-index.json после разбиения.
   Полный текст приходит отдельным чанком через manifest.json; запрос «сети»
   должен найти VLAN только после догрузки чанка. */
const data = [
  { title: 'Сети и практика', url: '/stands/setpolis.html', category: 'Сетевая лаборатория · учебная практика', description: 'сети практика' },
  { title: 'Материалы по сетям', url: '/articles.html', category: 'Материалы', kind: 'material', description: 'PDF по сетям' },
  { title: 'VLAN', url: '/stands/glossary.html#term-vlan', category: 'Словарь · термин', kind: 'glossary' }
];
const chunk = [
  ['/stands/setpolis.html', 'сети практика'],
  ['/articles.html', 'сети pdf'],
  ['/stands/glossary.html#term-vlan', 'сети vlan']
];
const fetched = [];
(async () => {
  const dom = new JSDOM('<!doctype html><html lang="ru"><body class="hn"><header class="hn-header"><div class="hn-header-actions"><button class="hn-theme" type="button">Тема</button></div></header><main><h1>Тест</h1></main></body></html>', { url: 'https://site.test/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, doc = w.document;
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.fetch = async (url) => {
    const u = String(url);
    fetched.push(u);
    if (u.indexOf('search/manifest.json') !== -1) return { ok: true, json: async () => ({ version: 1, chunks: ['/assets/search/content-1.json'] }) };
    if (u.indexOf('search/content-1.json') !== -1) return { ok: true, json: async () => chunk };
    return { ok: true, json: async () => data };
  };
  doc.addEventListener('click', (event) => event.preventDefault(), true);
  w.eval(script);

  doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  await wait();
  const modal = doc.querySelector('.site-search');
  assert(modal && !modal.hidden, 'Ctrl+K открывает палитру');
  assert(doc.querySelectorAll('.site-search-result').length >= 8, 'пустой запрос показывает быстрые переходы');
  assert(doc.querySelector('.site-search-results').textContent.includes('Быстрые переходы'));

  const input = doc.querySelector('#site-search-input');
  input.value = 'сети';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  await wait();
  const headings = [...doc.querySelectorAll('.site-search-group-title')].map((el) => el.textContent);
  assert(headings.includes('Материалы') && headings.includes('Словарь') && headings.includes('Практика и стенды'), 'результаты сгруппированы: ' + headings.join(', '));
  assert(fetched.some((u) => u.includes('/assets/search/manifest.json')) && fetched.some((u) => u.includes('/assets/search/content-1.json')), 'поиск должен догружать чанки полного текста');
  assert(doc.querySelector('.site-search-results').textContent.includes('VLAN'), 'запись найдена по полному тексту из догруженного чанка');
  assert(doc.querySelector('.site-search-result a.is-active'), 'первый результат подсвечен');
  const firstActive = doc.querySelector('.site-search-result a.is-active');
  modal.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  assert.notEqual(doc.querySelector('.site-search-result a.is-active'), firstActive, 'ArrowDown перемещает подсветку');

  const firstLink = doc.querySelector('.site-search-result a');
  assert(firstLink);
  firstLink.click();
  await wait();
  assert.match(w.localStorage.getItem('itsliventsev-search-recent') || '', /сети/, 'поисковый запрос сохраняется в недавние');

  doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  await wait();
  assert(!modal.hidden, 'Ctrl+K повторно открывает палитру');
  input.value = '';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  await wait();
  assert(doc.querySelector('.site-search-results').textContent.includes('Недавние запросы'), 'недавние запросы видны при пустом поле');
  assert(doc.querySelector('.site-search-results').textContent.includes('сети'));

  input.value = '> go-feed';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  await wait();
  assert.equal(doc.querySelectorAll('.site-search-result').length, 1, 'команда > фильтрует команды');
  assert(doc.querySelector('.site-search-results').textContent.includes('Открыть «Ленту»'));
  input.value = '> нет такой команды';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  await wait();
  assert(doc.querySelector('.site-search-results').textContent.includes('Команда не найдена'));

  input.value = '> toggle-theme';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  await wait();
  let themeClicks = 0;
  doc.querySelector('.hn-theme').addEventListener('click', () => { themeClicks += 1; });
  doc.querySelector('.site-search-result a').click();
  await wait();
  assert.equal(themeClicks, 1, 'команда toggle-theme нажимает кнопку темы');
  assert(modal.hidden, 'после команды палитра закрыта');
  dom.window.close();
  console.log('Global search: Ctrl+K, quick links, groups, arrows, commands and recent queries OK');
})().catch((error) => { console.error(error, error.stack); process.exitCode = 1; });
