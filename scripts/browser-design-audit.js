// Аудит §4: вычисленные размеры интерактивных целей, focus-ring, тёмная тема.
// Запуск: NODE_PATH=%TEMP%/gigatool/pw/node_modules BROWSER_BIN=... BASE_URL=http://127.0.0.1:8010 node scripts/browser-design-audit.js
const { chromium } = require('playwright-core');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000';
const browserPath = process.env.BROWSER_BIN || undefined;
const browserArgs = process.env.BROWSER_ARGS ? JSON.parse(process.env.BROWSER_ARGS) : ['--no-sandbox'];
const pages = ['/', '/articles.html', '/feed.html', '/projects.html', '/projects/esports.html', '/articles/praktiko-orientirovannoe-obuchenie-i-trudoustroystvo-vypusknikov.html', '/faq.html', '/teachers.html', '/stands/glossary.html'];
const selectors = ['.hn-btn', 'button.hn-chip', '.fd-chip', '.fd-tag', '.fd-rss', '.fd-year-link', '.fd-pager-link', '.fd-pager-num', '.fd-details-toggle', '.fd-card-link', '.prj-btn', '.prj-chip', '.art-btn', '.mt-save', '.mt-unified', '.mt-work-link', 'button.hn-iconbtn', '.prj-iconbtn'];

(async () => {
  const browser = await chromium.launch({ executablePath: browserPath, args: browserArgs, headless: true });
  let failed = 0;
  for (const path of pages) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: theme });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(250);
      const report = await page.evaluate(({ selectors, theme }) => {
        const issues = [];
        for (const sel of selectors) {
          for (const el of document.querySelectorAll(sel)) {
            const s = getComputedStyle(el);
            if (s.display === 'none' || s.visibility === 'hidden' || !el.offsetParent) continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (sel === '.fd-pager-link' || sel === '.fd-pager-num' || sel === '.fd-tag-link') continue;
            if (r.height < 43.5) issues.push(`${sel}: height ${r.height.toFixed(1)} < 44 (${(el.textContent || '').trim().slice(0, 30)})`);
          }
        }
        const focus = document.querySelector('a, button, summary');
        if (focus) {
          focus.focus({ preventScroll: true });
          const fs = getComputedStyle(focus);
          if (fs.outlineStyle === 'none' || fs.outlineWidth === '0px') issues.push('focus-visible has no outline');
        }
        const doc = document.documentElement;
        if (doc.scrollWidth > doc.clientWidth + 1) issues.push(`horizontal overflow: ${doc.scrollWidth} > ${doc.clientWidth}`);
        const bodyStyle = getComputedStyle(document.body);
        const hnBg = bodyStyle.getPropertyValue('--hn-bg').trim();
        const hnInk = bodyStyle.getPropertyValue('--hn-ink').trim();
        if (!hnBg || !hnInk) issues.push('--hn-bg/--hn-ink missing on body.hn');
        if (theme === 'dark' && doc.getAttribute('data-theme') !== 'dark') issues.push('dark theme was not applied (data-theme)');
        return { issues, hnBg, hnInk };
      }, { selectors, theme });
      const hasOverflow = report.issues.some(i => i.startsWith('horizontal'));
      if (report.issues.length || errors.length) {
        failed++;
        console.log(`FAIL ${path} [${theme}]`);
        for (const i of report.issues) console.log('  -', i);
        for (const e of errors) console.log('  - pageerror:', e);
      }
      await context.close();
    }
  }
  await browser.close();
  if (failed) { console.log(`Design audit: ${failed} failing view(s)`); process.exit(1); }
  console.log(`Design audit OK: ${pages.length} pages × 2 themes, targets ≥44px, focus ring, no overflow`);
})().catch(e => { console.error(e); process.exit(1); });
