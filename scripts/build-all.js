'use strict';
/* Сборка в правильном порядке: node scripts/build-all.js

   Порядок — не формальность. `build-related` вписывает блоки «теория ↔ практика»
   в уже готовые страницы, а `build-office` их перезаписывает: запусти генератор
   после моста — и мост исчезнет (именно так однажды осталось 61 из 62 страниц).
   Штамп версий идёт последним, потому что меняет адреса в только что записанных
   файлах. */
const { execFileSync, spawnSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

/* На Windows обычно есть только `python`, а в CI и на macOS/Linux — `python3`.
   Выбираем первый рабочий интерпретатор и, если ни одного нет, говорим об этом
   внятно, а не падаем с ENOENT посреди сборки. */
function resolvePython() {
  const candidates = process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
  for (const name of candidates) {
    const probe = spawnSync(name, ['--version'], { encoding: 'utf8' });
    if (!probe.error && probe.status === 0) return name;
  }
  throw new Error('Не найден Python: установите его (на Windows — `python`, в Linux/macOS — `python3`) и повторите сборку');
}
const python = resolvePython();

const steps = [
  ['стили моста', ['scripts/build-related-css.js']],
  ['стенды ОфисПолис', ['scripts/build-office.js']],
  /* Статический текст работ идёт ДО моста «теория ↔ практика»: мост ищет
     якорь `#lab-root` и вставляет блок перед ним. Если статику добавить после,
     она окажется выше блока «Теория по теме», и `--check` обоих шагов начнёт
     расходиться при каждой сборке — разметка та же, порядок разный. */
  ['статический текст работ', ['scripts/build-lab-static.js']],
  ['списки работ в каталогах', ['scripts/build-stand-catalog.js']],
  ['интерактивные объяснения', ['scripts/build-explainers.js']],
  /* SEO-блок между маркерами SEO:AUTO генерируется из разметки: без этого шага
     свежесгенерированные страницы остаются с пустыми canonical/og/JSON-LD. */
  ['лента и материалы', ['scripts/build-feed.js']],
  ['материалы', ['scripts/build-materials-hub.js']],
  ['SEO-блоки, sitemap и RSS', ['scripts/build-seo.js']],
  ['критические стили главной', ['scripts/build-critical-css.js']],
  ['версии статики в разметке', ['scripts/build-asset-tokens.js', '--write']],
  ['поисковый индекс', ['scripts/build-search-index.py']]
];

for (const [label, args] of steps) {
  const interpreter = args[0].endsWith('.py') ? python : process.execPath;
  execFileSync(interpreter, args, { cwd: ROOT, stdio: 'inherit' });
  console.log('✓ ' + label);
}
console.log('\nСборка готова. Проверка: node scripts/regression-static.js и node scripts/build-asset-tokens.js --check');
