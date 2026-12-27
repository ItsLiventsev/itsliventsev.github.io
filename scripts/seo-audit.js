#!/usr/bin/env node
/* ==========================================================================
   SEO-аудит статического сайта: воспроизводимая карта страниц.
   Порт scripts/seo-audit.py на Node.js — сборка и проверки идут на одном
   инструментарии (Node).

   Собирает по каждому HTML-маршруту то, что реально лежит в разметке:
   длины title/description, видимый текст, входящие/исходящие ссылки,
   наличие в sitemap, canonical, noindex, типы JSON-LD, nofollow на свои
   страницы, видимые хлебные крошки.

   Запуск:
       node scripts/seo-audit.js           # печатает сводку и пишет CSV
       node scripts/seo-audit.js --quiet   # только пишет CSV
   Артефакт: docs/seo/page-map.csv (перезаписывается, коммитится как снимок).
   ========================================================================== */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://itsliventsev.github.io/';
const OUT = path.join(ROOT, 'docs', 'seo', 'page-map.csv');
const SKIP_DIRS = new Set(['.git', 'node_modules', '__pycache__', '.arena', '_site', 'repo-site', 'site-audit']);
const TITLE_MAX = 62;
const DESC_MAX = 170;
const THIN_WORDS = 350;
const YANDEX_FILES = new Set(['yandex_74e6f2b7e422703c.html', 'yandex_be1b9be51092fcd8.html']);

function pages(dir = '.', acc = []) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP_DIRS.has(item.name)) continue;
    const rel = dir === '.' ? item.name : dir + '/' + item.name;
    if (item.isDirectory()) pages(rel, acc);
    else if (item.name.endsWith('.html') && !YANDEX_FILES.has(rel)) acc.push(rel);
  }
  return acc;
}

const urlOf = (rel) => SITE + rel;
function urlToRel(url) {
  let rel = url.startsWith(SITE) ? url.slice(SITE.length) : url;
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  return rel;
}

function stripNoise(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ');
}

function countWords(text) {
  const m = text.match(/[А-Яа-яЁёA-Za-z]{2,}/g);
  return m ? m.length : 0;
}

function visibleWords(html) {
  let body = stripNoise(html);
  const cut = body.toLowerCase().indexOf('<body');
  if (cut !== -1) body = body.slice(cut);
  return countWords(body.replace(/<[^>]+>/g, ' '));
}

function jsonIslandWords(html) {
  let total = 0;
  for (const block of html.match(/<script[^>]*application\/json[^>]*>([\s\S]*?)<\/script>/gi) || []) {
    total += countWords(block.replace(/<[^>]+>/g, ' '));
  }
  return total;
}

function jsonldTypes(html) {
  const found = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    let data;
    try { data = JSON.parse(m[1]); } catch { found.push('INVALID'); continue; }
    for (const node of Array.isArray(data) ? data : [data]) {
      found.push(node && typeof node === 'object' && !Array.isArray(node) ? (node['@type'] || '?') : '?');
    }
  }
  return found;
}

function resolveInternal(page, href) {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean || /^(https?:|mailto:|tel:|javascript:|\/\/)/i.test(clean)) return null;
  let rel;
  if (clean.startsWith('/')) rel = clean.slice(1);
  else rel = path.posix.normalize(path.posix.join(path.posix.dirname(page), clean));
  if (rel.endsWith('/') || rel === '') rel += 'index.html';
  return rel;
}

function csvField(value) {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function main() {
  const quiet = process.argv.includes('--quiet');
  const files = pages().sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const sitemapUrls = new Set((sitemap.match(/<loc>([\s\S]*?)<\/loc>/g) || []).map((s) => s.replace(/<\/?loc>/g, '')));
  const sitemapRels = new Set([...sitemapUrls].map(urlToRel));
  const source = new Map(files.map((rel) => [rel, fs.readFileSync(path.join(ROOT, rel), 'utf8')]));

  const inlinks = new Map();
  const outlinks = new Map();
  for (const [rel, html] of source) {
    const re = /<a\b[^>]*href="([^"]+)"/gi;
    let m;
    while ((m = re.exec(html))) {
      const target = resolveInternal(rel, m[1]);
      if (target && source.has(target) && target !== rel) {
        inlinks.set(target, (inlinks.get(target) || 0) + 1);
        outlinks.set(rel, (outlinks.get(rel) || 0) + 1);
      }
    }
  }

  const rows = [];
  for (const rel of files) {
    const html = source.get(rel);
    const headEnd = html.indexOf('</head>');
    const head = headEnd !== -1 ? html.slice(0, headEnd) : html;
    const title = ((html.match(/<title>([\s\S]*?)<\/title>/) || [null, ''])[1]).trim();
    const desc = ((html.match(/<meta\s+name="description"\s+content="([\s\S]*?)"/) || [null, ''])[1]).trim();
    const canonical = (head.match(/<link\s+rel="canonical"\s+href="([^"]+)"/) || [null, ''])[1];
    const noindex = /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(head);
    const refresh = /http-equiv="refresh"/i.test(head);
    const nofollowInternal = (html.match(/<a\b[^>]*rel="[^"]*nofollow[^"]*"[^>]*href="(\/[^"]+|[^":]+\.html)"/gi) || []).length;
    const words = visibleWords(html);
    const island = jsonIslandWords(html);
    const types = jsonldTypes(html);
    const crumbs = /aria-label="Хлебные крошки"/.test(html) ? 'да' : 'нет';
    let expected = urlOf(rel);
    if (rel === 'index.html') expected = SITE;

    const flags = [];
    if (!noindex && !sitemapRels.has(rel)) flags.push('нет в sitemap');
    if (canonical && canonical !== expected && !refresh) flags.push('canonical≠URL');
    if (title.length > TITLE_MAX) flags.push('title>62');
    if (desc && desc.length > DESC_MAX) flags.push('description>170');
    if (!desc && !noindex) flags.push('нет description');
    if (!noindex && words < THIN_WORDS) flags.push(`тонко(<${THIN_WORDS} слов)`);
    if (island > words) flags.push('контент в JSON');
    if (!noindex && !(inlinks.get(rel) || 0)) flags.push('сирота(0 входящих)');
    if (types.includes('INVALID')) flags.push('битый JSON-LD');
    if (refresh) flags.push('редирект-заглушка');
    if (nofollowInternal) flags.push(`nofollow на свои же (${nofollowInternal})`);

    rows.push({
      url: expected,
      file: rel,
      section: rel.includes('/') ? rel.split('/')[0] : 'root',
      noindex: noindex ? 'да' : 'нет',
      in_sitemap: sitemapRels.has(rel) ? 'да' : 'нет',
      title_len: title.length,
      desc_len: desc.length,
      h1: ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [null, ''])[1]).trim(),
      words_visible: words,
      words_json_island: island,
      inlinks: inlinks.get(rel) || 0,
      outlinks: outlinks.get(rel) || 0,
      canonical,
      jsonld: types.join('|'),
      visible_crumbs: crumbs,
      flags: flags.join('; '),
    });
  }

  const indexable = rows.filter((r) => r.noindex === 'нет');
  if (!quiet) {
    console.log('── SEO-карта ──');
    console.log(`маршрутов: ${rows.length} · индексируемых: ${indexable.length} · в sitemap: ${sitemapRels.size}`);
    const problems = new Map();
    for (const row of indexable) {
      for (const flag of row.flags.split(';').map((s) => s.trim()).filter(Boolean)) {
        const key = flag.replace(/\s*\(\d+\)|\s*\(\d+ слов\)/g, '');
        problems.set(key, (problems.get(key) || 0) + 1);
      }
    }
    for (const [name, count] of [...problems.entries()].sort((a, b) => b[1] - a[1])) {
      console.log('  ' + name.padEnd(28) + ' ' + count);
    }
    const thin = indexable.filter((r) => r.words_visible < THIN_WORDS).length;
    const island = indexable.filter((r) => r.words_json_island > r.words_visible).length;
    console.log(`  видимого текста < ${THIN_WORDS} слов: ${thin} страниц (из них контент в JSON: ${island})`);
    const sortedWords = indexable.map((r) => r.words_visible).sort((a, b) => a - b);
    console.log('  медиана видимого текста: ' + sortedWords[Math.floor(sortedWords.length / 2)] + ' слов');
    const bySection = new Map();
    for (const row of indexable) {
      const cur = bySection.get(row.section) || [0, 0];
      cur[0] += 1; cur[1] += row.words_visible;
      bySection.set(row.section, cur);
    }
    console.log('  разделы: ' + [...bySection.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k} ${v[0]}`).join(', '));
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const fields = Object.keys(rows[0]);
  const csv = [fields.join(','), ...rows.map((row) => fields.map((f) => csvField(row[f])).join(','))].join('\n') + '\n';
  fs.writeFileSync(OUT, csv, 'utf8');
  if (!quiet) console.log(`CSV: ${path.relative(ROOT, OUT).replace(/\\/g, '/')} (${rows.length} строк)`);
}

main();
