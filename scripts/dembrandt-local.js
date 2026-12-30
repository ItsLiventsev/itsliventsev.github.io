#!/usr/bin/env node
/* Локальный аналог Dembrandt: drift, DTCG-соответствие и вычисление максимального
   отклонения токенов без внешнего CLI.
   node scripts/dembrandt-local.js [--check] [--json] */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const JSON_OUT = args.includes('--json');
const tokens = JSON.parse(read('tokens.json'));
const dtcg = JSON.parse(read('tokens.dtcg.json'));
const baselinePath = 'docs/baseline/tokens.json';
const baseline = fs.existsSync(path.join(ROOT, baselinePath)) ? JSON.parse(read(baselinePath)) : null;
const css = read(tokens.$canonicalCss || 'assets/home-v19.css');
const lightBlock = css.match(/\n:root \{\n([\s\S]*?)\n\}/);
const darkBlock = css.match(/\nhtml\[data-theme="dark"\] \{\n([\s\S]*?)\n\}/);
const parseCss = (m) => m ? Object.fromEntries(
  [...m[1].matchAll(/--hn-([\w-]+):\s*([^;]+);/g)].map((x) => [x[1], x[2].trim()])
) : {};

const cssLight = parseCss(lightBlock);
const cssDark = parseCss(darkBlock);
const drifts = [];
const offToken = [];
const compare = (theme, source, actual, expected, kind) => {
  for (const key of new Set([...Object.keys(actual || {}), ...Object.keys(expected || {})])) {
    if (key.startsWith('ai-')) continue; // отдельный слой ai.css, не ядро :root
    if (actual[key] !== expected[key]) {
      drifts.push({ theme, kind, token: '--hn-' + key, actual: actual[key] ?? null, expected: expected[key] ?? null });
    }
  }
};
compare('light', 'css-vs-tokens', cssLight, tokens.light || {}, 'css');
compare('dark', 'css-vs-tokens', cssDark, tokens.dark || {}, 'css');
if (baseline) {
  compare('light', 'baseline', tokens.light || {}, baseline.light || {}, 'baseline');
  compare('dark', 'baseline', tokens.dark || {}, baseline.dark || {}, 'baseline');
}

const dtcgLeaves = [];
(function walk(node, trail) {
  if (!node || typeof node !== 'object') return;
  if ('$value' in node) {
    const ext = (node.$extensions && node.$extensions['ru.itsliventsev']) || {};
    dtcgLeaves.push({ trail, value: node.$value, css: ext.css, dark: ext.dark });
    return;
  }
  for (const key of Object.keys(node)) {
    if (key.startsWith('$')) continue;
    walk(node[key], trail ? trail + '.' + key : key);
  }
})(dtcg, '');

function resolveDtcgValue(value) {
  if (typeof value !== 'string') return value;
  const ref = value.match(/^\{([^}]+)\}$/);
  if (!ref) return value;
  const target = dtcgLeaves.find((leaf) => leaf.trail === ref[1]);
  return target ? target.value : value;
}

let dtcgMatched = 0;
for (const leaf of dtcgLeaves) {
  if (!leaf.css) continue;
  const key = leaf.css.replace(/^--hn-/, '');
  const lightValue = resolveDtcgValue(leaf.value);
  const darkValue = leaf.dark != null ? resolveDtcgValue(leaf.dark) : lightValue;
  const expectedLight = tokens.light && tokens.light[key];
  const expectedDark = tokens.dark && tokens.dark[key] != null ? tokens.dark[key] : expectedLight;
  if (expectedLight === lightValue) dtcgMatched++;
  else offToken.push({ theme: 'light', kind: 'dtcg', token: leaf.css, dtcg: lightValue, tokens: expectedLight ?? null });
  if (expectedDark === darkValue) dtcgMatched++;
  else offToken.push({ theme: 'dark', kind: 'dtcg', token: leaf.css, dtcg: darkValue, tokens: expectedDark ?? null });
}

const report = {
  generatedAt: new Date().toISOString(),
  source: tokens.$canonicalCss || 'assets/home-v19.css',
  baseline: baseline ? baselinePath : null,
  tokens: { light: Object.keys(tokens.light || {}).length, dark: Object.keys(tokens.dark || {}).length },
  css: { light: Object.keys(cssLight).length, dark: Object.keys(cssDark).length },
  dtcg: { leaves: dtcgLeaves.length, matched: dtcgMatched },
  maxOffToken: offToken.length + drifts.filter((d) => d.kind === 'css').length,
  drifts,
  offToken
};

const outDir = path.join(ROOT, 'docs', 'design-evidence');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'dembrandt-local-report.json'), JSON.stringify(report, null, 2) + '\n');
const md = `# Локальный Dembrandt-аналог (${report.generatedAt.slice(0, 10)})

Внешний Dembrandt CLI недоступен в окружении (npm EPERM/ECONNRESET), поэтому проверка
выполнена локальным скриптом \`scripts/dembrandt-local.js\` без сети и внешних зависимостей.

| Проверка | Результат |
|---|---:|
| Токенов в \`tokens.json\` | light: ${report.tokens.light}, dark: ${report.tokens.dark} |
| Объявлений \`--hn-*\` в CSS ядра | light: ${report.css.light}, dark: ${report.css.dark} |
| Листьев DTCG | ${report.dtcg.leaves}, совпало значений: ${dtcgMatched} |
| Расхождений с baseline | ${drifts.filter((d) => d.kind === 'baseline').length} |
| Расхождений CSS ↔ tokens.json | ${drifts.filter((d) => d.kind === 'css').length} |
| Off-token (DTCG ↔ tokens.json) | ${offToken.length} |
| **max-off-token** | **${report.maxOffToken}** |

## Дрейфы

${drifts.length ? drifts.map((d) => `- ${d.theme} \`${d.token}\` (${d.kind}): ${JSON.stringify(d.actual)} → ${JSON.stringify(d.expected)}`).join('\n') : 'Нет: CSS, tokens.json и baseline совпадают.'}

## Off-token

${offToken.length ? offToken.map((d) => `- ${d.theme} \`${d.token}\`: DTCG ${JSON.stringify(d.dtcg)} ↔ tokens.json ${JSON.stringify(d.tokens)}`).join('\n') : 'Нет: DTCG-выгрузка соответствует tokens.json.'}
`;
fs.writeFileSync(path.join(outDir, 'dembrandt-local-report.md'), md);
if (JSON_OUT) console.log(JSON.stringify(report, null, 2));
else console.log(`Dembrandt local OK: max-off-token ${report.maxOffToken}, drift baseline ${drifts.filter((d) => d.kind === 'baseline').length}, CSS↔tokens ${drifts.filter((d) => d.kind === 'css').length}, DTCG ${dtcgMatched}/${dtcgLeaves.length * 2} значений; отчёт docs/design-evidence/dembrandt-local-report.md`);
if (CHECK && report.maxOffToken > 0) process.exitCode = 1;
