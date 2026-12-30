'use strict';
/* Бюджет gzip-CSS по плану фазы 1: главная ≤ 35 КБ, любая страница ≤ 60 КБ.
   Считаются уникальные локальные CSS-файлы, подключённые через <link rel="stylesheet">. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', 'node_modules', 'docs', 'visual-report', '_site', 'repo-site', 'site-audit', '.gigatool', '.multitool']);
const budgets = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'gzip-budgets.json'), 'utf8'));
const htmlFiles = [];
(function walk(dir) {
  for (const item of fs.readdirSync(path.join(ROOT, dir || '.'), { withFileTypes: true })) {
    if (SKIP.has(item.name)) continue;
    const rel = dir ? dir + '/' + item.name : item.name;
    if (item.isDirectory()) walk(rel);
    else if (item.name.endsWith('.html')) htmlFiles.push(rel);
  }
})('');

const problems = [];
const rows = [];
for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (/http-equiv="refresh"/i.test(html) || /(^|\/)yandex_[^/]+\.html$/.test(file)) continue;
  const hrefs = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+\.css[^"']*)["']/g)].map((m) => m[1])
    .concat([...html.matchAll(/<link[^>]+href=["']([^"']+\.css[^"']*)["'][^>]*rel=["']stylesheet["']/g)].map((m) => m[1]));
  const files = new Set();
  for (const href of hrefs) {
    const clean = href.replace(/^https?:\/\/[^/]+/, '').replace(/^\//, '').split('?')[0].split('#')[0];
    if (clean.startsWith('assets/') && fs.existsSync(path.join(ROOT, clean))) files.add(clean);
  }
  if (!files.size) continue;
  let total = 0;
  for (const rel of files) total += zlib.gzipSync(fs.readFileSync(path.join(ROOT, rel))).byteLength;
  rows.push({ file, total });
  const limit = file === 'index.html' ? budgets.home : budgets.page;
  if (total > limit) problems.push(`${file}: ${total} B gzip > ${limit} B`);
}
assert.deepEqual(problems, [], 'Gzip-бюджеты CSS превышены:\n  ' + problems.join('\n  '));
rows.sort((a, b) => b.total - a.total);
const home = rows.find((r) => r.file === 'index.html');
console.log(`Gzip budgets OK: ${rows.length} страниц; главная ${Math.round((home ? home.total : 0) / 102.4) / 10} КБ (≤ 35), максимум ${Math.round(rows[0].total / 102.4) / 10} КБ (${rows[0].file}, ≤ 60)`);
