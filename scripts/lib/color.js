'use strict';
// Shared OKLCH/hex colour helpers for palette checks (scripts/test-palette.js,
// scripts/test-head.js, scripts/test-theme.js, scripts/regression-static.js).
// oklch(L C H) -> linear sRGB -> WCAG relative luminance -> contrast ratio.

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
const toSrgb = v => v <= 0.0031308 ? 12.92 * v : 1.055 * (v ** (1 / 2.4)) - 0.055;

/* Parse `#rrggbb` or `oklch(L C H)` into linear sRGB. Returns null when the value
   is not a plain colour token (var(), color-mix(), etc. — callers skip/assert). */
function linear(value) {
  const v = String(value || '').trim();
  if (v.startsWith('#')) {
    const hex = v.slice(1);
    if (hex.length !== 6) return null;
    return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  }
  const m = v.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
  if (!m) return null;
  const [L, C, H] = [+m[1], +m[2], +m[3]];
  if (!(L >= 0 && L <= 1 && C >= 0 && C <= 0.4 && H >= 0 && H <= 360)) return null;
  return oklchToLinear(L, C, H);
}
function luminance(value) {
  const rgb = linear(value);
  if (!rgb) throw new Error('unsupported colour: ' + value);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
function ratio(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function toHex(value) {
  const rgb = linear(value);
  if (!rgb) return null;
  return '#' + rgb.map(v => Math.round(toSrgb(v) * 255).toString(16).padStart(2, '0')).join('');
}
function toRgb(value) {
  const rgb = linear(value);
  if (!rgb) return null;
  return 'rgb(' + rgb.map(v => Math.round(toSrgb(v) * 255)).join(', ') + ')';
}
module.exports = { oklchToLinear, linear, luminance, ratio, toHex, toRgb };
