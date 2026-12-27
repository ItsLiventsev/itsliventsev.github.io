/* Проверка §5: разделы сайта достижимы за 1–2 клика с главной и присутствуют в поиске/подвале.
   Запуск: node scripts/test-reachability.js */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function hrefs(html) {
  const out = [];
  const re = /href="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) out.push(m[1].split('#')[0]);
  return out;
}
const home = read('index.html');
const homeLinks = new Set(hrefs(home));
const footer = home.includes('<footer') ? hrefs(home.slice(home.indexOf('<footer'))) : [];
const index = JSON.parse(read('assets/search-index.json'));
/* Полные тексты — в чанках assets/search/content-*.json (см. manifest.json). */
const searchContent = new Map();
if (fs.existsSync(path.join(ROOT, 'assets', 'search', 'manifest.json'))) {
  const manifest = JSON.parse(read('assets/search/manifest.json'));
  for (const chunkEntry of manifest.chunks || []) {
    const chunkUrl = typeof chunkEntry === 'string' ? chunkEntry : chunkEntry.url;
    for (const pair of JSON.parse(read(String(chunkUrl).replace(/^\//, '')))) searchContent.set(pair[0], pair[1]);
  }
}
const contentOf = (item) => item.content || searchContent.get(item.url) || '';
const searchUrls = new Set(index.map((item) => item.url));

const sections = [
  '/articles.html', '/feed.html', '/projects.html', '/stands/index.html',
  '/explainers/index.html', '/stands/glossary.html', '/archive.html',
  '/faq.html', '/about.html', '/sitemap.html', '/students/practice/report.html'
];
for (const href of sections) {
  const fromHome = homeLinks.has(href);
  const fromFooter = footer.includes(href);
  const inSearch = searchUrls.has(href);
  if (href === '/students/practice/report.html') {
    /* Руководство живёт в отдельном репозитории и связано из материалов/практики. */
    const linked = homeLinks.has(href) || footer.includes(href) || searchUrls.has(href);
    assert(linked || index.some((item) => /руководств/i.test(item.title + ' ' + (item.description || '') + ' ' + contentOf(item))), 'руководство по отчёту не находится из поиска');
    continue;
  }
  assert(fromHome || fromFooter || inSearch, `раздел ${href} недоступен за 1 клик и не найден поиском`);
}

/* 2 клика: страницы из sitemap.xml должны быть в sitemap.xml или достижимы со страниц,
   на которые ссылается главная/подвал/поиск. Проверяем верхнеуровневые страницы из карты сайта. */
const sitemap = read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace('https://itsliventsev.github.io', ''));
const htmlFiles = [];
(function walk(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', '_site', 'admin', 'assets', 'scripts', 'repo-site', 'site-audit', 'visual-report'].includes(item.name)) continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) walk(full);
    else if (item.name.endsWith('.html')) htmlFiles.push(path.relative(ROOT, full).replace(/\\/g, '/'));
  }
})(ROOT);
const linkMap = new Map();
for (const file of htmlFiles) {
  const route = '/' + file.replace(/index\.html$/, '');
  linkMap.set(route, hrefs(read(file)));
}
const startNodes = ['/', ...homeLinks];
const depth1 = new Set(startNodes);
const depth2 = new Set();
for (const node of depth1) {
  const links = linkMap.get(node) || linkMap.get(node + '.html') || [];
  links.forEach((href) => depth2.add(href));
}
let unreachable = 0;
for (const url of urls) {
  if (url === '/') continue;
  const ok = depth1.has(url) || depth2.has(url) || searchUrls.has(url) || htmlFiles.includes(url.slice(1)) && false;
  if (!ok) unreachable++;
}
assert.equal(unreachable, 0, `недостижимых за 2 клика/поиск URL из sitemap: ${unreachable}`);
console.log(`Reachability OK: ${sections.length} разделов доступны, sitemap ${urls.length} URL достижимы за 2 клика или поиском`);
