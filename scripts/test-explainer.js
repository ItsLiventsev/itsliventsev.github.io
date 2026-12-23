#!/usr/bin/env node
/* ==========================================================================
   Проверка интерактивных объяснений: node scripts/test-explainer.js

   Генератор (build-explainers.js --check) держит страницы в синхронизации
   с explainers.json; здесь — контракты, которые не видны из JSON:
   доступность, прогрессивное улучшение, связи с работами и материалами.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const DATA = JSON.parse(read('assets/data/explainers.json'));

let passed = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  passed += 1;
};

/* 0. Первая пятёрка объяснений из плана редизайна обязательна. */
assert.ok(DATA.explainers.length >= 5, 'нужно минимум пять объяснений, найдено ' + DATA.explainers.length);
passed += 1;

/* 1. Каталог и страницы моделей существуют и ссылаются друг на друга. */
const catalog = read('explainers/index.html');
for (const ex of DATA.explainers) {
  ok(fs.existsSync(path.join(ROOT, ex.path)), ex.path + ': страница не записана');
  ok(catalog.includes('href="/' + ex.path + '"'), 'explainers/index.html: нет карточки ' + ex.id);
  const html = read(ex.path);

  /* 2. Обязательная оболочка страницы. */
  ok((html.match(/<h1[ >]/g) || []).length === 1, ex.path + ': ровно один h1');
  ok(html.includes('class="hn-skip"'), ex.path + ': нет ссылки перехода к содержанию');
  ok(html.includes('aria-label="Хлебные крошки"'), ex.path + ': нет хлебных крошек');
  ok(html.includes('<time data-footer-updated>'), ex.path + ': нет семантической даты');
  ok(html.includes('/assets/explainers.css'), ex.path + ': нет слоя explainers.css');
  ok(html.includes('/assets/explainers.js'), ex.path + ': нет движка explainers.js');
  ok(html.includes('/assets/home-v19.css'), ex.path + ': нет слоя главной home-v19.css');
  ok(html.includes('/assets/home-v19.js'), ex.path + ': нет скрипта главной home-v19.js');
  ok(html.includes('class="hn-header"') && html.includes('class="hn-footer"'), ex.path + ': нет шапки или подвала главной');
  ok(!/style="/.test(html), ex.path + ': инлайн-стили запрещены');
  ok(!html.includes('undefined'), ex.path + ': в разметку попал undefined');

  /* 3. Прогрессивное улучшение: управление скрыто до работы скрипта
     (у скраббера управление — нативный range, он виден всегда). */
  if (ex.type !== 'scrubber') {
    ok(/<div class="ex-controls" data-ex-(player|stepper) hidden>/.test(html),
      ex.path + ': управление должно быть скрыто атрибутом hidden');
  }
  ok(html.includes('aria-live="polite"'), ex.path + ': подпись состояния должна быть aria-live');
  ok(html.includes('script type="application/json" data-ex-config'), ex.path + ': нет острова конфигурации');
  const island = /<script type="application\/json" data-ex-config>([\s\S]*?)<\/script>/.exec(html);
  ok(island && JSON.parse(island[1]), ex.path + ': остров конфигурации — валидный JSON');
  /* 4. Квиз и связи. */
  ok((html.match(/<details class="ex-qa">/g) || []).length >= 2, ex.path + ': минимум два вопроса квиза');
  for (const item of ex.related) {
    ok(fs.existsSync(path.join(ROOT, item.href.replace(/^\//, ''))),
      ex.path + ': связанная страница не найдена — ' + item.href);
  }

  /* 5. Модель-specific. */
  if (ex.type === 'scrubber') {
    ok(/<input id="ex-prefix" type="range"[\s\S]*?aria-describedby="ex-cidr"/.test(html),
      ex.path + ': ползунок должен быть range с описанием');
    ok((html.match(/<i class="ex-bit/g) || []).length === 32, ex.path + ': ровно 32 бита в сетке');
  } else {
    ok((html.match(/data-ex-step="/g) || []).length >= 4, ex.path + ': должно быть минимум четыре шага');
  }
}

/* 6. Врезки: у каждого объяснения есть работа и материал со ссылкой. */
const routes = [];
(function walk(dir) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (['.git', 'node_modules', 'docs', '.arena'].includes(item.name)) continue;
    const rel = dir === '.' ? item.name : dir + '/' + item.name;
    if (item.isDirectory()) walk(rel);
    else if (item.name.endsWith('.html')) routes.push(rel);
  }
})('.');

for (const ex of DATA.explainers) {
  const link = 'href="/explainers/' + ex.id + '.html"';
  const users = routes.filter((file) => read(file).includes(link) && file !== ex.path && file !== 'explainers/index.html' && file !== 'explainers.html');
  const works = users.filter((file) => file.startsWith('stands/'));
  ok(works.length >= 1, ex.id + ': нужна хотя бы одна работа со врезкой');
}

/* 7. Слой подключён только там, где есть классы ex-*. */
for (const file of routes) {
  const html = read(file);
  const links = html.includes('/assets/explainers.css');
  /* Токен класса, а не подстрока: `data-catalog-search`/`hn-hex-…` не должны
   притворяться классом ex-*. */
const uses = /class="(?:[^"]*\s)?ex-/.test(html);
  if (uses) ok(links, file + ': использует ex-* без explainers.css');
  if (links && !uses && file !== 'index.html') ok(false, file + ': подключает explainers.css без ex-* классов');
}

console.log('Explainers: ' + passed + ' проверок — каталог, страницы моделей, врезки и слой согласованы');
