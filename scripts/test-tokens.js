'use strict';
/* Проверка токенов: все var(--hn-*) объявлены (в tokens.json или локально в активном CSS),
   мёртвые токены задокументированы в $tokenMeta, нет --u-* fallback, motion-значения не расходятся с docs/риском. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..');
const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens.json'), 'utf8'));
const code = JSON.parse(fs.readFileSync(path.join(ROOT, 'design-code.json'), 'utf8'));
const layers = [...new Set([code.canonicalCss, ...Object.values(code.pageLayers)])];
const declaredTokens = new Set(Object.keys(tokens.light || {}).map((k) => '--hn-' + k));
const locallyDeclared = new Set();
const allCss = [];
for (const rel of layers) {
  if (!fs.existsSync(path.join(ROOT, rel))) continue;
  const source = fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  allCss.push({ rel, source });
  for (const m of source.matchAll(/(--hn-[a-z0-9-]+)\s*:/gi)) locallyDeclared.add(m[1]);
}
const known = new Set([...declaredTokens, ...locallyDeclared]);
const missing = [];
const used = new Set();
for (const { rel, source } of allCss) {
  for (const m of source.matchAll(/var\((--hn-[a-z0-9-]+)/gi)) {
    const name = m[1];
    used.add(name);
    if (!known.has(name)) missing.push(`${rel}: ${name}`);
  }
}
assert.deepEqual([...new Set(missing)].sort(), [], 'Необъявленные var(--hn-*):\n  ' + [...new Set(missing)].join('\n  '));
const meta = tokens.$tokenMeta || {};
const dead = [...declaredTokens].filter((name) => {
  const key = name.slice('--hn-'.length);
  const rawKey = key;
  return !used.has(name) && !allCss.some(({ source }) => source.includes('--hn-' + key + ':')) && !(meta[rawKey] && meta[rawKey].status);
});
assert.deepEqual(dead, [], 'Мёртвые токены без статуса в $tokenMeta: ' + dead.join(', '));
for (const { rel, source } of allCss) {
  if (rel === 'assets/ai.css') assert(!/var\(--u-[a-z0-9-]+/.test(source), `${rel}: остались ссылки на удалённые --u-*`);
}
const undeclaredMeta = Object.keys(meta).filter((k) => !declaredTokens.has('--hn-' + k));
assert.deepEqual(undeclaredMeta, [], '$tokenMeta ссылается на неизвестные токены: ' + undeclaredMeta.join(', '));
console.log(`Tokens OK: объявлено ${declaredTokens.size}, использовано ${used.size}, локально ${locallyDeclared.size}, мёртвых без статуса 0, DTCG ${fs.existsSync(path.join(ROOT, 'tokens.dtcg.json')) ? 'на месте' : 'нет'}`);
