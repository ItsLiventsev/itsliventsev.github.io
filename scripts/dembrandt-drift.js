/* Dembrandt drift gate: токены ядра не должны молча расходиться с baseline.
   node scripts/dembrandt-drift.js          — проверить (падает при дрейфе)
   node scripts/dembrandt-drift.js --approve — осознанно обновить baseline */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
const baseFile = path.join(ROOT, 'docs', 'baseline', 'tokens.json');
const curFile = path.join(ROOT, 'tokens.json');
if (process.argv.includes('--approve')) {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'baseline-audit.js')], { stdio: 'inherit', cwd: ROOT });
  console.log('Dembrandt drift: baseline обновлён (--approve)');
  process.exit(0);
}
if (!fs.existsSync(baseFile)) {
  console.error('Dembrandt drift: нет docs/baseline/tokens.json — запустите node scripts/baseline-audit.js');
  process.exit(1);
}
const base = JSON.parse(fs.readFileSync(baseFile, 'utf8'));
const cur = JSON.parse(fs.readFileSync(curFile, 'utf8'));
const drift = [];
for (const theme of ['light', 'dark']) {
  const a = base[theme] || {};
  const b = cur[theme] || {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key.startsWith('ai-')) continue; // AI-токены живут отдельным слоем ai.css, не в ядре :root
    if (a[key] !== b[key]) drift.push({ theme, token: key, baseline: a[key], current: b[key] });
  }
}
if (drift.length) {
  console.error('Dembrandt drift: токены разошлись с baseline (' + drift.length + '):');
  drift.slice(0, 20).forEach((d) => console.error('  ' + d.theme + ' --hn-' + d.token + ': ' + d.baseline + ' → ' + d.current));
  console.error('Осознанное изменение: node scripts/dembrandt-drift.js --approve');
  process.exit(1);
}
console.log('Dembrandt drift OK: ' + Object.keys(base.light || {}).length + ' light / ' + Object.keys(base.dark || {}).length + ' dark токенов совпадают с baseline');
