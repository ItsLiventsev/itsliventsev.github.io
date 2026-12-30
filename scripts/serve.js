#!/usr/bin/env node
/* ==========================================================================
   Локальный статический сервер для просмотра и браузерных проверок.
   Запуск: node scripts/serve.js [порт] [--bind 127.0.0.1] [--directory путь]

   Никаких зависимостей: только node:http и node:fs. Нужен, чтобы локальный
   запуск и CI не требовали Python (`python -m http.server`).
   ========================================================================== */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const args = process.argv.slice(2);
let port = 8000;
let bind = '127.0.0.1';
let directory = process.cwd();
for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a === '--bind' && args[i + 1]) { bind = args[++i]; continue; }
  if (a === '--directory' && args[i + 1]) { directory = path.resolve(args[++i]); continue; }
  if (/^\d+$/.test(a)) port = Number(a);
}
const root = path.resolve(directory);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.pdf': 'application/pdf',
  '.csv': 'text/csv; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); res.end('Bad request'); return; }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const target = path.resolve(root, '.' + pathname);
  if (target !== root && !target.startsWith(root + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.stat(target, (err, stat) => {
    /* Каталог без завершающего слэша: как python -m http.server, отдаём 301
       на канонический адрес со слэшем, чтобы относительные ссылки не ломались. */
    if (!err && stat.isDirectory() && !req.url.split('?')[0].endsWith('/')) {
      res.writeHead(301, { Location: pathname + '/' + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '') });
      res.end();
      return;
    }
    let file = target;
    let status = 200;
    if (err || !stat.isFile()) {
      file = path.join(root, '404.html');
      status = 404;
      if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404'); return; }
    }
    const ext = path.extname(file).toLowerCase();
    const type = TYPES[ext] || 'application/octet-stream';
    const compressible = /^(text\/|application\/(json|xml|javascript|manifest\+json)|image\/svg)/.test(type);
    const wantsGzip = compressible && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    const assetPath = pathname.startsWith('/assets/') && !pathname.endsWith('.html');
    const cache = status === 200 && assetPath ? 'public, max-age=31536000, immutable' : 'no-store';
    const headers = { 'Content-Type': type, 'Cache-Control': cache };
    if (wantsGzip) {
      const body = zlib.gzipSync(fs.readFileSync(file), { level: 6 });
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      headers['Content-Length'] = body.length;
      res.writeHead(status, headers);
      res.end(body);
    } else {
      res.writeHead(status, headers);
      fs.createReadStream(file).pipe(res);
    }
  });
});

server.listen(port, bind, () => {
  console.log(`Static server: http://${bind}:${port}/ (${root})`);
});
