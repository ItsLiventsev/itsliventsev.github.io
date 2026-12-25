/* ==========================================================================
   Админ-панель itsliventsev
   - вход по fine-grained PAT (sessionStorage, не localStorage) или
     GitHub Device Flow (если задан oauthClientId в admin-config.js)
   - создание заметок/статей и коммит через GitHub Contents API
   Секретов в коде нет. Токен живёт только в текущей вкладке.
   ========================================================================== */
(function () {
  'use strict';

  const CFG = window.ADMIN_CONFIG || {};
  const API = 'https://api.github.com';
  const TOKEN_KEY = 'itsliventsev-admin-token';
  const $ = (id) => document.getElementById(id);

  const TYPE_LABELS = {
    blog: { note: 'заметка', thought: 'мысль', digest: 'подборка', extra: 'доп. материал' },
    articles: { conference: 'конференция', methodical: 'методичка', book: 'книга/сборник' }
  };

  /* ---------- утилиты ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const b64encode = (str) => btoa(unescape(encodeURIComponent(str)));

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  // Транслит для slug
  function slugify(text) {
    const map = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
    return String(text).toLowerCase()
      .split('').map((ch) => (map[ch] !== undefined ? map[ch] : ch)).join('')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }

  async function gh(path, options) {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const res = await fetch(API + path, Object.assign({
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    }, options || {}));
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

  /* ---------- мини-Markdown -> безопасный HTML ---------- */
  function markdown(md) {
    if (!md) return '';
    const lines = md.replace(/\r\n/g, '\n').split('\n');
    const html = [];
    let code = null, list = null;

    const inline = (s) => {
      let out = esc(s);
      out = out.replace(/`([^`]+)`/g, (m, c) => '<code>' + c + '</code>');
      out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
      out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
        (m, t, u) => '<a href="' + u + '" target="_blank" rel="noopener nofollow">' + t + '</a>');
      return out;
    };
    const closeList = () => { if (list) { html.push('</' + list + '>'); list = null; } };

    for (const raw of lines) {
      const line = raw.trimEnd();
      if (/^```/.test(line)) {
        if (code) { html.push('</code></pre>'); code = null; }
        else { closeList(); html.push('<pre><code>'); code = true; }
        continue;
      }
      if (code) { html.push(esc(raw) + '\n'); continue; }
      if (!line.trim()) { closeList(); continue; }

      let m;
      if ((m = line.match(/^###\s+(.*)/))) { closeList(); html.push('<h3>' + inline(m[1]) + '</h3>'); continue; }
      if ((m = line.match(/^##\s+(.*)/))) { closeList(); html.push('<h2>' + inline(m[1]) + '</h2>'); continue; }
      if ((m = line.match(/^#\s+(.*)/))) { closeList(); html.push('<h2>' + inline(m[1]) + '</h2>'); continue; }
      if ((m = line.match(/^>\s?(.*)/))) { closeList(); html.push('<blockquote>' + inline(m[1]) + '</blockquote>'); continue; }
      if ((m = line.match(/^[-*]\s+(.*)/))) {
        if (list !== 'ul') { closeList(); html.push('<ul>'); list = 'ul'; }
        html.push('<li>' + inline(m[1]) + '</li>'); continue;
      }
      if ((m = line.match(/^\d+\.\s+(.*)/))) {
        if (list !== 'ol') { closeList(); html.push('<ol>'); list = 'ol'; }
        html.push('<li>' + inline(m[1]) + '</li>'); continue;
      }
      closeList();
      html.push('<p class="prose-p">' + inline(line) + '</p>');
    }
    closeList();
    if (code) html.push('</code></pre>');
    return html.join('\n');
  }

  /* ---------- сборка HTML поста по канону страниц сайта ---------- */
  function buildPostHtml(d, bodyHtml) {
    const section = d.section;
    const prefix = '../';
    const desc = esc(d.desc || d.title);
    const tags = d.tags.map(esc).join(',');
    const typeMeta = '    <meta name="post-type" content="' + esc(d.type) + '">\n';
    const tagsMeta = tags ? '    <meta name="post-tags" content="' + tags + '">\n' : '';
    const rtMeta = d.readtime ? '    <meta name="post-readtime" content="' + esc(d.readtime) + '">\n' : '';
    const srcMeta = d.source ? '    <meta name="post-source" content="' + esc(d.source) + '">\n' : '';
    const draftMeta = d.draft ? '    <meta name="post-status" content="draft">\n' : '';
    return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#edefec">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var s=localStorage.getItem("itsliventsev-theme"),t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");var m=document.querySelector("meta[name=theme-color]");if(m)m.setAttribute("content","#050810");}}catch(e){}})();</script>
<title>${esc(d.title)} · itsliventsev</title>
<meta name="description" content="${desc}">
<meta name="post-date" content="${esc(d.date)}">
${typeMeta}${tagsMeta}${rtMeta}${srcMeta}${draftMeta}<link rel="icon" type="image/svg+xml" href="${prefix}assets/favicon.svg">
<link rel="preload" href="/assets/fonts/unbounded-cyrillic-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/golos-text-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${prefix}assets/tokens.css">
<link rel="stylesheet" href="${prefix}assets/base.css">
<link rel="stylesheet" href="${prefix}assets/pages.css">
  <!-- SEO:AUTO:START -->
  <!-- SEO:AUTO:END -->
</head>
<body data-article data-area="general">
<a class="skip-link" href="#main-content">перейти к содержанию</a>
<main id="main-content">
  <article class="editorial" data-post>
    <p class="ui-eyebrow">${section === 'blog' ? 'заметки' : 'статьи'} · ${esc(d.date)}</p>
    <h1 class="hero-title">${esc(d.title)}</h1>
    <div class="prose-row">
      <span class="ui-tag">${esc(TYPE_LABELS[section][d.type] || d.type)}</span>
      ${d.readtime ? '<span class="ui-tag">≈ ' + esc(d.readtime) + '</span>' : ''}
      <span class="ui-tag">${esc(d.date)}</span>
    </div>
${bodyHtml}
    <div class="prose-row">
      <a href="${prefix}${section}.html" class="ui-btn">← назад</a>
    </div>
  </article>
  <footer class="ui-footer">
    <span>© 2026 itsliventsev · ${section === 'blog' ? 'заметки' : 'статьи'}</span>
    <nav aria-label="Служебная навигация">
      <a href="${prefix}index.html">Главная</a>
      <a href="${prefix}projects.html">Проекты</a>
      <a href="${prefix}sitemap.html">Карта сайта</a>
      <a href="${prefix}feed.xml">RSS</a>
    </nav>
    <time data-footer-updated></time>
  </footer>
</main>

<script src="${prefix}assets/shell.js" defer></script>

</body>
</html>
`;
  }

  /* ---------- состояние формы ---------- */
  function readForm() {
    return {
      section: $('f-section').value,
      type: $('f-type').value,
      date: $('f-date').value || todayISO(),
      title: $('f-title').value.trim(),
      slug: $('f-slug').value.trim(),
      desc: $('f-desc').value.trim(),
      tags: $('f-tags').value.split(',').map((t) => t.trim()).filter(Boolean),
      readtime: $('f-readtime').value.trim(),
      source: $('f-source').value.trim(),
      draft: $('f-draft').checked,
      body: $('f-body').value
    };
  }

  function refreshTypeOptions() {
    const section = $('f-section').value;
    const sel = $('f-type');
    sel.innerHTML = Object.entries(TYPE_LABELS[section])
      .map(([v, label]) => '<option value="' + v + '">' + label + '</option>').join('');
    $('source-wrap').hidden = section !== 'articles';
  }

  function refreshPreview() {
    const d = readForm();
    const title = d.title ? '<h1>' + esc(d.title) + '</h1>' : '';
    $('preview').innerHTML = (title || d.body) ? title + markdown(d.body)
      : '<p class="admin-hint">начните писать — здесь появится вёрстка</p>';
  }

  /* ---------- авторизация ---------- */
  function showWorkspace(login) {
    $('auth-card').hidden = true;
    $('workspace').hidden = false;
    $('gh-login').textContent = login;
    loadPosts();
  }

  async function verifyToken(token) {
    sessionStorage.setItem(TOKEN_KEY, token);
    const me = await gh('/user');
    return me.login;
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

  // Device Flow — доступен только при заданном client_id
  if (CFG.oauthClientId) {
    $('device-tab').hidden = false;
    let polling = null;

    $('device-start').addEventListener('click', async () => {
      const status = $('device-status');
      setMsg($('auth-msg'), '');
      try {
        const fr = await fetch('https://github.com/login/device/code', {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new URLSearchParams({ client_id: CFG.oauthClientId, scope: 'repo' })
        }).then((r) => r.json());
        if (fr.error) throw new Error(fr.error_description || fr.error);

        $('device-box').hidden = false;
        $('device-usercode').textContent = fr.user_code;
        $('device-link').href = fr.verification_uri;
        status.textContent = 'ожидание подтверждения на github.com…';

        let interval = fr.interval || 5;
        const deadline = Date.now() + (fr.expires_in || 899) * 1000;
        polling = setInterval(async () => {
          if (Date.now() > deadline) {
            clearInterval(polling);
            status.textContent = 'код истёк — получите новый';
            return;
          }
          const tr = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: new URLSearchParams({
              client_id: CFG.oauthClientId,
              device_code: fr.device_code,
              grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
            })
          }).then((r) => r.json());

          if (tr.error === 'authorization_pending') return;
          if (tr.error === 'slow_down') { interval += 5; return; }
          clearInterval(polling);
          if (tr.error) { status.textContent = 'ошибка: ' + tr.error; return; }
          status.textContent = 'доступ выдан ✓';
          const login = await verifyToken(tr.access_token);
          showWorkspace(login);
        }, interval * 1000);
      } catch (e) {
        setMsg($('auth-msg'), 'Device Flow: ' + e.message, false);
      }
    });
  }

  /* ---------- публикация ---------- */
  $('f-section').addEventListener('change', refreshTypeOptions);
  ['f-title', 'f-body'].forEach((id) => $(id).addEventListener('input', refreshPreview));
  $('f-body').addEventListener('input', refreshPreview);

  $('slug-gen').addEventListener('click', () => {
    const d = readForm();
    const base = slugify(d.title) || 'post';
    $('f-slug').value = d.date ? d.date + '-' + base : base;
  });

  $('publish').addEventListener('click', async () => {
    const btn = $('publish');
    if (btn.disabled) return;
    const d = readForm();
    if (!d.title) { setMsg($('pub-msg'), 'нужен заголовок', false); return; }
    if (!d.slug) { $('slug-gen').click(); d.slug = $('f-slug').value; }
    if (!/^[a-z0-9][a-z0-9-]*$/.test(d.slug)) { setMsg($('pub-msg'), 'slug: только латиница, цифры и дефис', false); return; }

    const path = d.section + '/' + d.slug + '.html';
    const html = buildPostHtml(d, markdown(d.body));
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'отправляю…';
    setMsg($('pub-msg'), 'отправляю коммит…', true);

    const put = async (sha) => gh('/repos/' + CFG.owner + '/' + CFG.repo + '/contents/' + path, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer ' + sessionStorage.getItem(TOKEN_KEY),
        Accept: 'application/vnd.github+json'
      },
      body: JSON.stringify({
        message: (sha ? 'update: ' : 'post: ') + path,
        content: b64encode(html),
        branch: CFG.branch,
        sha
      })
    });
    try {
      // Если файл уже есть — нужен sha для обновления
      let sha;
      try { sha = (await gh('/repos/' + CFG.owner + '/' + CFG.repo + '/contents/' + path)).sha; }
      catch (e) { if (e.status !== 404) throw e; }
      try {
        await put(sha);
      } catch (e) {
        // 409/422 — файл успели изменить: перечитываем sha и повторяем один раз
        if (e.status !== 409 && e.status !== 422) throw e;
        let fresh;
        try { fresh = (await gh('/repos/' + CFG.owner + '/' + CFG.repo + '/contents/' + path)).sha; }
        catch (e2) { throw e; }
        await put(fresh);
      }
      setMsg($('pub-msg'), 'готово ✓ коммит в ' + path + ' · индекс ленты обновит Action', true);
      loadPosts();
    } catch (e) {
      setMsg($('pub-msg'), 'ошибка коммита: ' + e.message + (e.status === 409 || e.status === 422 ? ' — файл изменился, повторите отправку' : ''), false);
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });

  /* ---------- список и удаление постов ---------- */
  async function loadPosts() {
    const box = $('post-list');
    box.innerHTML = '<p class="admin-hint">загрузка…</p>';
    const rows = [];
    const errors = [];
    for (const section of ['blog', 'articles']) {
      try {
        const files = await gh('/repos/' + CFG.owner + '/' + CFG.repo + '/contents/' + section + '?ref=' + CFG.branch);
        files.filter((f) => f.name.endsWith('.html')).forEach((f) => rows.push(f));
      } catch (e) {
        // 404 — папки нет (раздел ещё пуст); остальные ошибки (401/403/сеть) показываем
        if (e.status !== 404) errors.push(section + ': ' + e.message);
      }
    }
    if (errors.length && !rows.length) {
      box.innerHTML = '<p class="admin-hint">Не удалось загрузить список: ' + esc(errors.join('; ')) + '</p>'
        + '<button class="btn btn-sm" type="button" id="post-retry">повторить</button>';
      const retry = $('post-retry');
      if (retry) retry.addEventListener('click', loadPosts);
      return;
    }
    if (!rows.length) { box.innerHTML = '<p class="admin-hint">постов пока нет</p>'; return; }
    const errNote = errors.length ? '<p class="admin-hint">Не удалось загрузить часть разделов: ' + esc(errors.join('; ')) + '</p>' : '';
    box.innerHTML = errNote + rows.map((f) =>
      '<div class="admin-postrow">'
      + '<span class="mono-note mono-note--ink">' + esc(f.path) + '</span>'
      + '<button class="btn btn-sm admin-del" type="button" data-path="' + esc(f.path) + '" data-sha="' + esc(f.sha) + '">удалить</button>'
      + '</div>').join('');

    box.querySelectorAll('.admin-del').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Удалить ' + btn.dataset.path + '? Действие попадёт отдельным коммитом.')) return;
        try {
          await gh('/repos/' + CFG.owner + '/' + CFG.repo + '/contents/' + btn.dataset.path, {
            method: 'DELETE',
            headers: {
              Authorization: 'Bearer ' + sessionStorage.getItem(TOKEN_KEY),
              Accept: 'application/vnd.github+json'
            },
            body: JSON.stringify({ message: 'delete: ' + btn.dataset.path, sha: btn.dataset.sha, branch: CFG.branch })
          });
          loadPosts();
        } catch (e) {
          alert('не удалось удалить: ' + e.message);
        }
      });
    });
  }

  /* ---------- инициализация ---------- */
  $('f-date').value = todayISO();
  refreshTypeOptions();
  refreshPreview();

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
