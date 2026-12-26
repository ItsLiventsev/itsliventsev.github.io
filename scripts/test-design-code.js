/* Контракт дизайн-кода: design-code.json ↔ активные CSS-слои ↔ документация. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const code = JSON.parse(read('design-code.json'));

const layers = [...new Set([code.canonicalCss, ...Object.values(code.pageLayers)])];
const activeCss = layers.map(read).join('\n');
const core = read(code.canonicalCss);

for (const [name, token] of Object.entries({ ...code.tokens.font, ...code.tokens.size, ...code.tokens.space, ...code.tokens.layout, ...code.tokens.radius })) {
  assert(core.includes(token + ':'), `в ${code.canonicalCss} нет токена ${token} (${name})`);
}
for (const token of Object.values(code.tokens.font)) {
  assert(core.includes(token + ':'), 'нет токена шрифта ' + token);
}
for (const [role, cls] of Object.entries(code.classes)) {
  assert(new RegExp(cls.replace('.', '\\.') + '\\b').test(activeCss), `класс ${cls} (${role}) не найден в активных CSS-слоях`);
}
for (const [group, items] of Object.entries(code.components)) {
  for (const [role, classes] of Object.entries(items)) {
    for (const cls of classes) {
      assert(new RegExp(cls.replace('.', '\\.') + '\\b').test(activeCss), `компонент ${cls} (${group}/${role}) не найден в активных CSS-слоях`);
    }
  }
}
for (const token of code.identity.baseTokens) {
  assert(core.includes(token + ':'), `в ${code.canonicalCss} нет базового токена ${token}`);
}
for (const pair of code.identity.accentPairs) {
  assert(core.includes(pair.solid + ':') && core.includes(pair.soft + ':'), `в ${code.canonicalCss} нет пары ${pair.solid}/${pair.soft}`);
}
assert(code.limits.allowed.length >= 5 && code.limits.forbidden.length >= 5, 'design-code.json: рамки allowed/forbidden должны быть заполнены');

/* Шрифты: @font-face только в ядре, семейств ровно три. */
const fontFaces = (core.match(/@font-face\s*\{/g) || []).length;
assert.equal(fontFaces, 6, 'в ядре должно быть 6 @font-face (3 семейства × 2 алфавита)');
for (const file of layers.filter((f) => f !== code.canonicalCss)) {
  assert(!/@font-face\s*\{/.test(read(file)), file + ': @font-face разрешён только в ' + code.canonicalCss);
}
const allowedFonts = new Set(Object.values(code.fonts));
const declared = [...core.matchAll(/@font-face\s*\{[^}]*font-family:\s*"([^"]+)"/g)].map((m) => m[1]);
assert.deepEqual([...new Set(declared)].sort(), [...allowedFonts].sort(), 'семейства шрифтов разошлись с design-code.json');

/* Активные CSS не заводят новые литералы шрифтов. */
for (const file of layers) {
  const source = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of source.matchAll(/font-family\s*:\s*([^;]+);/g)) {
    const value = match[1];
    for (const name of value.matchAll(/"([^"]+)"|'([^']+)'/g)) {
      const family = name[1] || name[2];
      assert(allowedFonts.has(family), `${file}: запрещённый шрифт «${family}» (разрешены только ${[...allowedFonts].join(', ')})`);
    }
  }
  for (const match of source.matchAll(/font-size\s*:\s*([0-9.]+)px/g)) {
    const px = Number(match[1]);
    assert(px >= code.rules.minTextPx, `${file}: кегль ${px}px меньше минимума ${code.rules.minTextPx}px`);
  }
}

/* Документация и машинный контракт ссылаются друг на друга. */
const doc = read(code.docs);
assert(doc.includes('design-code.json') && doc.includes(code.canonicalCss), 'docs/design-code.md должен ссылаться на design-code.json и канонический CSS');
assert(doc.includes('Golos Text') && doc.includes('Unbounded') && doc.includes('JetBrains Mono'), 'docs/design-code.md: перечислите три шрифта');
assert(doc.includes('--hn-sp-') && doc.includes('44 px') && doc.includes('prefers-reduced-motion'), 'docs/design-code.md: не хватает правил отступов/целей/движения');
for (const cls of ['.hn-btn', '.hn-chip', '.hn-badge', '.hn-panel', '.hn-iconbtn', '.fd-card', '.mt-card', '.prj-card', '.lab-static-tablewrap', '.site-search-panel']) {
  assert(doc.includes(cls), 'docs/design-code.md: опишите базовый элемент ' + cls);
}
assert(doc.includes('Что можно') && doc.includes('Что нельзя'), 'docs/design-code.md: добавьте рамки «что можно / что нельзя»');
assert(code.rules.spacingScalePx.join(',') === '4,8,12,16,20,24,32,40', 'шкала отступов в design-code.json должна быть 4…40');
console.log(`Design code OK: ${layers.length} активных CSS-слоёв, ${allowedFonts.size} шрифта, минимум ${code.rules.minTextPx}px, шкала отступов 4–40`);
