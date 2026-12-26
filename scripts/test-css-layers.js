'use strict';
// Активные CSS-слои не должны дублировать правила и обязаны совпадать с design-code.json.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const { LAYERS } = require('./lib/css-layers');
const code = require('../design-code.json');

const expected = [...new Set([code.canonicalCss, ...Object.values(code.pageLayers)])];
assert.deepEqual(LAYERS, expected, 'scripts/lib/css-layers.js должен совпадать с design-code.json');
for (const file of LAYERS) assert(fs.existsSync(path.join(ROOT, file)), 'нет активного CSS-слоя ' + file);
for (const file of ['assets/tokens.css', 'assets/base.css', 'assets/pages.css', 'assets/home.css', 'assets/cases.css', 'assets/knowledge.css']) {
  assert(!fs.existsSync(path.join(ROOT, file)), 'удалённый слой вернулся: ' + file);
}

function parse(file) {
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const rules = new Map();
  for (const match of source.matchAll(/^([^@{}\s][^{}\n]*)\{([^{}]*)\}/gm)) {
    const selector = match[1].split(',').map(part => part.trim()).filter(Boolean).join(', ');
    const props = rules.get(selector) || {};
    for (const decl of match[2].split(';')) {
      if (!decl.includes(':')) continue;
      const [key, ...rest] = decl.split(':');
      props[key.trim()] = rest.join(':').trim();
    }
    rules.set(selector, props);
  }
  return rules;
}

const layers = new Map(LAYERS.map(file => [file, parse(file)]));
const STANDALONE = new Set(['assets/home-v19.css', 'assets/articles.css', 'assets/projects.css', 'assets/admin-v19.css']);
const clones = [];
const seen = new Map();
for (const file of LAYERS) {
  for (const [selector, props] of layers.get(file)) {
    const signature = selector + '|' + JSON.stringify(Object.entries(props).sort());
    const previous = seen.get(signature);
    const twoShells = previous && STANDALONE.has(previous) && STANDALONE.has(file);
    if (previous && !twoShells) clones.push(selector + ' (' + path.basename(previous) + ' и ' + path.basename(file) + ')');
    else if (!previous) seen.set(signature, file);
  }
}
assert.deepEqual(clones, [], 'правило объявлено дважды без изменений: ' + clones.join(', '));
console.log(`CSS layers: ${LAYERS.length} активных слоёв из design-code.json, дублей правил 0`);
