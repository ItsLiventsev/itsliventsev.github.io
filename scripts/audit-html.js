#!/usr/bin/env node
/* ==========================================================================
   Аудит структуры всех HTML: баланс тегов, один h1, дубли id, битые ссылки.
   Порт scripts/audit-html.py на Node.js — у проекта один инструментарий (Node).

   Запуск: node scripts/audit-html.js
   Код возврата 1 — есть структурные ошибки, дубли id на странице, не ровно
   один h1 или битые внутренние ссылки.
   ========================================================================== */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const SKIP_DIRS = new Set(['node_modules', '_site', 'repo-site', 'site-audit']);
const YANDEX_FILES = new Set(['yandex_74e6f2b7e422703c.html', 'yandex_be1b9be51092fcd8.html']);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntities(value) {
  return String(value).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (match, code) => {
    if (code[0] === '#') {
      const num = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(num) ? String.fromCodePoint(num) : match;
    }
    const lower = code.toLowerCase();
    return Object.prototype.hasOwnProperty.call(ENTITIES, lower) ? ENTITIES[lower] : match;
  });
}

function parseAttrs(source) {
  const attrs = {};
  const re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(source))) {
    const name = m[1].toLowerCase();
    const value = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : '';
    attrs[name] = decodeEntities(value);
  }
  return attrs;
}

/* Токенизатор в духе html.parser: данные не нужны, нужны только теги и их
   позиции (строка) для сообщений об ошибках. */
function* tokens(html) {
  let i = 0;
  const length = html.length;
  while (i < length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) return;
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end < 0 ? length : end + 3;
      continue;
    }
    if (html.startsWith('<![CDATA[', lt)) {
      const end = html.indexOf(']]>', lt + 9);
      i = end < 0 ? length : end + 3;
      continue;
    }
    const next = html[lt + 1];
    if (next === '!' || next === '?') {
      const end = html.indexOf('>', lt + 2);
      i = end < 0 ? length : end + 1;
      continue;
    }
    if (next === '/') {
      const m = /^<\/([a-zA-Z][^\s>]*)\s*>/.exec(html.slice(lt, lt + 200));
      if (m) {
        yield { type: 'end', tag: m[1].toLowerCase(), line: lineAt(html, lt) };
        i = lt + m[0].length;
        continue;
      }
      i = lt + 1;
      continue;
    }
    if (!/[a-zA-Z]/.test(next || '')) { i = lt + 1; continue; }
    let j = lt + 1;
    let quote = '';
    while (j < length) {
      const ch = html[j];
      if (quote) { if (ch === quote) quote = ''; }
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '>') break;
      j += 1;
    }
    if (j >= length) return;
    const inner = html.slice(lt + 1, j);
    const selfClosing = /\/\s*$/.test(inner);
    const nameMatch = /^([a-zA-Z][^\s\/>]*)/.exec(inner);
    if (!nameMatch) { i = lt + 1; continue; }
    const tag = nameMatch[1].toLowerCase();
    const attrs = parseAttrs(inner.slice(nameMatch[0].length).replace(/\/\s*$/, ''));
    yield { type: 'start', tag, attrs, selfClosing, line: lineAt(html, lt) };
    i = j + 1;
    if (!selfClosing && (tag === 'script' || tag === 'style')) {
      const closeRe = new RegExp('</' + tag + '\\s*>', 'ig');
      closeRe.lastIndex = i;
      const close = closeRe.exec(html);
      if (!close) return;
      yield { type: 'end', tag, line: lineAt(html, close.index) };
      i = close.index + close[0].length;
    }
  }
}

function lineAt(html, offset) {
  let line = 1;
  for (let i = 0; i < offset; i += 1) if (html.charCodeAt(i) === 10) line += 1;
  return line;
}

function walkHtml(dir, acc) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (item.name.startsWith('.') || SKIP_DIRS.has(item.name)) continue;
    const rel = dir === '.' ? item.name : dir + '/' + item.name;
    if (item.isDirectory()) walkHtml(rel, acc);
    else if (item.name.endsWith('.html') && !YANDEX_FILES.has(rel)) acc.push(rel);
  }
  return acc;
}

const pages = walkHtml('.', []).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const errors = [];
const idPages = new Map();
const h1Count = new Map();
const linksBad = [];

for (const page of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const stack = [];
  let h1 = 0;
  for (const token of tokens(html)) {
    if (token.type === 'start') {
      if (token.selfClosing) continue; // handle_startendtag: в аудите не участвует
      const { tag, attrs, line } = token;
      if (tag === 'h1') { h1 += 1; h1Count.set(page, (h1Count.get(page) || 0) + 1); }
      if (Object.prototype.hasOwnProperty.call(attrs, 'id')) {
        if (!idPages.has(attrs.id)) idPages.set(attrs.id, []);
        idPages.get(attrs.id).push(page);
      }
      if (!VOID.has(tag)) stack.push(tag);
      if (tag === 'a' && Object.prototype.hasOwnProperty.call(attrs, 'href')) {
        const href = attrs.href;
        if (!href.startsWith('mailto:') && !href.startsWith('javascript:') && !href.startsWith('http')) {
          const base = href.split('#')[0].split('?')[0];
          if (base) {
            const resolved = base.startsWith('/')
              ? base.slice(1)
              : path.posix.normalize(path.posix.join(path.posix.dirname(page), base));
            if (resolved && !fs.existsSync(path.join(ROOT, resolved.split('/').join(path.sep)))) {
              linksBad.push([page, href]);
            }
          }
        }
      }
      continue;
    }
    if (token.type === 'end') {
      const { tag, line } = token;
      if (VOID.has(tag)) continue;
      if (stack.length && stack[stack.length - 1] === tag) {
        stack.pop();
      } else if (stack.includes(tag)) {
        while (stack.length && stack[stack.length - 1] !== tag) {
          errors.push([page, 'незакрыт ' + stack.pop() + ' @' + line]);
        }
        if (stack.length) stack.pop();
      } else {
        errors.push([page, 'лишний закрывающий ' + tag + ' @строка ' + line]);
      }
    }
  }
  if (stack.length) errors.push([page, 'незакрыты: ' + stack.join(',')]);
  h1Count.set(page, h1);
}

const dups = [...idPages.entries()].filter(([, list]) => list.length > 1);
const samePageDups = [...idPages.entries()].filter(([, list]) => list.length > new Set(list).size);

console.log('страниц:', pages.length);
console.log('ошибок структуры:', errors.length);
for (const e of errors) console.log('  ERR', e);
console.log('дублей id между страницами (норма для шаблонов):', dups.length);
console.log('дублей id внутри одной страницы:', samePageDups.length, Object.fromEntries(samePageDups.slice(0, 5)));
console.log('страниц без ровно одного h1:', pages.filter((p) => h1Count.get(p) !== 1).slice(0, 8));
console.log('битых ссылок:', linksBad.length, linksBad.slice(0, 6));

if (errors.length || samePageDups.length || pages.some((p) => h1Count.get(p) !== 1) || linksBad.length) {
  process.exit(1);
}
