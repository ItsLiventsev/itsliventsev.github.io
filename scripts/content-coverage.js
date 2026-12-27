/* Дашборд покрытия контента: заметки ↔ работы ↔ материалы ↔ объяснения.
   Считает читаемым текстом (методика порогов — docs/editorial-standard.md публикует
   эти числа), а --check превращает дашборд в ворота: структурные связи,
   которые уже есть, не должны ломаться правками контента. */
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const check = process.argv.includes('--check');
const errors = [];

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

/* ——— Источники ——— */
const notes = readJson('assets/data/knowledge/notes.json').notes;
const sections = readJson('assets/data/knowledge/materials.json').sections;
const materials = sections.flatMap((section) =>
  section.groups.flatMap((group) => group.items.map((id) => ({ id, group: group.title }))));
const explainers = readJson('assets/data/explainers.json').explainers;
const topics = readJson('assets/data/topics.json');
const { stats } = require('./lib/site-stats.js');

const pairs = Array.isArray(topics.pairs) ? topics.pairs : [];
const notesInPairs = new Set(pairs.map((pair) => Array.isArray(pair) ? pair[0] : pair.note));
const practicesInPairs = new Set(pairs.map((pair) => Array.isArray(pair) ? pair[1] : pair.practice));

const notePages = walk(path.join(root, 'blog')).filter((p) => path.dirname(p) === path.join(root, 'blog'));
const standPages = walk(path.join(root, 'stands'));
const materialPages = walk(path.join(root, 'blog', 'materials'));
const worksFiles = stats().worksFiles; // 41 работа: маршруты минус служебные

const noteHtml = (id) => (fs.existsSync(path.join(root, 'blog', `${id}.html`)) ? read(`blog/${id}.html`) : '');
const materialHtml = (id) => (fs.existsSync(path.join(root, 'blog', 'materials', `${id}.html`)) ? read(`blog/materials/${id}.html`) : '');

/* ——— KPI ——— */
// 1. Мост «заметка ↔ работа»: конфиг и фактические блоки.
const notesWithPracticeBlock = notePages.filter((p) => read(path.relative(root, p)).includes('id="rel-practice"'));
const standsWithTheoryBlock = standPages.filter((p) => read(path.relative(root, p)).includes('id="rel-theory"'));
// 2. Материалы связаны с заметками (front-matter notes + [[...]] в тексте).
const materialsLinkedToNotes = materials.filter((m) => {
  const src = fs.existsSync(path.join(root, 'assets/data/knowledge/materials', `${m.id}.md`))
    ? read(`assets/data/knowledge/materials/${m.id}.md`) : '';
  return /notes:\s*\[/.test(src) || /\[\[kn-/.test(src);
});
// 3. Объяснения: у каждой модели пара «работа + материал», врезки в работах.
const exBroken = explainers.filter((e) => {
  const kinds = new Set((e.related || []).map((r) => r.kind));
  return !kinds.has('work') || !kinds.has('material');
});
const worksWithEx = standPages.filter((p) => /ex-embed|href="\/explainers\//.test(read(path.relative(root, p))));
// 4. Перелинковка пар «дублей»: заметка → материал и материал → заметка.
const dupePairs = [
  { note: 'kn-vlan', material: 'vlan-i-trunk' },
  { note: 'kn-docker', material: 'docker-osnovy' },
];
const dupeStatus = dupePairs.map((pair) => ({
  ...pair,
  noteToMaterial: noteHtml(pair.note).includes(`/blog/materials/${pair.material}.html`),
  materialToNote: materialHtml(pair.material).includes(`/blog/${pair.note}.html`),
}));
// 5. Заметки и материалы вообще без внутренних ссылок (мёртвые острова).
const isolatedNotes = notes.filter((n) => !/href="\/(blog|stands|projects|explainers)\//.test(noteHtml(n.id)));
const planned = sections.flatMap((section) => section.groups.flatMap((group) => (group.planned || []).map((id) => ({ section: section.title, id }))));

/* ——— Вывод ——— */
const rows = [
  ['работы', worksFiles.length],
  ['пар «заметка ↔ работа» в topics.json', `${pairs.length}, заметок накрыто ${notesInPairs.size} / ${notes.length}, работ ${practicesInPairs.size} / ${worksFiles.length}`],
  ['заметок с блоком «Практика по теме»', `${notesWithPracticeBlock.length} / ${notes.length}`],
  ['страниц работ с блоком «Теория по теме»', `${standsWithTheoryBlock.length} (включая офисные и операционные)`],
  ['материалы', `${materials.length} собрано, запланировано ещё ${planned.length}`],
  ['материалов со связью на заметки', `${materialsLinkedToNotes.length} / ${materials.length}`],
  ['объяснений', `${explainers.length}, без пары «работа + материал»: ${exBroken.length}`],
  ['страниц работ с врезкой или ссылкой на объяснение', worksWithEx.length],
  ['пар-дублей «заметка ↔ материал»', dupeStatus.length],
  ['из них перелинкованы в обе стороны', dupeStatus.filter((d) => d.noteToMaterial && d.materialToNote).length],
  ['заметок без единой внутренней ссылки', isolatedNotes.length],
];
for (const [label, value] of rows) process.stdout.write(`${label}: ${value}\n`);

if (dupeStatus.some((d) => !d.noteToMaterial || !d.materialToNote)) {
  process.stdout.write('\nнеперелинкованные пары:\n');
  for (const d of dupeStatus.filter((x) => !x.noteToMaterial || !x.materialToNote)) {
    process.stdout.write(`  - ${d.note} ↔ ${d.material}: заметка→материал ${d.noteToMaterial}, материал→заметка ${d.materialToNote}\n`);
  }
}
if (isolatedNotes.length) {
  process.stdout.write('\nзаметки без внутренних ссылок: ' + isolatedNotes.map((n) => n.id).join(', ') + '\n');
}

/* ——— Ворота: связи, которые уже есть, не должны ломаться ——— */
if (pairs.length < 40) errors.push(`в topics.json осталось ${pairs.length} пар, ожидалось не меньше 40`);
if (exBroken.length) errors.push('объяснения без пары «работа + материал»: ' + exBroken.map((e) => e.id).join(', '));
if (materialsLinkedToNotes.length < materials.length) {
  const missing = materials.filter((m) => !materialsLinkedToNotes.includes(m)).map((m) => m.id);
  errors.push('материалы без связи с заметками: ' + missing.join(', '));
}
for (const d of dupeStatus) {
  if (!d.noteToMaterial) errors.push(`заметка ${d.note} не ссылается на материал ${d.material}`);
  if (!d.materialToNote) errors.push(`материал ${d.material} не ссылается на заметку ${d.note}`);
}
if (check && errors.length) {
  process.stderr.write(`content-coverage: ${errors.join('; ')}\n`);
  process.exit(1);
}
if (check) process.stdout.write('\ncontent-coverage: ворота пройдены\n');
