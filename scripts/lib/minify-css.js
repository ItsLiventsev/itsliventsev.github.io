'use strict';
/* Консервативная минификация CSS для инлайновых критических блоков.
   Строки, кавычки и содержимое url() не изменяются; удаляются комментарии,
   лишние переводы строк и пробелы вокруг { } ; , */
function minifyCss(css) {
  let out = '';
  let quote = null;
  let pendingSpace = false;
  const length = css.length;
  for (let i = 0; i < length; i += 1) {
    const ch = css[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < length) {
        i += 1;
        out += css[i];
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      if (pendingSpace && out && !/[{};,]/.test(out[out.length - 1])) out += ' ';
      pendingSpace = false;
      quote = ch;
      out += ch;
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end < 0 ? length - 1 : end + 1;
      continue;
    }
    if (/\s/.test(ch)) {
      pendingSpace = true;
      continue;
    }
    if (pendingSpace) {
      const prev = out[out.length - 1] || '';
      if (!/[{};,]/.test(prev) && !/[{};,]/.test(ch)) out += ' ';
      pendingSpace = false;
    }
    out += ch;
  }
  return out.trim();
}

module.exports = { minifyCss };
