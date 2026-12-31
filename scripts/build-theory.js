#!/usr/bin/env node
/* ==========================================================================
   Генератор теоретической базы сайта: node scripts/build-theory.js [--check]

   Источник правды: content/theory/*.md (42 темы по трём пространствам и ИИ-лаборатории).
   Что пишется:
     explainers/index.html             главный хаб «Теория»
     explainers/<dir>/index.html       4 страницы направлений
     explainers/<dir>/<num>-<slug>.html 42 тематические страницы
     explainers.html                   редирект-заглушка старого адреса

   --check (CI) ничего не пишет и падает, если записанные страницы разошлись
   с исходниками. SEO-блок и CSP пишет build-seo после генератора — при
   сверке они не учитываются.
   ========================================================================== */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { stamp } = require('./lib/asset-version');
const { parseTopicFile } = require('./lib/theory-markdown');
const { DIRECTIONS, ORDER, PRACTICE } = require('./lib/theory-ui');
const { topicPage, directionPage, hubPage, redirectPage } = require('./lib/theory-pages');
const { patchHeader, patchFooter } = require('./lib/brand-menu');

const ROOT = path.resolve(__dirname, '..');
const SOURCE_DIR = path.join(ROOT, 'content', 'theory');
const CHECK = process.argv.includes('--check');

/* Финальная страница теории равна тому, что делает build-all:
   data-section/data-page-id (build-page-meta), шапка из site-nav (build-brand-menu),
   версии статики (stamp). Иначе build-theory --check сравнивал бы сырой шаблон
   с уже собранной страницей и падал на каждом explainers-файле. */
function pageId(rel) {
  return rel.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\//g, '-');
}
function finalise(rel, html) {
  let out = html;
  if (out.includes('class="hn-header"')) {
    out = out.replace(/<body\b([^>]*)>/i, (match, attrs) => {
      const clean = attrs.replace(/\sdata-section="[^"]*"/g, '').replace(/\sdata-page-id="[^"]*"/g, '');
      return `<body${clean} data-section="theory" data-page-id="${pageId(rel)}">`;
    });
    out = patchHeader(patchFooter(out));
  }
  return stamp(out);
}

function loadTopics() {
  const files = fs.readdirSync(SOURCE_DIR).filter((file) => /^(seti|ofis|ops|ai)-\d+-[a-z0-9-]+\.md$/i.test(file));
  const topics = files.map((file) => parseTopicFile(file, fs.readFileSync(path.join(SOURCE_DIR, file), 'utf8')));
  const mediaFile = path.join(SOURCE_DIR, 'media.json');
  const media = fs.existsSync(mediaFile) ? JSON.parse(fs.readFileSync(mediaFile, 'utf8')) : { photos: {}, topics: {} };
  for (const topic of topics) topic.media = (media.topics && media.topics[topic.id]) || {};
  topics.sort((a, b) => {
    const dir = ORDER.indexOf(a.dir) - ORDER.indexOf(b.dir);
    if (dir) return dir;
    const numA = Number(a.num), numB = Number(b.num);
    if (numA !== numB) return numA - numB;
    return a.slug.localeCompare(b.slug);
  });
  const worksRaw = fs.existsSync(path.join(ROOT, 'assets', 'data', 'works.json'))
    ? JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'data', 'works.json'), 'utf8')).works || {}
    : {};
  const byHref = {};
  Object.values(worksRaw).forEach((w) => { if (w && w.href) byHref[w.href] = w; });
  for (const topic of topics) {
    const direction = DIRECTIONS[topic.dir];
    const list = PRACTICE[topic.dir] || [];
    const candidate = list[Number(topic.num) - 1];
    topic.practice = candidate && fs.existsSync(path.join(ROOT, candidate.replace(/^\//, ''))) ? candidate : direction.practice;
    const idx = list.indexOf(candidate);
    const rel = [candidate, list[idx + 1], list[idx + 2]]
      .filter((href) => href && byHref[href])
      .map((href) => ({ href, title: byHref[href].title || href }));
    topic.relatedWorks = rel.length ? rel : [{ href: topic.practice, title: direction.practiceLabel || 'Практика по теме' }];
  }
  if (topics.length !== 42) throw new Error('Ожидалось 42 темы в content/theory, найдено ' + topics.length);
  /* Дубли вопросов между темами недопустимы: если шаблон совпал (хэш дал ту
     же формулировку), вопрос получает контекст темы — он уникален и понятен. */
  const seenQuiz = new Map();
  for (const topic of topics) {
    for (const item of topic.quiz) {
      if (seenQuiz.has(item.q)) {
        item.q = `Что означает «${item.term}» в теме «${topic.title}»?`;
        if (seenQuiz.has(item.q)) item.q = `«${item.term}» в теме «${topic.title}» — что это?`;
      }
      seenQuiz.set(item.q, topic.id);
    }
  }
  media.topics = media.topics || {};
  media.photos = media.photos || {};
  return { topics, media };
}

function stripSeo(html) {
  let out = html.replace(/[ \t]*<meta name="referrer" content="strict-origin-when-cross-origin">\r?\n?[ \t]*<meta http-equiv="Content-Security-Policy" content="[^"]*">\r?\n?/g, '');
  const start = '<!-- SEO:AUTO:START -->';
  const end = '<!-- SEO:AUTO:END -->';
  const from = out.indexOf(start);
  const to = out.indexOf(end);
  if (from < 0 || to < 0 || to < from) return out;
  let begin = from;
  while (begin > 0 && ' \n\r'.indexOf(out[begin - 1]) >= 0) begin -= 1;
  return out.slice(0, begin) + start + end + out.slice(to + end.length);
}

function buildFiles(topics, media) {
  const files = new Map();
  files.set('explainers/index.html', hubPage(topics, media));
  for (const key of ORDER) {
    const direction = DIRECTIONS[key];
    const list = topics.filter((topic) => topic.dir === key);
    direction.topics = list;
    files.set(`explainers/${key}/index.html`, directionPage(direction, list));
    list.forEach((topic, index) => {
      files.set(topic.path, topicPage(topic, direction, list[index - 1] || null, list[index + 1] || null, media));
    });
  }
  files.set('explainers.html', redirectPage());
  return files;
}

const loaded = loadTopics();
const topics = loaded.topics;
const media = loaded.media;
const files = buildFiles(topics, media);
let problems = [];
let written = 0;
for (const [rel, source] of files) {
  const html = finalise(rel, source);
  const abs = path.join(ROOT, rel);
  if (CHECK) {
    const onDisk = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
    if (stripSeo(onDisk) !== stripSeo(html)) problems.push(rel + ': записанная страница разошлась с content/theory');
  } else {
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, html);
    written += 1;
  }
}
if (CHECK) {
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`Theory: ${files.size} страниц совпадают с content/theory (${topics.length} тем)`);
} else {
  console.log(`Theory: записано ${written} страниц (${topics.length} тем, ${ORDER.length} направления)`);
}
