'use strict';
/* Чистый клон и воспроизводимость сборки:
   node scripts/check-clean-build.js

   Временный каталог заполняется только отслеживаемыми файлами (git ls-files),
   без node_modules, .git и посторонних файлов. В нём запускается build-all,
   после чего каждый отслеживаемый файл сравнивается с текущим рабочим деревом
   байт-в-байт. Расхождение означает, что сборка не воспроизводит закоммиченное
   состояние или зависит от чего-то внешнего. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
/* Включаем и новые файлы, ещё не добавленные в индекс (до коммита), кроме игнорируемых. */
const tracked = git(['ls-files', '--cached', '--others', '--exclude-standard', '-z'], ROOT).split('\0').filter(Boolean).map((file) => file.replace(/\\/g, '/'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'itsliventsev-clean-build-'));
let failed = false;

try {
  for (const file of tracked) {
    const from = path.join(ROOT, file);
    const to = path.join(tmp, file);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
  }
  execFileSync(process.execPath, ['scripts/build-all.js'], { cwd: tmp, stdio: 'pipe' });
  const changed = [];
  for (const file of tracked) {
    const a = path.join(ROOT, file);
    const b = path.join(tmp, file);
    if (!fs.existsSync(b)) { changed.push(file + ' (удалён после сборки)'); continue; }
    const left = fs.readFileSync(a);
    const right = fs.readFileSync(b);
    if (!left.equals(right)) changed.push(file);
  }
  if (changed.length) {
    failed = true;
    console.error('Clean build: сборка в чистом каталоге изменила ' + changed.length + ' файл(ов):');
    for (const file of changed.slice(0, 30)) console.error('  - ' + file);
    if (changed.length > 30) console.error('  … ещё ' + (changed.length - 30));
    console.error('Запустите node scripts/build-all.js и закоммитьте результат.');
  } else {
    console.log('Clean build OK: ' + tracked.length + ' отслеживаемых файлов, build-all воспроизводит их байт-в-байт');
  }
} catch (error) {
  failed = true;
  console.error('Clean build failed: ' + (error.stderr ? error.stderr.toString() : error.message));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
if (failed) process.exit(1);
