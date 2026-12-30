'use strict';
/* Проверка переносимости _site/ под подпапкой: BASE_PATH=/preview.
   Сборка идёт во временный каталог, исходники не меняются; затем артефакт
   раздаётся локальным HTTP-сервером по префиксу /preview и проверяются ссылки. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const BASE_PATH = '/preview';
const SITE_ORIGIN = 'https://example.test';

function listHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listHtml(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

(async () => {
  const tmpRoot = process.platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'Temp', 'gigatool')
    : os.tmpdir();
  fs.mkdirSync(tmpRoot, { recursive: true });
  const out = fs.mkdtempSync(path.join(tmpRoot, 'itsliventsev-base-path-'));
  let server;
  try {
    const log = execFileSync(process.execPath, ['scripts/build-site-artifact.js'], {
      cwd: ROOT,
      env: { ...process.env, BASE_PATH, SITE_ORIGIN, SITE_OUT_DIR: out },
      encoding: 'utf8',
    });
    assert.match(log, /base \/preview/, 'build-site-artifact должен сообщить BASE_PATH');
    const read = (rel) => fs.readFileSync(path.join(out, rel), 'utf8');

    const index = read('index.html');
    assert(index.includes('href="/preview/assets/home-v19.css'), 'CSS главной должен быть с /preview/');
    assert(index.includes(SITE_ORIGIN + BASE_PATH + '/'), 'canonical/OG должны быть абсолютными с origin и base');

    for (const file of listHtml(out)) {
      const html = fs.readFileSync(file, 'utf8');
      assert(!/(?:href|src)="\/(?!\/|preview\/)/.test(html),
        'в HTML остался корневой URL без BASE_PATH: ' + path.relative(out, file));
    }

    const manifest = JSON.parse(read('site.webmanifest'));
    assert.equal(manifest.start_url, '/preview/');
    assert.equal(manifest.scope, '/preview/');
    assert(manifest.icons.every((icon) => icon.src.startsWith('/preview/assets/')), 'иконки манифеста без /preview/');

    assert(read('robots.txt').includes('Sitemap: ' + SITE_ORIGIN + '/preview/sitemap.xml'));

    const sitemap = read('sitemap.xml');
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    assert(locs.length > 100, 'sitemap подозрительно мал');
    assert(locs.every((url) => url.startsWith(SITE_ORIGIN + '/preview/')), 'loc в sitemap должен быть с origin и BASE_PATH');

    const search = JSON.parse(read('assets/search-index.json'));
    assert(search.length > 100 && search.every((item) => item.url.startsWith('/preview/')), 'URL поискового индекса без /preview/');
    assert(search.every((item) => !('content' in item)), 'лёгкий индекс не должен нести полный текст');
    const searchManifest = JSON.parse(read('assets/search/manifest.json'));
    assert(Array.isArray(searchManifest.chunks) && searchManifest.chunks.length > 0 && searchManifest.chunks.every((entry) => String(entry && entry.url || entry).startsWith('/preview/assets/search/content-')), 'чанки поиска без /preview/');
    assert(read('assets/global-search.js').includes("fetch('/preview/assets/search/manifest.json')"), 'загрузка чанков поиска без BASE_PATH');

    const feed = JSON.parse(read('assets/data/feed.json'));
    for (const entry of feed.entries) {
      if (entry.url) assert(entry.url.startsWith('/preview/'), 'url записи ленты без /preview/: ' + entry.id);
      for (const related of entry.related || []) {
        assert(related.href.startsWith('/preview/'), 'related.href без /preview/: ' + entry.id);
      }
    }

    assert(read('sw.js').includes("'/preview/assets/offline.html'"), 'service worker не получил BASE_PATH');
    assert(read('assets/sw-register.js').includes("register('/preview/sw.js')"), 'регистрация service worker без BASE_PATH');
    assert(read('assets/global-search.js').includes("fetch('/preview/assets/search-index.json')"), 'поиск не получил BASE_PATH');
    assert(read('assets/home-v19.js').includes("'/preview/stands/ai/'"), 'главный скрипт не получил BASE_PATH');
    assert(read('assets/continue.js').includes("fetch('/preview/assets/data/works.json'"), 'скрипт «Продолжить» не получил BASE_PATH');

    const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json' };
    server = http.createServer((req, res) => {
      const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      if (!pathname.startsWith(BASE_PATH)) { res.writeHead(404); res.end('not under base'); return; }
      let rel = pathname.slice(BASE_PATH.length) || '/';
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.resolve(out, '.' + rel);
      if (!file.startsWith(path.resolve(out) + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); res.end('not found'); return;
      }
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(fs.readFileSync(file));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;

    const home = await fetch(origin + '/preview/');
    assert.equal(home.status, 200, 'главная под /preview/ должна открываться');
    assert((await home.text()).includes('href="/preview/assets/home-v19.css'), 'ответ главной под /preview/ без base-path');

    const css = await fetch(origin + '/preview/assets/home-v19.css');
    assert.equal(css.status, 200, 'CSS под /preview/ должен отдаваться');
    assert((await css.text()).length > 1000);

    const component = await fetch(origin + '/preview/styleguide.html');
    assert.equal(component.status, 200, 'styleguide.html под /preview/ должен открываться');
    assert((await component.text()).includes('noindex'));

    const bare = await fetch(origin + '/assets/home-v19.css');
    assert.equal(bare.status, 404, 'вне /preview/ артефакт не должен раздавать ассеты без префикса');

    console.log('Base path OK: /preview, ' + locs.length + ' sitemap URLs, HTTP-раздача и ссылки под подпапкой');
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    fs.rmSync(out, { recursive: true, force: true });
  }
})().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
