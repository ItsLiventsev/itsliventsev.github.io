'use strict';
/* Единое чтение текстовых файлов для скриптов и проверок.
   На Windows git с core.autocrlf=true выкладывает файлы в CRLF, а шаблоны,
   регулярки и сверки рассчитаны на LF. Хелпер нормализует переводы строк
   к LF, чтобы результат не зависел от платформы. */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');

function normalize(text) {
  return String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

function readText(fullPath) {
  return normalize(fs.readFileSync(fullPath, 'utf8'));
}

function readRepo(file) {
  return readText(path.join(ROOT, file));
}

module.exports = { ROOT, normalize, readText, readRepo };
