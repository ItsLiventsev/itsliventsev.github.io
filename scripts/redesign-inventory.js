'use strict';
/* Инвентарь страниц для редизайна: node scripts/redesign-inventory.js
   Пишет docs/redesign-2027/inventory.csv — один ряд на HTML-файл:
   шаблон, раздел, генератор и признаки, по которым потом считается
   миграция (этап 4 «Оболочка и шаблоны»). Честно фиксирует и сирот,
   и страницы, которые трогать нельзя (редиректы, подтверждения Яндекса). */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', 'node_modules', '__pycache__', '.arena', '_site']);

function walk(dir, acc = []) {
  for (const item of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (dir === '.' && SKIP.has(item.name)) continue;
    const relative = dir === '.' ? item.name : dir + '/' + item.name;
    if (item.isDirectory()) walk(relative, acc);
    else if (item.name.endsWith('.html')) acc.push(relative);
  }
  return acc;
}

function template(file, source) {
  if (/^yandex_[a-f0-9]+\.html$/.test(file)) return 'verification';
  if (/http-equiv="refresh"/i.test(source)) return 'redirect';
  if (file === 'index.html') return 'home';
  if (file === '404.html') return 'not-found';
  if (file === 'admin.html') return 'teacher-panel';
  if (file === 'assets/offline.html') return 'offline';
  if (file === 'faq.html') return 'faq';
  if (file === 'sitemap.html') return 'sitemap';
  if (file === 'archive.html' || file.startsWith('archive/')) return 'archive';
  if (file === 'projects.html') return 'project-catalog';
  if (file.startsWith('projects/')) return 'case-study';
  if (file === 'articles.html') return 'article-catalog';
  if (file.startsWith('articles/')) return 'article';
  if (file === 'blog.html') return 'knowledge-feed';
  if (file === 'blog/topics.html' || file.startsWith('blog/topics/')) return 'knowledge-topic';
  if (file === 'blog/materials.html') return 'material-index';
  if (file.startsWith('blog/materials/')) return 'material';
  if (/^blog\/kn-[a-z0-9-]+\.html$/.test(file)) return 'note';
  if (file.startsWith('blog/')) return 'knowledge-page';
  if (file === 'stands/index.html') return 'space-hub';
  if (file === 'stands/glossary.html') return 'glossary';
  if (file === 'stands/league.html' || file === 'stands/teams.html' || file === 'stands/rewards.html') return 'game-screen';
  if (file === 'stands/setpolis.html') return 'space-landing';
  if (file === 'stands/office/index.html' || file === 'stands/ops/index.html') return 'space-landing';
  if (file.endsWith('rewards.html') || file === 'stands/ops/crew-ops.html') return 'game-screen';
  if (file.startsWith('stands/')) return 'work';
  return 'other';
}

function generator(file, templateName) {
  if (templateName === 'material' || templateName === 'material-index') return 'build-materials';
  if (templateName === 'note' || templateName === 'knowledge-feed'
    || templateName === 'knowledge-topic' || templateName === 'knowledge-page') return 'build-knowledge';
  if (templateName === 'work') return 'build-lab-static + build-related + build-stand-catalog';
  if (templateName === 'redirect') return 'hand (stub)';
  if (templateName === 'home') return 'hand + build-critical-css';
  return 'hand';
}

function section(file) {
  if (file.startsWith('stands/ops')) return 'Серверная лаборатория';
  if (file.startsWith('stands/office')) return 'Офисная лаборатория';
  if (file.startsWith('stands/')) return 'Сетевая лаборатория';
  if (file.startsWith('blog/')) return 'База знаний';
  if (file.startsWith('projects/')) return 'Проекты';
  if (file.startsWith('articles/')) return 'Статьи';
  if (file.startsWith('archive')) return 'Архив';
  return 'Общее';
}

const rows = [['file', 'bytes', 'template', 'section', 'generator', 'in_sitemap', 'has_footer_date']];
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
for (const file of walk('.').sort()) {
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const t = template(file, source);
  const url = 'https://itsliventsev.github.io/' + file.replace(/^index\.html$/, '');
  rows.push([
    file,
    Buffer.byteLength(source),
    t,
    section(file),
    generator(file, t),
    sitemap.includes('<loc>' + url + '</loc>') ? 'yes' : 'no',
    /<time\b[^>]*data-footer-updated/.test(source) ? 'yes' : 'no'
  ]);
}
const csv = rows.map(row => row.map(value => /[",\n]/.test(String(value)) ? '"' + String(value).replace(/"/g, '""') + '"' : value).join(',')).join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'docs/redesign-2027/inventory.csv'), csv);
const counts = {};
for (const row of rows.slice(1)) counts[row[2]] = (counts[row[2]] || 0) + 1;
console.log('inventory.csv: ' + (rows.length - 1) + ' файлов');
console.log(Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => '  ' + k + ': ' + v).join('\n'));
