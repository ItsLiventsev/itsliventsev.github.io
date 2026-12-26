'use strict';
// DESIGN_SYSTEM.md синхронизирован с design-code.json и активными CSS-слоями.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const { LAYERS } = require('./lib/css-layers');
const code = require('../design-code.json');
const css = LAYERS.map(read).join('\n');
const doc = read('DESIGN_SYSTEM.md');

const known = new Set([...css.matchAll(/\.([a-zA-Z][\w-]+)/g)].map((match) => match[1]));
const mentioned = [...doc.matchAll(/`\.([a-zA-Z][\w-]*)(\*)?`/g)].map((match) => ({ name: match[1], family: Boolean(match[2]) }));
const missing = [];
const seen = new Set();
for (const item of mentioned) {
  if (seen.has(item.name)) continue;
  seen.add(item.name);
  if (!item.family && !known.has(item.name)) missing.push(item.name);
}
assert.deepEqual(missing, [], 'справка называет классы, которых нет в активных CSS-слоях: ' + missing.join(', '));

const removed = ['catalog-stat', 'ui-btn--ghost', 'ui-meta-row', 'ui-hairline', 'ui-grid-2', 'ui-grid-3',
  'ui-stack', 'ui-field', 'ui-label', 'ui-input', 'ui-select', 'ui-textarea', 'editorial-meta',
  'is-danger', 'fs-105', 'kn-graph-fallback', 'kn-card--lead', 'kn-card--tall', 'notice-rose',
  'home-stats', 'hn-space-count', 'ui-tabbar', 'ui-callout', 'catalog-row', 'kn-card'];
for (const dead of removed) {
  assert(!new RegExp('`\\.' + dead + '`').test(doc), 'справка описывает удалённый класс .' + dead);
}

for (const item of mentioned.filter((entry) => entry.family)) {
  const base = item.name.replace(/-$/, '');
  assert(known.has(base) || new RegExp('\\.' + base.replace(/[-]/g, '\\-')).test(css),
    'в справке семейство .' + item.name + '* без основы в CSS');
}

const required = new Set([...Object.values(code.classes || {}), ...Object.values(code.components || {}).flatMap((group) => Object.values(group).flat())]);
for (const cls of required) {
  const name = String(cls).replace(/^\./, '');
  assert(doc.includes('`.' + name), 'в DESIGN_SYSTEM.md не описан обязательный компонент ' + cls);
}

assert(doc.includes('global-search.js') && doc.includes('outline-offset: 2px') && doc.includes('44 px'), 'в справке потеряны контракты поиска, фокуса или размера целей');
assert(doc.includes(code.canonicalCss) && doc.includes('design-code.json'), 'справка не ссылается на канонический CSS или design-code.json');
assert(!doc.includes('960×540'), 'справка обещает несуществующие обложки 960×540');
console.log(`Design doc: ${seen.size} классов в справке существуют в активных CSS-слоях, контракт design-code.json синхронизирован`);
