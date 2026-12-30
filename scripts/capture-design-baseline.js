#!/usr/bin/env node
'use strict';
/* Снимает визуальный baseline: ключевые шаблоны × 6 ширин, измерения переполнения/высоты.
   Требует запущенный локальный сервер: BASE_URL=http://127.0.0.1:8000 node scripts/capture-design-baseline.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000';
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs/design-evidence/baseline');
const SHOTS = path.join(OUT, 'screens');
const WIDTHS = [360, 390, 768, 1024, 1440, 1920];
const PAGES = [
  ['home', '/'],
  ['practice-hub', '/stands/index.html'],
  ['theory-article', '/explainers/seti/01-adressirovanie.html'],
  ['lab-workbench', '/stands/lab-vlan-cisco.html'],
  ['materials', '/articles.html'],
  ['projects', '/projects.html'],
  ['feed', '/feed.html'],
  ['formulyar', '/formulyar/']
];
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const rows = [];
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: width <= 390 ? 844 : 900 } });
    for (const [slug, url] of PAGES) {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE + url, { waitUntil: 'networkidle', timeout: 45000 });
      await page.waitForTimeout(400);
      const metrics = await page.evaluate(() => {
        const h = document.querySelector('[data-hn-header]');
        const nav = document.querySelector('.hn-nav');
        return {
          title: document.title,
          scrollHeight: document.documentElement.scrollHeight,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          headerHeight: h ? Math.round(h.getBoundingClientRect().height) : 0,
          navDisplay: nav ? getComputedStyle(nav).display : null,
          h1: [...document.querySelectorAll('h1')].map(x => x.textContent.trim().replace(/\s+/g, ' '))
        };
      });
      const shot = path.join(SHOTS, `${slug}@${width}.png`);
      await page.screenshot({ path: shot, fullPage: false });
      rows.append ? null : rows.push({ slug, url, width, ...metrics, overflow: metrics.scrollWidth - metrics.innerWidth, errors: errors.slice(0, 5), screenshot: path.relative(ROOT, shot).replace(/\\/g, '/') });
      await page.close();
    }
    await context.close();
  }
  await browser.close();
  const summary = { generatedAt: new Date().toISOString(), baseUrl: BASE, widths: WIDTHS, pages: PAGES.map(p => p[0]), rows };
  fs.writeFileSync(path.join(OUT, 'measurements.json'), JSON.stringify(summary, null, 2));
  console.log(`Baseline capturé: ${rows.length} кадров, ${rows.filter(r => r.errors.length).length} с ошибками JS, переполнений: ${rows.filter(r => r.overflow > 1).length}`);
})();
