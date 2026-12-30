/* ==========================================================================
   LAB KIT · движок лабораторных работ практики ПМ.01
   Страница лабораторной — статический HTML со встроенным JSON (#lab-data).
   Движок рисует бриф, теорию, справочник команд (Cisco/Linux), чек-лист задач,
   ситуационную задачу, контрольный тест и блок рефлексии. Прогресс хранится
   в localStorage, завершённая работа превращается в stands-submission/2 и
   попадает в общий прогресс лиги (XP, квесты, матрица навыков). Без сервера.
   ========================================================================== */
(function () {
  'use strict';

  var $ = window.DOMKIT.$;  // общий хелпер: dom-kit.js
  var esc = window.DOMKIT.esc;  // единое экранирование: dom-kit.js
  function nowISO() { return new Date().toISOString(); }
  function uid() { return 'lab-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }

  var STORE = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  var storageWarned = false;
  function warnStorage() {
    if (storageWarned) return;
    storageWarned = true;
    var host = document.getElementById('main-content') || document.body;
    if (!host) return;
    var box = document.createElement('div');
    box.className = 'st-init-error';
    box.setAttribute('role', 'alert');
    box.textContent = 'прогресс не сохраняется — хранилище недоступно (приватный режим или переполнено). Отметки и тест работают, но после перезагрузки могут пропасть.';
    host.insertBefore(box, host.firstChild);
  }

  function showBootError(name, err) {
    if (window && window.console) console.error('[lab-kit] ' + name + ':', err);
    var host = document.getElementById('main-content') || document.body;
    if (!host) return;
    var box = document.createElement('div');
    box.className = 'st-init-error';
    box.setAttribute('role', 'alert');
    box.innerHTML = '<strong>модуль «' + name + '» запустился с ошибкой.</strong>' +
      '<span>Сохранение работает; обновите страницу. Если повторяется — текст из консоли (F12) преподавателю.</span>';
    host.insertBefore(box, host.firstChild);
  }


  /* Плашка «режим чтения» свёрстана статически (scripts/build-lab-static.js) и
     скрыта: показываем её только когда профиля нет, чтобы вошедшему студенту
     не объяснять то, что ему уже не нужно. */
  function revealReadOnly() {
    var note = document.querySelector('[data-lab-readonly-note]');
    if (note) note.hidden = false;
    var actions = document.querySelector('.hn-hero-actions');
    if (actions && !actions.querySelector('[data-lab-pass-cta]')) {
      var file = location.pathname.split('/').pop() || '';
      var a = document.createElement('a');
      a.className = 'btn btn--primary btn--lg';
      a.setAttribute('data-lab-pass-cta', '');
      a.href = 'setpolis.html?return=' + encodeURIComponent(file);
      a.textContent = 'Получить пропуск и пройти с проверкой';
      actions.insertBefore(a, actions.firstChild);
      var prev = actions.querySelector('.btn--primary:not([data-lab-pass-cta])');
      if (prev) { prev.classList.remove('btn--primary'); prev.classList.add('btn--ghost'); }
    }
  }

  /* Вошедшему студенту движок рисует интерактив — статический текст той же
     работы на экране был бы дублем. Прячем его только здесь, после успешного
     рендера: если движок упал или профиля нет, страница остаётся читаемой. */
  function dropStatic() {
    var block = document.querySelector('[data-lab-static]');
    if (block) block.hidden = true;
  }

  function boot() {
    var node = $('lab-data');
    if (!node || typeof LEAGUE === 'undefined') return;
    var cfg;
    try { cfg = JSON.parse(node.textContent); }
    catch (e) { showBootError('данные лабораторной', e); return; }

    /* Фазы цикла «Понять → Сделать → Проверить → Разобрать»: старые спринты (1–5)
       схлопнуты в четыре фазы. id и href работ не менялись. */
    var SPRINT_TO_PHASE = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
    var PHASE_TITLE = { 1: 'Понять', 2: 'Сделать', 3: 'Проверить', 4: 'Разобрать' };
    function phaseOf(sprint) { return SPRINT_TO_PHASE[sprint] || 1; }

    /* Без профиля страница остаётся читаемой: текст работы уже свёрстан
       статически (scripts/build-lab-static.js), интерактив подключается после
       входа, а прогресс появляется в кабинете. Раньше здесь стоял location.href
       на кабинет — и читатель из поиска оказывался на другой странице вместо
       лабораторной, а робот видел редирект вместо контента. */
    var profile = LEAGUE.getProfile();
    var readOnly = !profile || !profile.name;
    /* Режим чтения: статический текст работы остаётся на странице, а интерактив
       (прогресс, тест, сдача) не дублирует его сверху вторым экземпляром. */
    if (readOnly) { revealReadOnly(); return; }
    var fpName = $('fp-name'), fpGroup = $('fp-group');
    if (fpName) fpName.textContent = profile.name;
    if (fpGroup) fpGroup.textContent = LEAGUE.handleFor ? LEAGUE.handleFor(profile).text : (profile.group || '');

    /* presence-пульс: студент виден в лиге на этой лабораторной.
       Сбой presence не должен убивать рендер всей лабораторной. */
    try {
      (function startPresence() {
        var beat = function () { LEAGUE.heartbeat(profile, cfg.id); };
        beat();
        setInterval(beat, 15000);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) beat(); });
        window.addEventListener('beforeunload', beat);
      })();
    } catch (e) { if (window && window.console) console.warn('[lab-kit] presence:', e); }

    try {
    var key = 'labkit:' + cfg.id;
    var state = STORE.get(key, { tasks: {}, quiz: { answers: {}, done: false, correct: 0 }, reflection: {}, finished: false });
    if (!state.tasks) state.tasks = {};
    if (!state.quiz) state.quiz = { answers: {}, done: false, correct: 0 };
    if (!state.reflection) state.reflection = {};
    var submitting = false;

    function save() { if (!STORE.set(key, state)) warnStorage(); }

    /* ----------------------------- Шапка-прогресс ----------------------------- */
    function renderProgress() {
      var total = cfg.tasks.length;
      var done = cfg.tasks.filter(function (t) { return state.tasks[t.id]; }).length;
      var pct = Math.round(done / total * 100);
      var bar = $('lk-progress-bar');
      if (bar) bar.style.setProperty('--p', pct / 100);
      var label = $('lk-progress-label');
      if (label) label.textContent = done + ' из ' + total + ' задач · ' + pct + '%';
      var chip = $('lk-sprint-chip');
      if (chip) { var ph = phaseOf(cfg.sprint); chip.textContent = 'фаза ' + ph + ' · ' + PHASE_TITLE[ph]; }
      return { done: done, total: total, pct: pct };
    }

    /* ----------------------------- Бриф с маскотом ----------------------------- */
    function briefHtml() {
      var svg = window.MASCOTS ? MASCOTS.svg(cfg.mascot || 'fox', { size: 56, floating: true }) : '';
      return '<section class="lab-panel lab-brief">' +
        '<div class="mc-speech">' +
          '<div class="mc-speech-avatar">' + svg + '</div>' +
          '<div class="mc-bubble">' +
            '<p class="mc-who">' + esc(cfg.who || 'Куратор практики') + '</p>' +
            '<p class="mc-text">' + cfg.story + '</p>' +
          '</div>' +
        '</div>' +
      '</section>';
    }

    /* ----------------------------- Теория ----------------------------- */
    function theoryHtml() {
      if (!cfg.theory || !cfg.theory.length) return '';
      return '<section class="lab-panel" id="lk-theory"><div class="lp-head"><h2>теория и опорные конспекты</h2>' +
        '<span class="flat-badge">индивидуально</span></div><div class="lp-body lab-theory">' +
        cfg.theory.map(function (b, i) {
          return '<article class="theory-block">' +
            '<h3><span class="theory-num">' + String(i + 1).padStart(2, '0') + '</span> ' + esc(b.h) + '</h3>' +
            '<p>' + b.p + '</p>' +
            (b.code ? '<pre class="lab-codeblock"><code>' + esc(b.code) + '</code></pre>' : '') +
            (b.note ? '<p class="lab-note"><svg class="ui-icon" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#flag"></use></svg> ' + esc(b.note) + '</p>' : '') +
          '</article>';
        }).join('') +
      '</div></section>';
    }

    /* ----------------------------- Справочник команд ----------------------------- */
    function commandsHtml() {
      if (!cfg.commands || !cfg.commands.length) return '';
      return '<section class="lab-panel" id="lk-commands"><div class="lp-head"><span>шпаргалка команд</span>' +
        '<span class="flat-badge is-run">Cisco · Linux</span></div><div class="lp-body">' +
        '<div class="cmd-duo">' +
          '<div class="cmd-col"><h4>Cisco IOS / Packet Tracer</h4>' +
            cfg.commands.map(function (c) {
              return '<div class="cmd-row"><code>' + esc(c.cisco || '—') + '</code><span>' + esc(c.what) + '</span></div>';
            }).join('') +
          '</div>' +
          '<div class="cmd-col"><h4>ALT Linux / FRR</h4>' +
            cfg.commands.map(function (c) {
              return '<div class="cmd-row"><code>' + esc(c.linux || '—') + '</code><span>' + esc(c.what) + '</span></div>';
            }).join('') +
          '</div>' +
        '</div></div></section>';
    }

    /* ----------------------------- Чек-лист задач ----------------------------- */
    function tasksHtml() {
      return '<section class="lab-panel" id="lk-tasks"><div class="lp-head"><span>бэклог задач лабораторной</span>' +
        '<span class="flat-badge" id="lk-task-chip"></span></div><div class="lp-body">' +
        '<p class="admin-hint">Отмечайте задачу только после того, как реально выполнили её на оборудовании, в Packet Tracer или на виртуальной машине. Честность прогресса — главное правило практики.</p>' +
        '<div class="task-list">' +
        cfg.tasks.map(function (t, i) {
          var on = !!state.tasks[t.id];
          return '<label class="task-item' + (on ? ' is-done' : '') + '">' +
            '<input type="checkbox" data-task="' + esc(t.id) + '"' + (on ? ' checked' : '') + '>' +
            '<span class="task-body"><span class="task-title"><span class="task-num">' + String(i + 1).padStart(2, '0') + '</span> ' + esc(t.text) + '</span>' +
            (t.hint ? '<span class="task-hint">' + esc(t.hint) + '</span>' : '') +
            '</span></label>';
        }).join('') +
        '</div></div></section>';
    }

    /* ----------------------------- Ситуационная задача ----------------------------- */
    function situationalHtml() {
      if (!cfg.situational) return '';
      return '<section class="lab-panel" id="lk-situational"><div class="lp-head"><span>ситуационная задача · кейс</span>' +
        '<span class="flat-badge is-soon">мозговой штурм</span></div><div class="lp-body">' +
        '<p>' + cfg.situational.text + '</p>' +
        (cfg.situational.deliverables ? '<ul class="submit-channels">' +
          cfg.situational.deliverables.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' : '') +
        '<textarea class="flat-input lab-solution" id="lk-solution" rows="4" placeholder="Зафиксируйте решение: команды, схему, выводы — это часть вашей сдачи">' + esc(state.solution || '') + '</textarea>' +
        '</div></section>';
    }

    /* ----------------------------- Контрольный тест ----------------------------- */
    function quizHtml() {
      if (!cfg.quiz || !cfg.quiz.length) return '';
      return '<section class="lab-panel" id="lk-quiz"><div class="lp-head"><span>контрольный тест · ' + cfg.quiz.length + ' вопросов</span>' +
        '<span class="flat-badge">самопроверка</span></div><div class="lp-body"><div id="lk-quiz-box"></div></div></section>';
    }

    function renderQuiz() {
      var box = $('lk-quiz-box');
      if (!box) return;
      box.innerHTML = cfg.quiz.map(function (item, qi) {
        var opts = item.options.map(function (opt, oi) {
          var cls = 'q-opt';
          if (state.quiz.done) {
            if (oi === item.answer) cls += ' is-ok';
            else if (state.quiz.answers[qi] === oi) cls += ' is-bad';
          }
          return '<label class="' + cls + '"><input type="radio" name="lkq' + qi + '" value="' + oi + '"' +
            (state.quiz.answers[qi] === oi ? ' checked' : '') + (state.quiz.done ? ' disabled' : '') + '><span>' + esc(opt) + '</span></label>';
        }).join('');
        var verdict = '', explain = '';
        if (state.quiz.done) {
          var chosen = state.quiz.answers[qi];
          var answered = chosen != null;
          var isCorrect = answered && chosen === item.answer;
          var vCls = !answered ? 'is-warn' : isCorrect ? 'is-ok' : 'is-bad';
          var vText = !answered ? 'без ответа' : isCorrect ? 'верно' : 'неверно';
          verdict = '<p class="q-verdict ' + vCls + '"><span class="q-verdict-badge">' + vText + '</span>' +
            (isCorrect ? '' : ' правильный ответ: <strong>' + esc(item.options[item.answer]) + '</strong>') + '</p>';
          explain = '<p class="q-explain">' + esc(item.explain) + '</p>';
        }
        return '<div class="q-item"><p class="q-title"><span class="q-num">' + String(qi + 1).padStart(2, '0') + '</span> ' + esc(item.q) + '</p>' +
          '<div class="q-opts">' + opts + '</div>' + verdict + explain + '</div>';
      }).join('') +
      '<div class="q-actions"><button class="btn btn--secondary btn--sm" type="button" id="lk-quiz-check"' + (state.quiz.done ? ' hidden' : '') + '>проверить ответы</button>' +
      '<button class="btn btn--ghost btn--sm" type="button" id="lk-quiz-reset"' + (state.quiz.done ? '' : ' hidden') + '>пройти заново</button>' +
      '<span class="q-score" id="lk-quiz-score" role="status"></span></div>';

      box.querySelectorAll('input[type="radio"]').forEach(function (radio) {
        radio.addEventListener('change', function () {
          var qi = Number(radio.closest('.q-item').querySelector('.q-num').textContent) - 1;
          state.quiz.answers[qi] = Number(radio.value);
          save();
        });
      });
      $('lk-quiz-check').addEventListener('click', function () {
        var correct = 0;
        cfg.quiz.forEach(function (item, qi) { if (state.quiz.answers[qi] === item.answer) correct++; });
        state.quiz.correct = correct;
        state.quiz.done = true;
        save(); renderQuiz(); setQuizScore(); syncFinishBtn(computeScore(renderProgress()));
      });
      $('lk-quiz-reset').addEventListener('click', function () {
        state.quiz = { answers: {}, done: false, correct: 0 };
        save(); renderQuiz(); setQuizScore(); syncFinishBtn(computeScore(renderProgress()));
      });
      setQuizScore();
    }
    function setQuizScore() {
      var el = $('lk-quiz-score');
      if (!el) return;
      el.textContent = state.quiz.done
        ? 'результат: ' + state.quiz.correct + '/' + cfg.quiz.length + (state.quiz.correct === cfg.quiz.length ? ' · все верно' : '')
        : 'ответьте на все вопросы';
      el.className = 'q-score' + (state.quiz.done && state.quiz.correct === cfg.quiz.length ? ' is-ok' : state.quiz.done ? ' is-bad' : '');
    }

    /* ----------------------------- Рефлексия ----------------------------- */
    function reflectionHtml() {
      if (!cfg.reflection || !cfg.reflection.length) return '';
      return '<section class="lab-panel" id="lk-reflection"><div class="lp-head"><span>рефлексия · ван-он-ван с собой</span>' +
        '<span class="flat-badge is-run">2 минуты</span></div><div class="lp-body">' +
        '<p class="admin-hint">Короткая рефлексия после практики закрепляет результат лучше повторного чтения. Ответы видны только вам.</p>' +
        cfg.reflection.map(function (q, i) {
          return '<div class="reflect-item"><label for="lk-rf' + i + '">' + esc(q) + '</label>' +
            '<textarea class="flat-input" id="lk-rf' + i + '" rows="2" data-rf="' + i + '">' + esc(state.reflection[i] || '') + '</textarea></div>';
        }).join('') +
        '<div class="plus-minus"><div><strong>плюсы</strong><textarea class="flat-input" rows="2" data-rf="plus" placeholder="что получилось хорошо">' + esc(state.reflection.plus || '') + '</textarea></div>' +
        '<div><strong>минусы · точки роста</strong><textarea class="flat-input" rows="2" data-rf="minus" placeholder="что улучшить в следующий раз">' + esc(state.reflection.minus || '') + '</textarea></div></div>' +
        '</div></section>';
    }

    /* ----------------------------- Сдача ----------------------------- */
    var LAB_ORDER = ['lab-ios-basics', 'lab-alt-basics', 'lab-ip-subnet', 'lab-cabling', 'switch-ovs',
      'lab-vlan-cisco', 'lab-intervlan', 'lab-static-cisco', 'lab-frr', 'lab-nat-firewall',
      'dhcp-alt', 'lab-ssh-sudo', 'lab-dns-bind', 'lab-netdoc', 'lab-final'];
    function labHref(id) {
      return (id === 'switch-ovs' || id === 'dhcp-alt' ? id + '.html' : id + '.html');
    }
    function labNavHtml() {
      var idx = LAB_ORDER.indexOf(cfg.id);
      var prev = idx > 0 ? LAB_ORDER[idx - 1] : null;
      var next = idx >= 0 && idx < LAB_ORDER.length - 1 ? LAB_ORDER[idx + 1] : null;
      var out = '<nav class="lab-nav" aria-label="Соседние работы">';
      if (prev) out += '<a class="btn btn--ghost btn--sm" href="' + labHref(prev) + '">← Предыдущая работа</a>';
      if (next) out += '<a class="btn btn--ghost btn--sm" href="' + labHref(next) + '">Следующая работа →</a>';
      out += '<a class="btn btn--ghost btn--sm" href="setpolis.html#cab-quests">К роадмапу</a></nav>';
      return out;
    }
    function finishHtml() {
      var idx = LAB_ORDER.indexOf(cfg.id);
      var next = idx >= 0 && idx < LAB_ORDER.length - 1 ? LAB_ORDER[idx + 1] : null;
      var links = next
        ? '<a class="btn btn--secondary btn--sm" href="' + labHref(next) + '">Следующая работа →</a> <a class="btn btn--ghost btn--sm" href="setpolis.html#cab-quests">Вернуться к роадмапу</a>'
        : '<a class="btn btn--secondary btn--sm" href="setpolis.html#cab-quests">Вернуться к роадмапу</a> <a class="btn btn--ghost btn--sm" href="league.html">Посмотреть лигу</a>';
      return '<section class="lab-panel lab-finish" id="lk-finish"><div class="lp-body finish-body">' +
        '<p class="admin-hint">Сдача засчитается, когда отмечены все задачи и пройден тест. Результат уйдёт в вашу историю и повлияет на уровень, неткоины и матрицу навыков.</p>' +
        '<button class="btn btn--secondary btn--sm" id="lk-finish-btn" type="button">сдать лабораторную ↓</button>' +
        '<p class="lab-finish-msg" id="lk-finish-msg" role="status"></p>' +
        '<p class="lab-finish-next" id="lk-finish-next">' + links + '</p>' +
        '</div></section>';
    }

    function computeScore(progress) {
      var taskPart = progress.total ? progress.done / progress.total * 70 : 0;
      var quizPart = cfg.quiz && cfg.quiz.length ? (state.quiz.correct / cfg.quiz.length) * 30 : 30;
      return Math.round(taskPart + quizPart);
    }

    function syncFinishBtn(score) {
      var btn0 = $('lk-finish-btn');
      if (!btn0) return;
      if (submitting) { btn0.disabled = true; btn0.textContent = 'отправляю…'; return; }
      if (score >= 100 && state.finished) { btn0.disabled = true; btn0.textContent = 'сдано на 100% ✓'; }
      else if (state.finished) { btn0.disabled = false; btn0.textContent = 'обновить сдачу ↻'; }
      else { btn0.disabled = false; btn0.textContent = 'сдать лабораторную ↓'; }
    }

    function finishSignature(score) {
      var rf = {};
      Object.keys(state.reflection || {}).sort().forEach(function (k) { rf[k] = state.reflection[k]; });
      return JSON.stringify([
        score,
        cfg.tasks.map(function (t) { return !!state.tasks[t.id]; }),
        state.quiz.done ? state.quiz.correct : null,
        state.quiz.answers || {},
        state.solution || '',
        rf
      ]);
    }

    function bindFinish(progress) {
      var btn = $('lk-finish-btn');
      if (!btn) return;
      btn.addEventListener('click', function () {
        if (submitting) return;
        var p = renderProgress();
        var missing = p.total - p.done;
        if (missing > 0) { $('lk-finish-msg').textContent = 'Осталось задач: ' + missing + ' — отметьте выполненные в бэклоге.'; return; }
        if (cfg.quiz && cfg.quiz.length && !state.quiz.done) { $('lk-finish-msg').textContent = 'Сначала пройдите контрольный тест.'; return; }
        var score = computeScore(p);
        var signature = finishSignature(score);
        if (state.finished && state.lastSignature === signature) {
          $('lk-finish-msg').textContent = 'С прошлой сдачи ничего не изменилось: отметки, тест и решение те же. Внесите изменения и отправьте доработку заново.';
          return;
        }
        submitting = true;
        syncFinishBtn(score);
        try {
          var checks = cfg.tasks.map(function (t) { return { id: t.id, ok: !!state.tasks[t.id], title: t.text, hint: t.hint || '' }; });
          var submission = {
            id: uid(),
            schema: 'stands-submission/2',
            standId: cfg.id,
            standTitle: cfg.title,
            student: LEAGUE.publicStudent(profile),
            startedAt: state.startedAt || nowISO(),
            updatedAt: nowISO(),
            submittedAt: nowISO(),
            result: { passed: p.done, total: p.total, score: score, ready: score >= 95 },
            checks: checks,
            config: state.solution || '',
            terminalLog: [],
            actionLog: [{ t: nowISO(), type: 'labkit', msg: 'лабораторная сдана через lab-kit, score ' + score }],
            quiz: state.quiz.done ? { answers: state.quiz.answers, done: true, correct: state.quiz.correct } : null,
            autotests: null,
            skills: window.FGOS && FGOS.STANDS[cfg.id] ? { pk: FGOS.STANDS[cfg.id].pk, ok: FGOS.STANDS[cfg.id].ok } : null,
            os: { historyCount: 0, leases: 0 },
            reflection: state.reflection
          };
          LEAGUE.addSubmission(submission);
          /* submit начисляется за каждую новую сдачу (итерации — тоже работа),
             standReady и quizPerfect защищены дедуп-ключами внутри LEAGUE.award */
          LEAGUE.award(profile.id, 'submit', 'submit:' + cfg.id + ':' + Date.now().toString(36), { standId: cfg.id });
          if (submission.result.ready) LEAGUE.award(profile.id, 'standReady', 'ready:' + cfg.id, { standId: cfg.id });
          if (cfg.quiz && state.quiz.correct === cfg.quiz.length) LEAGUE.award(profile.id, 'quizPerfect', 'quiz:' + cfg.id, { standId: cfg.id });
          state.finished = true; state.lastScore = score; state.lastSignature = signature; save();
          $('lk-finish-msg').innerHTML = '✓ Работа сдана на <strong>' + score + '%</strong>. Запись появилась в лиге и в истории ваших работ. ' +
            'Коллеги смогут проверить её по коду ITS-LAB1 в кабинете.';
        } catch (e) {
          if (window && window.console) console.error('[lab-kit] submit:', e);
          $('lk-finish-msg').textContent = 'Не удалось сохранить сдачу — попробуйте ещё раз.';
        } finally {
          submitting = false;
          syncFinishBtn(computeScore(renderProgress()));
        }
      });
    }

    /* ----------------------------- Сборка страницы ----------------------------- */
    var root = $('lab-root');
    root.innerHTML =
      '<div class="lk-progress-strip"><div class="xp-bar"><i id="lk-progress-bar" data-ws-value="0"></i></div>' +
        '<span class="xp-meta" id="lk-progress-label">—</span>' +
        '<span class="flat-badge is-run" id="lk-sprint-chip"></span></div>' +
      briefHtml() + theoryHtml() + commandsHtml() + tasksHtml() + situationalHtml() + quizHtml() + reflectionHtml() + finishHtml() + labNavHtml();
    dropStatic();

    root.querySelectorAll('input[type="checkbox"][data-task]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        state.tasks[cb.dataset.task] = cb.checked;
        cb.closest('.task-item').classList.toggle('is-done', cb.checked);
        save(); syncFinishBtn(computeScore(renderProgress()));
      });
    });
    var solution = $('lk-solution');
    if (solution) solution.addEventListener('input', function () { state.solution = solution.value; save(); });
    root.querySelectorAll('textarea[data-rf]').forEach(function (ta) {
      ta.addEventListener('input', function () { state.reflection[ta.dataset.rf] = ta.value; save(); });
    });

    if (!state.startedAt) { state.startedAt = nowISO(); save(); }
    renderProgress();
    renderQuiz();
    bindFinish(renderProgress());
    syncFinishBtn(computeScore(renderProgress()));
    if (state.finished) {
      if ($('lk-finish-msg')) $('lk-finish-msg').innerHTML = '✓ Работа уже сдана. Можете дополнить конспект и пройти тест заново — прогресс сохраняется, доработку можно отправить повторно.';
    }
    } catch (e) { showBootError('лабораторная «' + (cfg.title || cfg.id) + '»', e); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
