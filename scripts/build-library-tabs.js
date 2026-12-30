#!/usr/bin/env node
'use strict';
/* Единая панель «Библиотека» на страницах Материалов, Архива и Ленты.
   node scripts/build-library-tabs.js [--check] */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');
const SKIP = new Set(['.git', 'node_modules', '_site', '.lighthouseci', 'visual-report', 'repo-site', 'site-audit', 'docs', 'scripts', 'tests']);
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.isDirectory()) walk(rel); else if (e.name.endsWith('.html')) pages.push(rel.replace(/\\/g, '/'));
  }
})('');
function tabFor(rel) {
  if (rel === 'articles.html' || rel.startsWith('articles/')) return ['/articles.html', rel === 'articles.html' ? 'page' : 'true'];
  if (rel === 'archive.html' || rel.startsWith('archive/')) return ['/archive.html', rel === 'archive.html' ? 'page' : 'true'];
  if (rel === 'feed.html' || rel.startsWith('feed/')) return ['/feed.html', rel === 'feed.html' ? 'page' : 'true'];
  return null;
}
const TABS = [['/articles.html', 'Материалы'], ['/archive.html', 'Архив'], ['/feed.html', 'Лента']];
function marker(tab) {
  const links = TABS.map(([href, label]) => `      <a href="${href}"${tab && tab[0] === href ? ` aria-current="${tab[1]}"` : ''}>${label}</a>`).join('\n');
  return `<nav class="lib-tabs" aria-label="Библиотека">\n${links}\n    </nav>`;
}
let changed = 0, skipped = 0;
for (const rel of pages) {
  if (/^yandex_/.test(rel) || rel === 'offline.html' || rel === 'assets/offline.html') continue;
  const tab = tabFor(rel);
  if (!tab) continue;
  const file = path.join(ROOT, rel);
  const source = fs.readFileSync(file, 'utf8');
  if (!source.includes('<main id="content">')) { skipped++; continue; }
  /* Снимаем прежнюю панель вместе с её отступом и переводом строки, не трогая
     отступ следующей разметки: повторный запуск должен быть побайтово идемпотентным. */
  let next = source.replace(/[ \t]*<nav class="lib-tabs" aria-label="Библиотека">[\s\S]*?<\/nav>\r?\n?/g, '');
  next = next.replace('<main id="content">', `<main id="content">\n    ${marker(tab)}`);
  if (next !== source) {
    changed++;
    if (!check) fs.writeFileSync(file, next);
  }
}
if (check) {
  if (changed) { console.error('Library tabs --check: обновить ' + changed + ' страниц'); process.exitCode = 1; }
  else console.log('Library tabs --check: панель Библиотеки актуальна');
} else console.log(`Library tabs: обновлено страниц — ${changed} (пропущено без main: ${skipped})`);
