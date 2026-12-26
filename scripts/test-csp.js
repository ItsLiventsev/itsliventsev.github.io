'use strict';
// CSP-хэши сверяются с фактическими инлайн-скриптами и обработчиками.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', 'node_modules', '_site', '.gigatool', 'visual-report', 'repo-site', 'site-audit']);
const sha256 = (value) => "sha256-" + crypto.createHash('sha256').update(value, 'utf8').digest('base64');
const problems = [];
let checked = 0;

function pages(dir = '.', acc = []) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (dir === '.' && SKIP.has(item.name)) continue;
    const rel = dir === '.' ? item.name : dir + '/' + item.name;
    if (item.isDirectory()) pages(rel, acc);
    else if (item.name.endsWith('.html')) acc.push(rel);
  }
  return acc;
}

for (const rel of pages()) {
  if (/^yandex_[a-f0-9]+\.html$/.test(rel)) continue;
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const meta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/i);
  if (!meta) { problems.push(rel + ': нет meta CSP'); continue; }
  const csp = meta[1];
  const scriptSrc = (csp.match(/script-src ([^;]+)/) || [])[1] || '';
  if (scriptSrc.includes("'unsafe-inline'")) problems.push(rel + ": script-src содержит 'unsafe-inline'");
  if (!scriptSrc.includes("'self'")) problems.push(rel + ": script-src без 'self'");

  const scripts = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = (attrs.match(/type\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
    if (/json/i.test(type) || !m[2].trim()) continue;
    scripts.push(sha256(m[2]));
  }
  const handlers = [];
  const markup = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
  for (const m of markup.matchAll(/\son[a-z]+\s*=\s*"([^"]*)"/gi)) if (m[1].trim()) handlers.push(sha256(m[1]));
  for (const hash of scripts) if (!scriptSrc.includes(hash)) problems.push(rel + ': в script-src нет хэша инлайн-скрипта ' + hash);
  for (const hash of handlers) {
    if (!scriptSrc.includes(hash)) problems.push(rel + ': в script-src нет хэша обработчика ' + hash);
    if (!scriptSrc.includes("'unsafe-hashes'")) problems.push(rel + ": для обработчиков нужен 'unsafe-hashes'");
  }
  if (!/default-src 'self'/.test(csp) || !/object-src 'none'/.test(csp) || !/manifest-src 'self'/.test(csp)) problems.push(rel + ': ослаблены базовые директивы CSP');
  checked += 1;
}

assert.deepEqual(problems, [], 'CSP не совпадает с содержимым страниц:\n  ' + problems.slice(0, 30).join('\n  '));
console.log(`CSP: ${checked} страниц, хэши скриптов и обработчиков совпадают, unsafe-inline в script-src запрещён`);
