'use strict';
/* Критический CSS главной: node scripts/build-critical-css.js [--check]

   Главная v19 «Графит и лайм»: первый экран лежит в разметке между маркерами
   «КРИТИЧЕСКИЕ СТИЛИ», остальные стили (assets/home-v19.css) подключены
   отложенно с noscript-фолбэком; скрипт собирает инлайн-блок из активного
   ядра и проверяет этот каркас. Старые tokens.css/base.css/pages.css/home.css
   удалены из репозитория. */
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('./lib/css-split');
const { readRepo } = require('./lib/read-text');
const { minifyCss } = require('./lib/minify-css');
const root = path.resolve(__dirname, '..');
const read = (file) => readRepo(file);
const file = path.join(root, 'index.html');
const html = readRepo('index.html');

const V19_START = '<!-- КРИТИЧЕСКИЕ СТИЛИ:START -->';
const V19_END = '<!-- КРИТИЧЕСКИЕ СТИЛИ:END -->';
/* Классы первого экрана главной v21: шапка, герой, квиз-тизер, кнопки и зацепка
   прокрутки. Остальные правила слоя home-v19.css грузятся отложенно. */
const V19_SELECTOR = /\.(?:btn(?:--[a-z-]+)?|hn-(?:header(?:-inner|-actions)?|brand(?:-dot|-wrap|-logo)?|about-btn|nav|iconbtn|menu-btn|theme|icon(?:-sun|-moon)?|hero(?:-(?:inner|grid|copy|title|mark|lede|actions|points))?|badge|quiz(?:-(?:kicker|title|lede|options|opt|result(?:-[a-z]+)?|noscript))?|btn(?:--[a-z-]+)?|scroll(?:-(?:dots|arrow))?|wrap|skip))\b/;

function v19CriticalCss() {
  const units = parse(read('assets/home-v19.css')).units;
  const selected = units.filter(({ selector }) => {
    const s = selector.trim();
    if (/^@font-face$/i.test(s)) return true;
    /* Кадры анимаций первого экрана: появление героя, меню, результат подбора,
       пульсация точек и покачивание стрелки. Без них анимация запускалась бы
       только после отложенной загрузки слоя и флешилась бы на первом кадре. */
    if (/^@keyframes (?:hn-rise|hn-sheet|hn-pop|hn-dot|hn-bob)$/i.test(s)) return true;
    /* Базовые правила страницы: box-sizing, сброс (нулевая специфичность :where),
       токены :root и их тёмная пара. Без них первый экран до загрузки слоя
       считается без переменных и расходится с итоговой вёрсткой. */
    if (s === ':root') return true;
    if (s === 'html[data-theme="dark"]') return true;
    if (/^body\.hn(?:\b|$)/.test(s)) return true;
    if (s.startsWith(':where(body.hn)')) return true;
    return V19_SELECTOR.test(s);
  });
  if (!selected.some(({ selector }) => /\.hn-hero\b/.test(selector))) throw new Error('home-v19.css: не найдены правила героя');
  const css = '@layer reset, tokens, base, pages, components, utilities;\n' + selected.map(({ selector, body, wrappers }) =>
    wrappers.map((wrapper) => wrapper + ' {\n').join('') + selector + ' {' + body + '}\n' + ' }\n'.repeat(wrappers.length)
  ).join('\n');
  if (/<\/style/i.test(css)) throw new Error('небезопасный текст внутри критического CSS главной v19');
  return minifyCss(css);
}

function v19Block() {
  return V19_START + '\n<style id="high-home">\n' + v19CriticalCss() + '\n</style>\n' + V19_END;
}

function buildV19(source) {
  const problems = [];
  const from = source.indexOf(V19_START), to = source.indexOf(V19_END);
  if (from < 0 || to < from) throw new Error('повреждены маркеры критических стилей главной v19');
  if (!/<link rel="stylesheet" href="\/assets\/home-v19\.css\?v=[^" ]+" media="print" onload="this\.media='all'">/.test(source)) {
    problems.push('home-v19.css должен подключаться отложенно (media="print" + onload)');
  }
  if (!/<noscript><link rel="stylesheet" href="\/assets\/home-v19\.css\?v=[^" ]+"><\/noscript>/.test(source)) {
    problems.push('у home-v19.css нет noscript-фолбэка');
  }
  if (problems.length) { console.error('Главная v19: ' + problems.join('; ')); process.exitCode = 1; return; }
  const next = source.slice(0, from) + v19Block() + source.slice(to + V19_END.length);
  if (source !== next) {
    if (process.argv.includes('--check')) { console.error('Критический CSS главной v19 устарел: node scripts/build-critical-css.js'); process.exitCode = 1; }
    else { fs.writeFileSync(file, next); console.log('Критический CSS главной v19 обновлён'); }
  } else console.log('Критический CSS главной v19 совпадает с исходниками');
}

if (!html.includes(V19_START)) throw new Error('index.html: нет маркеров КРИТИЧЕСКИЕ СТИЛИ:START/END');
buildV19(html);
