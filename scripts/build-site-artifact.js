'use strict';
/* Собирает публикуемый артефакт GitHub Pages в _site/.
   Внутренние документы, скрипты, конфиги и Markdown-исходники не попадают на сайт.
   node scripts/build-site-artifact.js */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_site');
const EXCLUDED_DIRS = new Set(['.git', '.github', '.gigatool', 'scripts', 'docs', 'node_modules', '_site', '.ogbuild', '.idea', '.vscode']);
const EXCLUDED_FILES = new Set(['.gitignore', '.gitattributes', '.editorconfig', '.nvmrc', 'package.json', 'package-lock.json', 'LICENSE', 'LICENSE-CONTENT.md']);
const REQUIRED = [
  'index.html', '404.html', 'robots.txt', 'sitemap.xml', 'feed.xml', 'site.webmanifest', 'sw.js',
  'assets/home-v19.css', 'assets/global-search.css', 'assets/home-v19.js', 'assets/global-search.js', 'assets/offline.html'
];

function filter(src) {
  const rel = path.relative(ROOT, src).replace(/\\/g, '/');
  if (!rel) return true;
  const parts = rel.split('/');
  if (EXCLUDED_DIRS.has(parts[0])) return false;
  const base = parts[parts.length - 1];
  if (EXCLUDED_FILES.has(base)) return false;
  if (path.extname(base).toLowerCase() === '.md') return false;
  return true;
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
  const src = path.join(ROOT, entry.name);
  if (!filter(src)) continue;
  fs.cpSync(src, path.join(OUT, entry.name), { recursive: true, filter });
}

const problems = [];
for (const file of REQUIRED) {
  if (!fs.existsSync(path.join(OUT, file))) problems.push('нет обязательного файла ' + file);
}
for (const forbidden of ['README.md', 'AGENTS.md', 'DESIGN_SYSTEM.md', 'docs', 'scripts', '.github']) {
  if (fs.existsSync(path.join(OUT, forbidden))) problems.push('служебный путь попал в артефакт: ' + forbidden);
}
const yandexFiles = fs.readdirSync(OUT).filter(name => /^yandex_[a-f0-9]+\.html$/.test(name));
if (!yandexFiles.length) problems.push('в артефакте нет служебных yandex_*.html');

const sitemap = fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const missingUrls = [];
for (const url of urls) {
  const pathname = decodeURIComponent(new URL(url).pathname);
  const candidate = pathname.endsWith('/') ? path.join(OUT, pathname, 'index.html') : path.join(OUT, pathname);
  if (!fs.existsSync(candidate) && !fs.existsSync(candidate + '.html') && !fs.existsSync(path.join(candidate, 'index.html'))) {
    missingUrls.push(pathname);
  }
}
if (missingUrls.length) problems.push('URL из sitemap отсутствуют в артефакте: ' + missingUrls.slice(0, 10).join(', '));
if (!urls.length) problems.push('sitemap.xml пуст');

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(full);
  }
}
walk(OUT);
const bytes = files.reduce((sum, file) => sum + fs.statSync(file).size, 0);
if (problems.length) {
  console.error('build-site-artifact: ' + problems.join('; '));
  process.exitCode = 1;
} else {
  console.log('Site artifact: ' + files.length + ' files, ' + Math.round(bytes / 1024) + ' KB -> _site/ (' + urls.length + ' sitemap URLs OK)');
}
