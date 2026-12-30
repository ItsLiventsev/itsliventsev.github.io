#!/usr/bin/env node
/* ==========================================================================
   Сборка клиентского полнотекстового индекса для статического сайта.

   Один источник правды: assets/search-index.json собирается из HTML, а не
   правится руками. В CI работает `--check` — он пересобирает индекс в память
   и падает, если файл в репозитории разошёлся с разметкой.

   Порт scripts/build-search-index.py на Node.js: сборка больше не требует
   Python, весь инструментарий проекта — Node (см. docs/local-development.md).

   Что попадает в запись:
     title       — первый h1 страницы (fallback — <title> без суффикса сайта);
     url         — путь от корня, для index.html это «/»;
     category    — раздел сайта (см. categoryFor);
     description — meta description, обрезанный до 240 символов;
     content     — текст <main> без навигации, шапки, подвала и служебных блоков.
   ========================================================================== */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'search-index.json');
const SKIP = new Set(['admin.html', '404.html', 'assets/offline.html', 'components.html', 'styleguide.html']);
const SKIP_DIRS = new Set(['.git', 'node_modules', '__pycache__', '.arena', '_site', 'repo-site', 'site-audit']);
const SILENT = new Set(['script', 'style', 'noscript', 'svg', 'template', 'header', 'footer']);
const SILENT_CLASSES = ['skip-link', 'ui-skip', 'st-topbar', 'ui-masthead', 'ui-footer', 'ui-crumbs', 'ui-drawer', 'ui-tabbar', 'ui-search'];
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', mdash: '—', ndash: '–', hellip: '…', copy: '©' };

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

/* Минимальный потоковый токенизатор в духе html.parser: данные, старт-теги,
   конечные теги и самозакрывающиеся теги. Содержимое script/style — CDATA. */
function* tokens(html) {
  let i = 0;
  const length = html.length;
  while (i < length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) { yield { type: 'data', value: html.slice(i) }; return; }
    if (lt > i) yield { type: 'data', value: html.slice(i, lt) };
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
        yield { type: 'end', tag: m[1].toLowerCase() };
        i = lt + m[0].length;
        continue;
      }
      yield { type: 'data', value: '<' };
      i = lt + 1;
      continue;
    }
    if (!/[a-zA-Z]/.test(next || '')) {
      yield { type: 'data', value: '<' };
      i = lt + 1;
      continue;
    }
    // Ищем закрывающую > вне кавычек.
    let j = lt + 1;
    let quote = '';
    while (j < length) {
      const ch = html[j];
      if (quote) {
        if (ch === quote) quote = '';
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      j += 1;
    }
    if (j >= length) { yield { type: 'data', value: html.slice(lt) }; return; }
    const inner = html.slice(lt + 1, j);
    const selfClosing = /\/\s*$/.test(inner);
    const nameMatch = /^([a-zA-Z][^\s\/>]*)/.exec(inner);
    if (!nameMatch) { yield { type: 'data', value: '<' }; i = lt + 1; continue; }
    const tag = nameMatch[1].toLowerCase();
    const attrSource = inner.slice(nameMatch[0].length).replace(/\/\s*$/, '');
    const attrs = parseAttrs(attrSource);
    yield { type: 'start', tag, attrs, selfClosing };
    i = j + 1;
    if (!selfClosing && (tag === 'script' || tag === 'style')) {
      const closeRe = new RegExp('</' + tag + '\\s*>', 'ig');
      closeRe.lastIndex = i;
      const close = closeRe.exec(html);
      const contentEnd = close ? close.index : length;
      if (contentEnd > i) yield { type: 'data', value: html.slice(i, contentEnd) };
      if (close) { yield { type: 'end', tag }; i = close.index + close[0].length; } else i = length;
    }
  }
}

function extract(html) {
  const parser = {
    mute: [],
    mainDepth: 0,
    titleDepth: 0,
    h1Depth: 0,
    title: '',
    h1: '',
    description: '',
    mainText: [],
    bodyText: [],
  };
  const emit = (text) => {
    if (parser.mute.length) return;
    if (parser.mainDepth > 0) parser.mainText.push(text);
    parser.bodyText.push(text);
  };
  for (const token of tokens(html)) {
    if (token.type === 'data') {
      const clean = token.value.replace(/\s+/g, ' ').trim();
      if (!clean) continue;
      if (parser.titleDepth) parser.title += ' ' + clean;
      if (parser.h1Depth && !parser.mute.length) parser.h1 += ' ' + clean;
      emit(clean);
      continue;
    }
    if (token.type === 'start') {
      const { tag, attrs, selfClosing } = token;
      if (selfClosing) {
        // html.parser зовёт handle_startendtag: из атрибутов нам нужен только meta.
        if (tag === 'meta' && (attrs.name || '').toLowerCase() === 'description') {
          parser.description = attrs.content || '';
        }
        continue;
      }
      const classes = String(attrs.class || '').split(/\s+/).filter(Boolean);
      const silent = SILENT.has(tag) || classes.some((c) => SILENT_CLASSES.some((name) => c.includes(name)));
      if (silent) parser.mute.push(tag);
      if (tag === 'main') parser.mainDepth += 1;
      if (tag === 'title') parser.titleDepth += 1;
      else if (tag === 'h1') parser.h1Depth += 1;
      else if (tag === 'meta' && (attrs.name || '').toLowerCase() === 'description') parser.description = attrs.content || '';
      else if (tag === 'br') emit(' ');
      continue;
    }
    if (token.type === 'end') {
      const { tag } = token;
      if (!VOID.has(tag)) {
        for (let index = parser.mute.length - 1; index >= 0; index -= 1) {
          if (parser.mute[index] === tag) { parser.mute.splice(index, 1); break; }
        }
      }
      if (tag === 'main' && parser.mainDepth) parser.mainDepth -= 1;
      else if (tag === 'title' && parser.titleDepth) parser.titleDepth -= 1;
      else if (tag === 'h1' && parser.h1Depth) parser.h1Depth -= 1;
    }
  }
  return parser;
}

function categoryFor(rel) {
  const p = rel.replace(/\\/g, '/');
  if (p.startsWith('explainers/seti/')) return 'Теория · Сетевая лаборатория';
  if (p.startsWith('explainers/ofis/')) return 'Теория · Офисная лаборатория';
  if (p.startsWith('explainers/ops/')) return 'Теория · Серверная лаборатория';
  if (p.startsWith('explainers/ai/')) return 'Теория · ИИ-лаборатория';
  if (p === 'explainers/index.html' || p === 'explainers.html') return 'Теория';
  if (p.startsWith('stands/office/')) return 'Офисная лаборатория · учебная практика';
  if (p.startsWith('stands/ops/')) return 'Серверная лаборатория · учебная практика';
  if (p.startsWith('stands/')) return 'Сетевая лаборатория · учебная практика';
  if (p.startsWith('archive/')) return 'База знаний · архив';
  if (p.startsWith('feed/')) return 'Лента';
  if (p.startsWith('articles/')) return 'Статьи';
  if (p.startsWith('blog/')) return 'Заметки';
  if (p.startsWith('projects/')) return 'Проекты';
  if (p.endsWith('projects.html')) return 'Проекты';
  if (p.endsWith('articles.html')) return 'Материалы';
  if (p.endsWith('feed.html')) return 'Лента';
  if (p.endsWith('blog.html')) return 'Заметки';
  if (p.endsWith('archive.html')) return 'База знаний';
  if (p.endsWith('faq.html')) return 'Справка';
  if (p.endsWith('sitemap.html')) return 'Навигация';
  return 'Портфолио';
}

const isRedirect = (source) => /http-equiv="refresh"/i.test(source);
const stripTags = (value) => value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const squash = (value) => value.replace(/\s+/g, ' ').trim();

function granularRecords(records) {
  const seen = new Set(records.map((item) => item.url));
  const add = (record) => {
    if (!record.title || seen.has(record.url)) return;
    seen.add(record.url);
    records.push(record);
  };

  const mp = path.join(ROOT, 'assets/data/materials.json');
  if (fs.existsSync(mp)) {
    const data = JSON.parse(fs.readFileSync(mp, 'utf8'));
    const sections = Object.fromEntries((data.sections || []).map((s) => [String(s.id), s.title || '']));
    let works = {};
    const wp = path.join(ROOT, 'assets/data/works.json');
    if (fs.existsSync(wp)) works = JSON.parse(fs.readFileSync(wp, 'utf8')).works || {};
    (data.items || []).forEach((item, index) => {
      const itemId = item.id || ('material-' + String(index + 1).padStart(2, '0'));
      const workTitles = (item.works || []).filter((w) => works[w]).map((w) => works[w].title || '');
      const changelog = (item.changelog || []).filter((c) => c && typeof c === 'object').map((c) => String(c.note || '')).join(' ');
      const desc = item.desc || '';
      add({
        title: item.title || '',
        url: '/articles.html#' + itemId,
        category: 'Материал · ' + (sections[String(item.section)] || 'каталог'),
        description: (desc + ' · v' + String(item.version || '1.0') + ' · обновлено ' + String(item.updated || '')).slice(0, 240),
        content: squash([desc, (item.meta || []).join(' '), changelog, workTitles.join(' '), 'материал pdf v' + String(item.version || '1.0')].join(' ')).slice(0, 900),
        kind: 'material',
      });
    });
  }

  const gp = path.join(ROOT, 'stands/glossary.html');
  if (fs.existsSync(gp)) {
    const src = fs.readFileSync(gp, 'utf8');
    const re = /<div class="glossary-item" id="([^"]+)">\s*<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g;
    let m;
    while ((m = re.exec(src))) {
      const termHtml = m[2];
      const ddHtml = m[3];
      const term = stripTags(termHtml);
      if (!term) continue;
      const tagMatch = /class="gl-term-tag[^"]*">([^<]+)/.exec(termHtml);
      const tag = tagMatch ? tagMatch[1] : 'термин';
      const dd = stripTags(ddHtml);
      add({
        title: term,
        url: '/stands/glossary.html#' + m[1],
        category: 'Словарь · ' + tag,
        description: dd ? dd.slice(0, 240) : 'Термин словаря практик',
        content: squash(term + ' ' + dd).slice(0, 900),
        kind: 'glossary',
      });
    }
  }
  return records;
}

function walkHtml(dir, acc) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir === '.' ? item.name : dir + '/' + item.name;
    if (item.isDirectory()) {
      if (item.name.startsWith('.') || SKIP_DIRS.has(item.name)) continue;
      walkHtml(rel, acc);
    } else if (item.name.endsWith('.html')) {
      acc.push(rel);
    }
  }
  return acc;
}

/* Порядок как у pathlib.Path: сравниваем по сегментам пути, поэтому
   archive/computer-networks.html идёт раньше archive.html ('archive' < 'archive.html'). */
function comparePaths(a, b) {
  const pa = a.split('/');
  const pb = b.split('/');
  const len = Math.min(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    if (pa[i] < pb[i]) return -1;
    if (pa[i] > pb[i]) return 1;
  }
  return pa.length - pb.length;
}

function build() {
  const records = [];
  const files = walkHtml('.', []).sort(comparePaths);
  for (const rel of files) {
    if (SKIP.has(rel)) continue;
    const source = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (isRedirect(source)) continue;
    const parser = extract(source);
    const fallbackTitle = squash(parser.title).replace(/\s*·\s*itsliventsev\s*$/, '');
    const title = squash(parser.h1 || fallbackTitle);
    if (!title) continue;
    const text = parser.mainText.length ? parser.mainText : parser.bodyText;
    records.push({
      title,
      url: '/' + (rel === 'index.html' ? '' : rel),
      category: categoryFor(rel),
      description: squash(parser.description).slice(0, 240),
      content: squash(text.join(' ')).slice(0, 900),
    });
  }
  return granularRecords(records);
}

/* ——— Разбиение индекса ———
   assets/search-index.json хранит только лёгкие поля (title/url/category/
   description/kind) — его хватает для мгновенных результатов при открытии
   палитры. Полные тексты страниц лежат в чанках assets/search/content-N.json
   и догружаются поиском в фоне после первого открытия (loadContent()).
   Состав чанков описан в assets/search/manifest.json. */
const SEARCH_DIR = path.join(ROOT, 'assets', 'search');
const MANIFEST = path.join(SEARCH_DIR, 'manifest.json');
const CHUNK_SIZE = 90;

function splitIndex(records) {
  const light = records.map((item) => {
    const row = { title: item.title, url: item.url, category: item.category, description: item.description };
    if (item.kind) row.kind = item.kind;
    return row;
  });
  const chunks = [];
  for (let i = 0; i < records.length; i += CHUNK_SIZE) {
    chunks.push(records.slice(i, i + CHUNK_SIZE).map((item) => [item.url, item.content || '']));
  }
  const manifest = {
    version: 1,
    count: records.length,
    chunkSize: CHUNK_SIZE,
    /* url — в объекте, а не голой строкой: build-site-artifact переписывает
       ключ url при сборке под BASE_PATH, поэтому чанки работают и в /preview. */
    chunks: chunks.map((chunk, i) => ({ url: `/assets/search/content-${i + 1}.json`, records: chunk.length })),
  };
  return {
    light: JSON.stringify(light) + '\n',
    chunks: chunks.map((chunk) => JSON.stringify(chunk) + '\n'),
    manifest: JSON.stringify(manifest, null, 2) + '\n',
  };
}

function chunkFiles() {
  if (!fs.existsSync(SEARCH_DIR)) return [];
  return fs.readdirSync(SEARCH_DIR).filter((name) => /^content-\d+\.json$/.test(name)).sort();
}

function diffLight(current, records) {
  let old = [];
  try { old = JSON.parse(current); } catch { old = []; }
  const oldMap = new Map(old.map((item) => [item.url, item]));
  const newMap = new Map(records.map((item) => [item.url, item]));
  for (const url of [...new Set([...oldMap.keys(), ...newMap.keys()])].sort()) {
    if (!newMap.has(url)) console.log('  − страницы больше нет в индексе: ' + url);
    else if (!oldMap.has(url)) console.log('  + новая страница: ' + url);
    else {
      for (const field of ['title', 'category', 'description', 'kind']) {
        if (oldMap.get(url)[field] !== newMap.get(url)[field]) {
          console.log(`  ~ ${url}: изменилось поле ${field}`);
          break;
        }
      }
    }
  }
}

function main() {
  const records = build();
  const split = splitIndex(records);
  const expectedFiles = new Set(split.chunks.map((_, i) => `content-${i + 1}.json`));
  if (process.argv.includes('--check')) {
    const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    const manifestNow = fs.existsSync(MANIFEST) ? fs.readFileSync(MANIFEST, 'utf8') : '';
    const problems = [];
    if (current !== split.light) {
      problems.push('assets/search-index.json разошёлся с разметкой');
      diffLight(current, records);
    }
    if (manifestNow !== split.manifest) problems.push('assets/search/manifest.json разошёлся с индексом');
    split.chunks.forEach((payload, i) => {
      const file = path.join(SEARCH_DIR, `content-${i + 1}.json`);
      const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      if (now !== payload) problems.push(`assets/search/content-${i + 1}.json разошёлся с разметкой`);
    });
    for (const name of chunkFiles()) {
      if (!expectedFiles.has(name)) problems.push('лишний чанк assets/search/' + name);
    }
    if (!problems.length) {
      console.log(`search index OK: ${records.length} records match the markup (${split.chunks.length} chunks, light ${Buffer.byteLength(split.light, 'utf8')} bytes)`);
      return 0;
    }
    for (const problem of problems) console.log('  • ' + problem);
    console.log('Пересоберите: node scripts/build-search-index.js');
    return 1;
  }
  fs.mkdirSync(SEARCH_DIR, { recursive: true });
  fs.writeFileSync(OUT, split.light, 'utf8');
  fs.writeFileSync(MANIFEST, split.manifest, 'utf8');
  split.chunks.forEach((payload, i) => fs.writeFileSync(path.join(SEARCH_DIR, `content-${i + 1}.json`), payload, 'utf8'));
  for (const name of chunkFiles()) if (!expectedFiles.has(name)) fs.unlinkSync(path.join(SEARCH_DIR, name));
  const chunkBytes = split.chunks.reduce((sum, chunk) => sum + Buffer.byteLength(chunk, 'utf8'), 0);
  console.log(`wrote ${records.length} records to assets/search-index.json (${Buffer.byteLength(split.light, 'utf8')} bytes) + ${split.chunks.length} content chunks (${chunkBytes} bytes) + manifest`);
  return 0;
}

if (require.main === module) process.exit(main());
module.exports = { build, extract, categoryFor, splitIndex, CHUNK_SIZE };
