'use strict';
/* Бюджеты статических ассетов по типам страниц: node scripts/test-performance-budgets.js
   Считаем сырой размер локальных CSS/JS, реально подключённых к каждой странице.
   Внешние stylesheet/script запрещены: публичные страницы не должны зависеть от CDN. */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const cfg = require('../tests/performance-budgets.json');
const SKIP_DIRS = new Set([
  '.git', 'node_modules', '__pycache__', '.arena', '.gigatool', '.multitool',
  '_site', 'repo-site', 'site-audit', 'visual-report', 'docs', 'scripts',
]);

function walk(dir, out) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const rel = dir ? dir + '/' + entry.name : entry.name;
    if (entry.isDirectory()) walk(rel, out);
    else if (entry.name.endsWith('.html')) out.push(rel);
  }
  return out;
}

function classify(rel) {
  if (rel === 'index.html') return 'home';
  if (rel === 'admin.html') return 'admin';
  if (rel === 'feed.html' || rel.startsWith('feed/')) return 'feed';
  if (rel === 'articles.html') return 'materials';
  if (rel.startsWith('articles/')) return 'article';
  if (rel === 'projects.html' || rel.startsWith('projects/')) return 'projects';
  if (rel === 'explainers.html' || rel.startsWith('explainers/')) return 'explainers';
  if (rel.startsWith('stands/netlab/')) return 'netlab';
  if (rel === 'stands/index.html') return 'standshub';
  if (rel.startsWith('stands/')) return 'stands';
  return 'service';
}

const budgetByClass = cfg.limits;
const pages = [];
const problems = [];
const max = {};

for (const rel of walk('', [])) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (/http-equiv="refresh"/i.test(html)) continue;
  if (/^yandex_[0-9a-f]+\.html$/i.test(path.basename(rel))) continue;

  const klass = classify(rel);
  const budget = budgetByClass[klass];
  if (!budget) { problems.push(`${rel}: нет бюджета для класса ${klass}`); continue; }

  for (const tag of html.matchAll(/<(?:link|script)\b[^>]*>/gi)) {
    const text = tag[0];
    const isScript = /^<script\b/i.test(text);
    const isStylesheet = /^<link\b/i.test(text) && /\brel="stylesheet"/i.test(text);
    if (!isScript && !isStylesheet) continue;
    if (/(?:href|src)="https?:\/\//i.test(text)) problems.push(`${rel}: внешний ассет — ${text.slice(0, 120)}`);
  }

  const refs = new Set();
  for (const match of html.matchAll(/(?:href|src)="(\/assets\/[^"?#]+\.(?:css|js))(?:\?[^"#]*)?"/gi)) refs.add(match[1]);
  let css = 0;
  let js = 0;
  for (const ref of refs) {
    const file = path.join(ROOT, ref.replace(/^\//, ''));
    if (!fs.existsSync(file)) { problems.push(`${rel}: ассет не найден — ${ref}`); continue; }
    const size = fs.statSync(file).size;
    if (ref.endsWith('.css')) css += size;
    else if (ref.endsWith('.js')) js += size;
  }
  if (css > budget.css) problems.push(`${rel} [${klass}]: CSS ${css} > ${budget.css}`);
  if (js > budget.js) problems.push(`${rel} [${klass}]: JS ${js} > ${budget.js}`);

  const m = max[klass] || { css: 0, js: 0, pages: 0, cssPage: '', jsPage: '' };
  m.pages += 1;
  if (css > m.css) { m.css = css; m.cssPage = rel; }
  if (js > m.js) { m.js = js; m.jsPage = rel; }
  max[klass] = m;
  pages.push({ rel, klass, css, js });
}

for (const klass of Object.keys(budgetByClass).sort()) {
  const m = max[klass] || { css: 0, js: 0, pages: 0, cssPage: '—', jsPage: '—' };
  console.log(`${klass}: ${m.pages} стр. · CSS ${m.css}/${budgetByClass[klass].css} (${m.cssPage}) · JS ${m.js}/${budgetByClass[klass].js} (${m.jsPage})`);
}

if (problems.length) {
  console.error('Performance budgets FAILED:');
  for (const p of problems.slice(0, 40)) console.error('  ✗ ' + p);
  if (problems.length > 40) console.error(`  … ещё ${problems.length - 40}`);
  process.exitCode = 1;
} else {
  console.log(`Performance budgets OK: ${pages.length} страниц в ${Object.keys(budgetByClass).length} классах`);
}
