'use strict';
/* Бюджеты gzip по плану фазы 1 и 0: CSS из <link rel=stylesheet> (главная ≤ 35 КБ, страница ≤ 60 КБ)
   и сумма CSS+JS+inline <style> (текущий потолок из baseline: главная ≤ 40 КБ, страница ≤ 120 КБ).
   HTML, шрифты и изображения не входят в сумму. */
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
  const clean = (href) => href.replace(/^https?:\/\/[^/]+/, '').replace(/^\//, '').split('?')[0].split('#')[0];
  for (const href of hrefs) {
    const rel = clean(href);
    if (rel.startsWith('assets/') && fs.existsSync(path.join(ROOT, rel))) files.add(rel);
  }
  if (!files.size) continue;
  let css = 0;
  for (const rel of files) css += zlib.gzipSync(fs.readFileSync(path.join(ROOT, rel))).byteLength;
  const scripts = [...new Set([...html.matchAll(/<script[^>]+src=["']([^"']+\.js[^"']*)["']/g)].map((m) => clean(m[1])))].filter((rel) => rel.startsWith('assets/') && fs.existsSync(path.join(ROOT, rel)));
  let js = 0;
  for (const rel of scripts) js += zlib.gzipSync(fs.readFileSync(path.join(ROOT, rel))).byteLength;
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  let inlineGz = 0;
  if (inline) {
    const full = zlib.gzipSync(Buffer.from(inline)).byteLength;
    // В HTML style уже сжат рядом с разметкой; для суммарного бюджета считаем отдельный gzip как верхнюю оценку.
    inlineGz = full;
  }
  const total = css + js + inlineGz;
  const isHome = file === 'index.html';
  rows.push({ file, css, js, inlineGz, total });
  const limit = isHome ? budgets.home : budgets.page;
  if (css > limit) problems.push(`${file}: CSS ${css} B gzip > ${limit} B`);
  const totalLimit = isHome ? budgets.homeTotal : budgets.totalPage;
  if (total > totalLimit) problems.push(`${file}: сумма CSS+JS+inline ${total} B gzip > ${totalLimit} B`);
}
rows.sort((a, b) => b.total - a.total);
assert.deepEqual(problems, [], 'Gzip-бюджеты превышены:\n  ' + problems.join('\n  '));
const home = rows.find((r) => r.file === 'index.html');
const kb = (n) => (Math.round(n / 102.4) / 10).toFixed(1);
console.log(`Gzip budgets OK: ${rows.length} страниц; главная CSS ${kb(home ? home.css : 0)} КБ, сумма ${kb(home ? home.total : 0)} КБ (≤ ${kb(budgets.homeTotal)}); максимум CSS ${kb(rows[0].css)} КБ; максимум суммы ${kb(rows[0].total)} КБ (${rows[0].file}, ≤ ${kb(budgets.totalPage)})`);
console.log('Топ-5 по сумме: ' + rows.slice(0, 5).map((r) => `${r.file} ${kb(r.total)} КБ`).join('; '));
