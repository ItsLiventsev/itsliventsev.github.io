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
const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
const check = process.argv.includes('--check');
const isAi = (name) => name.startsWith('ai-');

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
if (!changedCore && !changedAi) {
  console.log('Tokens OK: :root и html[data-theme="dark"] совпадают с tokens.json, ai-токены на месте');
} else if (check) {
  console.error('Tokens mismatch: assets/home-v19.css или assets/ai.css разошлись с tokens.json — запустите node scripts/build-tokens.js --write');
  process.exitCode = 1;
} else {
  if (changedCore) fs.writeFileSync(corePath, next);
  if (changedAi) fs.writeFileSync(aiPath, aiNext);
  console.log('Tokens: блоки :root / dark в home-v19.css и ai-токены в ai.css перезаписаны из tokens.json');
}
