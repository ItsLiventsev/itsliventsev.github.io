#!/usr/bin/env node
'use strict';
/* Отчёт о весе страниц: CSS+JS+inline gzip, топ-20, сырые размеры.
   node scripts/report-page-weight.js [--json path] */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ROOT = path.resolve(__dirname, '..');
const OUT = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : path.join(ROOT, 'docs/design-evidence/baseline/top-20-pages.json');
const SKIP = new Set(['.git', 'node_modules', 'docs', 'scripts', 'tests', '_site', '.lighthouseci', 'visual-report', 'repo-site', 'site-audit', 'submissions']);
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.isDirectory()) walk(rel); else if (e.name.endsWith('.html')) pages.push(rel.replace(/\\/g, '/'));
  }
})('');
function gz(buf) { return zlib.gzipSync(buf).byteLength; }
const rows = [];
for (const rel of pages) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (/http-equiv="refresh"/i.test(html) || /^yandex_/.test(rel)) continue;
  const css = [...new Set([...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+\.css[^"']*)["']/g)].map(m => m[1].split('?')[0].replace(/^\//, '')))].filter(f => fs.existsSync(path.join(ROOT, f)));
  const js = [...new Set([...html.matchAll(/<script[^>]+src=["']([^"']+\.js[^"']*)["']/g)].map(m => m[1].split('?')[0].replace(/^\//, '')))].filter(f => fs.existsSync(path.join(ROOT, f)));
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
  const cssRaw = css.reduce((s, f) => s + fs.statSync(path.join(ROOT, f)).size, 0);
  const jsRaw = js.reduce((s, f) => s + fs.statSync(path.join(ROOT, f)).size, 0);
  const cssGz = css.length ? gz(Buffer.concat(css.map(f => fs.readFileSync(path.join(ROOT, f))))) : 0;
  const jsGz = js.length ? gz(Buffer.concat(js.map(f => fs.readFileSync(path.join(ROOT, f))))) : 0;
  const inlineGz = inline ? gz(Buffer.from(inline)) : 0;
  const section = (html.match(/<body[^>]*data-section="([^"]+)"/) || [])[1] || 'unknown';
  rows.push({ page: rel, section, cssRaw, jsRaw, cssGz, jsGz, inlineGz, totalGz: cssGz + jsGz + inlineGz, layers: [...css, ...js] });
}
rows.sort((a, b) => b.totalGz - a.totalGz);
const summary = {
  generatedAt: new Date().toISOString(),
  methodology: 'gzip по уникальным локальным CSS и JS из разметки + inline <style>; без шрифтов и изображений; HTML не входит в totalGz',
  pages: rows.length,
  over60kbTotal: rows.filter(r => r.totalGz > 61440).length,
  home: rows.find(r => r.page === 'index.html'),
  top20: rows.slice(0, 20)
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(summary, null, 2));
console.log(`Page weight: ${rows.length} страниц; >60 КБ gzip: ${summary.over60kbTotal}; топ-1 ${rows[0].page} — ${(rows[0].totalGz / 1024).toFixed(1)} КБ; главная — ${(summary.home.totalGz / 1024).toFixed(1)} КБ; отчёт: ${path.relative(ROOT, OUT)}`);
for (const r of summary.top20) console.log(`${(r.totalGz / 1024).toFixed(1).padStart(5)} КБ (CSS ${(r.cssGz / 1024).toFixed(1)}, JS ${(r.jsGz / 1024).toFixed(1)}, inline ${(r.inlineGz / 1024).toFixed(1)})  ${r.page}`);
