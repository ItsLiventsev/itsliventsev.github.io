#!/usr/bin/env node
/* Дайджест изменений для еженедельного workflow или локального запуска.
   Запуск: node scripts/build-digest.js [--days 7] [--out file.md] */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.cwd();
const { loadFeed, isNotableCommit } = require('./lib/feed-data');

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}
const days = Math.max(1, Number(arg('--days', '7')) || 7);
const out = arg('--out', '');
const now = new Date();
const since = new Date(now.getTime() - days * 86400000);
const sinceIso = since.toISOString().slice(0, 10);

function readJson(rel, fallback) {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')); } catch (error) { return fallback; }
}
function esc(value) { return String(value || '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim(); }

const feed = loadFeed({ now: now.toISOString().slice(0, 10) });
const fresh = feed.entries.filter((entry) => entry.date.sort >= sinceIso).slice(0, 15);
const activity = readJson('assets/data/activity.json', { releases: [], tags: [], commits: [] });
const releases = (activity.releases || []).filter((item) => String(item.date || '') >= sinceIso);
const notable = (activity.commits || []).filter((item) => String(item.date || '').slice(0, 10) >= sinceIso && isNotableCommit(item.title));
const posts = readJson('articles/posts.json', []).filter((post) => post && post.status !== 'draft');

const lines = [];
lines.push('# Дайджест изменений · ' + now.toISOString().slice(0, 10));
lines.push('');
lines.push('Период: ' + sinceIso + ' — ' + now.toISOString().slice(0, 10) + ' · ' + days + ' дн.');
lines.push('');
lines.push('## Новое в Ленте (' + fresh.length + ')');
if (fresh.length) {
  fresh.forEach((entry) => {
    const href = entry.url || (entry.pageUrl ? 'https://itsliventsev.github.io' + entry.pageUrl : 'https://itsliventsev.github.io' + entry.href);
    lines.push('- **' + esc(entry.title) + '** · ' + entry.date.display + ' · ' + href);
  });
} else {
  lines.push('- За период новых записей нет.');
}
lines.push('');
lines.push('## Релизы и теги GitHub (' + releases.length + ')');
if (releases.length) releases.forEach((release) => lines.push('- **' + esc(release.name || release.tag) + '** (`' + esc(release.tag) + '`) · ' + esc(release.date) + ' · ' + release.url));
else lines.push('- За период релизов нет.');
lines.push('');
lines.push('## Значимые обновления сайта (' + notable.length + ')');
if (notable.length) notable.slice(0, 10).forEach((commit) => lines.push('- ' + esc(commit.title) + ' · ' + commit.url));
else lines.push('- Значимых обновлений за период нет.');
lines.push('');
lines.push('## Статьи и материалы (' + posts.length + ')');
if (posts.length) posts.slice(0, 10).forEach((post) => lines.push('- **' + esc(post.title) + '** · ' + esc(post.date || '') + ' · https://itsliventsev.github.io/articles/' + esc(post.file)));
else lines.push('- Статей пока нет.');
lines.push('');
lines.push('_Собрано автоматически: `scripts/build-digest.js`. Редактор Ленты — `admin.html`._');
lines.push('');

const markdown = lines.join('\n');
if (out) {
  fs.mkdirSync(path.dirname(path.resolve(ROOT, out)), { recursive: true });
  fs.writeFileSync(path.resolve(ROOT, out), markdown, 'utf8');
  console.log('Digest: ' + out + ' (' + fresh.length + ' записей, ' + releases.length + ' релизов, ' + notable.length + ' обновлений)');
} else {
  process.stdout.write(markdown);
}
