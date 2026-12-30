'use strict';
/* Motion 2.0: шкала токенов, документация, View Transitions и reduced-motion. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens.json'), 'utf8'));
const scale = ['motion-press','motion-hover','motion-popover','motion-dialog','motion-sheet','motion-reveal','motion-count','motion-scene'];
for (const name of scale) {
  const key = '--hn-' + name;
  assert(tokens.light[name], 'tokens.json: нет motion-токена ' + key);
  assert(tokens.$tokenMeta && tokens.$tokenMeta[name], '$tokenMeta: нет статуса для ' + key);
}
const core = fs.readFileSync(path.join(ROOT, 'assets/home-v19.css'), 'utf8');
const docs = fs.readFileSync(path.join(ROOT, 'docs/motion.md'), 'utf8');
assert(core.includes('@view-transition'), 'home-v19.css: нет @view-transition');
assert(core.includes('prefers-reduced-motion'), 'home-v19.css: нет prefers-reduced-motion');
for (const name of ['motion-press','motion-sheet','motion-reveal','--hn-motion-count','--hn-motion-scene']) {
  assert(docs.includes(name) || docs.includes('--hn-' + name), 'docs/motion.md: не описан токен ' + name);
}
assert(docs.includes('View Transitions') && docs.includes('progressive enhancement'), 'docs/motion.md должен фиксировать решение по View Transitions');
const cssDir = path.join(ROOT, 'assets');
const active = fs.readdirSync(cssDir).filter((f) => f.endsWith('.css'));
let varUse = 0;
for (const f of active) {
  const t = fs.readFileSync(path.join(cssDir, f), 'utf8');
  varUse += (t.match(/var\(--hn-motion-[a-z]+\)/g) || []).length;
}
assert(varUse > 0, 'ни один CSS-слой не использует --hn-motion-*');
const raw = [];
for (const f of active) {
  const t = fs.readFileSync(path.join(cssDir, f), 'utf8');
  for (const m of t.matchAll(/\b(?:transition|animation)(?:-duration|-delay)?\s*:\s*([^;{}]+)/g)) {
    for (const d of m[1].matchAll(/(\d*\.?\d+)(ms|s)\b/g)) {
      const ms = d[2] === 's' ? parseFloat(d[1]) * 1000 : parseFloat(d[1]);
      if (ms > 0) raw.push(`${f}: ${m[0].trim().slice(0, 80)}`);
    }
  }
}
assert.deepEqual(raw, [], 'сырые длительности в transition/animation должны быть переведены на --hn-motion-*');
assert(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation:\s*none/.test(core), 'prefers-reduced-motion должен отключать анимации в ядре');
const homeInfinite = (core.match(/animation:[^;{}]*infinite/g) || []).length;
assert(homeInfinite <= 1, 'на главной допустима только функциональная бесконечная анимация спиннера, сейчас: ' + homeInfinite);
console.log(`Motion OK: ${scale.length} токенов, View Transitions описаны, reduced-motion отключает анимации, использований motion-токенов в CSS — ${varUse}, сырых длительностей — ${raw.length}`);
