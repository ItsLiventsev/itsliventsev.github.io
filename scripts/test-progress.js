/* Проверка progress.js v2: схема, миграция старых ключей, резервная копия, экспорт/импорт. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function makeStorage(initial) {
  const data = Object.assign(Object.create(null), initial || {});
  const ls = {};
  for (const name of ['getItem', 'setItem', 'removeItem', 'clear']) {
    Object.defineProperty(ls, name, { enumerable: false, value: function (a, b) {
      if (name === 'getItem') return Object.prototype.hasOwnProperty.call(data, a) ? data[a] : null;
      if (name === 'setItem') { data[a] = String(b); return undefined; }
      if (name === 'removeItem') { delete data[a]; return undefined; }
      Object.keys(data).forEach((k) => delete data[k]);
    } });
  }
  ls._data = data;
  for (const key of Object.keys(initial || {})) Object.defineProperty(ls, key, { enumerable: true, get: () => data[key], set: (v) => { data[key] = String(v); } });
  return ls;
}

const code = fs.readFileSync('assets/progress.js', 'utf8');
const storage = makeStorage({
  'stands-profile': '{"id":"p1","name":"Тест"}',
  'league-ledger': '[{"standId":"lab-1","xp":10},{"standId":"lab-2","xp":20}]',
  'ai-v1:lab:m01-01': '{"quiz":{},"tasks":{},"done":{"quiz":true}}',
});
const sandbox = {
  localStorage: storage, console,
  document: { readyState: 'loading', addEventListener() {}, querySelectorAll() { return []; } },
};
sandbox.self = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const P = sandbox.MTProgress;
assert(P, 'MTProgress должен быть доступен');
assert.equal(P.SCHEMA, 'progress/2');
const state = P.load();
assert.equal(state.version, 2);
assert.equal(state.schema, 'progress/2');
assert(state.data['stands-profile'].includes('Тест'), 'старый профиль перенесён');
assert(state.data['league-ledger'].includes('lab-1'), 'старый журнал перенесён');
assert(storage.getItem(P.BACKUP_KEY), 'резервная копия старых ключей сохранена');
const summary = P.summary();
assert.equal(summary.works, 2, 'сводка видит 2 работы');
assert.equal(summary.xp, 30, 'сводка суммирует XP');
assert.equal(summary.labs, 1, 'сводка видит ИИ-модуль');
const exported = P.exportData();
assert.equal(exported.schema, 'progress/2');
storage.removeItem('stands-profile');
const imported = P.importData(exported);
assert.equal(imported.ok, true);
assert(imported.imported >= 1, 'импорт вернул ключи');
assert(storage.getItem('stands-profile').includes('Тест'), 'импорт восстановил профиль');
console.log('Progress v2: schema, migration, backup, export/import OK');
