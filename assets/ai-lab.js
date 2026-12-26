/* ==========================================================================
   AI Labs — движок практикума для треков ИИ
   Читает data-ai-lab="mXX-XX" из секции, рендерит тест/задания/симулятор,
   сохраняет прогресс в localStorage. Независим от data-файлов и симов
   (они регистрируются в window.AI_LAB_SIMS и должны загрузиться раньше).
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_PREFIX = 'ai-v1:lab:';

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
  }
  function $(selector, root) { return (root || document).querySelector(selector); }
  function $all(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }

  function makeEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }

  function storageKey(id) { return STORAGE_PREFIX + id; }

  function loadState(id) {
    return readJSON(storageKey(id), { quiz: {}, tasks: {}, sim: {}, done: {} });
  }
  function saveState(id, state) { writeJSON(storageKey(id), state); }

  /* ---------- рендер тест-вопросов ---------- */
  function buildQuiz(section, data, state, id, refresh) {
    var root = section;
    var quiz = data.quiz || [];
    root.appendChild(makeEl('h3', 'a-h2 a-mt-0', 'Проверь понимание · ' + quiz.length + ' вопросов'));

    var answeredCount = 0;
    quiz.forEach(function (q, index) {
      var card = makeEl('div', 'a-q');
      card.id = 'q-' + index;
      card.appendChild(makeEl('p', 'a-q-ko', 'Вопрос ' + (index + 1)));
      card.appendChild(makeEl('p', 'a-q-text', q.q));
      var options = makeEl('div', 'a-q-opts');
      (q.options || []).forEach(function (opt, i) {
        var btn = makeEl('button', 'a-opt', opt);
        btn.type = 'button';
        btn.setAttribute('data-q', index);
        btn.setAttribute('data-opt', i);
        var saved = state.quiz[index];
        if (saved !== undefined) {
          btn.disabled = true;
          if (i === q.answer) btn.classList.add('a-opt--correct');
          if (i === saved && i !== q.answer) btn.classList.add('a-opt--wrong');
        }
        btn.addEventListener('click', function () {
          if (state.quiz[index] !== undefined) return; // уже отвечали — заморожено
          state.quiz[index] = i;
          saveState(id, state);
          answeredCount = quiz.filter(function (_, k) { return state.quiz[k] !== undefined; }).length;
          options.querySelectorAll('.a-opt').forEach(function (b, j) {
            b.disabled = true;
            if (j === q.answer) b.classList.add('a-opt--correct');
            if (j === i && j !== q.answer) b.classList.add('a-opt--wrong');
          });
          // пояснение и метка верного/неверного ответа
          var fb = makeEl('p', 'a-q-feedback' + (i === q.answer ? ' ok' : ''), '');
          fb.textContent = (i === q.answer ? 'Верно. ' : 'Неверно. ') + (q.why || '');
          card.querySelector('.a-q-feedback') && card.querySelector('.a-q-feedback').remove();
          card.appendChild(fb);
          refresh();
        });
        options.appendChild(btn);
      });
      card.appendChild(options);
      if (state.quiz[index] !== undefined) {
        answeredCount++;
        var q = quiz[index];
        var fbSaved = makeEl('p', 'a-q-feedback' + (state.quiz[index] === q.answer ? ' ok' : ''), '');
        fbSaved.textContent = (state.quiz[index] === q.answer ? 'Верно. ' : 'Неверно. ') + (q.why || '');
        card.appendChild(fbSaved);
      }
      root.appendChild(card);
    });

    var head = makeEl('div', 'a-quiz-head');
    head.appendChild(h3Text('Проверь себя · ответы сохраняются в браузере'));
    var score = makeEl('span', 'a-quiz-score');
    var answeredNow = quiz.filter(function (_, k) { return state.quiz[k] !== undefined; }).length;
    score.textContent = answeredNow + ' / ' + quiz.length;
    head.appendChild(score);
    root.insertBefore(head, root.querySelector('.a-q'));
    if (answeredNow === quiz.length && quiz.length > 0) {
      state.done.quiz = true;
    } else {
      state.done.quiz = false;
    }
  }

  function h3Text(t) { return makeEl('h3', 'a-prac-sec-title', t); }

  /* ---------- задания ---------- */
  function buildTasks(section, data, state, id, refresh) {
    var root = section;
    var tasks = data.tasks || [];
    root.appendChild(makeEl('h3', 'a-h2 a-mt-30', 'Практика · ' + tasks.length + ' задания'));
    tasks.forEach(function (task, index) {
      var card = makeEl('article', 'a-task');
      card.id = 'task-' + (task.id || index);
      var head = makeEl('div', 'a-task-head');
      head.appendChild(makeEl('span', 'a-prac-kicker', 'Задание ' + (index + 1) + (task.id ? ' · ' + task.id : '')));
      head.appendChild(makeEl('span', 'a-task-title', task.title || ''));
      card.appendChild(head);
      if (task.goal) {
        var goal = makeEl('p', 'a-task-goal');
        goal.appendChild(makeEl('strong', '', 'Зачем: '));
        goal.appendChild(document.createTextNode(task.goal));
        card.appendChild(goal);
      }
      if (task.prompt) card.appendChild(makeEl('p', 'a-task-prompt', task.prompt));
      if (task.steps && task.steps.length) {
        card.appendChild(makeEl('p', 'a-task-steps-title', 'Что сделать по шагам'));
        var stepList = makeEl('ol', 'a-step-list a-task-steps');
        task.steps.forEach(function (step) { stepList.appendChild(makeEl('li', '', step)); });
        card.appendChild(stepList);
      }
      if (task.criteria && task.criteria.length) {
        card.appendChild(makeEl('p', 'a-task-steps-title', 'Критерии зачёта'));
        var critList = makeEl('ul', 'a-task-criteria');
        task.criteria.forEach(function (criterion) { critList.appendChild(makeEl('li', '', criterion)); });
        card.appendChild(critList);
      }
      if (task.starter) {
        var sl = makeEl('p', 'a-task-starter', 'Стартовый код:');
        card.appendChild(sl);
      }
      var ta = makeEl('textarea', 'a-prac-code');
      ta.setAttribute('aria-label', 'Код решения задания ' + (index + 1) + (task.title ? ': ' + task.title : ''));
      ta.rows = 8;
      ta.spellcheck = false;
      ta.value = (state.tasks[task.id || index] && state.tasks[task.id || index].text) || task.starter || '';
      ta.placeholder = task.starter || 'Введите ваш код здесь...';
      ta.addEventListener('input', function () {
        state.tasks[task.id || index] = state.tasks[task.id || index] || {};
        state.tasks[task.id || index].text = ta.value;
        saveState(id, state);
      });
      card.appendChild(ta);

      var actions = makeEl('div', 'a-prac-actions');
      var checkBtn = makeEl('button', 'a-prac-btn', 'Проверить работу');
      var exampleBtn = makeEl('button', 'a-prac-btn a-prac-btn--ghost', 'Показать разбор');
      var hintBtn = makeEl('button', 'a-prac-btn a-prac-btn--ghost', 'Подсказка');
      actions.appendChild(checkBtn); actions.appendChild(exampleBtn); actions.appendChild(hintBtn);
      card.appendChild(actions);

      var checks = makeEl('ul', 'a-prac-checks');
      card.appendChild(checks);

      var hint = makeEl('p', 'a-prac-note');
      hint.hidden = true;
      hint.textContent = task.hint ? 'Подсказка: ' + task.hint : '';
      card.appendChild(hint);

      var example = makeEl('pre', 'a-prac-example');
      example.hidden = true;
      if (task.example) example.textContent = task.example;
      card.appendChild(example);

      var savedRun = state.tasks[task.id || index] || null;
      if (savedRun && savedRun.passed != null) {
        renderChecks(checks, savedRun.passed);
      }

      hintBtn.addEventListener('click', function () { hint.hidden = !hint.hidden; });
      exampleBtn.addEventListener('click', function () { example.hidden = !example.hidden; });

      checkBtn.addEventListener('click', function () {
        var result = validateTask(task, ta.value);
        state.tasks[task.id || index] = { text: ta.value, passed: result };
        saveState(id, state);
        renderChecks(checks, result);
        refresh();
      });
      // автопроверка при загрузке — если уже проходили, показать статус
      root.appendChild(card);
    });
  }

  function renderChecks(list, result) {
    while (list.firstChild) list.removeChild(list.firstChild);
    (result && result.checks || []).forEach(function (c) {
      var li = makeEl('li', c.pass ? 'ok' : 'fail', (c.pass ? '✓ ' : '✕ ') + c.label);
      list.appendChild(li);
    });
    if (result && result.length_pass !== undefined) {
      if (!result.length_pass) {
        // маленькая пометка — нет отдельного правила
      }
    }
  }

  function validateTask(task, text) {
    var rules = task.rules || [];
    var checks = [];
    var ok = true;
    (rules || []).forEach(function (rule) {
      var pass = false;
      try {
        if (rule && rule.re instanceof RegExp) pass = rule.re.test(text);
        else if (rule && rule.re && typeof rule.re === 'string') pass = new RegExp(rule.re, 'i').test(text);
      } catch (e) { pass = false; }
      checks.push({ label: rule.label || 'критерий', pass: pass });
      if (!pass) ok = false;
    });
    if (task.minLength) {
      var lenPass = text.trim().length >= task.minLength;
      checks.push({ label: 'Длина ≥ ' + task.minLength + ' символов', pass: lenPass });
      if (!lenPass) ok = false;
    }
    if (task.kind === 'prompt') {
      // симметричная проверка: промпт должен содержать ключевые блоки
      var p = text.trim();
      var hasRole = /роль|ты[ ,—-]/i.test(p) || /^ты\b/i.test(p);
      checks.push({ label: 'Роль в начале промпта', pass: hasRole });
      if (!hasRole) ok = false;
    }
    if (task.kind === 'json') {
      var parsed = null;
      try { parsed = JSON.parse(text); } catch (e) { /* ошибка ниже */ }
      checks.push({ label: 'Валидный JSON', pass: !!parsed });
      if (!parsed) ok = false;
      if (parsed) {
        (task.required || []).forEach(function (key) {
          var present = parsed && typeof parsed === 'object' && parsed[key] !== undefined && String(parsed[key]).trim() !== '';
          checks.push({ label: 'Поле «' + key + '» заполнено', pass: present });
          if (!present) ok = false;
        });
      }
    }
    return { pass: ok, checks: checks, length_pass: ok };
  }

  /* ---------- симуляторы ---------- */
  function buildSim(section, data, state, id, refresh) {
    var root = section;
    var sim = data.sim || {};
    var simName = sim.type || 'none';
    root.appendChild(makeEl('h3', 'a-h2', sim.title || 'Тренажёр'));
    var wrap = makeEl('div', 'a-sim');
    wrap.setAttribute('data-sim', simName);
    var renderer = (window.AI_LAB_SIMS || {})[simName];
    if (typeof renderer === 'function') {
      renderer(wrap, sim, state, id, refresh);
    } else {
      wrap.appendChild(makeEl('p', 'a-prac-note', 'Симулятор «' + simName + '» не загружен.'));
    }
    root.appendChild(wrap);
  }

  /* ---------- шапка практикума ---------- */
  function buildHeader(section, data, state) {
    var header = makeEl('div', 'a-prac-head');
    var left = makeEl('div');
    left.appendChild(makeEl('p', 'a-prac-kicker', 'Практикум трека'));
    left.appendChild(makeEl('h3', 'a-h2 a-mt-0', data.title || 'Практикум'));
    left.appendChild(makeEl('p', 'a-prac-goal', data.goal || ''));
    header.appendChild(left);
    var meta = makeEl('div', 'a-prac-progress');
    meta.setAttribute('data-prac-progress', '');
    meta.textContent = '';
    header.appendChild(meta);
    section.appendChild(header);

    // навигация секций
    var nav = makeEl('nav', 'a-prac-nav');
    nav.setAttribute('aria-label', 'Секции практикума');
    [['#prac-how', 'Как работать'], ['#prac-quiz', 'Проверь понимание'], ['#prac-tasks', 'Практика'], ['#prac-sim', 'Тренажёр']].forEach(function (pair) {
      var a = makeEl('a', '', pair[1]);
      a.href = pair[0];
      nav.appendChild(a);
    });
    section.appendChild(nav);
  }

  /* ---------- прогресс ---------- */
  function computeProgress(data, state) {
    var total = 1 /*quiz*/ + (data.tasks || []).length + 1 /*sim*/;
    var done = 0;
    if (state.done && state.done.quiz) done++;
    var passedTasks = (data.tasks || []).filter(function (t, i) {
      var s = state.tasks[t.id || i];
      return s && s.passed && s.passed.pass;
    }).length;
    done += passedTasks;
    if (state.done && state.done.sim) done++;
    return { done: done, total: total, pct: Math.round((done / total) * 100) };
  }

  function refreshProgress(section, data, state) {
    var meta = section.querySelector('[data-prac-progress]');
    if (!meta) return;
    var p = computeProgress(data, state);
    meta.textContent = p.done + ' из ' + p.total + ' · ' + p.pct + '%';
  }

  /* ---------- инициализация ---------- */
  function init() {
    var sections = $all('[data-ai-lab]');
    sections.forEach(function (section) {
      var id = section.getAttribute('data-ai-lab');
      if (!id || !window.AI_LABS || !window.AI_LABS[id]) return;
      var data = window.AI_LABS[id];
      var state = loadState(id);

      function refresh() {
        refreshProgress(section, data, state);
        saveState(id, state);
      }

      // шапка + навигация
      buildHeader(section, data, state);

      // как работать (шаги)
      var how = makeEl('section', 'a-section a-section--how');
      how.id = 'prac-how';
      how.setAttribute('aria-labelledby', 'prac-how-title');
      var howHead = makeEl('h3', 'a-prac-sec-title', 'Как пройти практикум');
      howHead.id = 'prac-how-title';
      how.appendChild(howHead);
      var steps = makeEl('ol', 'a-prac-how');
      (data.how || []).forEach(function (step) {
        steps.appendChild(makeEl('li', '', step));
      });
      how.appendChild(steps);
      section.appendChild(how);

      // тест
      var quizSec = makeEl('section', 'a-section');
      quizSec.id = 'prac-quiz';
      quizSec.setAttribute('aria-labelledby', 'prac-quiz-title');
      var quizHead = makeEl('h3', 'a-prac-sec-title', 'Проверь понимание');
      quizHead.id = 'prac-quiz-title';
      quizSec.appendChild(quizHead);
      buildQuiz(quizSec, data, state, id, refresh);
      section.appendChild(quizSec);

      // задания
      var tasksSec = makeEl('section', 'a-section');
      tasksSec.id = 'prac-tasks';
      tasksSec.setAttribute('aria-labelledby', 'prac-tasks-title');
      var tasksHead = makeEl('h3', 'a-prac-sec-title', 'Практика');
      tasksHead.id = 'prac-tasks-title';
      tasksSec.appendChild(tasksHead);
      buildTasks(tasksSec, data, state, id, refresh);
      section.appendChild(tasksSec);

      // симулятор
      var simSec = makeEl('section', 'a-section');
      simSec.id = 'prac-sim';
      simSec.setAttribute('aria-labelledby', 'prac-sim-title');
      var simHead = makeEl('h3', 'a-prac-sec-title', 'Тренажёр');
      simHead.id = 'prac-sim-title';
      simSec.appendChild(simHead);
      buildSim(simSec, data, state, id, refresh);
      section.appendChild(simSec);

      refreshProgress(section, data, state);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
