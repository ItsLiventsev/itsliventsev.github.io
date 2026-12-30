'use strict';
/* Baseline-аудит дизайн-кода (фаза 0 плана): токены, WCAG-контраст, инвентарь компонентов.
   Запуск: node scripts/baseline-audit.js
   Пишет docs/baseline/{tokens,wcag,components}.json и README.md не перезаписывает. */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const outDir = path.join(ROOT, 'docs', 'baseline');
fs.mkdirSync(outDir, { recursive: true });
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const code = require('../design-code.json');
const layers = [...new Set([code.canonicalCss, ...Object.values(code.pageLayers)])];

/* ── 1. Токены ядра: светлая и тёмная темы ── */
const homeCss = read(code.canonicalCss);
const lightBlock = homeCss.match(/\n:root \{\n([\s\S]*?)\n\}/)[1];
const darkBlock = homeCss.match(/\nhtml\[data-theme="dark"\] \{\n([\s\S]*?)\n\}/)[1];
const parseTokens = (css) => Object.fromEntries(
  [...css.matchAll(/--hn-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
);
const tokens = {
  $description: 'Снимок токенов ядра itsliventsev (фаза 0, 2026-12-30). Источник — assets/home-v19.css :root и html[data-theme="dark"].',
  $version: JSON.parse(read('package.json')).version,
  source: code.canonicalCss,
  light: parseTokens(lightBlock),
  dark: parseTokens(darkBlock)
};
fs.writeFileSync(path.join(outDir, 'tokens.json'), JSON.stringify(tokens, null, 2) + '\n');

/* ── 2. WCAG-контраст по токенам (та же формула, что test-palette.js) ── */
function linear(hex) {
  const v = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
}
function ratio(a, b) {
  const lum = (hex) => { const [r, g, bl] = linear(hex); return r * 0.2126 + g * 0.7152 + bl * 0.0722; };
  const x = lum(a), y = lum(b);
  return Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 100) / 100;
}
const TONES = ['clay', 'olive', 'steel', 'plum', 'ochre', 'violet', 'green'];
const pairs = [];
for (const [theme, palette] of [['light', tokens.light], ['dark', tokens.dark]]) {
  for (const fg of ['ink', 'ink-2', 'muted']) {
    for (const bg of ['bg', 'surface', 'sunk', 'panel']) {
      if (palette[fg] && palette[bg] && palette[fg].startsWith('#') && palette[bg].startsWith('#')) {
        pairs.push({ theme, fg: '--hn-' + fg, bg: '--hn-' + bg, ratio: ratio(palette[fg], palette[bg]), min: 4.5 });
      }
    }
  }
  for (const tone of TONES) {
    const t = palette[tone], soft = palette[tone + '-soft'];
    if (t && soft && t.startsWith('#') && soft.startsWith('#')) {
      pairs.push({ theme, fg: '--hn-' + tone, bg: '--hn-' + tone + '-soft', ratio: ratio(t, soft), min: 4.5 });
      pairs.push({ theme, fg: '--hn-ink', bg: '--hn-' + tone + '-soft', ratio: ratio(palette.ink, soft), min: 4.5 });
      pairs.push({ theme, fg: '--hn-muted', bg: '--hn-' + tone + '-soft', ratio: ratio(palette.muted, soft), min: 4.5 });
    }
  }
  for (const tone of ['tone', 'ink', ...TONES]) {
    if (palette['accent-ink'] && palette[tone]) {
      pairs.push({ theme, fg: '--hn-accent-ink', bg: '--hn-' + tone, ratio: ratio(palette['accent-ink'], palette[tone]), min: 4.5 });
    }
  }
  if (palette['control-line']) {
    for (const bg of ['bg', 'surface']) {
      pairs.push({ theme, fg: '--hn-control-line', bg: '--hn-' + bg, ratio: ratio(palette['control-line'], palette[bg]), min: 3 });
    }
  }
}
const failing = pairs.filter((p) => p.ratio < p.min);
fs.writeFileSync(path.join(outDir, 'wcag.json'), JSON.stringify({
  note: 'Контраст пар токенов ядра; порог 4.5:1 для текста, 3:1 для границ контролов (WCAG 2.2 AA).',
  checkedPairs: pairs.length,
  failing,
  minTextRatio: pairs.filter((p) => p.min === 4.5).reduce((m, p) => Math.min(m, p.ratio), Infinity),
  minUiRatio: pairs.filter((p) => p.min === 3).reduce((m, p) => Math.min(m, p.ratio), Infinity),
  pairs
}, null, 2) + '\n');

/* ── 2b. Зеркало baseline в .dembrandt/ для Dembrandt drift gate ── */
const dembrandtDir = path.join(ROOT, '.dembrandt');
fs.mkdirSync(dembrandtDir, { recursive: true });
for (const file of ['tokens.json', 'wcag.json', 'components.json']) {
  const src = path.join(outDir, file);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dembrandtDir, file));
}
fs.writeFileSync(path.join(dembrandtDir, 'README.md'), "# .dembrandt\n\nBaseline дизайн-системы для drift gate. Файлы tokens.json, wcag.json и components.json\nгенерируются `node scripts/baseline-audit.js` (структура совместима с Dembrandt DTCG-выгрузкой)\nи обновляются осознанно: `node scripts/dembrandt-drift.js --approve`.\n\nСкриншоты 360–1440 px (light/dark): `../baseline/screenshots` (артефакт вне репозитория).\n");

/* ── 3. Инвентарь компонентов ── */
const classCounts = {};
const selectorCounts = {};
for (const file of layers) {
  const css = read(file);
  const selectors = css.split('\n').filter((l) => /^[^@\s/*][^{]*\{/.test(l)).length;
  selectorCounts[file] = selectors;
  for (const m of css.matchAll(/\.([a-zA-Z][\w-]*)/g)) classCounts[m[1]] = (classCounts[m[1]] || 0) + 1;
}
const prefixCounts = {};
for (const [name, count] of Object.entries(classCounts)) {
  const prefix = name.split('-')[0];
  prefixCounts[prefix] = (prefixCounts[prefix] || 0) + count;
}
const topPrefixes = Object.fromEntries(Object.entries(prefixCounts).sort((a, b) => b[1] - a[1]).slice(0, 20));
const topClasses = Object.entries(classCounts).sort((a, b) => b[1] - a[1]).slice(0, 40)
  .map(([name, rules]) => ({ name, rules }));

/* Использование ключевых семейств в HTML (по body-части) */
const htmlFiles = [];
(function walk(dir) {
  for (const item of fs.readdirSync(path.join(ROOT, dir || '.'), { withFileTypes: true })) {
    if (['.git', 'node_modules', 'docs', 'visual-report', '_site', '.multitool'].includes(item.name)) continue;
    const rel = dir ? dir + '/' + item.name : item.name;
    if (item.isDirectory()) walk(rel);
    else if (item.name.endsWith('.html')) htmlFiles.push(rel);
  }
})('');
const usage = {};
const families = ['btn', 'hn-chip', 'hn-badge', 'hn-iconbtn', 'hn-panel', 'hn-card', 'hn-field', 'hn-tabs', 'hn-toast', 'lab-', 'st-', 'ops-', 'ex-', 'fd-', 'prj-', 'art-', 'mt-', 'gl-', 'lg-', 'sub-'];
for (const file of htmlFiles) {
  const html = read(file);
  const body = html.includes('<body') ? html.slice(html.indexOf('<body')) : html;
  for (const fam of families) {
    const re = fam.endsWith('-') ? new RegExp('class="[^"]*\\b' + fam) : new RegExp('class="[^"]*\\b' + fam + '\\b');
    const count = (body.match(new RegExp(re.source, 'g')) || []).length;
    if (count) usage[fam] = (usage[fam] || 0) + count;
  }
}
const inventory = {
  generatedAt: new Date().toISOString(),
  htmlPages: htmlFiles.length,
  layers: Object.keys(selectorCounts).length,
  cssBytes: Object.values(selectorCounts).length && layers.reduce((sum, f) => sum + fs.statSync(path.join(ROOT, f)).size, 0),
  selectorLines: selectorCounts,
  uniqueClasses: Object.keys(classCounts).length,
  topPrefixes,
  topClasses,
  familiesInHtml: usage,
  designCodeComponents: code.components,
  layerList: layers
};
fs.writeFileSync(path.join(outDir, 'components.json'), JSON.stringify(inventory, null, 2) + '\n');

console.log('Baseline audit OK:', {
  tokensLight: Object.keys(tokens.light).length,
  tokensDark: Object.keys(tokens.dark).length,
  wcagPairs: pairs.length,
  failing: failing.length,
  minTextRatio: pairs.filter((p) => p.min === 4.5).reduce((m, p) => Math.min(m, p.ratio), Infinity),
  layers: inventory.layers,
  uniqueClasses: inventory.uniqueClasses,
  htmlPages: inventory.htmlPages
});
