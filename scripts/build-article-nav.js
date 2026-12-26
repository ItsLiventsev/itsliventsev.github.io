/* Навигация «предыдущая/следующая» между статьями из articles/posts.json.
   Вставляет блок в маркеры <!-- ARTICLE-NAV:START --><!-- ARTICLE-NAV:END -->.
   Запуск: node scripts/build-article-nav.js [--check] */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.cwd();
const CHECK = process.argv.includes('--check');
const START = '<!-- ARTICLE-NAV:START -->';
const END = '<!-- ARTICLE-NAV:END -->';

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
const posts = JSON.parse(fs.readFileSync(path.join(ROOT, 'articles', 'posts.json'), 'utf8'))
  .filter((post) => post && post.status !== 'draft')
  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(a.file).localeCompare(String(b.file), 'ru'));

function href(post) { return '/articles/' + post.file; }
function link(post, dir, rel, label) {
  return `<a class="art-prevnext-link art-prevnext-link--${dir}" href="${href(post)}" rel="${rel}"><span class="art-prevnext-label">${label}</span><span class="art-prevnext-title">${esc(post.title)}</span></a>`;
}
let changed = 0, missing = 0;
for (let i = 0; i < posts.length; i += 1) {
  const post = posts[i];
  const file = path.join(ROOT, 'articles', post.file);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const from = html.indexOf(START), to = html.indexOf(END);
  if (from < 0 || to < 0 || to < from) { missing += 1; console.error('нет маркеров ARTICLE-NAV: ' + post.file); continue; }
  const older = posts[i + 1] || null;
  const newer = posts[i - 1] || null;
  const inner = older || newer
    ? `\n        <nav class="art-prevnext" aria-label="Соседние статьи">${older ? link(older, 'prev', 'prev', '← Предыдущая статья') : '<span></span>'}${newer ? link(newer, 'next', 'next', 'Следующая статья →') : ''}</nav>\n        `
    : '';
  const next = html.slice(0, from + START.length) + inner + html.slice(to);
  if (next !== html) {
    if (CHECK) { console.error('article nav устарел: ' + post.file); changed += 1; }
    else { fs.writeFileSync(file, next, 'utf8'); changed += 1; }
  }
}
if (missing) process.exit(1);
if (CHECK && changed) { console.error('build-article-nav --check: расхождений ' + changed); process.exit(1); }
console.log(`Article nav: ${CHECK ? 'OK' : 'обновлено ' + changed + ' из ' + posts.length} · статей ${posts.length}`);
