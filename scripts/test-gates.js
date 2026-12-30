/* Проверка, что релизные гейты (фаза 6) присутствуют в CI и локальных скриптах. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const workflow = read('.github/workflows/design-gates.yml');
for (const token of ['html-validate', 'lychee', 'lighthouse', 'browser-a11y', 'dembrandt-drift', 'screenshots', 'test-performance-budgets', 'test-gzip-budgets', 'test-progress']) {
  assert(workflow.includes(token), 'design-gates.yml: нет гейта ' + token);
}
assert(workflow.includes('pull_request') && workflow.includes('workflow_dispatch'), 'design-gates.yml: триггеры PR/ручной запуск');
const pkg = JSON.parse(read('package.json'));
for (const script of ['test:progress', 'test:gates', 'test:drift', 'test:screenshots']) {
  assert(pkg.scripts[script], 'package.json: нет скрипта ' + script);
}
assert(fs.existsSync(path.join(ROOT, '.htmlvalidate.json')), 'нет .htmlvalidate.json');
assert(fs.existsSync(path.join(ROOT, 'lighthouserc.json')), 'нет lighthouserc.json');
for (const f of ['tokens.json', 'wcag.json', 'components.json']) assert(fs.existsSync(path.join(ROOT, '.dembrandt', f)), 'нет .dembrandt/' + f);
const drift = read('scripts/dembrandt-drift.js');
assert(drift.includes('--approve') && drift.includes('docs') && drift.includes('baseline'), 'dembrandt-drift.js: нет approve/baseline');
console.log('Release gates OK: html-validate, lychee, Lighthouse CI, axe, Dembrandt drift, screenshots, budgets');
