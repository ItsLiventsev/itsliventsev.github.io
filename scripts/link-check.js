'use strict';
/* Проверка доступности ключевых URL прода и внешних ссылок со страниц.
   Запуск: node scripts/link-check.js [--report <файл>]
   Без сети скрипт не молчит: он падает с понятной ошибкой. */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://itsliventsev.github.io';
/* Внутренние сервисы Москвы недоступны с GitHub-раннера (закрыты от внешних запросов),
   поэтому в мониторинг внешних ссылок не входят; их доступность проверяется вручную. */
const SKIP_HOSTS = new Set(['help.educom.ru', 'owa.mos.ru', 'sudir.mos.ru', 'uchebnik.mos.ru']);

const KEY_URLS = [
  '/',
  '/stands/index.html',
  '/stands/setpolis.html',
  '/articles.html',
  '/projects.html',
  '/stands/glossary.html',
  '/explainers/index.html',
  '/about.html',
  '/sitemap.html',
];

function listHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', '_site', 'scripts', 'docs', 'assets'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listHtml(full, out);
    else if (entry.name.endsWith('.html') && !entry.name.startsWith('yandex_')) out.push(full);
  }
  return out;
}

function externalLinks() {
  const links = new Set();
  for (const file of listHtml(ROOT)) {
    const html = fs.readFileSync(file, 'utf8');
    for (const match of html.matchAll(/href="(https?:\/\/[^"#]+)"/g)) {
      let url;
      try { url = new URL(match[1]); } catch { continue; }
      if (url.hostname === 'itsliventsev.github.io' || SKIP_HOSTS.has(url.hostname)) continue;
      url.hash = '';
      links.add(url.href);
    }
  }
  return [...links].sort();
}

async function probe(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    let response = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': 'itsliventsev-link-check/1.0' },
    });
    if (response.status === 405 || response.status === 403 || response.status === 400) {
      response = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'user-agent': 'itsliventsev-link-check/1.0' },
      });
    }
    const status = response.status;
    /* 401/403/418/429 — сайт доступен, но закрыт от ботов (VK отвечает 418): для мониторинга это не поломка. */
    const ok = status < 400 || [401, 403, 418, 429].includes(status);
    return { url, status, ok };
  } catch (error) {
    return { url, status: 0, ok: false, error: String(error && error.message ? error.message : error) };
  } finally {
    clearTimeout(timer);
  }
}

async function runPool(items, limit, worker) {
  const results = [];
  let index = 0;
  async function next() {
    while (index < items.length) {
      const current = items[index++];
      results.push(await worker(current));
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, next));
  return results;
}

(async () => {
  const reportIndex = process.argv.indexOf('--report');
  const reportFile = reportIndex > -1 ? process.argv[reportIndex + 1] : 'link-check-report.json';

  const keyTargets = KEY_URLS.map((url) => SITE + url);
  const keyResults = await runPool(keyTargets, 4, probe);
  const external = externalLinks();
  const extResults = await runPool(external, 6, probe);

  const failedKey = keyResults.filter((r) => !r.ok);
  const failedExt = extResults.filter((r) => !r.ok);

  const report = {
    checkedAt: new Date().toISOString(),
    keyUrls: keyResults,
    external: { total: extResults.length, failed: failedExt, passed: extResults.length - failedExt.length },
  };
  fs.writeFileSync(path.join(ROOT, reportFile), JSON.stringify(report, null, 2) + '\n', 'utf8');

  for (const r of keyResults) console.log((r.ok ? 'OK   ' : 'FAIL ') + r.status + ' ' + r.url + (r.error ? ' — ' + r.error : ''));
  console.log('Внешние ссылки: ' + (extResults.length - failedExt.length) + '/' + extResults.length + ' доступны');
  for (const r of failedExt) console.log('FAIL ' + r.status + ' ' + r.url + (r.error ? ' — ' + r.error : ''));

  if (failedKey.length || failedExt.length) {
    console.error('Проблемные ссылки: ключевых ' + failedKey.length + ', внешних ' + failedExt.length);
    process.exitCode = 1;
  } else {
    console.log('Link check OK: ' + keyResults.length + ' ключевых URL и ' + extResults.length + ' внешних ссылок');
  }
})();
