/* Полный браузерный аудит вёрстки: все страницы sitemap на 390 и 1440 px.
   Проверяет горизонтальные выбросы, наложения в подписях/трекерах, число шрифтов,
   один h1, пропуски уровней заголовков и текст меньше 11 px. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000';
const browserPath = process.env.BROWSER_BIN || undefined;
const args = process.env.BROWSER_ARGS ? JSON.parse(process.env.BROWSER_ARGS) : ['--no-sandbox'];
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace('https://itsliventsev.github.io', '')).filter(Boolean);
for (const extra of ['/404.html', '/admin.html']) if (!routes.includes(extra)) routes.push(extra);
const FONTS = new Set();
const FAILURES = [];

(async () => {
  const browser = await chromium.launch({ executablePath: browserPath, args, headless: true });
  const summary = { pages: routes.length, errors: 0, issues: {} };
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      for (const route of routes) {
        let response;
        try {
          response = await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 15000 });
          await page.waitForTimeout(30);
        } catch (error) {
          summary.errors += 1;
          FAILURES.push(`${route}@${width}: navigation error ${error.message}`);
          continue;
        }
        if (!response || !response.ok()) {
          summary.errors += 1;
          FAILURES.push(`${route}@${width}: HTTP ${response && response.status()}`);
          continue;
        }
        const data = await page.evaluate(() => {
          const visible = (el) => {
            if (!el || !el.getBoundingClientRect) return false;
            const s = getComputedStyle(el), r = el.getBoundingClientRect();
            return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
          };
          const issues = [];
          const doc = document.documentElement;
          if (doc.scrollWidth > window.innerWidth + 1) issues.push('overflow ' + doc.scrollWidth + '>' + window.innerWidth);
          const inScroller = (el) => {
            let parent = el.parentElement;
            while (parent && parent !== document.body) {
              if (/(auto|scroll)/.test(getComputedStyle(parent).overflowX)) return true;
              parent = parent.parentElement;
            }
            return false;
          };
          const offscreen = [];
          for (const el of document.querySelectorAll('body *')) {
            if (!visible(el)) continue;
            const style = getComputedStyle(el);
            if (style.position === 'fixed' || inScroller(el)) continue;
            const rect = el.getBoundingClientRect();
            if (rect.right > window.innerWidth + 2 || rect.left < -2) {
              const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
              offscreen.push(el.tagName.toLowerCase() + (cls ? '.' + cls : ''));
            }
          }
          if (offscreen.length) issues.push('offscreen[' + offscreen.slice(0, 4).join(', ') + ']');
          const overlaps = [];
          for (const label of document.querySelectorAll('label')) {
            if (!visible(label)) continue;
            const controls = [...label.querySelectorAll('input,select,textarea')].filter(visible);
            const texts = [...label.querySelectorAll('span,p,strong,b,em,i,small,code')].filter((el) => visible(el) && !el.children.length && (el.textContent || '').trim());
            for (const control of controls) {
              const cr = control.getBoundingClientRect();
              for (const text of texts) {
                const tr = text.getBoundingClientRect();
                if (Math.min(cr.right, tr.right) - Math.max(cr.left, tr.left) > 2 && Math.min(cr.bottom, tr.bottom) - Math.max(cr.top, tr.top) > 2) overlaps.push('label:' + text.textContent.trim().slice(0, 20));
              }
            }
          }
          for (const head of document.querySelectorAll('.a-track-grid-head')) {
            if (!visible(head)) continue;
            const kids = [...head.children].filter(visible);
            for (let i = 0; i < kids.length; i += 1) for (let j = i + 1; j < kids.length; j += 1) {
              const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
              if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) overlaps.push('track-head');
            }
          }
          if (overlaps.length) issues.push('overlap[' + overlaps.slice(0, 4).join(', ') + ']');
          const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible);
          const h1 = headings.filter((h) => h.tagName === 'H1').length;
          if (h1 !== 1) issues.push('h1=' + h1);
          let previous = 0;
          for (const heading of headings) {
            const level = Number(heading.tagName[1]);
            if (previous && level > previous + 1) issues.push(`heading-skip h${previous}->h${level}`);
            previous = level;
          }
          const fonts = new Set();
          const tiny = [];
          for (const el of document.querySelectorAll('body *')) {
            if (!visible(el)) continue;
            const hasText = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim());
            if (!hasText) continue;
            const style = getComputedStyle(el);
            const family = (style.fontFamily || '').split(',')[0].trim().replace(/^["']|["']$/g, '');
            if (family && !['monospace', 'sans-serif', 'serif'].includes(family)) fonts.add(family);
            const size = parseFloat(style.fontSize);
            if (size > 0 && size < 10.5) tiny.push(size.toFixed(1) + ':' + el.tagName.toLowerCase());
          }
          if (tiny.length) issues.push('tiny-text[' + tiny.slice(0, 5).join(', ') + ']');
          return { issues, fonts: [...fonts] };
        });
        data.fonts.forEach((font) => FONTS.add(font));
        if (pageErrors.length) data.issues.push('pageerror:' + pageErrors.join(';'));
        pageErrors.length = 0;
        if (data.issues.length) {
          for (const issue of data.issues) {
            const type = issue.split(/[ [=]/)[0];
            summary.issues[type] = (summary.issues[type] || 0) + 1;
            FAILURES.push(`${route}@${width}: ${issue}`);
          }
        }
      }
      await context.close();
    }
  } finally { await browser.close(); }
  assert.equal(summary.errors, 0, 'ошибки загрузки страниц: ' + summary.errors);
  assert(FONTS.size <= 3, 'шрифтов больше трёх: ' + [...FONTS].join(', '));
  if (FAILURES.length) {
    console.error('Layout audit failed (' + FAILURES.length + '):\n- ' + FAILURES.slice(0, 40).join('\n- '));
    process.exit(1);
  }
  console.log(`Layout audit OK: ${summary.pages} страниц × 2 ширины, 0 переполнений/наложений, шрифты: ${[...FONTS].sort().join(', ')}`);
})().catch((error) => { console.error(error); process.exit(1); });
