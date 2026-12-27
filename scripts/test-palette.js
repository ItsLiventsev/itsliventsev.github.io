'use strict';
// Палитра ядра home-v19.css: контраст текста, тоновых акцентов и мягких подложек
// в светлой и тёмной темах. Токены живут на :root (а не body.hn), поэтому тест
// проверяет именно корневой блок и тёмное переопределение html[data-theme="dark"].
const assert = require('node:assert/strict');
const fs = require('node:fs');

const source = fs.readFileSync('assets/home-v19.css', 'utf8');
const lightMatch = source.match(/\n:root \{\n([\s\S]*?)\n\}/);
const darkMatch = source.match(/\nhtml\[data-theme="dark"\] \{\n([\s\S]*?)\n\}/);
assert(lightMatch && darkMatch, 'в home-v19.css нет блоков :root и html[data-theme="dark"] с токенами');

function tokens(css) {
  return Object.fromEntries([...css.matchAll(/--hn-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}
const light = tokens(lightMatch[1]);
const dark = tokens(darkMatch[1]);

function linear(hex) {
  const value = hex.replace('#', '');
  assert(/^[0-9a-f]{6}$/i.test(value), 'ожидался #rrggbb: ' + hex);
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
}
function ratio(a, b) {
  const lum = (hex) => { const [r, g, bl] = linear(hex); return r * 0.2126 + g * 0.7152 + bl * 0.0722; };
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const TONES = ['clay', 'olive', 'steel', 'plum', 'ochre', 'violet', 'green'];

for (const [theme, palette] of [['light', light], ['dark', dark]]) {
  for (const name of ['bg', 'surface', 'sunk', 'panel', 'ink', 'ink-2', 'muted', 'line']) {
    assert(palette[name], `${theme}: нет --hn-${name}`);
  }
  for (const name of ['ink', 'ink-2', 'muted']) {
    for (const background of ['bg', 'surface', 'sunk', 'panel']) {
      assert(ratio(palette[name], palette[background]) >= 4.5,
        `${theme}: ${name} на ${background} ниже 4.5:1 (${ratio(palette[name], palette[background]).toFixed(2)})`);
    }
  }
  for (const name of TONES) {
    assert(palette[name] && palette[name + '-soft'], `${theme}: нет пары ${name}/${name}-soft`);
    assert(ratio(palette[name], palette[name + '-soft']) >= 4.5,
      `${theme}: ${name} на ${name}-soft ниже 4.5:1 (${ratio(palette[name], palette[name + '-soft']).toFixed(2)})`);
    /* Текст на мягкой подложке: карточки и чипы кладут ink на *-soft. */
    assert(ratio(palette.ink, palette[name + '-soft']) >= 4.5,
      `${theme}: ink на ${name}-soft ниже 4.5:1 (${ratio(palette.ink, palette[name + '-soft']).toFixed(2)})`);
    /* Мелкий текст цветом тона на своей подложке: подписи-эйбрау и чипы. */
    assert(ratio(palette.muted, palette[name + '-soft']) >= 4.5,
      `${theme}: muted на ${name}-soft ниже 4.5:1 (${ratio(palette.muted, palette[name + '-soft']).toFixed(2)})`);
  }
  /* Кнопка акцента: accent-ink на сплошном tone. */
  for (const tone of ['tone', 'ink', ...TONES]) {
    assert(palette['accent-ink'] && palette[tone], `${theme}: нет пары accent-ink / ${tone}`);
    assert(ratio(palette['accent-ink'], palette[tone]) >= 4.5,
      `${theme}: accent-ink на ${tone} ниже 4.5:1 (${ratio(palette['accent-ink'], palette[tone]).toFixed(2)})`);
  }
  assert(ratio(palette.ink, palette['tone-soft']) >= 4.5,
    `${theme}: ink на tone-soft ниже 4.5:1 (${ratio(palette.ink, palette['tone-soft']).toFixed(2)})`);
}
assert(light.bg !== dark.bg && light.ink !== dark.ink, 'светлая и тёмная темы должны различаться');
console.log(`Palette OK: --hn-* :root home-v19.css, контраст ≥4.5:1 в обеих темах (ink ${ratio(light.ink, light.bg).toFixed(2)} / ${ratio(dark.ink, dark.bg).toFixed(2)})`);
