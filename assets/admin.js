/* ==========================================================================
   Админ-панель itsliventsev
   - вход только по fine-grained PAT (sessionStorage, не localStorage)
   - редактирование и коммит assets/data/feed.json через GitHub Contents API
   Секретов в коде нет. Токен живёт только в текущей вкладке и стирается при 401.
   ========================================================================== */
(function () {
  'use strict';

  const CFG = window.ADMIN_CONFIG || {};
  const API = 'https://api.github.com';
  const TOKEN_KEY = 'itsliventsev-admin-token';
  const $ = (id) => document.getElementById(id);

  /* ---------- утилиты ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const b64encode = (str) => btoa(unescape(encodeURIComponent(str)));

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  async function gh(path, options) {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      const error = new Error('нужен вход по токену');
      error.status = 401;
      throw error;
    }
    const opts = Object.assign({ credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' }, options || {});
    opts.headers = Object.assign({
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }, (options && options.headers) || {});
    const res = await fetch(API + path, opts);
    if (res.status === 401) sessionStorage.removeItem(TOKEN_KEY);
    if (res.status === 204) return {};
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || ('HTTP ' + res.status));
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function setMsg(el, text, ok) {
    el.textContent = text || '';
    el.className = 'admin-msg' + (text ? (ok ? ' is-ok' : ' is-err') : '');
  }

  /* ---------- авторизация ---------- */
  function showWorkspace(login) {
    $('auth-card').hidden = true;
    $('workspace').hidden = false;
    $('gh-login').textContent = login;
  }

  async function verifyToken(token) {
    const value = String(token || '').trim();
    if (!/^[A-Za-z0-9_]{20,}$/.test(value)) throw new Error('токен не похож на GitHub PAT');
    sessionStorage.setItem(TOKEN_KEY, value);
    try {
      const me = await gh('/user');
      return me.login;
    } catch (error) {
      sessionStorage.removeItem(TOKEN_KEY);
      throw error;
    }
  }

  $('pat-login').addEventListener('click', async () => {
    const btn = $('pat-login');
    if (btn.disabled) return;
    const token = $('pat-input').value.trim();
    if (!token) { setMsg($('auth-msg'), 'вставьте токен', false); return; }
    setMsg($('auth-msg'), 'проверяю токен…', true);
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'проверяю…';
    try {
      const login = await verifyToken(token);
      $('pat-input').value = '';
      setMsg($('auth-msg'), '');
      showWorkspace(login);
    } catch (e) {
      sessionStorage.removeItem(TOKEN_KEY);
      setMsg($('auth-msg'), 'ошибка: ' + e.message, false);
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });

  $('logout').addEventListener('click', () => {
    sessionStorage.removeItem(TOKEN_KEY);
    $('pat-input').value = '';
    location.reload();
  });

  // Вкладки способов входа
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.toggle('is-active', t === tab));
      document.querySelectorAll('.admin-pane').forEach((p) => {
        p.hidden = p.dataset.pane !== tab.dataset.tab;
      });
    });
  });

  /* ---------- редактор feed.json (Лента v2) ---------- */
  const FEED_PATH = 'assets/data/feed.json';
  const FEED_RUBRICS = { updates: 'Обновления курсов', notes: 'Заметки о практике', reviews: 'Разборы', projects: 'Проекты' };
  const FEED_TYPES = { update: 'Обновление', note: 'Заметка', article: 'Статья', project: 'Проект' };
  let feedDoc = { version: 2, entries: [] };
  let feedSelected = -1;

  const feedBodyToText = (body) => (Array.isArray(body) ? body : []).map((block) => {
    if (typeof block === 'string') return block;
    if (!block || typeof block !== 'object') return '';
    if (block.type === 'h2') return '## ' + (block.text || '');
    if (block.type === 'quote') return '> ' + (block.text || '');
    return block.text || '';
  }).filter(Boolean).join('\n');

  const feedTextToBody = (text) => String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    if (line.startsWith('## ')) return { type: 'h2', text: line.slice(3).trim() };
    if (line.startsWith('> ')) return { type: 'quote', text: line.slice(2).trim() };
    return line;
  }).filter((block) => (typeof block === 'string' ? block : block.text));

  const feedRelatedToText = (related) => (Array.isArray(related) ? related : [])
    .map((item) => (item && item.href ? item.href + ' | ' + (item.title || item.href) : '')).filter(Boolean).join('\n');

  const feedTextToRelated = (text) => String(text || '').split(/\r?\n/).map((line) => {
    const parts = line.split('|');
    const href = (parts.shift() || '').trim();
    if (!href) return null;
    const title = parts.join('|').trim() || href;
    return { href, title };
  }).filter(Boolean);

  function readFeedForm() {
    const raw = {
      id: $('fe-id').value.trim(),
      type: $('fe-type').value,
      rubric: $('fe-rubric').value,
      date: $('fe-date').value.trim(),
      title: $('fe-title').value.trim(),
      excerpt: $('fe-excerpt').value.trim(),
      body: feedTextToBody($('fe-body').value),
      url: $('fe-url').value.trim(),
      tags: $('fe-tags').value.split(',').map((t) => t.trim()).filter(Boolean),
      readtime: $('fe-readtime').value.trim(),
      cover: $('fe-cover').value,
      status: $('fe-status').value,
      publishAt: $('fe-publish-at').value.trim(),
      author: $('fe-author').value.trim(),
      origin: $('fe-origin').value.trim(),
      cta: $('fe-cta').value.trim(),
      related: feedTextToRelated($('fe-related').value)
    };
    for (const key of ['url', 'readtime', 'author', 'origin', 'cta', 'publishAt']) if (!raw[key]) delete raw[key];
    if (!raw.related.length) delete raw.related;
    if ($('fe-long').checked) raw.long = true;
    return raw;
  }

  function fillFeedForm(entry) {
    const e = entry || { type: 'update', rubric: 'updates', date: todayISO(), cover: 'steel', status: 'draft', tags: [], body: [], related: [] };
    $('fe-id').value = e.id || '';
    $('fe-type').value = FEED_TYPES[e.type] ? e.type : 'update';
    $('fe-rubric').value = FEED_RUBRICS[e.rubric] ? e.rubric : 'updates';
    $('fe-date').value = e.date || todayISO();
    $('fe-title').value = e.title || '';
    $('fe-excerpt').value = e.excerpt || '';
    $('fe-body').value = feedBodyToText(e.body);
    $('fe-url').value = e.url || '';
    $('fe-tags').value = (e.tags || []).join(', ');
    $('fe-readtime').value = e.readtime || '';
    $('fe-cover').value = e.cover || 'steel';
    $('fe-status').value = e.status === 'draft' ? 'draft' : 'published';
    $('fe-publish-at').value = e.publishAt || '';
    $('fe-author').value = e.author || '';
    $('fe-origin').value = e.origin || '';
    $('fe-cta').value = e.cta || '';
    $('fe-related').value = feedRelatedToText(e.related);
    $('fe-long').checked = e.long === true;
    renderFeedPreview();
  }

  function syncFeedEntry() {
    if (feedSelected < 0 || !feedDoc.entries[feedSelected]) return;
    feedDoc.entries[feedSelected] = readFeedForm();
  }

  function renderFeedList() {
    const box = $('feed-list');
    if (!feedDoc.entries.length) {
      box.innerHTML = '<p class="admin-hint">записей пока нет — создайте новую или импортируйте feed.json</p>';
      return;
    }
    box.innerHTML = feedDoc.entries.map((entry, index) => {
      const title = entry.title || '(без заголовка)';
      const status = entry.status === 'draft' ? 'черновик' : (entry.rubric || '—');
      return '<div class="admin-postrow">'
        + '<span class="mono-note mono-note--ink">' + esc(entry.id || '(без id)') + ' · ' + esc(entry.date || '') + ' · ' + esc(status) + ' · ' + esc(title) + '</span>'
        + '<span class="admin-actions">'
        + '<button class="btn btn--sm" type="button" data-feed-edit="' + index + '" aria-pressed="' + (index === feedSelected ? 'true' : 'false') + '">' + (index === feedSelected ? 'выбрано' : 'открыть') + '</button>'
        + '<button class="btn btn--sm admin-del" type="button" data-feed-del="' + index + '">удалить</button>'
        + '</span></div>';
    }).join('');
    renderFeedArchive();
  }

  function renderFeedArchive() {
    const box = $('feed-archive-body');
    if (!box) return;
    const entries = Array.isArray(feedDoc.entries) ? feedDoc.entries : [];
    if (!entries.length) {
      box.innerHTML = '<p class="admin-hint">в архиве нет записей</p>';
      return;
    }
    const byYear = new Map();
    entries.forEach((e, index) => {
      const year = String(e.date || '').slice(0, 4) || 'без года';
      const list = byYear.get(year) || new Map();
      const rubric = e.rubric || 'without-rubric';
      const items = list.get(rubric) || [];
      items.push({ entry: e, index });
      list.set(rubric, items);
      byYear.set(year, list);
    });
    const years = [...byYear.keys()].sort((a, b) => String(b).localeCompare(String(a)));
    const html = years.map((year) => {
      const rubrics = byYear.get(year);
      const count = [...rubrics.values()].reduce((sum, list) => sum + list.length, 0);
      const rubricHtml = [...rubrics.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([rubric, items]) => {
        const rows = items.map(({ entry, index }) => {
          const title = entry.title || '(без заголовка)';
          const status = entry.status === 'draft' ? 'черновик' : (entry.status === 'published' ? 'опубликовано' : (entry.status || '—'));
          const date = entry.date || '—';
          return '<li class="admin-postrow"><button class="btn btn--sm" type="button" data-feed-edit="' + index + '">' + esc(title) + '</button> <span class="mono-note">' + esc(date) + ' · ' + esc(status) + '</span></li>';
        }).join('');
        const rubricLabel = FEED_RUBRICS[rubric] || rubric;
        return '<p class="admin-grouplabel">' + esc(rubricLabel) + ' · ' + items.length + '</p><ul class="admin-archive-list">' + rows + '</ul>';
      }).join('');
      return '<details class="admin-archive-year"><summary>' + esc(year) + ' · ' + count + ' записей</summary>' + rubricHtml + '</details>';
    }).join('');
    box.innerHTML = '<p class="admin-hint">архив: ' + entries.length + ' записей</p>' + html;
  }

  function renderFeedPreview() {
    const box = $('feed-preview');
    if (!box) return;
    const e = feedSelected >= 0 && feedDoc.entries[feedSelected] ? feedDoc.entries[feedSelected] : readFeedForm();
    if (!e || (!e.title && !e.excerpt && !(e.body || []).length)) {
      box.innerHTML = '<p class="admin-hint">выберите запись или создайте новую</p>';
      return;
    }
    const bodyHtml = (e.body || []).map((block) => {
      const kind = typeof block === 'string' ? 'p' : (block.type || 'p');
      const text = typeof block === 'string' ? block : (block.text || '');
      if (kind === 'h2') return '<h2>' + esc(text) + '</h2>';
      if (kind === 'quote') return '<blockquote><p>' + esc(text) + '</p></blockquote>';
      return '<p class="prose-p">' + esc(text) + '</p>';
    }).join('\n');
    const related = (e.related || []).length
      ? '<p class="admin-hint">связанные: ' + e.related.map((r) => esc(r.title || r.href)).join(' · ') + '</p>' : '';
    box.innerHTML = '<p class="section-label">' + esc(FEED_RUBRICS[e.rubric] || e.rubric || '') + ' · ' + esc(e.date || '')
      + (e.status === 'draft' ? ' · черновик' : '') + (e.publishAt ? ' · с ' + esc(e.publishAt) : '') + '</p>'
      + '<h3>' + esc(e.title || 'Без заголовка') + '</h3>'
      + (e.excerpt ? '<p class="prose-p">' + esc(e.excerpt) + '</p>' : '')
      + bodyHtml
      + ((e.tags || []).length ? '<p class="admin-hint">#' + e.tags.map(esc).join(' #') + '</p>' : '')
      + related;
  }

  function validateFeedDoc() {
    for (let i = 0; i < feedDoc.entries.length; i += 1) {
      const e = feedDoc.entries[i];
      if (!e.id) return 'запись ' + (i + 1) + ': нужен id';
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(e.id)) return 'запись «' + e.id + '»: id — латиница, цифры, дефис, подчёркивание';
      if (!/^\d{4}(-\d{2}-\d{2})?$/.test(e.date || '')) return 'запись «' + e.id + '»: дата должна быть YYYY или YYYY-MM-DD';
      if (!e.title) return 'запись «' + e.id + '»: нужен заголовок';
    }
    const seen = new Set();
    for (const e of feedDoc.entries) {
      if (seen.has(e.id)) return 'повторяется id: ' + e.id;
      seen.add(e.id);
    }
    return '';
  }

  function setFeedDoc(data, msg) {
    if (!data || !Array.isArray(data.entries)) throw new Error('ожидается объект с массивом entries');
    feedDoc = Object.assign({}, data, { version: data.version || 2, entries: data.entries.filter((e) => e && typeof e === 'object') });
    feedSelected = feedDoc.entries.length ? 0 : -1;
    renderFeedList();
    fillFeedForm(feedSelected >= 0 ? feedDoc.entries[feedSelected] : null);
    setMsg($('feed-msg'), msg || 'feed.json загружен', true);
  }

  async function loadFeedData() {
    try {
      const res = await fetch('/assets/data/feed.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      setFeedDoc(data, 'feed.json загружен · записей: ' + (data.entries || []).length);
    } catch (e) {
      $('feed-list').innerHTML = '<p class="admin-hint">Не удалось загрузить assets/data/feed.json: ' + esc(e.message) + '. Можно импортировать JSON вручную.</p>';
      setMsg($('feed-msg'), 'feed.json не загружен: ' + e.message, false);
    }
  }

  async function saveFeedRepo() {
    if (!sessionStorage.getItem(TOKEN_KEY)) { setMsg($('feed-msg'), 'для сохранения в репозиторий войдите по токену (вкладка «публикация»)', false); return; }
    syncFeedEntry();
    const err = validateFeedDoc();
    if (err) { setMsg($('feed-msg'), 'проверьте данные: ' + err, false); return; }
    const btn = $('feed-save');
    if (btn.disabled) return;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'сохраняю…';
    setMsg($('feed-msg'), 'отправляю коммит в assets/data/feed.json…', true);
    const json = JSON.stringify(feedDoc, null, 2) + '\n';
    const contentsUrl = '/repos/' + CFG.owner + '/' + CFG.repo + '/contents/' + FEED_PATH;
    const put = async (sha) => gh(contentsUrl, {
      method: 'PUT',
      body: JSON.stringify({ message: 'feed: обновление записей из админки', content: b64encode(json), branch: CFG.branch, sha })
    });
    try {
      let sha;
      try { sha = (await gh(contentsUrl + '?ref=' + encodeURIComponent(CFG.branch || 'main'))).sha; }
      catch (e) { if (e.status !== 404) throw e; }
      try { await put(sha); }
      catch (e) {
        if (e.status !== 409 && e.status !== 422) throw e;
        let fresh;
        try { fresh = (await gh(contentsUrl + '?ref=' + encodeURIComponent(CFG.branch || 'main'))).sha; }
        catch (e2) { throw e; }
        await put(fresh);
      }
      setMsg($('feed-msg'), 'готово ✓ коммит в assets/data/feed.json · Action пересоберёт Ленту, RSS, sitemap и поиск', true);
    } catch (e) {
      setMsg($('feed-msg'), 'ошибка сохранения: ' + e.message + (e.status === 409 || e.status === 422 ? ' — файл изменился, повторите' : ''), false);
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  $('feed-form').addEventListener('input', () => { syncFeedEntry(); renderFeedPreview(); });
  $('feed-form').addEventListener('change', () => { syncFeedEntry(); renderFeedList(); renderFeedPreview(); });
  $('feed-list').addEventListener('click', (event) => {
    const edit = event.target.closest('[data-feed-edit]');
    const del = event.target.closest('[data-feed-del]');
    if (edit) {
      syncFeedEntry();
      feedSelected = Number(edit.getAttribute('data-feed-edit'));
      renderFeedList();
      fillFeedForm(feedDoc.entries[feedSelected]);
    } else if (del) {
      const index = Number(del.getAttribute('data-feed-del'));
      if (!confirm('Удалить запись из редактора? В репозиторий изменение попадёт только после сохранения.')) return;
      feedDoc.entries.splice(index, 1);
      if (feedSelected === index) feedSelected = Math.min(index, feedDoc.entries.length - 1);
      else if (feedSelected > index) feedSelected -= 1;
      renderFeedList();
      fillFeedForm(feedSelected >= 0 ? feedDoc.entries[feedSelected] : null);
    }
  });
  $('feed-archive-body').addEventListener('click', (event) => {
    const edit = event.target.closest('[data-feed-edit]');
    if (!edit) return;
    syncFeedEntry();
    feedSelected = Number(edit.getAttribute('data-feed-edit'));
    renderFeedList();
    fillFeedForm(feedDoc.entries[feedSelected]);
  });
  $('feed-new').addEventListener('click', () => {
    syncFeedEntry();
    feedDoc.entries.push({ id: '', type: 'update', rubric: 'updates', date: todayISO(), title: '', excerpt: '', body: [], tags: [], cover: 'steel', status: 'draft', related: [] });
    feedSelected = feedDoc.entries.length - 1;
    renderFeedList();
    fillFeedForm(feedDoc.entries[feedSelected]);
    setMsg($('feed-msg'), 'новая запись создана локально — заполните поля и сохраните', true);
  });
  $('feed-export').addEventListener('click', () => {
    syncFeedEntry();
    const blob = new Blob([JSON.stringify(feedDoc, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'feed.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg($('feed-msg'), 'экспорт: feed.json скачан', true);
  });
  $('feed-import').addEventListener('change', async () => {
    const input = $('feed-import');
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      setFeedDoc(data, 'импортировано из ' + file.name + ' · проверьте и сохраните в репозиторий');
    } catch (e) {
      setMsg($('feed-msg'), 'не удалось импортировать: ' + e.message, false);
    } finally {
      input.value = '';
    }
  });
  $('feed-save').addEventListener('click', saveFeedRepo);

  /* ---------- инициализация ---------- */
  loadFeedData();

  // Автовход, если токен уже есть в этой вкладке
  const saved = sessionStorage.getItem(TOKEN_KEY);
  if (saved) {
    gh('/user').then((me) => showWorkspace(me.login))
      .catch(() => {
        sessionStorage.removeItem(TOKEN_KEY);
        setMsg($('auth-msg'), 'сессия истекла — введите токен заново', false);
      });
  }
})();

