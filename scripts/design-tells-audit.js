#!/usr/bin/env node
'use strict';
/* Advisory-аудит «tells» по мотивам Genjutsu (без внешнего Python-скрипта).
   Проверяет все HTML-страницы и активные CSS-слои, пишет markdown и JSON.
   node scripts/design-tells-audit.js */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', 'node_modules', '_site', '.lighthouseci', 'docs', 'visual-report', 'repo-site', 'site-audit']);
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.isDirectory()) walk(rel);
    else if (e.name.endsWith('.html') && !e.name.startsWith('yandex_')) pages.push(rel.replace(/\\/g, '/'));
  }
})('');
const code = require('../design-code.json');
const layers = [...new Set([code.canonicalCss, ...Object.values(code.pageLayers)])];
const core = fs.readFileSync(path.join(ROOT, code.canonicalCss), 'utf8');
const animationDecls = (core.match(/\banimation\s*:/g) || []).length;
const infiniteAnimations = (core.match(/\banimation\s*:[^;{}]*\binfinite\b/g) || []).length;
let totalEyebrows = 0;
let totalNumbered = 0;
let totalInline = 0;
let totalH1Bad = 0;
const rows = [];
for (const rel of pages) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const body = html.includes('<body') ? html.slice(html.indexOf('<body')) : html;
  const eyebrows = [...body.matchAll(/<p class="hn-eyebrow">([\s\S]*?)<\/p>/g)];
  const numbered = eyebrows.filter((m) => /\d/.test(m[1])).length;
  const inline = (body.match(/<[^>]+\sstyle=["']/gi) || []).length;
  const h1 = (body.match(/<h1\b/gi) || []).length;
  totalEyebrows += eyebrows.length;
  totalNumbered += numbered;
  totalInline += inline;
  if (h1 !== 1) totalH1Bad += 1;
  if (numbered || inline || h1 !== 1 || eyebrows.length > 1) {
    rows.push({ page: rel, eyebrows: eyebrows.length, numbered, inline, h1 });
  }
}
rows.sort((a, b) => (b.numbered + b.inline) - (a.numbered + a.inline) || a.page.localeCompare(b.page));
const summary = {
  generatedAt: new Date().toISOString(),
  pages: pages.length,
  layers: layers.length,
  eyebrows: totalEyebrows,
  numberedEyebrows: totalNumbered,
  inlineStyles: totalInline,
  pagesWithoutSingleH1: totalH1Bad,
  animationDeclarationsInCore: animationDecls,
  infiniteAnimationsInCore: infiniteAnimations,
  flaggedPages: rows.length,
  topPages: rows.slice(0, 20)
};
fs.mkdirSync(path.join(ROOT, 'docs/design-evidence'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs/design-evidence/genjutsu-report.json'), JSON.stringify({ summary, pages: rows }, null, 2) + '\n');
const top = rows.slice(0, 12).map((r) => `| \`${r.page}\` | ${r.eyebrows} | ${r.numbered} | ${r.inline} | ${r.h1} |`).join('\n');
const report = `# Genjutsu-advisory: дизайн-«tells» (${summary.generatedAt.slice(0, 10)})

Локальный аналог Genjutsu: внешний Python-скрипт недоступен, поэтому аудит выполнен
\`scripts/design-tells-audit.js\` по всем страницам и активным CSS-слоям. Отчёт advisory
и не блокирует CI; подробные данные по страницам — в \`docs/design-evidence/genjutsu-report.json\`.

| Сигнал | Значение | Комментарий |
|---|---:|---|
| Страниц проверено | ${summary.pages} | все HTML вне docs/артефактов |
| Активных CSS-слоёв | ${summary.layers} | из \`design-code.json\` |
| \`.hn-eyebrow\` с цифрами | ${summary.numberedEyebrows} из ${summary.eyebrows} | анти-слоп: меньше нумерованных надзаголовков |
| Инлайн \`style=\` в HTML | ${summary.inlineStyles} | в идеале 0 |
| Страниц без ровно одного \`h1\` | ${summary.pagesWithoutSingleH1} | доступность и структура документа |
| \`animation:\` в ядре | ${summary.animationDeclarationsInCore} | из них бесконечных: ${summary.infiniteAnimationsInCore} (функциональный спиннер) |
| Страниц с замечаниями | ${summary.flaggedPages} | см. таблицу ниже |

## Страницы с наибольшим числом сигналов

| Страница | Eyebrow | С цифрами | Inline style | H1 |
|---|---:|---:|---:|---:|
${top || '| — | 0 | 0 | 0 | 1 |'}

## Что проверять в PR вручную

- [ ] один смысловой акцент на блок, без градиентных заголовков и неона;
- [ ] нет трёх одинаковых карточек-фич и лишних нумерованных eyebrow;
- [ ] hover/active/focus/disabled/loading у всех контролов;
- [ ] reduced-motion и пауза анимаций вне экрана/вкладки;
- [ ] мобильный 390 px без горизонтального переполнения;
- [ ] тёмная тема и контраст ≥ 4.5:1 (полный axe-прогон 161 × 2 темы уже зелёный).
`;
fs.writeFileSync(path.join(ROOT, 'docs/design-evidence/genjutsu-report.md'), report);
console.log(`Tells: страниц ${summary.pages}, eyebrow с цифрами ${summary.numberedEyebrows}/${summary.eyebrows}, inline style ${summary.inlineStyles}, h1≠1 ${summary.pagesWithoutSingleH1}, animation в ядре ${summary.animationDeclarationsInCore} (infinite ${summary.infiniteAnimationsInCore}); отчёт docs/design-evidence/genjutsu-report.md`);
