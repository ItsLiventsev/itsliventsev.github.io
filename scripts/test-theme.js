/* Theme default regression test (jsdom required):
   NODE_PATH=/path/to/node_modules node scripts/test-theme.js

   Правило: пока пользователь не выбрал тему сам, сайт следует системной
   настройке (prefers-color-scheme). Как только в localStorage лежит выбор,
   он главнее системы — и при загрузке, и при живом переключении ОС.
   Тестируется активный home-v19.js и инлайн-скрипт темы в <head>. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const KEY = 'itsliventsev-theme';
const page = fs.readFileSync('index.html', 'utf8');
const homeCss = fs.readFileSync('assets/home-v19.css', 'utf8');
const homeJs = fs.readFileSync('assets/home-v19.js', 'utf8');
/* Тема применяется до стилей внешним файлом theme-init.js: CSP остаётся
   строгим (script-src 'self') без ручных sha256-хэшей инлайна. */
const headScript = page.match(/<script src="\/assets\/theme-init\.js(?:\?v=[^"]*)?"><\/script>/);
assert(headScript, 'в <head> главной нет внешнего скрипта темы /assets/theme-init.js');
const themeJs = fs.readFileSync('assets/theme-init.js', 'utf8');
const inlineTheme = '<script>' + themeJs.replace(/<\/script>/gi, '<\\/script>') + '</script>';

const pickBg = (block) => { const m = block.match(/--hn-bg:\s*(#[0-9a-fA-F]{6})/); return m ? m[1].toLowerCase() : null; };
const lightBlock = homeCss.match(/\n:root \{\n([\s\S]*?)\n\}/);
const darkBlock = homeCss.match(/\nhtml\[data-theme="dark"\] \{\n([\s\S]*?)\n\}/);
const LIGHT_PAPER = pickBg(lightBlock && lightBlock[1]) || '#ffffff';
const DARK_PAPER = pickBg(darkBlock && darkBlock[1]) || '#000000';

function media({ dark, onChange }) {
  return query => ({
    matches: /prefers-color-scheme: dark/.test(query) ? dark : /reduce/.test(query),
    addEventListener: (type, handler) => { if (type === 'change') onChange.push(handler); },
    removeEventListener() {}
  });
}

/* ——— 1. первый заход: системная тема становится темой сайта ——— */
for (const [dark, expected] of [[true, 'dark'], [false, undefined]]) {
  const dom = new JSDOM(
    `<!doctype html><html lang="ru"><head><meta name="theme-color" content="${LIGHT_PAPER}">${inlineTheme}</head><body></body></html>`,
    { url: 'https://site.test/', runScripts: 'dangerously', beforeParse(window) { window.matchMedia = media({ dark, onChange: [] }); } }
  );
  const theme = dom.window.document.documentElement.dataset.theme;
  assert.equal(theme, expected, `системная тема ${dark ? 'dark' : 'light'} не применилась: получено ${theme}`);
  assert.equal(dom.window.document.querySelector('meta[name="theme-color"]').getAttribute('content'), dark ? DARK_PAPER : LIGHT_PAPER, 'theme-color не совпадает с темой');
  dom.window.close();
}

/* ——— 2. выбор пользователя главнее системы ——— */
for (const [stored, systemDark, expected] of [['light', true, undefined], ['dark', false, 'dark']]) {
  const dom = new JSDOM(
    `<!doctype html><html lang="ru"><head>${inlineTheme}</head><body></body></html>`,
    {
      url: 'https://site.test/', runScripts: 'dangerously',
      beforeParse(window) {
        window.localStorage.setItem(KEY, stored);
        window.matchMedia = media({ dark: systemDark, onChange: [] });
      }
    }
  );
  assert.equal(dom.window.document.documentElement.dataset.theme, expected, `сохранённая тема ${stored} перебита системной`);
  dom.window.close();
}

/* ——— 3. живое переключение ОС в home-v19.js: следуем, пока выбора нет ——— */
function homeDom(stored) {
  const handlers = [];
  const dom = new JSDOM(
    '<!doctype html><html lang="ru"><head><meta name="theme-color" content="#ffffff"></head>' +
    '<body class="hn"><header data-hn-header></header>' +
    '<button data-hn-theme type="button"></button>' +
    '<div data-hn-mobile hidden></div><main><h1>Тест</h1></main></body></html>',
    { url: 'https://site.test/', runScripts: 'outside-only', pretendToBeVisual: true }
  );
  const w = dom.window;
  w.matchMedia = media({ dark: false, onChange: handlers });
  w.scrollY = 0;
  w.innerWidth = 1440;
  if (stored) w.localStorage.setItem(KEY, stored);
  w.eval(homeJs);
  return { dom, w, handlers };
}

{
  const { dom, w, handlers } = homeDom(null);
  assert(handlers.length, 'home-v19.js не слушает prefers-color-scheme');
  assert.notEqual(w.document.documentElement.getAttribute('data-theme'), 'dark', 'без выбора и без системы тема должна быть светлой');
  handlers.forEach(handler => handler({ matches: true }));
  assert.equal(w.document.documentElement.getAttribute('data-theme'), 'dark', 'система переключилась в тёмную — сайт не последовал');
  handlers.forEach(handler => handler({ matches: false }));
  assert.notEqual(w.document.documentElement.getAttribute('data-theme'), 'dark', 'система вернулась в светлую — сайт остался тёмным');
  dom.window.close();
}
{
  const { dom, w, handlers } = homeDom('light');
  handlers.forEach(handler => handler({ matches: true }));
  assert.notEqual(w.document.documentElement.getAttribute('data-theme'), 'dark', 'сохранённый светлый выбор перебит системной темой');
  dom.window.close();
}

console.log('Theme: system preference is the default, explicit choice wins, live OS switch is followed by home-v19.js');
