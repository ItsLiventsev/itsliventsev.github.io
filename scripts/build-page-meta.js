#!/usr/bin/env node
'use strict';
/* Проставляет data-section и data-page-id на <body> по правилам assets/data/site-nav.json. */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');
const nav = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/site-nav.json'), 'utf8'));
const SKIP = new Set(['.git', 'node_modules', '_site', '.lighthouseci', 'visual-report', 'repo-site', 'site-audit', 'docs', 'scripts', 'tests']);
const pages = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const rel = dir ? dir + '/' + entry.name : entry.name;
    if (entry.isDirectory()) walk(rel);
    else if (entry.name.endsWith('.html')) pages.push(rel.replace(/\\/g, '/'));
  }
})('');

function matches(pattern, rel) {
  if (pattern === rel) return true;
  if (pattern.endsWith('/**')) return rel.startsWith(pattern.slice(0, -2));
  if (pattern.endsWith('**')) return rel.startsWith(pattern.slice(0, -2));
  return false;
}
function ruleFor(rel) {
  for (const rule of nav.sectionRules || []) {
    if ((rule.patterns || []).some(p => matches(p, rel))) return rule;
  }
  return { section: 'service', id: 'service' };
}
function pageId(rel) {
  if (rel === 'index.html') return 'home';
  return rel.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\//g, '-');
}
function patchBody(html, section, id) {
  const re = /<body\b([^>]*)>/i;
  const m = html.match(re);
  if (!m) return html;
  let attrs = m[1];
  attrs = attrs.replace(/\sdata-section="[^"]*"/g, '').replace(/\sdata-page-id="[^"]*"/g, '');
  const insert = ` data-section="${section}" data-page-id="${id}"`;
  return html.slice(0, m.index) + `<body${attrs}${insert}>` + html.slice(m.index + m[0].length);
}
const stale = [];
for (const rel of pages) {
  if (/^yandex_/.test(rel) || rel === 'assets/offline.html') continue;
  const file = path.join(ROOT, rel);
  const source = fs.readFileSync(file, 'utf8');
  if (!source.includes('class="hn-header"') && !['404.html', 'index.html', 'styleguide.html', 'admin.html', 'formulyar/index.html'].includes(rel)) continue;
  const rule = ruleFor(rel);
  const next = patchBody(source, rule.section || 'service', pageId(rel));
  if (next !== source) {
    stale.push(rel);
    if (!check) fs.writeFileSync(file, next);
  }
}
if (check) {
  if (stale.length) { console.error('Page meta --check: обновить ' + stale.length + ' страниц: ' + stale.slice(0, 8).join(', ')); process.exitCode = 1; }
  else console.log('Page meta --check: data-section/data-page-id актуальны');
} else console.log('Page meta: обновлено страниц — ' + stale.length);
