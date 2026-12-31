#!/usr/bin/env node
'use strict';
/* ==========================================================================
   Бандлы CSS и JS для лабораторных страниц: node scripts/build-bundles.js [--check]

   CSS-слои остаются источником правды в design-code.json. Бандл собирается из
   перечисленных там слоёв в порядке подключения и заменяет их группу в HTML;
   минификация консервативная (scripts/lib/minify-css.js) и не меняет смысл
   правил. JS-бандлы собираются из уже минифицированных/готовых IIFE-скриптов
   в исходном порядке — defer-скрипты выполняются последовательно.

   --check ничего не пишет и падает, если бандлы или разметка разошлись.
   ========================================================================== */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { minifyCss } = require('./lib/minify-css');

const ROOT = path.resolve(__dirname, '..');
const CHECK = process.argv.includes('--check');
const code = require('../design-code.json');
const CSS_BUNDLES = code.bundles || {};
const JS_BUNDLES = {
  'assets/stand-lab.js': [
    'assets/mascots.js', 'assets/fgos-skills.js', 'assets/league.js', 'assets/dom-kit.js',
    'assets/stands.js', 'assets/lab-kit.js', 'assets/home-v19.js', 'assets/lab-assistant.js'
  ],
  'assets/stand-ops.js': [
    'assets/mascots.js', 'assets/ops-engine.js', 'assets/dom-kit.js', 'assets/stands.js',
    'assets/ops-kit.js', 'assets/home-v19.js', 'assets/lab-assistant.js'
  ],
  'assets/stand-office.js': [
    'assets/mascots.js', 'assets/office-engine.js', 'assets/dom-kit.js', 'assets/stands.js',
    'assets/office-kit.js', 'assets/home-v19.js'
  ]
};
const SKIP_DIRS = new Set(['.git', 'node_modules', '_site', '.ogbuild']);

function walk(dir = '.', acc = []) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (item.name.startsWith('.') && SKIP_DIRS.has(item.name)) continue;
    if (item.isDirectory()) {
      if (SKIP_DIRS.has(item.name)) continue;
      walk(dir === '.' ? item.name : dir + '/' + item.name, acc);
    } else if (item.name.endsWith('.html')) {
      acc.push(dir === '.' ? item.name : dir + '/' + item.name);
    }
  }
  return acc;
}

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function hrefPath(href) {
  return href.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+/, '').split('?')[0].split('#')[0];
}
function bundleContent(rel, members) {
  const source = members.map((member) => read(member)).join('\n');
  if (rel.endsWith('.css')) return minifyCss(source) + '\n';
  return members.map((member) => read(member).trim()).join('\n;\n') + '\n';
}
function validateJs(rel, text) {
  try {
    new vm.Script(text, { filename: rel });
  } catch (error) {
    throw new Error('JS-бандл ' + rel + ' не разбирается: ' + error.message);
  }
}
function applyEdits(html, edits) {
  let out = html;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, edit.start) + edit.replacement + out.slice(edit.end);
  }
  return out;
}

function replaceCssBundle(html, bundle, members) {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => ({
    start: m.index, end: m.index + m[0].length, tag: m[0], href: (m[0].match(/\bhref="([^"]+)"/i) || [])[1] || ''
  })).filter((link) => /\brel="stylesheet"/i.test(link.tag));
  const memberSet = new Set(members);
  const positions = links.map((link, index) => ({ link, index })).filter(({ link }) => memberSet.has(hrefPath(link.href)));
  if (!positions.length) return html;
  const found = new Set(positions.map(({ link }) => hrefPath(link.href)));
  for (const member of members) {
    if (!found.has(member)) return html;
  }
  const indexes = positions.map(({ index }) => index).sort((a, b) => a - b);
  for (let i = 1; i < indexes.length; i += 1) {
    if (indexes[i] !== indexes[i - 1] + 1) return html;
  }
  if (positions.length !== members.length) return html;
  const edits = positions.map(({ link }, pos) => ({
    start: link.start,
    end: link.end,
    replacement: pos === 0 ? `<link rel="stylesheet" href="/${bundle}">` : ''
  }));
  return applyEdits(html, edits);
}

function replaceJsBundle(html, bundle, members) {
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/gi)].map((m) => ({
    start: m.index, end: m.index + m[0].length, tag: m[0], href: m[1]
  }));
  const memberSet = new Set(members);
  const positions = scripts.map((script, index) => ({ script, index })).filter(({ script }) => memberSet.has(hrefPath(script.href)));
  if (!positions.length) return html;
  const found = new Set(positions.map(({ script }) => hrefPath(script.href)));
  for (const member of members) {
    if (!found.has(member)) return html;
  }
  if (positions.length !== members.length) return html;
  if (positions.some(({ script }) => !/\bdefer\b/i.test(script.tag) || /\basync\b/i.test(script.tag))) return html;
  const indexes = positions.map(({ index }) => index).sort((a, b) => a - b);
  for (let i = 1; i < indexes.length; i += 1) {
    if (indexes[i] !== indexes[i - 1] + 1) return html;
  }
  const edits = positions.map(({ script }, pos) => ({
    start: script.start,
    end: script.end,
    replacement: pos === 0 ? `<script defer src="/${bundle}"></script>` : ''
  }));
  return applyEdits(html, edits);
}

function rewrite(html) {
  let out = html;
  for (const [bundle, members] of Object.entries(CSS_BUNDLES)) out = replaceCssBundle(out, bundle, members);
  for (const [bundle, members] of Object.entries(JS_BUNDLES)) out = replaceJsBundle(out, bundle, members);
  return out;
}

function main() {
  const changes = [];
  const bundles = { ...CSS_BUNDLES, ...JS_BUNDLES };
  for (const [rel, members] of Object.entries(bundles)) {
    for (const member of members) {
      if (!fs.existsSync(path.join(ROOT, member))) throw new Error('Нет исходника для бандла ' + rel + ': ' + member);
    }
    const next = bundleContent(rel, members);
    if (rel.endsWith('.js')) validateJs(rel, next);
    const current = fs.existsSync(path.join(ROOT, rel)) ? read(rel) : null;
    if (current !== next) {
      changes.push(rel);
      if (!CHECK) fs.writeFileSync(path.join(ROOT, rel), next);
    }
  }
  let pages = 0;
  for (const file of walk().sort()) {
    const html = read(file);
    const next = rewrite(html);
    if (next === html) continue;
    pages += 1;
    if (CHECK) changes.push(file);
    else fs.writeFileSync(path.join(ROOT, file), next);
  }
  if (CHECK) {
    if (changes.length) {
      console.error('build-bundles --check: расходятся файлы (' + changes.length + '):\n  ' + changes.slice(0, 30).join('\n  '));
      process.exit(1);
    }
    console.log('build-bundles --check: ' + Object.keys(bundles).length + ' бандлов и разметка актуальны');
    return;
  }
  console.log('bundles: CSS ' + Object.keys(CSS_BUNDLES).length + ', JS ' + Object.keys(JS_BUNDLES).length + ', страниц обновлено ' + pages);
}

main();
