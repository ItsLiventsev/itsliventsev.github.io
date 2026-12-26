#!/usr/bin/env node
/* Проверка теоретической базы: node scripts/test-theory.js
   Генератор build-theory.js --check держит страницы в синхронизации с content/theory;
   здесь — контракты раздела: 42 темы, 4 направления, интерактив, ссылки и следы старого. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
let passed = 0;
const ok = (value, message) => { assert.ok(value, message); passed += 1; };

const DIRS = { seti: 8, ofis: 10, ops: 16, ai: 8 };
const TOPIC_COUNT = Object.values(DIRS).reduce((sum, n) => sum + n, 0);
ok(TOPIC_COUNT === 42, 'должно быть 42 темы');

/* Старые модели удалены полностью. */
for (const old of ['explainers/podseti.html', 'explainers/dhcp-dora.html', 'explainers/put-paketa.html',
  'explainers/tag-8021q.html', 'explainers/tablitsa-marshrutov.html', 'assets/explainers.js',
  'assets/data/explainers.json']) {
  ok(!exists(old), 'старый файл моделей должен быть удалён: ' + old);
}
for (const old of ['explainers/podseti.html', 'explainers/dhcp-dora.html', 'explainers/put-paketa.html', 'explainers/tag-8021q.html', 'explainers/tablitsa-marshrutov.html']) {
  ok(!exists(old), 'старая страница модели должна быть удалена: ' + old);
}

/* Главный хаб и редирект. */
const hub = read('explainers/index.html');
ok(hub.includes('data-ex-hub="main"'), 'главный хаб: нет data-ex-hub="main"');
ok((hub.match(/class="ex-dir-card /g) || []).length === 4, 'главный хаб: должно быть 4 карточки направлений');
for (const dir of Object.keys(DIRS)) ok(hub.includes('href="/explainers/' + dir + '/index.html"'), 'главный хаб: нет ссылки на направление ' + dir);
ok(!hub.includes('/explainers/podseti.html') && !hub.includes('/explainers/dhcp-dora.html'), 'главный хаб: остались ссылки на старые модели');
ok(read('explainers.html').includes('url=/explainers/index.html') && read('explainers.html').includes('noindex'), 'explainers.html: редирект на новый хаб потерян');

/* Страницы направлений. */
for (const [dir, count] of Object.entries(DIRS)) {
  const rel = `explainers/${dir}/index.html`;
  ok(exists(rel), 'нет страницы направления ' + rel);
  const html = read(rel);
  ok(html.includes(`data-ex-hub="${dir}"`), rel + ': нет data-ex-hub');
  ok(html.includes('data-ex-filter'), rel + ': нет фильтра тем');
  ok(html.includes('class="hn-header"') && html.includes('class="hn-footer"'), rel + ': нет шапки или подвала');
  const cards = (html.match(/data-ex-topic-card/g) || []).length;
  ok(cards === count, rel + ': ожидалось карточек тем ' + count + ', найдено ' + cards);
}

/* Все 42 тематические страницы. */
const topicFiles = [];
for (const dir of Object.keys(DIRS)) {
  const dirPath = path.join(ROOT, 'explainers', dir);
  const files = fs.readdirSync(dirPath).filter((file) => /^\d+-[a-z0-9-]+\.html$/.test(file)).sort();
  ok(files.length === DIRS[dir], `explainers/${dir}: ожидалось ${DIRS[dir]} тем, найдено ${files.length}`);
  for (const file of files) {
    const rel = `explainers/${dir}/${file}`;
    topicFiles.push(rel);
    const html = read(rel);
    ok((html.match(/<h1[ >]/g) || []).length === 1, rel + ': должен быть ровно один h1');
    ok(html.includes('class="hn-skip"'), rel + ': нет ссылки перехода к содержанию');
    ok(html.includes('aria-label="Хлебные крошки"'), rel + ': нет хлебных крошек');
    ok(html.includes('<time data-footer-updated>'), rel + ': нет семантической даты');
    ok(html.includes('/assets/home-v19.css') && html.includes('/assets/explainers.css'), rel + ': не подключены слои дизайна');
    ok(html.includes('/assets/theory.js'), rel + ': не подключён движок теории');
    ok(html.includes('class="hn-header"') && html.includes('class="hn-footer"'), rel + ': нет шапки или подвала');
    ok(!/style="/.test(html), rel + ': инлайн-стили запрещены');
    ok(!html.includes('undefined'), rel + ': в разметку попал undefined');
    ok(!/\*\*|&lt;!--|<p>,/.test(html), rel + ': в разметку попал markdown/мусор');
    ok(/data-ex-topic="[^"]+"/.test(html), rel + ': нет идентификатора темы');
    ok(html.includes('data-ex-complete'), rel + ': нет отметки изученной темы');
    ok(html.includes('data-ex-self'), rel + ': нет поля «объясни своими словами»');
    ok(html.includes('data-ex-review'), rel + ': нет блока повторения');
    ok((html.match(/data-ex-quiz-item/g) || []).length >= 1, rel + ': нет ни одной проверки понимания');
    ok((html.match(/data-ex-pairs/g) || []).length >= 1, rel + ': нет данных мини-игры');
    ok(html.includes('id="sources"'), rel + ': нет раздела источников');
    ok(html.includes('target="_blank" rel="noopener noreferrer"'), rel + ': источники должны открываться безопасно');
    ok(html.includes('id="practice"'), rel + ': нет блока практики и закрепления');
    ok(html.includes('rel="canonical"'), rel + ': нет SEO-блока (запустите build-seo)');
  }
}
ok(topicFiles.length === 42, 'должно быть 42 тематические страницы, найдено ' + topicFiles.length);

/* Интерфейсные классы присутствуют в слое explainers.css. */
const css = read('assets/explainers.css');
for (const cls of ['.ex-dir-card', '.ex-topic-card', '.ex-quiz-opt', '.ex-game-btn', '.ex-review', '.ex-details', '.ex-toc', '.ex-pager']) {
  ok(css.includes(cls), 'explainers.css: нет стилей для ' + cls);
}
ok(css.includes('prefers-reduced-motion'), 'explainers.css: нет prefers-reduced-motion');
ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|oklch\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'explainers.css: палитра должна быть только через --hn-*');

console.log(`Theory: ${passed} проверок — 42 темы, 4 направления, интерактив и слой согласованы`);
