'use strict';
/* Кросс-платформенный запуск Python-скриптов: node scripts/run-python.js scripts/build-search-index.py --check
   На Windows обычно есть только `python`, в CI и Linux/macOS — `python3`.
   Скрипт выбирает первый рабочий интерпретатор и передаёт ему аргументы. */
const { spawnSync } = require('node:child_process');

const candidates = process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
const args = process.argv.slice(2);
if (!args.length) {
  console.error('Укажите Python-скрипт: node scripts/run-python.js scripts/<name>.py [аргументы]');
  process.exit(1);
}
let python = null;
for (const name of candidates) {
  const probe = spawnSync(name, ['--version'], { encoding: 'utf8' });
  if (!probe.error && probe.status === 0) { python = name; break; }
}
if (!python) {
  console.error('Не найден Python: установите его (на Windows — `python`, в Linux/macOS — `python3`) и повторите');
  process.exit(1);
}
const res = spawnSync(python, args, { stdio: 'inherit' });
process.exit(res.status === null ? 1 : res.status);
