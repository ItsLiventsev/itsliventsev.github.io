'use strict';
// Карта сайта и лента ведут на живые страницы: node scripts/test-sitemap.js
//
// build-seo --check сверяет файлы с контентом, но не проверяет, что каждый URL
// существует и что лента не ссылается на удалённую заметку. Один удалённый файл
// даёт 404 из поиска, и заметить это можно только руками.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://itsliventsev.github.io';
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

/* URL сайта → путь в репозитории: '/' это index.html, хвостовой слэш — index.html каталога. */
function fileOf(url) {
  assert(url.startsWith(SITE), 'чужой домен в карте сайта: ' + url);
  let rel = url.slice(SITE.length).replace(/^\//, '');
  if (!rel || rel.endsWith('/')) rel += 'index.html';
  return rel;
}

const humanMap = read('sitemap.html');
const mapNav = (humanMap.match(/<nav class="map-grid"[\s\S]*?<\/nav>/) || [''])[0];
const mapLinks = [...mapNav.matchAll(/<a\b/g)];
assert(mapLinks.length >= 80, 'человеческая карта должна вести на все содержательные страницы, получено ' + mapLinks.length);
assert(mapNav.includes('https://itsliventsev.github.io/netsys_trainer/'), 'в карте нет netsys_trainer');
assert(mapNav.includes('articles.html#materials'), 'в карте нет учебных материалов в хабе articles.html');
const counter = humanMap.match(/<span>(\d+) (?:ссылка|ссылки|ссылок)<\/span>/);
assert(counter, 'счётчик ссылок карты не найден');
assert.equal(Number(counter[1]), mapLinks.length, 'счётчик карты не совпадает с её содержимым');
assert(!/runbo<|балл к четве|прогресс, т<|взаимные п<|OCR, базы,</.test(mapNav),
  'в карте сайта остался оборванный текст');

const sitemap = read('sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
assert(locs.length > 70, 'карта сайта подозрительно мала: ' + locs.length);

const missing = [];
for (const url of locs) {
  const rel = fileOf(url);
  if (!fs.existsSync(path.join(ROOT, rel))) missing.push(url + ' → ' + rel);
}
assert.deepEqual(missing, [], 'в карте сайта есть несуществующие страницы:\n  ' + missing.join('\n  '));

/* Каждая страница из sitemap.xml должна быть достижима и с человеческой карты. */
const mapPaths = new Set();
for (const match of mapNav.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
  const href = match[1];
  if (/^(?:https?:|mailto:)/.test(href)) continue;
  const clean = href.split('#')[0].split('?')[0];
  if (!clean) continue;
  let rel = clean.replace(/^\/+/, '');
  if (!rel || rel.endsWith('/')) rel += 'index.html';
  mapPaths.add(rel);
}
const missingOnMap = locs.map(fileOf).filter(rel => !rel.startsWith('feed/') && !mapPaths.has(rel));
assert.deepEqual(missingOnMap, [], 'человеческая карта не ссылается на страницы из sitemap.xml:\n  ' + missingOnMap.join('\n  '));
/* Политика 29.12.2026: тонкие страницы тегов, рубрик и годов ленты
   (150–230 слов, 14 одинаковых описаний) закрыты от индексации
   `noindex, follow` и по контракту build-seo в sitemap не попадают.
   В карте остаются пагинация и разбор «как устроена лента». */
const feedSubpages = locs.map(fileOf).filter(rel => rel.startsWith('feed/'));
assert(feedSubpages.length >= 2, 'в sitemap должны попасть страницы ленты (пагинация и разбор), найдено ' + feedSubpages.length);
const feedTagInSitemap = feedSubpages.filter(rel => /^feed\/(tag|rubric|year)\//.test(rel));
assert.deepEqual(feedTagInSitemap, [], 'тонкие страницы тегов/рубрик/годов не должны попадать в sitemap: ' + feedTagInSitemap.join(', '));
const feedHub = read('feed.html');
assert(feedHub.includes('/feed/page/2.html') && feedHub.includes('/feed/year/2026.html') && /\/feed\/tag\//.test(feedHub) && feedHub.includes('/feed/rubric/notes.html') && feedHub.includes('/feed/lenta-kak-ustroena.html'), 'feed.html: потеряны ссылки на пагинацию, теги, годы, рубрики или страницу записи');

/* lastmod — только ISO-дата: «сегодня» из старой версии сборщика ломало сортировку
   и делало файл нестабильным. */
const badDates = [...sitemap.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)]
  .map(match => match[1]).filter(value => !/^\d{4}-\d{2}-\d{2}$/.test(value));
assert.deepEqual(badDates, [], 'lastmod должен быть датой ISO: ' + badDates.slice(0, 5).join(', '));

/* Ни одна страница с noindex не должна светиться в карте сайта. */
const noindexInSitemap = locs.filter(url => /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(read(fileOf(url))));
assert.deepEqual(noindexInSitemap, [], 'страницы с noindex попали в карту сайта: ' + noindexInSitemap.join(', '));

/* Лента: ссылки на заметки и статьи должны существовать, дата — RFC 822. */
const feed = read('feed.xml');
const allLinks = [...feed.matchAll(/<link>([^<]+)<\/link>/g)].map(match => match[1]).filter(url => url !== SITE + '/');
const externalLinks = allLinks.filter(url => !url.startsWith(SITE));
assert(externalLinks.every(url => /^https:\/\//.test(url)), 'в ленте есть ссылки без https: ' + externalLinks.join(', '));
const links = allLinks.filter(url => url.startsWith(SITE));
const deadLinks = links.filter(url => !fs.existsSync(path.join(ROOT, fileOf(url.split('#')[0]))));
assert.deepEqual(deadLinks, [], 'лента ссылается на удалённые страницы: ' + deadLinks.join(', '));
assert(links.length >= 1, 'в ленте мало материалов: ' + links.length);

const dates = [...feed.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)].map(match => match[1]);
const badPubDates = dates.filter(value => !/^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value));
assert.deepEqual(badPubDates, [], 'pubDate должен быть в формате RFC 822: ' + badPubDates.slice(0, 5).join(' | '));

console.log('Sitemap: ' + locs.length + ' URL существуют и есть в человеческой карте (' + mapLinks.length + ' ссылок), ' + links.length + ' материалов в ленте');
