'use strict';
/* Данные «Ленты»: ручные записи из assets/data/feed.json + отфильтрованные
   значимые обновления сайта из снимка assets/data/activity.json.
   Используется генератором страниц (scripts/build-feed.js) и RSS (build-seo.js).

   Модель записи (feed.json):
     id, type, rubric (updates|notes|reviews|projects), date (YYYY или YYYY-MM-DD),
     title, excerpt, body (абзацы или блоки {type,text}), url (внешний или внутренний),
     tags, readtime, origin, author, cover (steel|clay|plum|olive|ochre),
     status (published|draft), publishAt (YYYY-MM-DD), long (true — отдельная страница),
     related ([{href, title}])
   Порядок выдачи: по дате, затем по id. Видимы только published-записи, у которых
   нет publishAt в будущем. Черновики и отложенные записи в HTML/RSS не попадают. */

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const PAGE_SIZE = 12;
const DEFAULT_AUTHOR = 'itsliventsev · мастер производственного обучения';
const MONTHS_NOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const RUBRIC_LABELS = {
  updates: 'Обновления курсов',
  notes: 'Заметки о практике',
  reviews: 'Разборы',
  projects: 'Проекты'
};
const RUBRIC_MARKS = { updates: 'ОК', notes: 'ЗП', reviews: 'РЗ', projects: 'ПР' };
const RUBRIC_TONES = { updates: 'steel', notes: 'olive', reviews: 'clay', projects: 'plum' };
const RUBRIC_FALLBACK = { note: 'notes', article: 'reviews', update: 'updates', project: 'projects' };
const COVERS = new Set(['steel', 'clay', 'plum', 'olive', 'ochre']);
const TYPE_LABELS = { note: 'Заметка', article: 'Статья', update: 'Обновление сайта', project: 'Проект' };

const FEED_FILTERS = [
  ['all', 'Все'],
  ['updates', 'Обновления курсов'],
  ['notes', 'Заметки о практике'],
  ['reviews', 'Разборы'],
  ['projects', 'Проекты']
];

/* Значимые обновления сайта: только содержательные изменения для читателя. */
const TECHNICAL = /[A-ZА-Я]-\d{3}|авто-обновление|BOM|sitemap|SEO|workflow|actions|dependabot|package-lock|npm ci|линт|lint|версии ассетов|тест|test|CI\b|аудит|починить|исправить|удалить|убрать|снять|вернуть|стабилиз|скрипт|генератор|чекер|проверк|фикс|медиараздел|media|\(its\)|\bOK\b/i;
const NOTABLE = /^(?:Переработать|Оптимизировать|Улучшить|Пересобрать|Добавить|Опубликовать|Запустить|Создать|Открыть|Новый|Новая|Новое|Новые|Заметка|Статья|Лента|Материалы|Проект|Курс|ИИ-|Темы|Главная|Фон|Фоны)/i;

function isNotableCommit(title) {
  const raw = String(title || '').trim();
  if (!raw) return false;
  const m = raw.match(/^(feat|fix|chore|docs|test|refactor|style|build|ci)(\([^)]*\))?:\s*(.*)$/i);
  const kind = m ? m[1].toLowerCase() : '';
  const t = m ? m[3].trim() : raw;
  if (!t) return false;
  if (['fix', 'chore', 'docs', 'test', 'refactor', 'style', 'build', 'ci'].includes(kind)) return false;
  if (TECHNICAL.test(t)) return false;
  if (kind === 'feat') return true;
  return NOTABLE.test(t);
}

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function normDate(raw) {
  const d = String(raw || '').trim();
  if (/^\d{4}$/.test(d)) return { raw: d, sort: d + '-01-01', groupKey: d, groupLabel: d, display: d, iso: d, yearOnly: true, year: d };
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return {
    raw: m[0],
    sort: `${m[1]}-${m[2]}-${m[3]}`,
    groupKey: `${m[1]}-${m[2]}`,
    groupLabel: `${MONTHS_NOM[month]} ${year}`,
    display: `${day} ${MONTHS_GEN[month]} ${year}`,
    iso: `${m[1]}-${m[2]}-${m[3]}`,
    yearOnly: false,
    year: m[1]
  };
}

function normalizeBody(rawBody) {
  if (!Array.isArray(rawBody)) return [];
  return rawBody.map((block) => {
    if (typeof block === 'string') return { kind: 'p', text: block.trim() };
    if (block && typeof block === 'object') return { kind: String(block.type || 'p'), text: String(block.text || '').trim() };
    return null;
  }).filter((block) => block && block.text);
}

const TRANSLIT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
function slugify(value) {
  const base = String(value || '').toLowerCase().split('').map((ch) => (Object.prototype.hasOwnProperty.call(TRANSLIT, ch) ? TRANSLIT[ch] : ch)).join('');
  const slug = base.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || 'tag';
}

function normalizeEntry(raw, source) {
  const date = normDate(raw.date);
  if (!date) return null;
  const status = raw.status === 'draft' ? 'draft' : 'published';
  const type = TYPE_LABELS[raw.type] ? raw.type : 'update';
  const rubric = RUBRIC_LABELS[raw.rubric] ? raw.rubric : (RUBRIC_FALLBACK[type] || 'updates');
  const tags = Array.isArray(raw.tags) ? raw.tags.map((t) => String(t).trim()).filter(Boolean) : [];
  const body = normalizeBody(raw.body);
  const url = typeof raw.url === 'string' ? raw.url.trim() : '';
  const external = raw.external === true || /^https?:\/\//i.test(url);
  const cover = COVERS.has(raw.cover) ? raw.cover : RUBRIC_TONES[rubric];
  const id = String(raw.id || `${rubric}-${date.iso}-${raw.title || ''}`).trim().replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  const long = raw.long === true || (body.length > 2 && !url);
  return {
    id,
    type,
    rubric,
    label: RUBRIC_LABELS[rubric],
    coverMark: RUBRIC_MARKS[rubric],
    cover,
    source: source || (raw.source === 'auto' ? 'auto' : 'manual'),
    status,
    publishAt: typeof raw.publishAt === 'string' ? raw.publishAt.trim().slice(0, 10) : '',
    title: String(raw.title || '').trim(),
    excerpt: String(raw.excerpt || '').trim(),
    body,
    long,
    pageUrl: url ? '' : (long ? `/feed/${id}.html` : ''),
    url,
    external,
    tags,
    readtime: String(raw.readtime || '').trim(),
    origin: String(raw.origin || '').trim(),
    author: String(raw.author || DEFAULT_AUTHOR).trim(),
    authorShort: 'itsliventsev',
    cta: String(raw.cta || '').trim(),
    related: Array.isArray(raw.related) ? raw.related.filter((r) => r && r.href).map((r) => ({ href: String(r.href), title: String(r.title || r.href) })) : [],
    date
  };
}

function autoEntries(activity) {
  const commits = Array.isArray(activity && activity.commits) ? activity.commits : [];
  const releases = Array.isArray(activity && activity.releases) ? activity.releases : [];
  const tags = Array.isArray(activity && activity.tags) ? activity.tags : [];
  const out = [];
  const releaseTags = new Set();
  for (const release of releases) {
    if (!release || !release.tag) continue;
    const title = String(release.name || release.tag).trim();
    const entry = normalizeEntry({
      id: 'release-' + slugify(release.tag),
      type: 'update',
      rubric: 'updates',
      date: String(release.date || '').slice(0, 10),
      title,
      excerpt: String(release.body || ('Релиз ' + release.tag + ' на GitHub.')).trim(),
      url: release.url || '',
      external: true,
      tags: ['релиз', 'обновления'],
      cta: 'Открыть релиз',
      cover: 'steel'
    }, 'auto');
    if (entry) { out.push(entry); releaseTags.add(release.tag); }
  }
  for (const tag of tags) {
    if (!tag || !tag.tag || releaseTags.has(tag.tag)) continue;
    const entry = normalizeEntry({
      id: 'tag-' + slugify(tag.tag),
      type: 'update',
      rubric: 'updates',
      date: String(tag.date || '').slice(0, 10),
      title: 'Тег ' + tag.tag,
      excerpt: 'Метка репозитория ' + tag.tag + ' на GitHub.',
      url: tag.url || '',
      external: true,
      tags: ['тег', 'обновления'],
      cta: 'Открыть тег',
      cover: 'steel'
    }, 'auto');
    if (entry) out.push(entry);
  }
  for (const commit of commits) {
    if (!isNotableCommit(commit.title)) continue;
    const rawTitle = String(commit.title || '').trim().replace(/^(?:feat|fix|chore|docs|test|refactor|style|build|ci)(?:\([^)]*\))?:\s*/i, '');
    const title = rawTitle ? rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1) : rawTitle;
    const entry = normalizeEntry({
      id: 'site-' + String(commit.sha || '').slice(0, 7),
      type: 'update',
      rubric: 'updates',
      date: String(commit.date || '').slice(0, 10),
      title,
      excerpt: 'Обновление сайта: ' + title + '.',
      url: commit.url || '',
      external: true,
      tags: ['сайт', 'обновления'],
      cta: 'Коммит на GitHub',
      cover: 'steel'
    }, 'auto');
    if (entry) out.push(entry);
    if (out.length >= 10) break;
  }
  return out;
}

function loadFeed(options = {}) {
  const today = String(options.now || new Date().toISOString().slice(0, 10));
  const manualFile = path.join(ROOT, 'assets/data/feed.json');
  const manual = fs.existsSync(manualFile) ? (readJson('assets/data/feed.json').entries || []) : [];
  const all = [];
  const seen = new Set();
  for (const raw of manual) {
    const entry = normalizeEntry(raw, 'manual');
    if (!entry) continue;
    const key = entry.url || entry.id;
    if (seen.has(key)) continue;
    seen.add(key);
    all.push(entry);
  }
  if (!options.manualOnly) {
    const activityFile = path.join(ROOT, 'assets/data/activity.json');
    const activity = fs.existsSync(activityFile) ? readJson('assets/data/activity.json') : { commits: [] };
    for (const entry of autoEntries(activity)) {
      const key = entry.url || entry.id;
      if (seen.has(key)) continue;
      seen.add(key);
      all.push(entry);
    }
  }
  const visible = all
    .filter((entry) => entry.status === 'published')
    .filter((entry) => !entry.publishAt || entry.publishAt <= today)
    .sort((a, b) => {
      const byDate = b.date.sort.localeCompare(a.date.sort);
      if (byDate) return byDate;
      return a.id.localeCompare(b.id);
    });
  visible.forEach((entry, index) => {
    entry.page = Math.floor(index / PAGE_SIZE) + 1;
    entry.anchor = entry.id;
    entry.href = entry.url || entry.pageUrl || (entry.page === 1 ? `/feed.html#${entry.id}` : `/feed/page/${entry.page}.html#${entry.id}`);
  });

  const tagMap = new Map();
  for (const entry of visible) {
    for (const tag of entry.tags) {
      if (!tagMap.has(tag)) tagMap.set(tag, { tag, slug: slugify(tag), count: 0 });
      tagMap.get(tag).count += 1;
    }
  }
  const usedSlugs = new Set();
  for (const item of tagMap.values()) {
    let slug = item.slug;
    let n = 2;
    while (usedSlugs.has(slug)) { slug = item.slug + '-' + n; n += 1; }
    item.slug = slug;
    usedSlugs.add(slug);
    item.href = `/feed/tag/${slug}.html`;
  }
  const tags = Array.from(tagMap.values()).sort((a, b) => (b.count - a.count) || a.tag.localeCompare(b.tag, 'ru'));
  const years = Array.from(new Set(visible.map((entry) => entry.date.year))).sort((a, b) => b.localeCompare(a));
  return { entries: visible, tags, years, totalPages: Math.max(1, Math.ceil(visible.length / PAGE_SIZE)), pageSize: PAGE_SIZE };
}

function rfc822(d) {
  const raw = String(d || '');
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(raw)) return '';
  const dt = new Date(raw.length === 4 ? raw + '-01-01T00:00:00Z' : raw + 'T12:00:00Z');
  if (Number.isNaN(dt.getTime())) return '';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[dt.getUTCDay()]}, ${String(dt.getUTCDate()).padStart(2, '0')} ${months[dt.getUTCMonth()]} ${dt.getUTCFullYear()} 12:00:00 GMT`;
}

module.exports = { PAGE_SIZE, DEFAULT_AUTHOR, RUBRIC_LABELS, RUBRIC_MARKS, TYPE_LABELS, FEED_FILTERS, isNotableCommit, normalizeBody, autoEntries, loadFeed, rfc822, normDate, slugify };
