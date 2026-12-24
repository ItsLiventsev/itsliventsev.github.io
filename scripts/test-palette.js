'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

const source = fs.readFileSync('assets/tokens.css', 'utf8');
const lightMatch = source.match(/:root\[data-theme="light"\]\s*\{/);
const darkMatch = source.match(/:root\[data-theme="dark"\]\s*\{/);
assert(lightMatch && darkMatch && lightMatch.index < darkMatch.index, 'в tokens.css нет блоков :root[data-theme="light"] и :root[data-theme="dark"]');
const splitAt = lightMatch.index;
const darkAt = darkMatch.index;
const lightSource = source.slice(splitAt, darkAt);

function tokens(css) {
  const out = Object.fromEntries([...css.matchAll(/--u-([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  return out;
}
const light = tokens(lightSource);
const dark = tokens(source.slice(darkAt));

function oklchToLinear(L, C, H) {
  const h = H * Math.PI / 180;
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  const clip = v => Math.min(1, Math.max(0, v));
  return [clip(r), clip(g), clip(bl)];
}
function parse(value) {
  const v = String(value).trim();
  if (v.startsWith('#')) {
    const hex = v.slice(1);
    assert(hex.length === 6, `ожидался #rrggbb: ${v}`);
    return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  }
  const m = v.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
  assert(m, `цвет не распознан (ожидался oklch(L C H) или #rrggbb): ${v}`);
  const [L, C, H] = [+m[1], +m[2], +m[3]];
  assert(L >= 0 && L <= 1 && C >= 0 && C <= 0.4 && H >= 0 && H <= 360, `oklch вне диапазона: ${v}`);
  return oklchToLinear(L, C, H);
}
function luminance(value) {
  const [r, g, b] = parse(value);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
function ratio(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// v18 «Импульс»: светлая студия, графитовая ночь, кислотный лайм как сигнал действия.
assert(light.paper && light.paper.startsWith('oklch('), 'canvas: --u-paper в v18 задан через oklch');
assert(light.surface && light.surface.startsWith('oklch('), 'surface: --u-surface в v18 задан через oklch');
assert(light.accent && light.accent.startsWith('oklch('), 'accent: --u-accent в v18 задан через oklch');
assert(ratio(light.paper, light.surface) >= 1.1, 'paper и surface должны различаться');
assert(ratio(light.accent, light['accent-hover']) >= 1.25, 'accent и accent-hover должны различаться');
for (const name of ['neon', 'neon-ink', 'cyan', 'violet']) {
  assert(Boolean(light[name]), 'v18: нет токена --u-' + name);
}
assert(source.includes('--u-glass:') && source.includes('--u-gradient-accent:'), 'v18: нет стекла или градиентного сигнала');

for (const name of ['accent', 'ok', 'info', 'warn', 'danger', 'net', 'office', 'ops']) {
  const solid = light[name];
  const wash = light[name + '-soft'];
  assert(solid && wash, `нет пары ${name}/${name}-soft`);
  assert(ratio(solid, wash) >= 4.5, `${name} на ${name}-soft: ${ratio(solid, wash).toFixed(2)} < 4.5`);
  assert(ratio(solid, light.paper) >= 4.5, `${name} на paper: ${ratio(solid, light.paper).toFixed(2)} < 4.5`);
  assert(ratio(solid, light.surface) >= 4.5, `${name} на surface: ${ratio(solid, light.surface).toFixed(2)} < 4.5`);
}
for (const [theme, palette] of [['light', light], ['dark', dark]]) {
  for (const name of ['ink', 'ink-2', 'muted', 'accent']) {
    assert(palette[name] && palette.paper, `${theme}: нет ${name} или paper`);
    assert(ratio(palette[name], palette.paper) >= 4.5, `${theme}: ${name} на paper ниже 4.5:1`);
    assert(ratio(palette[name], palette.surface) >= 4.5, `${theme}: ${name} на surface ниже 4.5:1`);
  }
  for (const name of ['ok', 'info', 'warn', 'danger', 'net', 'office', 'ops']) {
    const solid = palette[name];
    const wash = palette[name + '-soft'];
    assert(solid && wash, `${theme}: нет пары ${name}/${name}-soft`);
    assert(ratio(solid, wash) >= 4.5, `${theme}: ${name} на ${name}-soft: ${ratio(solid, wash).toFixed(2)} < 4.5`);
  }
}
// Инверсная подложка (журнал на главной): на тёмной карточке — светлые акценты,
// в тёмной теме карточка светлая — акценты тёмные. Контраст проверяется в обеих темах.
for (const [theme, palette] of [['light', light], ['dark', dark]]) {
  assert(palette.inverse && palette['inverse-ink'], `${theme}: нет inverse/inverse-ink`);
  for (const name of ['inverse-ink', 'inverse-accent', 'inverse-ok', 'inverse-muted']) {
    assert(palette[name], `${theme}: нет ${name}`);
    assert(ratio(palette[name], palette.inverse) >= 4.5, `${theme}: ${name} на inverse ниже 4.5:1`);
  }
}
// Сетевой акцент не должен уходить в фиолетово-синий: hue у oklch — от 60 до 220.
const netHue = Number(light['net'].match(/oklch\(\s*[\d.]+\s+[\d.]+\s+([\d.]+)/)[1]);
assert(netHue >= 60 && netHue <= 220, `hue сетевого акцента ${netHue} вне 60–220`);
// Кислотный сигнал и чернила на нём обязаны читаться в обеих темах.
for (const [theme, palette] of [['light', light], ['dark', dark]]) {
  assert(ratio(palette.neon, palette['neon-ink']) >= 4.5, `${theme}: neon на neon-ink ниже 4.5:1`);
  assert(ratio(palette['accent-ink'], palette.accent) >= 4.5, `${theme}: accent-ink на accent ниже 4.5:1`);
}
// v18.1: многоканальные акценты — коралл, фиолет, циан — тоже контрастны в обеих темах.
for (const [theme, palette] of [['light', light], ['dark', dark]]) {
  for (const name of ['accent-2', 'accent-3', 'accent-4']) {
    const solid = palette[name];
    const wash = palette[name + '-soft'];
    assert(solid && wash, `${theme}: нет пары ${name}/${name}-soft`);
    assert(ratio(solid, wash) >= 4.5, `${theme}: ${name} на ${name}-soft: ${ratio(solid, wash).toFixed(2)} < 4.5`);
    assert(ratio(solid, palette.paper) >= 4.5, `${theme}: ${name} на paper ниже 4.5:1`);
    assert(ratio(solid, palette.surface) >= 4.5, `${theme}: ${name} на surface ниже 4.5:1`);
  }
}

// Медиа-раздел использует отдельную тёмную палитру --med-* в assets/blog.css.
// Проверяем её токены теми же порогами WCAG AA (≥ 4.5:1), что и основную тему.
{
  const blog = fs.readFileSync('assets/blog.css', 'utf8');
  const med = Object.fromEntries([...blog.matchAll(/--med-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map(m => [m[1], m[2]]));
  for (const name of ['bg', 'bg-2', 'surface', 'ink', 'ink-2', 'muted', 'faint', 'lime']) {
    assert(med[name], 'blog.css: нет токена --med-' + name);
  }
  for (const bg of ['bg', 'bg-2', 'surface']) {
    for (const fg of ['ink', 'ink-2', 'muted', 'faint']) {
      const value = ratio(med[fg], med[bg]);
      assert(value >= 4.5, `медиа: --med-${fg} на --med-${bg} = ${value.toFixed(2)} < 4.5`);
    }
    assert(ratio(med.lime, med[bg]) >= 4.5, `медиа: --med-lime на --med-${bg} ниже 4.5:1`);
  }
}
console.log(`Palette OK: OKLCH v18 «Импульс» + медиа-палитра, 5 акцентов, контраст ≥4.5:1 в обеих темах (accent ${ratio(light.accent, light.paper).toFixed(2)} / ${ratio(dark.accent, dark.paper).toFixed(2)}, ink ${ratio(light.ink, light.paper).toFixed(2)} / ${ratio(dark.ink, dark.paper).toFixed(2)})`);
