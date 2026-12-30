'use strict';
/* Единый источник токенов --hn-* → блоки :root и html[data-theme="dark"] в assets/home-v19.css.
   node scripts/build-tokens.js --write   записать блоки токенов в ядро
   node scripts/build-tokens.js --check   проверить, что ядро совпадает с tokens.json */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const tokensPath = path.join(ROOT, 'tokens.json');
const corePath = path.join(ROOT, 'assets', 'home-v19.css');
const aiPath = path.join(ROOT, 'assets', 'ai.css');
const dtcgPath = path.join(ROOT, 'tokens.dtcg.json');
const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
const check = process.argv.includes('--check');
const isAi = (name) => name.startsWith('ai-');

function tokenType(name, value) {
  if (name.startsWith('dur-') || /^\d+(ms|s)$/.test(String(value))) return 'duration';
  if (name === 'ease') return 'cubicBezier';
  if (name.startsWith('font') || name === 'display' || name === 'mono') return 'fontFamily';
  if (name.startsWith('shadow')) return 'shadow';
  if (/^#[0-9a-f]{3,8}$/i.test(String(value)) || /^rgba?\(/i.test(String(value))) return 'color';
  if (name.startsWith('fs-') || name.startsWith('r-') || name.startsWith('sp-') || ['max', 'wrap', 'gutter', 'section'].includes(name)) return 'dimension';
  return 'other';
}
function buildDtcg() {
  const groups = {};
  const meta = tokens.$tokenMeta || {};
  for (const [name, value] of Object.entries(tokens.light || {})) {
    let group = 'core';
    if (name.startsWith('ai-')) group = 'ai';
    else if (/^(term|net|stage|sign|swatch)-/.test(name)) group = 'stage';
    else if (/^(clay|olive|steel|plum|ochre|violet|green|tone)/.test(name)) group = 'tone';
    else if (/^(bg|surface|sunk|paper|panel|ink|muted|line|control|focus|accent|on-)/.test(name)) group = 'semantic';
    else if (/^(dur|ease)/.test(name)) group = 'motion';
    else if (/^(fs|font|display|mono)/.test(name)) group = 'typography';
    else if (/^(r|sp|shadow|max|wrap|gutter|section)/.test(name)) group = 'shape';
    if (!groups[group]) groups[group] = {};
    const ext = { 'ru.itsliventsev': { css: '--hn-' + name, tier: meta[name]?.group || null, status: meta[name]?.status || 'active' } };
    if (Object.prototype.hasOwnProperty.call(tokens.dark || {}, name)) ext['ru.itsliventsev'].dark = tokens.dark[name];
    groups[group][name] = { $type: tokenType(name, value), $value: value, $extensions: ext };
  }
  return {
    $description: 'W3C DTCG-экспорт токенов --hn-* из tokens.json. Тёмные значения в $extensions["ru.itsliventsev"].dark; CSS-имя в .css.',
    $version: tokens.$version,
    $tiers: tokens.$tiers,
    ...groups
  };
}
const dtcgNext = JSON.stringify(buildDtcg(), null, 2) + '\n';
const dtcgCurrent = fs.existsSync(dtcgPath) ? fs.readFileSync(dtcgPath, 'utf8') : '';
const changedDtcg = dtcgNext !== dtcgCurrent;

function renderBlock(selector, colorScheme, map, indent = '  ') {
  const entries = Object.entries(map).map(([name, value]) => `--hn-${name}: ${value};`);
  const lines = [];
  for (let i = 0; i < entries.length; i += 2) lines.push(indent + entries.slice(i, i + 2).join(' '));
  return `${selector} {\n${indent}color-scheme: ${colorScheme};\n${lines.join('\n')}\n}`;
}

const pickMap = (map, ai) => Object.fromEntries(Object.entries(map).filter(([name]) => isAi(name) === ai));
const lightBlock = renderBlock(':root', 'light', pickMap(tokens.light, false));
const darkBlock = renderBlock('html[data-theme="dark"]', 'dark', pickMap(tokens.dark, false));
const aiLight = pickMap(tokens.light, true);
const aiBlock = '/* AI TOKENS:START — generated from tokens.json */\n' + renderBlock(':root', 'light', aiLight) + '\n/* AI TOKENS:END */';
const source = fs.readFileSync(corePath, 'utf8');
const lightRe = /(^|\n):root \{\n[\s\S]*?\n\}/;
const darkRe = /(^|\n)html\[data-theme="dark"\] \{\n[\s\S]*?\n\}/;
const lightMatch = source.match(lightRe);
const darkMatch = source.match(darkRe);
if (!lightMatch || !darkMatch) throw new Error('home-v19.css: не найдены блоки :root и html[data-theme="dark"]');
let next = source.replace(lightRe, (m, lead) => lead + lightBlock);
next = next.replace(darkRe, (m, lead) => lead + darkBlock);
const aiSource = fs.readFileSync(aiPath, 'utf8');
const aiStart = aiSource.indexOf('/* AI TOKENS:START');
const aiEnd = aiSource.indexOf('/* AI TOKENS:END */');
let aiNext;
if (aiStart >= 0 && aiEnd > aiStart) {
  aiNext = aiSource.slice(0, aiStart) + aiBlock + aiSource.slice(aiEnd + '/* AI TOKENS:END */'.length);
} else {
  aiNext = aiBlock + '\n\n' + aiSource;
}
const changedCore = next !== source;
const changedAi = aiNext !== aiSource;
if (!changedCore && !changedAi && !changedDtcg) {
  console.log('Tokens OK: :root, html[data-theme="dark"], ai-токены и tokens.dtcg.json совпадают с tokens.json');
} else if (check) {
  console.error('Tokens mismatch: assets/home-v19.css, assets/ai.css или tokens.dtcg.json разошлись с tokens.json — запустите node scripts/build-tokens.js --write');
  process.exitCode = 1;
} else {
  if (changedCore) fs.writeFileSync(corePath, next);
  if (changedAi) fs.writeFileSync(aiPath, aiNext);
  if (changedDtcg) fs.writeFileSync(dtcgPath, dtcgNext);
  console.log('Tokens: блоки :root / dark, ai-токены и tokens.dtcg.json перезаписаны из tokens.json');
}
