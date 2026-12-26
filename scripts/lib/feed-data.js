'use strict';
/* Данные «Ленты»: ручные записи из assets/data/feed.json + отфильтрованные
   значимые обновления сайта из снимка assets/data/activity.json.
   Используется генератором страницы (scripts/build-feed.js) и RSS (build-seo.js). */

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const MONTHS_NOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const TYPE_LABELS = {
  note: 'Заметка',
  article: 'Статья',
  update: 'Обновление сайта',
  project: 'Проект'
};

const FEED_FILTERS = [
  ['all', 'Все'],
  ['note', 'Заметки'],
  ['article', 'Статьи'],
  ['update', 'Обновления сайта'],
  ['project', 'Проекты']
];

/* Значимые обновления сайта: только содержательные изменения для читателя.
   Технические коммиты (сборка, тесты, SEO, аудит-правки, служебные chore)
   в публичную ленту не попадают. */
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
  if (/^\d{4}$/.test(d)) return { raw: d, sort: d + '-01-01', groupKey: d, groupLabel: d, display: d, iso: d, yearOnly: true };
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
    yearOnly: false
  };
}

function normalizeEntry(raw, source) {
  const date = normDate(raw.date);
  if (!date) return null;
  const tags = Array.isArray(raw.tags) ? raw.tags.map((t) => String(t).trim()).filter(Boolean) : [];
  const type = TYPE_LABELS[raw.type] ? raw.type : 'note';
  return {
    id: String(raw.id || `${type}-${date.iso}-${raw.title || ''}`).trim(),
    type,
    source: source || (raw.source === 'auto' ? 'auto' : 'manual'),
    title: String(raw.title || '').trim(),
    excerpt: String(raw.excerpt || '').trim(),
    url: typeof raw.url === 'string' ? raw.url.trim() : '',
    external: raw.external === true || /^https?:\/\//i.test(raw.url || ''),
    tags,
    readtime: String(raw.readtime || '').trim(),
    origin: String(raw.origin || '').trim(),
    cta: String(raw.cta || '').trim(),
    date,
    label: TYPE_LABELS[type]
  };
}

function autoEntries(activity) {
  const commits = Array.isArray(activity && activity.commits) ? activity.commits : [];
  const out = [];
  for (const commit of commits) {
    if (!isNotableCommit(commit.title)) continue;
    const title = String(commit.title || '').trim().replace(/^(?:feat|fix|chore|docs|test|refactor|style|build|ci)(?:\([^)]*\))?:\s*/i, '');
    const pretty = title ? title.charAt(0).toUpperCase() + title.slice(1) : title;
    const entry = normalizeEntry({
      id: 'site-' + String(commit.sha || '').slice(0, 7),
      type: 'update',
      date: String(commit.date || '').slice(0, 10),
      title: pretty,
      excerpt: 'Обновление сайта: ' + pretty + '.',
      url: commit.url || '',
      external: true,
      tags: ['сайт', 'обновления'],
      cta: 'Коммит на GitHub'
    }, 'auto');
    if (entry) out.push(entry);
    if (out.length >= 10) break;
  }
  return out;
}

function loadFeed(options = {}) {
  const manualFile = path.join(ROOT, 'assets/data/feed.json');
  const manual = fs.existsSync(manualFile) ? (readJson('assets/data/feed.json').entries || []) : [];
  const entries = [];
  const seen = new Set();
  for (const raw of manual) {
    const entry = normalizeEntry(raw, 'manual');
    if (!entry) continue;
    const key = entry.url || entry.id;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push(entry);
  }
  if (!options.manualOnly) {
    const activityFile = path.join(ROOT, 'assets/data/activity.json');
    const activity = fs.existsSync(activityFile) ? readJson('assets/data/activity.json') : { commits: [] };
    for (const entry of autoEntries(activity)) {
      const key = entry.url || entry.id;
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push(entry);
    }
  }
  entries.sort((a, b) => {
    const byDate = b.date.sort.localeCompare(a.date.sort);
    if (byDate) return byDate;
    return a.id.localeCompare(b.id);
  });
  const tagCounts = new Map();
  for (const entry of entries) {
    for (const tag of entry.tags) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
  }
  const tags = Array.from(tagCounts.keys()).sort((a, b) => (tagCounts.get(b) - tagCounts.get(a)) || a.localeCompare(b, 'ru'));
  return { entries, tags };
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

module.exports = { TYPE_LABELS, FEED_FILTERS, isNotableCommit, loadFeed, rfc822, normDate };
