/* Проверка §7: релизы/теги в autoEntries, дайджест и workflow уведомлений. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { autoEntries } = require('./lib/feed-data');

const auto = autoEntries({
  releases: [{ tag: 'v19.0.0', name: 'Дизайн-система 19', date: '2026-12-27', url: 'https://github.com/ItsLiventsev/itsliventsev.github.io/releases/tag/v19.0.0', body: 'Единый фокус и 44 px.' }],
  tags: [
    { tag: 'v19.0.0', date: '2026-12-27', url: 'https://github.com/ItsLiventsev/itsliventsev.github.io/tree/v19.0.0' },
    { tag: 'v19.1.0', date: '2026-12-28', url: 'https://github.com/ItsLiventsev/itsliventsev.github.io/tree/v19.1.0' }
  ],
  commits: [
    { sha: 'abc1234', title: 'feat: новая навигация', date: '2026-12-28', url: 'https://github.com/x/commit/abc1234' },
    { sha: 'def5678', title: 'fix: тесты', date: '2026-12-28', url: 'https://github.com/x/commit/def5678' }
  ]
});
assert.equal(auto.length, 3, 'релиз, отдельный тег и значимый коммит');
assert.equal(auto[0].id, 'release-v19-0-0');
assert.equal(auto[0].url, 'https://github.com/ItsLiventsev/itsliventsev.github.io/releases/tag/v19.0.0');
assert.equal(auto[1].id, 'tag-v19-1-0', 'тег без релиза тоже попадает в ленту');
assert.equal(auto[2].id, 'site-abc1234', 'отфильтрованные коммиты остаются гибридом');

const digest = execFileSync(process.execPath, ['scripts/build-digest.js', '--days', '30'], { encoding: 'utf8' });
assert(digest.includes('# Дайджест изменений'), 'дайджест содержит заголовок');
assert(digest.includes('## Новое в Ленте'), 'дайджест содержит раздел Ленты');
assert(digest.includes('## Значимые обновления сайта'), 'дайджест содержит раздел обновлений');

const activityScript = fs.readFileSync('scripts/build-activity.js', 'utf8');
assert(activityScript.includes('/releases?per_page=') && activityScript.includes('/tags?per_page='), 'activity собирает релизы и теги');
assert(activityScript.includes('releases,') && activityScript.includes('tags,'), 'снимок хранит releases и tags');
const workflow = fs.readFileSync('.github/workflows/notify.yml', 'utf8');
assert(workflow.includes('workflow_run') && workflow.includes("conclusion == 'failure'"), 'уведомления о сбоях');
assert(workflow.includes('gh issue create') && workflow.includes('gh issue comment'), 'issue создаётся или обновляется');
assert(workflow.includes('build-digest.js') && workflow.includes('cron:'), 'еженедельный дайджест по расписанию');
assert(workflow.includes('issues: write'), 'права на issue');
const admin = fs.readFileSync('assets/admin.js', 'utf8') + fs.readFileSync('admin.html', 'utf8');
for (const part of ['feed-form', 'feed-preview', 'feed-export', 'feed-import', 'saveFeedRepo', 'assets/data/feed.json']) assert(admin.includes(part), 'админка: ' + part);
console.log('Automation: releases, tags, digest, failure notifications and admin feed editor OK');
