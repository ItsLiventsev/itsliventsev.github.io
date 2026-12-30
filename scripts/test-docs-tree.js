/* Ревизия документации §8: числа и ссылки в docs/AGENTS/DESIGN_SYSTEM соответствуют дереву. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const htmlFiles = [];
(function walk(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', '_site', '.gigatool', '.multitool', 'visual-report', 'repo-site', 'site-audit'].includes(item.name)) continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) walk(full);
    else if (item.name.endsWith('.html')) htmlFiles.push(path.relative(ROOT, full).replace(/\\/g, '/'));
  }
})(ROOT);
const special = htmlFiles.filter((file) => /(^|\/)(offline|yandex_[^/]+)\.html$/.test(file) || file === 'components.html' || file === 'styleguide.html');
const redirects = htmlFiles.filter((file) => !special.includes(file) && /http-equiv="refresh"/i.test(fs.readFileSync(path.join(ROOT, file), 'utf8')));
const content = htmlFiles.length - special.length - redirects.length;
const sitemap = (read('sitemap.xml').match(/<loc>/g) || []).length;
const search = JSON.parse(read('assets/search-index.json')).length;

const agents = read('AGENTS.md');
assert(agents.includes(`**${htmlFiles.length} HTML-файл`), `AGENTS.md: укажите актуальное число HTML-файлов (${htmlFiles.length})`);
assert(agents.includes(`${content} контентн`) && agents.includes(`${redirects.length} редирект`), `AGENTS.md: разбейте ${htmlFiles.length} HTML на контент/редиректы (${content}/${redirects.length})`);
assert(agents.includes(`sitemap.xml\` — ${sitemap} URL`), `AGENTS.md: sitemap должен быть ${sitemap} URL`);
assert(agents.includes(`поисковый индекс — ${search} запис`), `AGENTS.md: поисковый индекс должен быть ${search} записей`);
assert(!/173 HTML|151 URL|151 запись/.test(agents), 'AGENTS.md: остались устаревшие числа');

const design = read('DESIGN_SYSTEM.md');
assert(design.includes('outline-offset: 2px') && design.includes('44 px'), 'DESIGN_SYSTEM.md: нет обновлённого фокус-ринга/порога 44 px');
assert(design.includes('global-search.js'), 'DESIGN_SYSTEM.md: опишите глобальную палитру');
const pkg = JSON.parse(read('package.json'));
assert(design.includes(pkg.version), 'DESIGN_SYSTEM.md: версия пакета должна быть ' + pkg.version);
assert(design.includes('design-code.json') && design.includes('docs/design-code.md'), 'DESIGN_SYSTEM.md: нет ссылки на дизайн-код');
assert(!design.includes('/blog/materials/'), 'DESIGN_SYSTEM.md: устаревший путь /blog/materials/');

for (const doc of ['docs/design-audit.md', 'docs/performance-audit.md', 'docs/design-code.md', 'docs/roadmap.md', 'docs/admin.md', 'docs/seo.md', 'docs/motion.md', 'docs/design-system.md']) {
  assert(fs.existsSync(path.join(ROOT, doc)), 'нет документа ' + doc);
  assert(read(doc).trim().length > 80, 'пустой документ ' + doc);
}
const readme = read('README.md');
for (const doc of ['docs/design-audit.md', 'docs/performance-audit.md', 'docs/design-code.md', 'design-code.json']) assert(readme.includes(doc), 'README.md: нет ссылки на ' + doc);
assert.equal(pkg.version, '19.4.0', 'package.json: версия 19.4.0');
console.log(`Docs tree OK: ${htmlFiles.length} HTML (${content} контент, ${redirects.length} редиректа), sitemap ${sitemap}, поиск ${search}`);
