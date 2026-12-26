'use strict';
/* Собирает публикуемый артефакт в _site/ (или SITE_OUT_DIR).
   Внутренние документы, скрипты, конфиги и Markdown-исходники не попадают на сайт.
   BASE_PATH=/preview и SITE_ORIGIN=https://example.test переписывают только
   внутренние ссылки и абсолютные URL этого сайта в артефакте; исходники не меняются.
   node scripts/build-site-artifact.js */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_ORIGIN = 'https://itsliventsev.github.io';

function normalizeBasePath(value) {
  const raw = String(value || '').trim();
  if (!raw || raw === '/') return '';
  if (raw.startsWith('//')) throw new Error('BASE_PATH не должен начинаться с //');
  const base = (raw.startsWith('/') ? raw : '/' + raw).replace(/\/+$/, '');
  if (/(?:[?#\\]|(?:^|\/)\.\.(?:\/|$))/.test(base)) throw new Error('BASE_PATH содержит недопустимые символы: ' + raw);
  return base;
}

function normalizeOrigin(value) {
  const raw = String(value || DEFAULT_ORIGIN).trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^/?#]+$/i.test(raw)) throw new Error('SITE_ORIGIN должен быть origin без пути: ' + value);
  return raw;
}

const BASE_PATH = normalizeBasePath(process.env.BASE_PATH);
const SITE_ORIGIN = normalizeOrigin(process.env.SITE_ORIGIN);
const PUBLIC_PREFIX = SITE_ORIGIN + BASE_PATH;
const OUT = process.env.SITE_OUT_DIR ? path.resolve(ROOT, process.env.SITE_OUT_DIR) : path.join(ROOT, '_site');
const EXCLUDED_DIRS = new Set([
  '.git', '.github', '.gigatool', 'scripts', 'docs', 'node_modules', '_site',
  '.ogbuild', '.idea', '.vscode', 'tests', 'repo-site', 'site-audit', 'visual-report',
]);
const EXCLUDED_FILES = new Set(['.gitignore', '.gitattributes', '.editorconfig', '.nvmrc', 'package.json', 'package-lock.json', 'LICENSE', 'LICENSE-CONTENT.md']);
const REQUIRED = [
  'index.html', '404.html', 'robots.txt', 'sitemap.xml', 'feed.xml', 'site.webmanifest', 'sw.js',
  'assets/home-v19.css', 'assets/global-search.css', 'assets/home-v19.js', 'assets/global-search.js', 'assets/offline.html'
];
const REWRITE_EXT = new Set(['.html', '.css', '.js', '.json', '.xml', '.txt', '.svg', '.webmanifest']);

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

function rewriteRootAttributes(text) {
  let out = text.replace(/(\b(?:href|src|action|formaction|poster|cite|background)\s*=\s*["'])\/(?!\/)/gi,
    (match, prefix) => prefix + BASE_PATH + '/');
  out = out.replace(/(\bsrcset\s*=\s*["'])([^"']*)(["'])/gi, (match, prefix, value, suffix) =>
    prefix + value.replace(/(^|,\s*)\/(?!\/)/g, (m, sep) => sep + BASE_PATH + '/') + suffix);
  return out;
}

function rewriteCssUrls(text) {
  return text.replace(/(url\(\s*["']?)\/(?!\/)/gi, (match, prefix) => prefix + BASE_PATH + '/');
}

function rewriteJsStrings(text) {
  let out = text.replace(/(")\/(?!\/)([^"\r\n]*)\1/g, (m, q, rest) => q + BASE_PATH + '/' + rest + q);
  out = out.replace(/(')\/(?!\/)([^'\r\n]*)\1/g, (m, q, rest) => q + BASE_PATH + '/' + rest + q);
  out = out.replace(/(`)\/(?!\/)([^`\r\n]*)\1/g, (m, q, rest) => q + BASE_PATH + '/' + rest + q);
  return out;
}

function rewriteInlineScripts(html) {
  return html.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (m, open, code, close) => (code ? open + rewriteJsStrings(code) + close : m));
}

function rewriteJsonValues(json) {
  return json.replace(/("(?:url|href|src|action|start_url|scope|icon|image|path|link)"\s*:\s*")\/(?!\/)/gi,
    (match, prefix) => prefix + BASE_PATH + '/');
}

function rewriteArtifactText(file, ext) {
  let text = fs.readFileSync(file, 'utf8');
  let out = text.replaceAll(DEFAULT_ORIGIN, PUBLIC_PREFIX);
  if (BASE_PATH) {
    if (ext === '.html' || ext === '.xml' || ext === '.svg') out = rewriteRootAttributes(out);
    if (ext === '.html' || ext === '.css' || ext === '.svg') out = rewriteCssUrls(out);
    if (ext === '.js') out = rewriteJsStrings(out);
    if (ext === '.html') out = rewriteInlineScripts(out);
    if (ext === '.json' || ext === '.webmanifest') out = rewriteJsonValues(out);
  }
  if (out !== text) fs.writeFileSync(file, out);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
  const src = path.join(ROOT, entry.name);
  if (!filter(src)) continue;
  fs.cpSync(src, path.join(OUT, entry.name), { recursive: true, filter });
}

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(full);
  }
}
walk(OUT);

if (BASE_PATH || SITE_ORIGIN !== DEFAULT_ORIGIN) {
  for (const file of files) {
    const rel = path.relative(OUT, file).replace(/\\/g, '/');
    const ext = path.extname(rel).toLowerCase();
    if (REWRITE_EXT.has(ext)) rewriteArtifactText(file, ext);
  }
}

const problems = [];
for (const file of REQUIRED) {
  if (!fs.existsSync(path.join(OUT, file))) problems.push('нет обязательного файла ' + file);
}
for (const forbidden of ['README.md', 'AGENTS.md', 'DESIGN_SYSTEM.md', 'docs', 'scripts', '.github', 'tests', 'repo-site', 'site-audit']) {
  if (fs.existsSync(path.join(OUT, forbidden))) problems.push('служебный путь попал в артефакт: ' + forbidden);
}
const yandexFiles = fs.readdirSync(OUT).filter(name => /^yandex_[a-f0-9]+\.html$/.test(name));
if (!yandexFiles.length) problems.push('в артефакте нет служебных yandex_*.html');

const sitemap = fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const missingUrls = [];
for (const url of urls) {
  let pathname = decodeURIComponent(new URL(url).pathname);
  if (BASE_PATH && (pathname === BASE_PATH || pathname.startsWith(BASE_PATH + '/'))) {
    pathname = pathname.slice(BASE_PATH.length) || '/';
  }
  const candidate = pathname.endsWith('/') ? path.join(OUT, pathname, 'index.html') : path.join(OUT, pathname);
  if (!fs.existsSync(candidate) && !fs.existsSync(candidate + '.html') && !fs.existsSync(path.join(candidate, 'index.html'))) {
    missingUrls.push(pathname);
  }
}
if (missingUrls.length) problems.push('URL из sitemap отсутствуют в артефакте: ' + missingUrls.slice(0, 10).join(', '));
if (!urls.length) problems.push('sitemap.xml пуст');

const bytes = files.reduce((sum, file) => sum + fs.statSync(file).size, 0);
if (problems.length) {
  console.error('build-site-artifact: ' + problems.join('; '));
  process.exitCode = 1;
} else {
  const target = OUT === path.join(ROOT, '_site') ? '_site/' : OUT;
  console.log('Site artifact: ' + files.length + ' files, ' + Math.round(bytes / 1024) + ' KB -> ' + target
    + ' (' + urls.length + ' sitemap URLs OK' + (BASE_PATH ? ', base ' + BASE_PATH : '') + ')');
}
