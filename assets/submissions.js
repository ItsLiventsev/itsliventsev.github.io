/* ==========================================================================
   Админка · приём работ виртуальных стендов (v2, без сервера)
   Источники работ: импорт JSON, приём по коду ITS-LAB1, папка submissions/
   публичного репозитория (читается без токена), локальное хранилище лиги.
   Presence: кто авторизован и на каком стенде, со своей кнопкой обновления
   (без перезагрузки страницы) и живыми обновлениями через событие storage.
   Экспертная оценка работ рубрикой из 4 критериев.
   ========================================================================== */
(function () {
  'use strict';

  var TOKEN_KEY = 'itsliventsev-admin-token';

  var $ = window.DOMKIT.$;  // общий хелпер: dom-kit.js
  var esc = window.DOMKIT.esc;  // единое экранирование: dom-kit.js
  function fmtDate(iso) {
    try { return new Date(iso).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }); }
    catch (e) { return iso || '—'; }
  }
  function ago(iso) {
    var sec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (sec < 60) return 'только что';
    if (sec < 3600) return Math.floor(sec / 60) + ' мин назад';
    if (sec < 86400) return Math.floor(sec / 3600) + ' ч назад';
    return Math.floor(sec / 86400) + ' дн назад';
  }
  function status(msg, isErr) {
    var el = $('sub-msg');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-bad', !!isErr);
    el.classList.toggle('is-ok', !isErr);
  }
  var L = function () { return window.LEAGUE || null; };
  var O = function () { return (window.OPS && window.OPS.REWARDS_OPS) ? window.OPS : null; };
  var F = function () { return (window.OFFICE && window.OFFICE.REWARDS_OFFICE) ? window.OFFICE : null; };

  /* Хранилище работ: общее с лигой ключом stands-submissions */
  function loadItems() {
    if (L()) return L().submissions();
    try {
      var raw = JSON.parse(localStorage.getItem('stands-submissions-admin'));
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }
  function saveItems(items) {
    if (L()) { localStorage.setItem(L().KEYS.submissions, JSON.stringify(items)); return; }
    localStorage.setItem('stands-submissions-admin', JSON.stringify(items));
  }
  function addItems(list) {
    var seen = {};
    loadItems().forEach(function (s) { seen[s.id] = true; });
    var added = 0, skipped = 0;
    list.forEach(function (o) {
      if (!validSubmission(o)) { skipped++; return; }
      if (seen[o.id]) return;
      seen[o.id] = true;
      if (L()) L().addSubmission(o); else { var all = loadItems(); all.push(o); saveItems(all); }
      added++;
    });
    render();
    status('Добавлено работ: ' + added + (skipped ? ', пропущено некорректных: ' + skipped : ''));
    return added;
  }
  function removeItem(id) {
    saveItems(loadItems().filter(function (x) { return x.id !== id; }));
    render();
  }

  var state = { filterText: '', filterGroup: '', filterStand: '' };

  function validSubmission(o) {
    if (!(o && (o.schema === 'stands-submission/1' || o.schema === 'stands-submission/2') &&
      o.student && o.standId && o.submittedAt)) return false;
    var res = o.result;
    if (res == null) return true;
    if (typeof res !== 'object' || Array.isArray(res)) return false;
    return ['score', 'passed', 'total'].every(function (k) {
      return res[k] == null || (typeof res[k] === 'number' && isFinite(res[k]));
    });
  }

  function filtered() {
    var q = state.filterText.trim().toLowerCase();
    return loadItems().filter(function (s) {
      if (state.filterGroup && s.student.group !== state.filterGroup) return false;
      if (state.filterStand && s.standId !== state.filterStand) return false;
      if (q) {
        var hay = (s.student.name + ' ' + (s.student.group || '') + ' ' + (s.standTitle || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) { return (b.submittedAt || '').localeCompare(a.submittedAt || ''); });
  }

  function scoreClass(score) {
    if (score >= 85) return 'is-ok';
    if (score >= 50) return '';
    return 'is-bad';
  }
  function standLabel(id) {
    return id === 'dhcp-alt' ? 'DHCP · ALT' : id === 'switch-ovs' ? 'Open vSwitch' : id;
  }

  /* ----------------------------- Presence-блок ----------------------------- */
  function renderPresence() {
    var tbody = $('presence-tbody');
    if (!tbody || !L()) return;
    var list = L().listPresence(45000);
    $('presence-count').textContent = list.length;
    $('presence-online').textContent = list.filter(function (p) { return p.online; }).length;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="presence-empty">пока нет ни одной сессии: откройте стенд в этом браузере или импортируйте JSON-бандл лиги студента через «импорт JSON» ниже</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (p) {
      return '<tr>' +
        '<td><span class="ps-dot ' + (p.online ? 'is-online' : '') + '"></span>' +
        (p.online ? 'онлайн' : 'неактивен') + '</td>' +
        '<td><strong>' + esc(p.name) + '</strong>' +
          (p.handle ? '<br><small class="mono-note">#' + esc(p.handle) + '</small>' : '') + '</td>' +
        '<td class="mono">' + esc(p.group || '—') + '</td>' +
        '<td class="mono">' + esc(p.standId ? standLabel(p.standId) : '—') + '</td>' +
        '<td class="mono" title="' + esc(fmtDate(p.lastSeen)) + '">' + ago(p.lastSeen) + '</td>' +
        '</tr>';
    }).join('');
    $('presence-updated').textContent = 'обновлено ' + new Date().toLocaleTimeString('ru-RU');
  }

  /* ----------------------------- Таблица работ ----------------------------- */
  function renderFilters() {
    var groups = {}, stands = {};
    loadItems().forEach(function (s) { groups[s.student.group] = true; stands[s.standId] = s.standTitle || standLabel(s.standId); });
    var gSel = $('sub-filter-group'), sSel = $('sub-filter-stand');
    if (gSel) {
      var gv = gSel.value;
      gSel.innerHTML = '<option value="">все группы</option>' + Object.keys(groups).sort().map(function (g) {
        return '<option' + (g === gv ? ' selected' : '') + '>' + esc(g) + '</option>';
      }).join('');
    }
    if (sSel) {
      var sv = sSel.value;
      sSel.innerHTML = '<option value="">все стенды</option>' + Object.keys(stands).map(function (id) {
        return '<option value="' + esc(id) + '"' + (id === sv ? ' selected' : '') + '>' + esc(stands[id]) + '</option>';
      }).join('');
    }
    $('sub-count').textContent = loadItems().length;
  }

  function reviewsOf(id) { return L() ? L().reviewsFor(id) : []; }

  function render() {
    renderFilters();
    var tbody = $('sub-tbody');
    var rows = filtered();
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="sub-empty">' +
        (loadItems().length ? 'по фильтрам ничего не найдено' : 'Журнал пуст. Примите работу по коду ITS-LAB1, импортируйте JSON или загрузите папку submissions — всё без токена') + '</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(function (s, i) {
      var r = s.result || {};
      var revs = reviewsOf(s.id);
      var expert = revs.filter(function (x) { return x.kind === 'expert'; }).length;
      var peer = revs.length - expert;
      return '<tr>' +
        '<td class="mono">' + String(i + 1).padStart(2, '0') + '</td>' +
        '<td><strong>' + esc(s.student.name) + '</strong>' +
          (s.student.handle ? '<br><small class="mono-note">#' + esc(s.student.handle) + '</small>' : '') + '</td>' +
        '<td class="mono">' + esc(s.student.group || '—') + '</td>' +
        '<td>' + esc(s.standTitle || standLabel(s.standId)) + '</td>' +
        '<td><span class="sub-score ' + scoreClass(r.score || 0) + '">' + (r.score != null ? esc(String(r.score)) + '%' : '—') + '</span></td>' +
        '<td class="sub-meta-cell">' +
          (s.autotests ? 'АТ ' + esc(s.autotests.passed + '/' + s.autotests.total) + ' · ' : '') +
          (s.quiz && s.quiz.done ? 'тест ' + esc(s.quiz.correct) : 'тест —') +
          '<br><span class="sub-meta-note">взаимная оценка ' + peer + ' · эксперт ' + expert + '</span></td>' +
        '<td class="mono-note">' + fmtDate(s.submittedAt) + '</td>' +
        '<td class="sub-actions">' +
          '<button class="btn btn--sm" type="button" data-open="' + esc(s.id) + '">открыть</button> ' +
          '<button class="btn btn--sm btn-ghost" type="button" data-del="' + esc(s.id) + '">удалить</button>' +
        '</td></tr>';
    }).join('');
  }

  /* ----------------------------- Детализация + экспертная оценка ----------------------------- */
  function openDetail(id) {
    var s = loadItems().filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    $('sub-modal').hidden = false;
    var r = s.result || {};
    var checks = (s.checks || []).map(function (c) {
      return '<div class="lab-check ' + (c.ok ? 'is-ok' : 'is-bad') + '">' +
        '<span class="lc-mark">' + (c.ok ? '✓' : '×') + '</span>' +
        '<div><span class="lc-title">' + esc(c.title) + '</span>' +
        '<span class="lc-hint">' + esc(c.hint) + '</span></div></div>';
    }).join('') || '<p class="admin-hint">проверок нет</p>';
    var auto = s.autotests ? '<p class="sub-detail-meta">автотесты: ' + esc(s.autotests.passed + '/' + s.autotests.total) + ' (' + esc(s.autotests.score) + '%)</p>' : '';
    var revs = reviewsOf(s.id);
    var revHtml = revs.length ? revs.map(function (rv) {
      var sc = rv.scores || {};
      var vals = ['config', 'completeness', 'journal', 'communication'].map(function (k) { return Number(sc[k]); });
      var avg = vals.every(function (n) { return Number.isFinite(n); }) ? Math.round((vals.reduce(function (a, b) { return a + b; }, 0) / 4) * 10) / 10 : null;
      return '<div class="rv-review' + (rv.kind === 'expert' ? ' is-expert' : '') + '">' +
        '<p class="rv-review-meta">' +
        (rv.kind === 'expert' ? '★ экспертная оценка' : 'взаимная оценка') + ' · ' + esc(rv.reviewer && rv.reviewer.name) + ' · ' + (avg != null ? avg + '/5' : '—') + '</p>' +
        '<p class="rv-review-text">' + esc(rv.comment) + '</p></div>';
    }).join('') : '<p class="admin-hint">оценок пока нет</p>';

    $('sub-modal-body').innerHTML =
      '<div class="sub-detail-head">' +
        '<div><strong class="sub-detail-name">' + esc(s.student.name) + '</strong>' +
        '<div class="mono-note">' + esc(s.student.group || '—') + ' · ' + esc(s.standTitle || standLabel(s.standId)) +
        (s.student.handle ? ' · #' + esc(s.student.handle) : '') + '</div></div>' +
        '<span class="sub-score sub-score--lg ' + scoreClass(r.score || 0) + '">' + (r.score != null ? esc(String(r.score)) + '%' : '—') + '</span>' +
      '</div>' +
      '<p class="mono-note sub-detail-line">начало: ' + fmtDate(s.startedAt) + ' · сдача: ' + fmtDate(s.submittedAt) +
      ' · проверок: ' + (r.passed != null ? esc(String(r.passed)) + '/' + esc(String(r.total)) : '—') + '</p>' +
      (s.skills ? '<p class="admin-hint sub-hint">навыки ФГОС: ' + esc((s.skills.pk || []).join(', ')) + '</p>' : '') +
      '<p class="section-label sub-section">результаты CI-проверок</p>' +
      '<div class="lab-checks">' + checks + '</div>' + auto +
      (s.quiz && s.quiz.done ? '<p class="section-label sub-section">контрольный мини-тест</p><p class="sub-detail-meta">результат: ' + esc(s.quiz.correct) + ' из ' + esc(Object.keys(s.quiz.answers || {}).length) + '</p>' : '') +
      '<p class="section-label sub-section">итоговая конфигурация стенда</p>' +
      '<pre class="sub-code">' + esc(s.config || '') + '</pre>' +
      '<p class="section-label sub-section">журнал терминала</p>' +
      '<pre class="sub-code">' + esc((s.terminalLog || []).map(function (h) { return (h.line || '') + (h.out ? '\n' + h.out : ''); }).join('\n')) + '</pre>' +
      '<p class="section-label sub-section">журнал действий</p>' +
      '<pre class="sub-code">' + esc((s.actionLog || []).map(function (l) { return '[' + fmtDate(l.t) + '] ' + l.type + ': ' + l.msg; }).join('\n')) + '</pre>' +
      '<p class="section-label sub-section">взаимные и экспертные оценки</p>' + revHtml +
      (L() ? expertForm(s) : '');

    if (L()) bindExpertForm(s);
  }

  function expertForm(s) {
    return '<div class="expert-form">' +
      '<p class="section-label expert-form-title">★ экспертная оценка преподавателя</p>' +
      '<div class="expert-crits" id="expert-crits">' +
      [['config', 'корректность конфигурации'], ['completeness', 'полнота работы'], ['journal', 'журнал и аккуратность'], ['communication', 'объяснения']].map(function (c) {
        return '<label class="expert-crit">' + c[1] +
          ' <select class="admin-input expert-score" data-crit="' + c[0] + '">' +
          [1, 2, 3, 4, 5].map(function (n) { return '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>' + n + ' из 5</option>'; }).join('') +
          '</select></label>';
      }).join('') + '</div>' +
      '<textarea id="expert-comment" class="admin-input expert-comment" rows="3" placeholder="Экспертное заключение: сильные стороны и точки роста"></textarea>' +
      '<button class="btn btn--primary expert-save" id="expert-save" type="button">сохранить экспертную оценку</button></div>';
  }

  function bindExpertForm(s) {
    var btn = $('expert-save');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      var exists = L().reviews().some(function (r) {
        return r && r.kind === 'expert' && r.submissionId === s.id && r.reviewer && r.reviewer.id === 'teacher';
      });
      if (exists) { alert('Экспертная оценка по этой работе уже сохранена'); return; }
      var scores = {};
      document.querySelectorAll('.expert-score').forEach(function (sel) { scores[sel.dataset.crit] = Number(sel.value); });
      var comment = $('expert-comment').value.trim();
      if (comment.length < 10) { alert('Заключение короче 10 символов — добавьте развернутый комментарий'); return; }
      btn.disabled = true;
      try {
        L().addReview({
          kind: 'expert', standId: s.standId, submissionId: s.id,
          reviewer: { id: 'teacher', name: 'Преподаватель', group: '—' },
          reviewee: { id: s.student.id || s.student.name, name: s.student.name, group: s.student.group },
          scores: scores, comment: comment
        });
        if (s.student.id) L().award(s.student.id, 'expertReview', 'expert:' + s.id, { standId: s.standId });
        status('Экспертная оценка сохранена');
        render();
        openDetail(s.id);
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* ----------------------------- Приём по коду ----------------------------- */
  function acceptCodes(text) {
    if (!L()) { status('Модуль лиги не загружен', true); return false; }
    var codes = text.split(/[\r\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var subs = 0, revs = 0;
    var errors = [];
    codes.forEach(function (code, i) {
      try {
        if (code.indexOf('ITS-LAB1.') === 0) {
          var before = L().submissions().length;
          L().addSubmission(L().decodeSubmission(code));
          if (L().submissions().length > before) subs++;
        } else if (code.indexOf('ITS-REV1.') === 0) {
          var revBefore = L().reviews().length;
          L().importReview(L().decodeReview(code));
          if (L().reviews().length > revBefore) revs++;
        } else errors.push('строка ' + (i + 1) + ': неизвестный префикс кода');
      } catch (e) { errors.push('строка ' + (i + 1) + ': ' + e.message); }
    });
    render();
    if (subs || revs) status('Принято по кодам: работ ' + subs + ', рецензий ' + revs + (errors.length ? ', ошибок: ' + errors.length : ''));
    else if (errors.length) status('Не принято ничего: ' + errors.join('; '), true);
    else status('Новых записей нет: такие коды уже импортированы ранее');
    return errors.length === 0;
  }

  /* ----------------------------- Папки репозитория (чтение без токена для публичного репо) ----------------------------- */
  /* putJson вынесен на уровень модуля: пишет и работы/рецензии, и стенд лиги */
  function putJson(folder, name, obj, message) {
    var cfg = L().REPO_CONFIG;
    var api = 'https://api.github.com/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + folder + '/' + name;
    var content = btoa(unescape(encodeURIComponent(JSON.stringify(obj, null, 2))));
    function existingSha() {
      return fetch(api + '?ref=' + cfg.branch, { headers: apiHeaders() }).then(function (r) {
        if (r.status === 404) return null;
        if (!r.ok) throw new Error('GET ' + name + ': ' + r.status);
        return r.json().then(function (j) { return j && j.sha ? j.sha : null; });
      });
    }
    return existingSha().then(function (sha) {
      var body = { message: message, content: content, branch: cfg.branch };
      if (sha) body.sha = sha;
      return fetch(api, {
        method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, apiHeaders()),
        body: JSON.stringify(body)
      });
    }).then(function (r) {
      if (r.ok) return;
      if (r.status === 409 || r.status === 422) throw new Error('PUT ' + name + ': файл успели изменить, повторите (' + r.status + ')');
      throw new Error('PUT ' + name + ': ' + r.status);
    });
  }
  function apiHeaders() {
    var headers = { Accept: 'application/vnd.github+json' };
    var token = sessionStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = 'Bearer ' + token;
    return headers;
  }
  function listJson(folder) {
    var cfg = L().REPO_CONFIG;
    var api = 'https://api.github.com/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + folder + '?ref=' + cfg.branch;
    return fetch(api, { headers: apiHeaders() }).then(function (r) {
      if (r.status === 404) return [];
      if (!r.ok) throw new Error('GitHub API: ' + r.status + (r.status === 403 ? ' (лимит запросов — повторите позже или войдите токеном)' : ''));
      return r.json();
    }).then(function (files) {
      var jsons = files.filter(function (f) { return f.name && f.name.endsWith('.json'); });
      return Promise.all(jsons.map(function (f) { return fetch(f.download_url).then(function (r) { return r.json(); }); }));
    });
  }
  function pullFromRepo() {
    if (!L()) return status('Модуль лиги не загружен', true);
    var btn = $('sub-repo');
    btn.disabled = true;
    Promise.all([listJson(L().REPO_CONFIG.submissionsPath), listJson(L().REPO_CONFIG.reviewsPath)])
      .then(function (res) {
        var before = loadItems().length, revs = 0, skippedReviews = 0;
        addItems(res[0]);
        res[1].forEach(function (r) {
          if (r && r.schema === 'league-review/1' && r.submissionId && r.reviewer) {
            try {
              if (!L().importReview(r).duplicated) revs++;
            } catch (e) { skippedReviews++; }
          }
        });
        status('Из репозитория: новых работ ' + (loadItems().length - before) + ', рецензий ' + revs
          + (skippedReviews ? ' · пропущено рецензий с неполными оценками: ' + skippedReviews : ''));
        render();
      })
      .catch(function (err) { status(err.message, true); })
      .finally(function () { btn.disabled = false; });
  }

  /* Публикация преподавателем: выгружает новые работы и рецензии в публичные папки
     репозитория, чтобы группа подтянула их без токенов. Требует вход по PAT. */
  function publishToRepo() {
    if (!L()) return status('Модуль лиги не загружен', true);
    var token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) return status('Для публикации войдите токеном GitHub в разделе публикации ниже', true);
    var btn = $('sub-publish');
    btn.disabled = true;
    var cfg = L().REPO_CONFIG;
    var headers = Object.assign({ 'Content-Type': 'application/json' }, apiHeaders());
    function existingNames(folder) {
      var api = 'https://api.github.com/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + folder + '?ref=' + cfg.branch;
      return fetch(api, { headers: apiHeaders() }).then(function (r) {
        if (r.status === 404) return [];
        if (!r.ok) throw new Error('GitHub API: ' + r.status);
        return r.json();
      }).then(function (files) { return files.map(function (f) { return f.name; }); });
    }
    Promise.all([existingNames(cfg.submissionsPath), existingNames(cfg.reviewsPath)]).then(function (have) {
      var haveSubs = have[0], haveRevs = have[1], chain = Promise.resolve(), published = { subs: 0, revs: 0 };
      loadItems().forEach(function (s) {
        var name = 'sub-' + String(s.id).replace(/[^\w-]+/g, '_') + '.json';
        if (haveSubs.indexOf(name) !== -1) return;
        chain = chain.then(function () { return putJson(cfg.submissionsPath, name, s, 'студенческая работа ' + name); }).then(function () { published.subs++; });
      });
      L().reviews().forEach(function (r) {
        var name = 'rev-' + String(r.id).replace(/[^\w-]+/g, '_') + '.json';
        if (haveRevs.indexOf(name) !== -1) return;
        chain = chain.then(function () { return putJson(cfg.reviewsPath, name, r, 'рецензия ' + name); }).then(function () { published.revs++; });
      });
      return chain.then(function () { return published; });
    }).then(function (published) {
      status('Опубликовано в репозитории: работ ' + published.subs + ', рецензий ' + published.revs + ' — группа может подтянуть их кнопкой «загрузить из репозитория»');
    }).catch(function (err) { status(err.message, true); })
      .finally(function () { btn.disabled = false; });
  }

  /* ----------------------------- Ордера на награды (биржа привилегий) ----------------------------- */
  var REWARD_TITLES = {
    'hint': 'подсказка преподавателя', 'board-pass': 'час без доски', 'deadline': 'дедлайн +1 день',
    'point-wipe': 'не ставить точку', 'rescue': 'спасательная круглая', 'topic-first': 'первый выбор темы',
    'grade-plus': '+1 балл к четвертной'
  };
  function renderClaims() {
    var tbody = $('claims-tbody');
    if (!tbody || !L()) return;
    var list = L().claims().slice().sort(function (a, b) { return (b.at || '').localeCompare(a.at || ''); });
    var count = $('claims-count');
    if (count) count.textContent = list.filter(function (c) { return c.status === 'local'; }).length;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="sub-empty">ордеров нет: студенты обменивают неткоины на stands/rewards.html, ордера приходят в бандлах лиги</td></tr>';
      return;
    }
    var rewards = L().REWARDS || {};
    tbody.innerHTML = list.map(function (c) {
      var statusLabel = c.status === 'approved' ? 'выдано ✓'
        : c.status === 'rejected' ? 'отклонено'
        : c.status === 'refunded' ? 'монеты возвращены'
        : c.status === 'cancelled' ? 'отменён студентом'
        : 'ждёт подтверждения';
      var actions = c.status === 'local'
        ? '<button class="btn btn--sm" type="button" data-clm-ok="' + esc(c.id) + '">выдать</button> ' +
          '<button class="btn btn--sm btn-ghost" type="button" data-clm-no="' + esc(c.id) + '">отклонить</button>'
        : '<span class="mono-note">решение принято</span>';
      return '<tr>' +
        '<td><strong>' + esc(c.handle || '—') + '</strong></td>' +
        '<td>' + esc((rewards[c.rewardId] || REWARD_TITLES[c.rewardId] || {}).title || c.rewardId) + '</td>' +
        '<td class="mono-note">' + fmtDate(c.at) + '</td>' +
        '<td class="mono">' + esc(statusLabel) + '</td>' +
        '<td class="sub-actions">' + actions + '</td></tr>';
    }).join('');
  }

  /* ----------------------------- Ордера Серверной лаборатории (ops-бандлы) ----------------------------- */
  var OPS_REWARD_TITLES = {
    'ticket-pick': 'первый выбор заявки', 'mentor-hint': 'подсказка наставника',
    'deadline-plus': '+1 день на задачу проекта', 'point-wipe': 'не ставить точку',
    'standby-skip': 'выход из дежурства', 'rescue': 'спасательная круглая',
    'grade-plus': '+1 балл к четвертной'
  };
  function renderOpsClaims() {
    var tbody = $('ops-claims-tbody');
    if (!tbody || !O()) return;
    var catalog = O().REWARDS_OPS || {};
    var list = O().opsClaims().slice().sort(function (a, b) { return (b.at || '').localeCompare(a.at || ''); });
    var count = $('ops-claims-count');
    if (count) count.textContent = list.filter(function (c) { return c.status === 'local'; }).length;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="sub-empty">ордеров нет: студенты обменивают неткоины эксплуатации на stands/ops/rewards.html, ордера приходят в ops-бандлах</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (c) {
      var statusLabel = c.status === 'approved' ? 'выдано ✓'
        : c.status === 'rejected' ? 'отклонено'
        : c.status === 'refunded' ? 'монеты возвращены'
        : c.status === 'cancelled' ? 'отменён студентом'
        : 'ждёт подтверждения';
      var actions = c.status === 'local'
        ? '<button class="btn btn--sm" type="button" data-oclm-ok="' + esc(c.id) + '">выдать</button> ' +
          '<button class="btn btn--sm btn-ghost" type="button" data-oclm-no="' + esc(c.id) + '">отклонить</button>'
        : '<span class="mono-note">решение принято</span>';
      var title = (catalog[c.rewardId] || OPS_REWARD_TITLES[c.rewardId] || {}).title || c.rewardId;
      return '<tr>' +
        '<td><strong>' + esc(c.handle || '—') + '</strong></td>' +
        '<td>' + esc(title) + '</td>' +
        '<td class="mono-note">' + fmtDate(c.at) + '</td>' +
        '<td class="mono">' + esc(statusLabel) + '</td>' +
        '<td class="sub-actions">' + actions + '</td></tr>';
    }).join('');
  }

  /* ----------------------------- Ордера Офисной лаборатории (office-бандлы) ----------------------------- */
  var OFFICE_REWARD_TITLES = {
    'template-kit': 'шаблон-помощник', 'mentor-hint': 'подсказка наставника',
    'deadline-plus': '+1 день на работу проекта', 'point-wipe': 'не ставить точку',
    'fast-review': 'проверка вне очереди', 'rescue': 'спасательная круглая',
    'grade-plus': '+1 балл к четвертной'
  };
  function renderOfficeClaims() {
    var tbody = $('office-claims-tbody');
    if (!tbody || !F()) return;
    var catalog = F().REWARDS_OFFICE || {};
    var list = F().claims().slice().sort(function (a, b) { return (b.at || '').localeCompare(a.at || ''); });
    var count = $('office-claims-count');
    if (count) count.textContent = list.filter(function (c) { return c.status === 'local'; }).length;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="sub-empty">ордеров нет: студенты обменивают неткоины бюро на stands/office/rewards.html, ордера приходят в office-бандлах</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (c) {
      var statusLabel = c.status === 'approved' ? 'выдано ✓'
        : c.status === 'rejected' ? 'отклонено'
        : c.status === 'refunded' ? 'монеты возвращены'
        : c.status === 'cancelled' ? 'отменён студентом'
        : 'ждёт подтверждения';
      var actions = c.status === 'local'
        ? '<button class="btn btn--sm" type="button" data-fclm-ok="' + esc(c.id) + '">выдать</button> ' +
          '<button class="btn btn--sm btn-ghost" type="button" data-fclm-no="' + esc(c.id) + '">отклонить</button>'
        : '<span class="mono-note">решение принято</span>';
      var title = (catalog[c.rewardId] || OFFICE_REWARD_TITLES[c.rewardId] || {}).title || c.rewardId;
      return '<tr>' +
        '<td><strong>' + esc(c.handle || '—') + '</strong></td>' +
        '<td>' + esc(title) + '</td>' +
        '<td class="mono-note">' + fmtDate(c.at) + '</td>' +
        '<td class="mono">' + esc(statusLabel) + '</td>' +
        '<td class="sub-actions">' + actions + '</td></tr>';
    }).join('');
  }

  /* ----------------------------- Публичный стенд лиги (standings/standings.json) ----------------------------- */
  function publishStandings() {
    if (!L()) return status('Модуль лиги не загружен', true);
    var token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) return status('Для публикации стенда войдите токеном GitHub в разделе публикации', true);
    var btn = $('standings-publish');
    btn.disabled = true;
    var snapshot = L().standingsSnapshot();
    /* Прогресс Серверной лаборатории (экипажи и операции) попадает в тот же стенд,
       если преподаватель входил в кабинет этой направления в этом браузере. */
    if (window.OPS && OPS.crewsSnapshot) {
      var dp = OPS.crewsSnapshot();
      if (dp.crews.length || dp.members.length) snapshot.datapolis = dp;
    }
    if (window.OFFICE && OFFICE.claims) {
      var offClaims = OFFICE.claims().filter(function (c) { return c.status !== 'cancelled'; })
        .map(function (c) { return { id: c.id, handle: c.handle, rewardId: c.rewardId, status: c.status, at: c.at }; });
      if (offClaims.length) snapshot.office = { claims: offClaims };
    }
    putJson('standings', 'standings.json', snapshot, 'стенд лиги: рейтинг и ордера (без персональных данных)')
      .then(function () {
        status('Стенд опубликован: Сетевая лаборатория ' + snapshot.setpolis.members.length + ' участников, ' +
          snapshot.claims.length + ' ордеров' + (snapshot.datapolis ? ', Серверная лаборатория: ' + snapshot.datapolis.crews.length + ' экипажей' : '') +
          ' — группа видит рейтинг на страницах лиги, команд и биржи');
        renderClaims();
      })
      .catch(function (err) { status(err.message, true); })
      .finally(function () { btn.disabled = false; });
  }
  function downloadStandings() {
    if (!L()) return status('Модуль лиги не загружен', true);
    var snapshot = L().standingsSnapshot();
    var blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'standings.json';
    document.body.appendChild(a); a.click(); a.remove();
    status('Снимок стенда скачан — можно закоммитить в standings/standings.json вручную');
  }

  /* ----------------------------- Инициализация ----------------------------- */
  function init() {
    if (!$('submissions-card')) return;
    render();
    renderPresence();
    renderClaims();
    renderOpsClaims();
    renderOfficeClaims();

    // Живые обновления из других вкладок того же браузера (без перезагрузки)
    window.addEventListener('storage', function (e) {
      if (!e.key) return;
      if (L() && (e.key === L().KEYS.submissions || e.key === L().KEYS.reviews)) render();
      if (L() && e.key === L().KEYS.presence) renderPresence();
      if (L() && e.key === L().KEYS.claims) renderClaims();
      if (O() && e.key === O().KEYS.claims) renderOpsClaims();
      if (F() && e.key === F().KEYS.claims) renderOfficeClaims();
    });
    // Периодическое обновление только presence-блока
    setInterval(renderPresence, 20000);

    $('presence-refresh').addEventListener('click', function () {
      renderPresence();
      status('Список онлайн-сессий обновлен без перезагрузки страницы');
    });

    $('sub-import').addEventListener('change', function (e) {
      var files = [].slice.call(e.target.files || []);
      var errors = [];
      var parts = [];
      Promise.all(files.map(function (f) {
        return f.text().then(function (txt) {
          try { return JSON.parse(txt); } catch (err) { errors.push('Не удалось разобрать ' + f.name); return null; }
        }, function () { errors.push('Не удалось прочитать ' + f.name); return null; });
      })).then(function (parsed) {
        var bundles = [], opsBundles = [], officeBundles = [], submissions = [];
        parsed.filter(Boolean).forEach(function (item) {
          if (item && /^league-bundle\/[123]$/.test(item.schema)) bundles.push(item);
          else if (item && /^ops-bundle\/[123]$/.test(item.schema)) opsBundles.push(item);
          else if (item && /^office-bundle\/[12]$/.test(item.schema)) officeBundles.push(item);
          else if (Array.isArray(item)) submissions = submissions.concat(item);
          else submissions.push(item);
        });
        if (officeBundles.length) {
          if (!F()) { errors.push('Office-бандлы доступны после входа в бюро Офисной лаборатории в этом браузере'); }
          else {
            var offReport = { ledger: 0, claims: 0 };
            officeBundles.forEach(function (b) {
              try {
                var r = F().importBundle(b);
                offReport.ledger += r.ledger; offReport.claims += r.claims;
              } catch (err) { errors.push('Office-бандл отклонён: ' + err.message); }
            });
            renderOfficeClaims();
            parts.push('Принято office-бандлов: ' + officeBundles.length + ' (событий: ' + offReport.ledger + ', ордеров: ' + offReport.claims + ')');
          }
        }
        if (opsBundles.length) {
          if (!O()) { errors.push('Ops-бандлы доступны после входа в кабинет Серверной лаборатории в этом браузере'); }
          else {
            var opsReport = { ledger: 0, claims: 0 };
            opsBundles.forEach(function (b) {
              try {
                var r = O().importBundle(b);
                opsReport.ledger += r.ledger; opsReport.claims += r.claims;
              } catch (err) { errors.push('Ops-бандл отклонён: ' + err.message); }
            });
            renderOpsClaims();
            parts.push('Принято ops-бандлов: ' + opsBundles.length + ' (событий: ' + opsReport.ledger + ', ордеров: ' + opsReport.claims + ')');
          }
        }
        if (bundles.length) {
          if (!L()) { errors.push('Бандлы лиги доступны после создания профиля в этом браузере'); }
          else {
            var beforeSubs = L().submissions().length;
            bundles.forEach(function (b) {
              try { L().importBundle(b); } catch (err) { errors.push('Бандл отклонён: ' + err.message); }
            });
            var newSubs = L().submissions().length - beforeSubs;
            render();
            renderPresence();
            renderClaims();
            parts.push('Принято бандлов: ' + bundles.length + ', новых работ: ' + newSubs +
              ', сессий в presence: ' + L().listPresence(45000).length + ' (включая неактивные за 7 дней — в журнале лиги)');
          }
        }
        if (submissions.length) { addItems(submissions); parts.push('Импортировано работ из JSON: ' + submissions.length); }
        var summary = parts.join('; ');
        if (errors.length) summary = (summary ? summary + '; ' : '') + 'Ошибки: ' + errors.join('; ');
        if (!summary) status('В файлах не найдено ни работ, ни бандлов лиги', true);
        else status(summary, !parts.length);
      });
      e.target.value = '';
    });

    $('sub-code-go').addEventListener('click', function () {
      var ta = $('sub-code');
      if (acceptCodes(ta.value)) ta.value = '';
    });

    $('sub-export').addEventListener('click', function () {
      var items = loadItems();
      if (!items.length) return status('Нечего экспортировать', true);
      var blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'stands-submissions_' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      status('Экспортировано работ: ' + items.length);
    });

    $('sub-clear').addEventListener('click', function () {
      if (!loadItems().length) return;
      if (!confirm('Удалить все работы из этого браузера?')) return;
      saveItems([]); render(); status('Список работ очищен');
    });

    $('sub-repo').addEventListener('click', pullFromRepo);

    var publishBtn = $('sub-publish');
    if (publishBtn) publishBtn.addEventListener('click', publishToRepo);
    var stdPublish = $('standings-publish');
    if (stdPublish) stdPublish.addEventListener('click', publishStandings);
    var stdDownload = $('standings-download');
    if (stdDownload) stdDownload.addEventListener('click', downloadStandings);

    $('claims-tbody').addEventListener('click', function (e) {
      var okId = e.target.getAttribute && e.target.getAttribute('data-clm-ok');
      var noId = e.target.getAttribute && e.target.getAttribute('data-clm-no');
      if (okId && L()) { L().setClaimStatus(okId, 'approved'); renderClaims(); status('Ордер подтверждён: не забудьте выдать награду и опубликовать стенд лиги'); }
      if (noId && L()) { L().setClaimStatus(noId, 'rejected'); renderClaims(); status('Ордер отклонён: студент вернёт монеты кнопкой на бирже'); }
      var oOk = e.target.getAttribute && e.target.getAttribute('data-oclm-ok');
      var oNo = e.target.getAttribute && e.target.getAttribute('data-oclm-no');
      if (oOk && O()) { O().setOpsClaimStatus(oOk, 'approved'); renderOpsClaims(); status('Ордер Серверной лаборатории подтверждён: выдайте привилегию и опубликуйте стенд'); }
      if (oNo && O()) { O().setOpsClaimStatus(oNo, 'rejected'); renderOpsClaims(); status('Ордер Серверной лаборатории отклонён: студент вернёт монеты на бирже'); }
      var fOk = e.target.getAttribute && e.target.getAttribute('data-fclm-ok');
      var fNo = e.target.getAttribute && e.target.getAttribute('data-fclm-no');
      if (fOk && F()) { F().setClaimStatus(fOk, 'approved'); renderOfficeClaims(); status('Ордер Офисной лаборатории подтверждён: выдайте привилегию и опубликуйте стенд'); }
      if (fNo && F()) { F().setClaimStatus(fNo, 'rejected'); renderOfficeClaims(); status('Ордер Офисной лаборатории отклонён: студент вернёт монеты на бирже'); }
    });

    $('sub-search').addEventListener('input', function (e) { state.filterText = e.target.value; render(); });
    $('sub-filter-group').addEventListener('change', function (e) { state.filterGroup = e.target.value; render(); });
    $('sub-filter-stand').addEventListener('change', function (e) { state.filterStand = e.target.value; render(); });

    $('sub-tbody').addEventListener('click', function (e) {
      var openId = e.target.getAttribute && e.target.getAttribute('data-open');
      var delId = e.target.getAttribute && e.target.getAttribute('data-del');
      if (openId) openDetail(openId);
      if (delId) {
        if (!confirm('Удалить эту работу из списка?')) return;
        removeItem(delId); status('Работа удалена');
      }
    });

    $('sub-modal-close').addEventListener('click', function () { $('sub-modal').hidden = true; });
    $('sub-modal').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('sub-modal').hidden) $('sub-modal').hidden = true;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
