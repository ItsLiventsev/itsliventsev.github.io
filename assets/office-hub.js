/* ==========================================================================
   OFFICE HUB · бюро учебного направления «Офисная лаборатория»
   Профиль-гейт, ID-карта оператора ЭВМ, метрики работ, роадмап из четырёх
   фаз цикла «Понять → Сделать → Проверить → Разобрать» с мастерством по сдачам
   и лента наград. Прогресс изолирован
   ключами office-* и не пересекается с двумя другими направлениями.
   ========================================================================== */
(function () {
  'use strict';
  var $ = window.DOMKIT.$;  // общий хелпер: dom-kit.js
  var esc = window.DOMKIT.esc;  // единое экранирование: dom-kit.js
  var setMsg = window.DOMKIT.setMsg;  // общий статус: dom-kit.js
  function mascotSvg(id, size) { return window.MASCOTS ? MASCOTS.svg(id || 'fox', { size: size || 44, floating: false }) : ''; }

  /* Кнопки «Оформиться в бюро» ведут к форме, пока профиля нет, и в кабинет,
     когда он уже создан: иначе ссылка бьёт в скрытый #gate и клик выглядит
     как «ничего не произошло». */
  function syncCta(showDash) {
    var gateHref = '#gate', dashHref = '#dash';
    document.querySelectorAll('a[href="' + gateHref + '"], a[href="' + dashHref + '"]').forEach(function (a) {
      a.setAttribute('href', showDash ? dashHref : gateHref);
      if (a.classList.contains('hn-header-cta') || a.closest('.hn-mobile')) {
        if (!a.dataset.labelGate) a.dataset.labelGate = a.textContent.replace(/\s+/g, ' ').trim();
        a.textContent = showDash ? 'Мой кабинет' : a.dataset.labelGate;
      }
    });
  }

  /* Роадмап третьей направления — синхронизирован с id страниц работ.
     Четыре фазы цикла «Понять → Сделать → Проверить → Разобрать»;
     старое деление на пять спринтов схлопнуто, id и href работ не менялись. */
  var PHASES = {
    1: { title: 'Понять', note: 'коротко о сути работы и чек-лист: что должно получиться' },
    2: { title: 'Сделать', note: 'практика руками: документ, таблица, слайды, графика — артефакт готовой работы' },
    3: { title: 'Проверить', note: 'автотесты и чек-листы видят результат, а не самооценку' },
    4: { title: 'Разобрать', note: 'рефлексия: что получилось, что нет, что повторить' }
  };
  /* Маппинг старых спринтов (1–5) на фазы (1–4): 1→1, 2→2, 3→2, 4→3, 5→4 */
  var SPRINT_TO_PHASE = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
  function phaseOf(sprint) { return SPRINT_TO_PHASE[sprint] || 1; }
  var QUESTS = [
    { id: 'office-docs', sprint: 1, glyph: 'fox', title: 'Сложные текстовые документы', href: 'office-docs.html', format: 'практическая работа', hours: '4 ч' },
    { id: 'office-scan', sprint: 1, glyph: 'hedgehog', title: 'Сканированные документы и OCR', href: 'office-scan.html', format: 'практическая работа', hours: '4 ч' },
    { id: 'office-sheets', sprint: 2, glyph: 'otter', title: 'Таблицы и вычисления', href: 'office-sheets.html', format: 'практическая работа', hours: '5 ч' },
    { id: 'office-charts', sprint: 2, glyph: 'owl', title: 'Диаграммы и графики', href: 'office-charts.html', format: 'практическая работа', hours: '4 ч' },
    { id: 'office-slides', sprint: 3, glyph: 'raccoon', title: 'Презентации и слайд-шоу', href: 'office-slides.html', format: 'практическая работа', hours: '4 ч' },
    { id: 'office-animation', sprint: 3, glyph: 'cat', title: 'Анимация, графика и звук слайда', href: 'office-animation.html', format: 'практическая работа', hours: '4 ч' },
    { id: 'office-draw', sprint: 4, glyph: 'crab', title: 'Простые схемы и чертежи', href: 'office-draw.html', format: 'практическая работа', hours: '4 ч' },
    { id: 'office-db', sprint: 4, glyph: 'wolf', title: 'Работа с базами данных', href: 'office-db.html', format: 'практическая работа', hours: '5 ч' },
    { id: 'office-monitor', sprint: 5, glyph: 'owl', title: 'Мониторинг сетевой инфраструктуры', href: 'office-monitor.html', format: 'практическая работа', hours: '4 ч' },
    { id: 'office-web', sprint: 5, glyph: 'fox', title: 'Создание простого сайта', href: 'office-web.html', format: 'практическая работа', hours: '5 ч' }
  ];

  function mascotPicker(current) {
    var ids = ['fox', 'hedgehog', 'otter', 'owl', 'raccoon', 'cat', 'crab', 'wolf'];
    return '<div class="mascot-picker">' + ids.map(function (id) {
      return '<button type="button" class="mascot-opt' + (id === current ? ' is-selected' : '') + '" data-mascot="' + id + '" aria-label="' + id + '">' + mascotSvg(id, 40) + '</button>';
    }).join('') + '</div>';
  }

  function mastery(pid, labId) {
    var best = OFFICE.bestSubmission(pid, labId);
    if (!best) return { pct: 0, label: 'не начата', cls: 'is-soon' };
    var pct = best.result.score || 0;
    return pct >= 95 ? { pct: pct, label: 'сдана ' + pct + '%', cls: 'is-ready' } : { pct: pct, label: 'в работе ' + pct + '%', cls: 'is-run' };
  }

  function renderDashboard(p) {
    $('gate').hidden = true; $('dash').hidden = false; syncCta(true);
    var nameField = $('fp-name'), groupField = $('fp-group');
    if (nameField) nameField.textContent = p.name;
    if (groupField) groupField.textContent = p.group;
    OFFICE.dailyLogin(p.id);
    var t = OFFICE.totals(p.id);
    var subs = OFFICE.submissions().filter(function (s) { return s.student.id === p.id; });
    var done = QUESTS.filter(function (q) { return OFFICE.bestSubmission(p.id, q.id); }).length;
    var ready = QUESTS.filter(function (q) {
      var b = OFFICE.bestSubmission(p.id, q.id);
      return b && b.result.score >= 95;
    }).length;
    var avg = subs.length ? Math.round(subs.reduce(function (sum, s) { return sum + (s.result.score || 0); }, 0) / subs.length) : 0;

    $('id-card').innerHTML =
      '<div class="id-card-top">' + mascotSvg(p.mascotId, 64) +
      '<div><p class="id-handle">' + esc(OFFICE.handleFor(p).text) + '</p><p class="id-name">' + esc(p.name) + '</p>' +
      '<p class="id-group">' + esc(p.group) + ' · бюро Офисной лаборатории</p></div></div>' +
      '<div class="id-stats"><div class="id-collapse"><div class="id-stat"><b>' + t.level.level + '</b><span>уровень</span></div>' +
      '<div class="id-stat"><b>' + t.coins + ' ◈</b><span>неткоины</span></div>' +
      '<div class="id-stat"><b>' + done + '/' + QUESTS.length + '</b><span>работы</span></div></div></div>' +
      '<div class="id-level"><div class="id-collapse"><span class="xp-meta">' + esc(t.level.title) + ' · ' + t.xp + ' XP</span>' +
      '<div class="xp-bar"><i data-ws-value="' + t.level.progress + '"></i></div></div></div>';

    $('sla-grid').innerHTML = [
      ['работ открыто', QUESTS.length - done], ['работ сдано', done], ['на отлично (≥95%)', ready],
      ['средний балл, %', avg], ['неткоинов', t.coins], ['опыт, XP', t.xp]
    ].map(function (s) { return '<div class="sla-stat"><b>' + s[1] + '</b><span>' + s[0] + '</span></div>'; }).join('');

    var dutyDay = $('duty-day');
    if (dutyDay) dutyDay.textContent = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' });

    renderRoadmap(p);
    renderFeed(p);
  }

  function renderRoadmap(p) {
    var done = 0;
    var groups = Object.keys(PHASES).map(Number).sort().map(function (ph) {
      var rows = QUESTS.filter(function (q) { return phaseOf(q.sprint) === ph; }).map(function (q) {
        var mst = mastery(p.id, q.id);
        if (mst.pct >= 95) done++;
        return '<a class="quest-card" href="' + q.href + '">' +
          '<div class="quest-glyph">' + mascotSvg(q.glyph, 42) + '</div>' +
          '<div><h3>' + esc(q.title) + '</h3><p><span class="os-tag">' + esc(q.format) + '</span></p>' +
          '<div class="quest-progress"><i data-ws-value="' + mst.pct + '"></i></div></div>' +
          '<div class="quest-side"><span class="flat-badge ' + mst.cls + '">' + mst.label + '</span>' +
          '<span class="flat-badge">' + esc(q.hours) + '</span></div></a>';
      }).join('');
      return '<div class="sprint-group"><div class="sprint-head"><h3>фаза ' + ph + ' · ' + esc(PHASES[ph].title) + '</h3>' +
        '<span class="sprint-meta">' + esc(PHASES[ph].note) + '</span><span class="sprint-line"></span></div>' + rows + '</div>';
    }).join('');
    var overall = Math.round(done / QUESTS.length * 100);
    $('roadmap').innerHTML = '<div class="roadmap-overview"><div><strong>роадмап бюро</strong>' +
      '<p class="admin-hint">Четыре фазы от сложного документа до простого сайта: понять → сделать → проверить → разобрать. Приложения: LibreOffice и Microsoft Office, пара работ — с сетевыми инструментами. Формат у всех десяти работ общий — практическая работа оператора ЭВМ на 4–5 часов.</p></div>' +
      '<div class="roadmap-meter"><span class="xp-meta">' + done + ' из ' + QUESTS.length + ' · ' + overall + '%</span><div class="xp-bar"><i data-ws-value="' + overall + '"></i></div></div></div>' + groups;
  }

  function renderFeed(p) {
    var events = OFFICE.ledger().filter(function (e) { return e.profileId === p.id; })
      .sort(function (a, b) { return (b.at || '').localeCompare(a.at || ''); }).slice(0, 8);
    $('feed').innerHTML = events.length ? '<ul class="feed-list">' + events.map(function (e) {
      var d = new Date(e.at);
      var work = e.standId ? QUESTS.filter(function (q) { return q.id === e.standId; })[0] : null;
      var when = isNaN(d.getTime()) ? '' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + ', ' +
        d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      return '<li class="feed-item">' +
        '<span class="feed-type">+' + (e.xp || 0) + ' XP</span>' +
        '<span class="feed-main"><span class="feed-note">' + esc(e.note || e.type || 'начисление') + '</span>' +
        (work ? '<span class="feed-work">' + esc(work.title) + '</span>' : '') + '</span>' +
        (when ? '<time class="feed-date" datetime="' + esc(e.at || '') + '">' + esc(when) + '</time>' : '') +
        '</li>';
    }).join('') + '</ul>' : '<div class="rv-empty rv-empty--mascot">' + mascotSvg('fox', 44) + '<span>лента пуста: откройте первую работу бюро</span></div>';
  }

  function init() {
    if (typeof OFFICE === 'undefined') return;
    var form = $('gate-form'), gate = $('gate'), dash = $('dash');
    var picked = 'fox';
    function mountPicker(cur) {
      $('mascot-host').innerHTML = mascotPicker(cur);
      $('mascot-host').querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          picked = b.dataset.mascot;
          $('mascot-host').querySelectorAll('button').forEach(function (x) { x.classList.toggle('is-selected', x === b); });
        });
      });
    }
    var existing = OFFICE.getProfile();
    if (existing && existing.name) { renderDashboard(existing); }
    else { gate.hidden = false; mountPicker(picked); }
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href="#gate"]') : null;
      if (!a) return;
      setTimeout(function () { var first = $('p-name'); if (first) first.focus({ preventScroll: true }); }, 80);
    });

    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('p-name').value.trim(), group = $('p-group').value.trim();
      if (!name || !group) { setMsg($('gate-msg'), 'Заполните ФИО и учебную группу.', 'bad'); return; }
      var p = OFFICE.ensureProfile(name, group, picked);
      /* Возврат к работе, с которой пришёл гейт: только локальный html-файл */
      var back = null;
      try {
        var r = new URLSearchParams(location.search).get('return');
        if (r && /^[\w.-]+\.html$/.test(r)) back = r;
      } catch (err) {}
      if (back) { location.href = back; return; }
      renderDashboard(p);
    });
    var changeBtn = $('profile-change');
    if (changeBtn) changeBtn.addEventListener('click', function () {
      var p = OFFICE.getProfile();
      var name = prompt('ФИО', p.name), group = prompt('Учебная группа', p.group);
      if (name && group && name.trim() && group.trim()) { OFFICE.updateProfile({ name: name.trim(), group: group.trim() }); renderDashboard(OFFICE.getProfile()); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
