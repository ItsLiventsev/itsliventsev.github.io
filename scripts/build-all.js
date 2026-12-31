'use strict';
/* Сборка в правильном порядке: node scripts/build-all.js

   Порядок — не формальность. `build-related` вписывает блоки «теория ↔ практика»
   в уже готовые страницы, а `build-office` их перезаписывает: запусти генератор
   после моста — и мост исчезнет (именно так однажды осталось 61 из 62 страниц).
   Штамп версий идёт последним, потому что меняет адреса в только что записанных
   файлах. */
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
/* Весь инструментарий проекта — Node.js: Python-шаги (поиск, аудит HTML, SEO)
   переведены на Node, поэтому сборка не требует второго рантайма. */

const steps = [
  ['токены --hn-* из tokens.json', ['scripts/build-tokens.js', '--write']],
  ['стили моста', ['scripts/build-related-css.js']],
  ['стенды Офисная лаборатория', ['scripts/build-office.js']],
  /* Статический текст работ идёт ДО моста «теория ↔ практика»: мост ищет
     якорь `#lab-root` и вставляет блок перед ним. Если статику добавить после,
     она окажется выше блока «Теория по теме», и `--check` обоих шагов начнёт
     расходиться при каждой сборке — разметка та же, порядок разный. */
  ['статический текст работ', ['scripts/build-lab-static.js']],
  ['списки работ в каталогах', ['scripts/build-stand-catalog.js']],
  ['теория', ['scripts/build-theory.js']],
  /* SEO-блок между маркерами SEO:AUTO генерируется из разметки: без этого шага
     свежесгенерированные страницы остаются с пустыми canonical/og/JSON-LD. */
  ['лента и материалы', ['scripts/build-feed.js']],
  ['материалы', ['scripts/build-materials-hub.js']],
  ['SEO-блоки, sitemap и RSS', ['scripts/build-seo.js']],
  ['метаданные страниц: data-section/data-page-id', ['scripts/build-page-meta.js']],
  ['оболочка: 5 разделов и поиск в разметке', ['scripts/build-brand-menu.js']],
  ['Библиотека: вкладки Материалы · Архив · Лента', ['scripts/build-library-tabs.js']],
  ['бандлы CSS/JS лабораторных', ['scripts/build-bundles.js']],
  ['критические стили главной', ['scripts/build-critical-css.js']],
  ['версии статики в разметке', ['scripts/build-asset-tokens.js', '--write']],
  ['поисковый индекс', ['scripts/build-search-index.js']]
];

for (const [label, args] of steps) {
  execFileSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
  console.log('✓ ' + label);
}
console.log('\nСборка готова. Проверка: node scripts/regression-static.js и node scripts/build-asset-tokens.js --check');
