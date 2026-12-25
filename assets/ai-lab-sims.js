/* ==========================================================================
   AI Labs — симуляторы (механические). Регистрируются в window.AI_LAB_SIMS,
   движок вызывает по симулятору [type](root, sim, state, trackId, refresh).
   Прогресс симов — в state.sim; движок сохраняет state при save().
   ========================================================================== */
(function () {
  'use strict';

  var SIMS = window.AI_LAB_SIMS = window.AI_LAB_SIMS || {};

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function clearEl(parent) { while (parent.firstChild) parent.removeChild(parent.firstChild); }

  /* ---------------- debug: найти строку с ошибкой ---------------- */
  SIMS.debug = function (root, sim, state, trackId, refresh) {
    clearEl(root);
    var done = !!(state.sim && state.sim.debug && state.sim.debug.solved);
    root.appendChild(el('h4', 'a-sim-title', sim.title || 'Найди строку с ошибкой'));
    if (sim.intro) root.appendChild(el('p', 'a-sim-intro', sim.intro));

    var codeBox = el('div', 'a-sim-out');
    codeBox.setAttribute('role', 'list');
    (sim.code || []).forEach(function (line, index) {
      var row = el('button', 'a-code-line');
      row.type = 'button';
      row.setAttribute('role', 'listitem');
      row.setAttribute('aria-label', 'Строка ' + (index + 1) + ': ' + line);
      var num = el('span', 'a-code-line-num', String(index + 1).padStart(2, '0'));
      var src = el('span', 'a-code-line-src', line || ' ');
      row.appendChild(num); row.appendChild(src);
      row.addEventListener('click', function () {
        var clicked = index + 1;
        codeBox.querySelectorAll('.a-code-line').forEach(function (r) { r.classList.remove('a-code-line--hit', 'a-code-line--wrong'); });
        if (clicked === sim.bugLine) {
          row.classList.add('a-code-line--hit');
          state.sim = state.sim || {};
          state.sim.debug = state.sim.debug || {};
          state.sim.debug.solved = true;
          refresh();
          showDebugResult(root, sim, state);
        } else {
          row.classList.add('a-code-line--wrong');
          showDebugError(root, clicked, sim);
        }
      });
      codeBox.appendChild(row);
      if (done && index + 1 === sim.bugLine) row.classList.add('a-code-line--hit');
    });
    root.appendChild(codeBox);
    if (done) showDebugResult(root, sim, state);
  };

  function showDebugResult(root, sim, state) {
    var old = root.querySelector('.a-sim-log'); if (old) old.remove();
    var out = el('div', 'a-sim-log');
    out.appendChild(el('span', '', '✓ Строка ' + sim.bugLine + ' — ' + sim.bugReason));
    out.appendChild(el('span', '', 'Исправление: ' + sim.fix));
    root.appendChild(out);
  }
  function showDebugError(root, clicked, sim) {
    var old = root.querySelector('.a-sim-log'); if (old) old.remove();
    var out = el('div', 'a-sim-log');
    out.appendChild(el('span', '', '✕ Не та строка (строка ' + clicked + '). Прочитай внимательно и выбери ещё раз.'));
    root.appendChild(out);
  }

  /* ---------------- order: шаги в правильном порядке ---------------- */
  SIMS.order = function (root, sim, state, trackId, refresh) {
    clearEl(root);
    var steps = (sim.steps || []).slice();
    var correct = sim.correctOrder || [];
    var doneList = (state.sim && state.sim.order && state.sim.order.done) || [];
    var orderState = { clicked: doneList.slice() };

    root.appendChild(el('h4', 'a-sim-title', sim.title || 'Соберите шаги в правильном порядке'));
    if (sim.intro) root.appendChild(el('p', 'a-sim-intro', sim.intro));

    var list = el('div', 'a-sim-controls');
    steps.forEach(function (step) {
      var btn = el('button', 'a-order-btn');
      btn.type = 'button';
      btn.setAttribute('data-step', step.id);
      btn.appendChild(el('span', 'a-order-btn-id', ''));
      btn.appendChild(el('span', 'a-order-btn-label', (step.label || '') + (step.hint ? ' — ' + step.hint : '')));
      btn.addEventListener('click', function () {
        var clicked = step.id;
        var expected = correct[orderState.clicked.length];
        if (orderState.clicked.indexOf(clicked) !== -1) return; // уже нажат
        if (clicked === expected) {
          orderState.clicked.push(clicked);
          btn.classList.add('a-order-btn--done');
          state.sim = state.sim || {};
          state.sim.order = state.sim.order || { done: [] };
          state.sim.order.done = orderState.clicked.slice();
          refresh();
          var log = root.querySelector('.a-sim-log');
          if (log) log.remove();
          if (orderState.clicked.length === correct.length) {
            showOrderSuccess(root, sim);
          }
        } else {
          btn.classList.add('a-order-btn--wrong');
          setTimeout(function () { btn.classList.remove('a-order-btn--wrong'); }, 650);
          var old = root.querySelector('.a-sim-log'); if (old) old.remove();
          var out = el('div', 'a-sim-log');
          out.appendChild(el('span', '', '✕ Не тот шаг — смотри подсказку и пробуй снова. Ожидается: ' + (correct[orderState.clicked.length] || '—').toUpperCase() + '.'));
          root.appendChild(out);
        }
      });
      if (doneList.indexOf(step.id) !== -1) btn.classList.add('a-order-btn--done');
      list.appendChild(btn);
    });
    root.appendChild(list);
    if (doneList.length === correct.length && correct.length > 0) showOrderSuccess(root, sim);
  };

  function showOrderSuccess(root, sim) {
    var old = root.querySelector('.a-sim-log'); if (old) old.remove();
    var out = el('div', 'a-sim-log');
    out.appendChild(el('span', '', '✓ ' + (sim.success || 'Готово. Шаги собраны в правильном порядке.')));
    root.appendChild(out);
  }

  /* ---------------- testcases: проверь кейсы ---------------- */
  SIMS.testcases = function (root, sim, state, trackId, refresh) {
    clearEl(root);
    var done = !!(state.sim && state.sim.testcases && state.sim.testcases.checked);
    root.appendChild(el('h4', 'a-sim-title', sim.title || 'Почини функцию'));
    if (sim.intro) root.appendChild(el('p', 'a-sim-intro', sim.intro));
    if (sim.functionSrc) {
      var pre = el('pre', 'a-prac-example');
      pre.textContent = sim.functionSrc;
      root.appendChild(pre);
    }

    var casesList = el('div', 'a-sim-controls');
    (sim.cases || []).forEach(function (kase, index) {
      var cell = el('div', 'a-sim-log');
      cell.appendChild(el('span', '', 'Кейс ' + (index + 1) + ': input = ' + kase.input + ' → actual = ' + kase.actual + ' · expected = ' + kase.expected));
      // заполняем textarea с ожидаемым выводом
      var ta = el('textarea', 'a-prac-code');
      ta.setAttribute('aria-label', 'Ответ для кейса ' + (index + 1));
      ta.rows = 2;
      ta.spellcheck = false;
      ta.placeholder = 'expected = ' + kase.expected;
      ta.value = (state.sim && state.sim.testcases && state.sim.testcases.inputs && state.sim.testcases.inputs[index]) || '';
      ta.setAttribute('data-case', String(index));
      ta.addEventListener('input', function () {
        state.sim = state.sim || {};
        state.sim.testcases = state.sim.testcases || { inputs: {} };
        state.sim.testcases.inputs = state.sim.testcases.inputs || {};
        state.sim.testcases.inputs[index] = ta.value;
        refresh();
      });
      cell.appendChild(ta);
      casesList.appendChild(cell);
    });
    root.appendChild(casesList);

    var actions = el('div', 'a-prac-actions');
    var checkBtn = el('button', 'a-prac-btn', 'Проверить');
    var hintBtn = el('button', 'a-prac-btn a-prac-btn--ghost', 'Подсказка');
    actions.appendChild(checkBtn); actions.appendChild(hintBtn);
    root.appendChild(actions);

    var out = el('div', 'a-sim-log');
    out.hidden = true;
    root.appendChild(out);

    var hint = el('p', 'a-prac-note');
    hint.hidden = true;
    hint.textContent = sim.hint || '';
    root.appendChild(hint);

    hintBtn.addEventListener('click', function () { hint.hidden = !hint.hidden; });

    checkBtn.addEventListener('click', function () {
      var vals = Array.prototype.slice.call(root.querySelectorAll('textarea[data-case]')).map(function (t) { return t.value.trim(); });
      var pass = true;
      (sim.cases || []).forEach(function (kase, index) {
        var userVal = vals[index] || '';
        var correct = userVal === String(kase.expected).trim();
        if (!correct) pass = false;
      });
      // честная проверка: реальное выполнение нет, сравниваем с data
      var log = [];
      (sim.cases || []).forEach(function (kase, index) {
        var userVal = vals[index] || '—';
        var correct = String(kase.expected).trim() === userVal.trim();
        log.push((correct ? '✓' : '✕') + ' Кейс ' + (index + 1) + ' — ваш ответ «' + userVal + '», expected «' + kase.expected + '»');
      });
      out.hidden = false;
      out.innerHTML = '';
      log.forEach(function (line) { out.appendChild(el('span', '', line)); });
      state.sim = state.sim || {};
      state.sim.testcases = state.sim.testcases || { checked: false };
      state.sim.testcases.checked = pass;
      refresh();
      if (pass) {
        out.appendChild(el('span', '', '✓ Все кейсы совпали — дефект найден.'));
      }
    });
    if (done) {
      // восстановить результат прошлого прогона
      var previous = state.sim && state.sim.testcases && state.sim.testcases.inputs;
      out.hidden = false;
      out.innerHTML = '';
      var inputs = (state.sim && state.sim.testcases && state.sim.testcases.inputs) || {};
      (sim.cases || []).forEach(function (kase, index) {
        var userVal = (inputs[index] || '').trim();
        var correct = String(kase.expected).trim() === userVal;
        out.appendChild(el('span', '', (correct ? '✓' : '✕') + ' Кейс ' + (index + 1) + ' — expected «' + kase.expected + '»'));
      });
      if (done) out.appendChild(el('span', '', '✓ Все кейсы совпали — дефект найден.'));
    }
  };

  /* ---------------- backup: сцена резервного копирования ---------------- */
  SIMS.backup = function (root, sim, state, trackId, refresh) {
    clearEl(root);
    var stages = (sim.stages || []).slice();
    var done = (state.sim && state.sim.backup && state.sim.backup.done) || [];
    var order = stages.map(function (s) { return s.id; });

    root.appendChild(el('h4', 'a-sim-title', sim.title || 'Резервное копирование'));
    if (sim.intro) root.appendChild(el('p', 'a-sim-intro', sim.intro));

    var list = el('div', 'a-sim-controls');
    stages.forEach(function (stage) {
      var btn = el('button', 'a-order-btn');
      btn.type = 'button';
      btn.setAttribute('data-stage', stage.id);
      btn.appendChild(el('span', 'a-order-btn-id', ''));
      btn.appendChild(el('span', 'a-order-btn-label', stage.label + (stage.desc ? ' — ' + stage.desc : '')));
      if (done.indexOf(stage.id) !== -1) btn.classList.add('a-order-btn--done');
      btn.disabled = done.indexOf(stage.id) !== -1;
      btn.addEventListener('click', function () {
        // правильный порядок — то, что сделано до этого + 1 шаг
        var expected = order[done.length];
        if (stage.id === expected) {
          done.push(stage.id);
          state.sim = state.sim || {};
          state.sim.backup = state.sim.backup || { done: [] };
          state.sim.backup.done = done.slice();
          btn.classList.add('a-order-btn--done');
          btn.disabled = true;
          refresh();
          var log = root.querySelector('.a-sim-log');
          if (log) log.remove();
          var out = el('div', 'a-sim-log');
          out.appendChild(el('span', '', '✓ Шаг «' + stage.label + '» выполнен'));
          root.appendChild(out);
          if (done.length === order.length) {
            showBackupSuccess(root, sim);
          }
        } else {
          btn.classList.add('a-order-btn--wrong');
          setTimeout(function () { btn.classList.remove('a-order-btn--wrong'); }, 650);
          var old = root.querySelector('.a-sim-log'); if (old) old.remove();
          var out = el('div', 'a-sim-log');
          out.appendChild(el('span', '', '✕ Сначала нужно — шаг «' + (expected || '—') + '»'));
          root.appendChild(out);
        }
      });
      list.appendChild(btn);
    });
    root.appendChild(list);
    if (done.length === order.length && order.length > 0) showBackupSuccess(root, sim);
  };

  function showBackupSuccess(root, sim) {
    var old = root.querySelector('.a-sim-log'); if (old) old.remove();
    var out = el('div', 'a-sim-log');
    out.appendChild(el('span', '', '✓ ' + (sim.success || 'Резервное копирование выполнено.')));
    root.appendChild(out);
  }
})();
