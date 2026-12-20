/* Optional DOM regression test: NODE_PATH=/path/to/node_modules node scripts/test-search.js (jsdom required). */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const shell = fs.readFileSync('assets/shell.js', 'utf8');
/* Палитра поиска живёт в отдельном ленивом модуле; тест подключает его так же,
   как это делает оболочка после загрузки скрипта. */
const search = fs.readFileSync('assets/search.js', 'utf8');
const wait = () => new Promise(resolve => setTimeout(resolve, 40));
function setup(fetch) {
  const dom = new JSDOM('<!doctype html><html lang="ru"><head><title>Тест</title></head><body><main id="main-content"><h1>Тест</h1><h2 id="a">Раздел</h2><p>текст</p></main></body></html>', { url: 'https://site.test/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  w.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new w.Event('close')); };
  w.requestAnimationFrame = cb => setTimeout(cb, 0);
  w.fetch = fetch;
  w.eval(shell);
  w.eval(search);
  return dom;
}
function input(w, value) {
  const field = w.document.querySelector('.ui-search-input');
  field.value = value;
  field.dispatchEvent(new w.Event('input', { bubbles: true }));
}
(async () => {
  let dom = setup(async () => ({ ok: true, json: async () => [
    { title: 'Сети и практика', url: '/stands/setpolis.html', category: 'Практика', content: 'сети практика' },
    { title: 'Сети злоумышленник', url: 'https://evil.test/', category: null, content: 'сети' }
  ] }));
  let w = dom.window, doc = w.document;
  assert(doc.querySelector('.ui-search-open'), 'кнопка поиска должна быть в шапке');
  doc.querySelector('.ui-search-open').click(); await wait();
  input(w, 'сети');
  assert.equal(doc.querySelectorAll('.ui-search-result').length, 1);
  assert.equal(doc.querySelectorAll('.ui-search-result a, a.ui-search-result').length <= 1, true);
  assert(/сети/i.test(doc.querySelector('.ui-search-results').textContent));
  input(w, 'тренажёры');
  const trainerResult = [...doc.querySelectorAll('.ui-search-result')]
    .find(link => link.href === 'https://itsliventsev.github.io/netsys_trainer/');
  assert(trainerResult, 'обычный поиск должен находить внешний сетевой тренажёр');
  assert.equal(trainerResult.target, '_blank');
  assert(trainerResult.rel.includes('noopener'));
  assert(trainerResult.querySelector('.sr-only')?.textContent.includes('новой вкладке'));
  input(w, '> go-projects');
  assert.equal(doc.querySelectorAll('[data-cmd="go-projects"]').length, 1);
  input(w, '> nonsense тему');
  assert.equal(doc.querySelectorAll('[data-cmd]').length, 0);

  /* Опечатка в слове не должна обнулять поиск: подсказка честная — видно,
     что именно искали. «сети» с лишней буквой ведёт к тем же результатам. */
  input(w, 'ссети');
  assert.equal(doc.querySelectorAll('.ui-search-result').length >= 1, true, 'опечатка должна находить результат');
  assert(/Возможно, вы имели в виду/.test(doc.querySelector('.ui-search-results').textContent), 'нужна подсказка об исправлении');
  input(w, 'щщщщщ');
  assert.equal(doc.querySelectorAll('.ui-search-result').length, 0, 'бессмыслица не должна находить ничего');
  assert(/Ничего не найдено/.test(doc.querySelector('.ui-search-results').textContent));
  dom.window.close();

  let calls = 0;
  dom = setup(async () => { calls++; return calls === 1 ? { ok: false } : { ok: true, json: async () => [] }; });
  w = dom.window; doc = w.document;
  doc.querySelector('.ui-search-open').click(); await wait();
  assert.match(doc.querySelector('.ui-search-results').textContent, /Индекс недоступен/);
  input(w, '> toggle-theme');
  assert.equal(doc.querySelectorAll('[data-cmd="toggle-theme"]').length, 1);
  const opened = [];
  w.open = (...args) => opened.push(args);
  input(w, '> go-drive');
  assert.equal(doc.querySelectorAll('[data-cmd="go-drive"]').length, 1, 'поиск команд должен находить сетевой диск');
  doc.querySelector('[data-cmd="go-drive"]').click();
  assert.deepEqual(opened[0], ['https://itsliventsev.github.io/netsys_drive/', '_blank', 'noopener'],
    'команда открывает внешний учебный ресурс безопасно в новой вкладке');
  dom.window.close();
  console.log('Search: open, results, commands, retry, index fallback and typo tolerance OK');
})().catch(error => { console.error(error, error.stack); process.exitCode = 1; });
