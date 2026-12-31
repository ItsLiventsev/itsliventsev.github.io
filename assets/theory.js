'use strict';
/* ==========================================================================
   Теория: прогресс чтения, проверка в конце, мини-игра, «объясни своими словами»,
   чек-лист, интервальное повторение и фильтры тем. Ноль зависимостей.
   Прогрессивное улучшение: без скрипта весь текст, таблицы, источники,
   квизы в <details> и чек-листы остаются доступны.
   ========================================================================== */
(function () {
  var STORAGE_KEY = 'itsliventsev-theory-v1';
  var REVIEW_DAYS = [1, 3, 7, 14, 30];
  var DAY_MS = 24 * 60 * 60 * 1000;
  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

  function readState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (!data || typeof data !== 'object') data = {};
      if (!data.topics || typeof data.topics !== 'object') data.topics = {};
      return data;
    } catch (error) {
      return { topics: {} };
    }
  }
  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      return false;
    }
  }
  function topicState(state, id) {
    if (!state.topics[id] || typeof state.topics[id] !== 'object') state.topics[id] = {};
    return state.topics[id];
  }
  function formatDate(timestamp) {
    try {
      return new Date(timestamp).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    } catch (error) {
      return new Date(timestamp).toISOString().slice(0, 10);
    }
  }
  function daysLeft(timestamp) {
    return Math.max(0, Math.ceil((timestamp - Date.now()) / DAY_MS));
  }
  function setStatus(node, text) {
    if (node) node.textContent = text || '';
  }
  function rememberTopic(record, id, title) {
    record.title = title || document.title.replace(/\s+—.*$/, '');
    record.url = window.location.pathname;
    record.updatedAt = Date.now();
  }

  /* ─── Прогресс чтения ─── */
  function initReading() {
    var main = $('#content');
    var bar = $('[data-ex-progress]');
    var label = $('[data-ex-progress-label]');
    if (!main || (!bar && !label)) return;
    var raf = 0;
    function update() {
      raf = 0;
      var rect = main.getBoundingClientRect();
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      var total = Math.max(1, main.offsetHeight - window.innerHeight);
      var value = Math.max(0, Math.min(1, (scrollTop - rect.top - scrollTop + rect.top) / total));
      value = Math.max(0, Math.min(1, scrollTop / total));
      if (bar) bar.style.setProperty('--ex-progress', value.toFixed(4));
      if (label) label.textContent = Math.round(value * 100) + '%';
    }
    function schedule() { if (!raf) raf = window.requestAnimationFrame(update); }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
  }

  /* ─── Отметка «изучено» ─── */
  function initComplete(topicId, title) {
    var button = $('[data-ex-complete]');
    if (!button) return;
    var state = readState();
    var record = topicState(state, topicId);
    function render() {
      var read = Boolean(record.read);
      button.setAttribute('aria-pressed', read ? 'true' : 'false');
      button.textContent = read ? 'Тема изучена' : 'Отметить изученной';
    }
    button.addEventListener('click', function () {
      record.read = !record.read;
      rememberTopic(record, topicId, title);
      if (record.read && !record.reviewNext) {
        record.reviewStage = 0;
        record.reviewNext = Date.now() + REVIEW_DAYS[0] * DAY_MS;
      }
      saveState(state);
      render();
      refreshReview(state, topicId, title);
      refreshStatuses();
    });
    render();
  }

  /* ─── Проверка в конце ─── */
  function initQuiz() {
    $$('[data-ex-quiz-item]').forEach(function (item) {
      var options = $('[data-ex-options]', item);
      var feedback = $('[data-ex-feedback]', item);
      var answer = item.getAttribute('data-ex-answer') || '';
      if (!options) return;
      options.removeAttribute('hidden');
      $$('[data-ex-option]', options).forEach(function (button) {
        button.addEventListener('click', function () {
          var value = button.getAttribute('data-ex-option') || '';
          var correct = value === answer;
          button.classList.add(correct ? 'is-correct' : 'is-wrong');
          button.setAttribute('aria-pressed', correct ? 'true' : 'false');
          if (correct) {
            setStatus(feedback, 'Верно.');
            $$('[data-ex-option]', options).forEach(function (other) { other.disabled = true; });
          } else {
            setStatus(feedback, 'Не совсем. Правильный ответ: ' + answer);
            button.disabled = true;
          }
        });
      });
    });
  }

  /* ─── Мини-игра «сопоставь пары» ─── */
  function initGame(topicId, title) {
    var game = $('[data-ex-game]');
    if (!game) return;
    var pairsRoot = $('[data-ex-pairs]');
    var pairs = pairsRoot ? $$('[data-term]', pairsRoot).map(function (node, index) {
      return { id: index, term: node.getAttribute('data-term') || '', value: node.getAttribute('data-value') || '' };
    }) : [];
    if (pairs.length < 2) return;
    game.removeAttribute('hidden');
    var termsBox = $('[data-ex-game-terms]', game);
    var valuesBox = $('[data-ex-game-values]', game);
    var status = $('[data-ex-game-status]', game);
    if (!termsBox || !valuesBox) return;
    function shuffle(list) {
      var copy = list.slice();
      for (var i = copy.length - 1; i > 0; i -= 1) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
      }
      return copy;
    }
    function makeButton(pair, side) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'ex-game-btn';
      button.textContent = side === 'term' ? pair.term : pair.value;
      button.setAttribute('data-ex-pair', String(pair.id));
      button.setAttribute('data-ex-side', side);
      return button;
    }
    shuffle(pairs).forEach(function (pair) { termsBox.appendChild(makeButton(pair, 'term')); });
    shuffle(pairs).forEach(function (pair) { valuesBox.appendChild(makeButton(pair, 'value')); });
    var state = readState();
    var record = topicState(state, topicId);
    if (record.gameDone) {
      $$('.ex-game-btn', game).forEach(function (button) { button.disabled = true; button.classList.add('is-done'); });
      setStatus(status, 'Игра уже пройдена — все пары собраны.');
    } else {
      setStatus(status, 'Выберите термин, затем его значение.');
    }
    var selectedTerm = null;
    function resetPicked() {
      if (selectedTerm) selectedTerm.classList.remove('is-picked');
      selectedTerm = null;
    }
    game.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.classList || !target.classList.contains('ex-game-btn') || target.disabled) return;
      var side = target.getAttribute('data-ex-side');
      var pairId = target.getAttribute('data-ex-pair');
      if (side === 'term') {
        resetPicked();
        selectedTerm = target;
        target.classList.add('is-picked');
        setStatus(status, 'Теперь выберите значение для «' + target.textContent + '».');
        return;
      }
      if (!selectedTerm) {
        setStatus(status, 'Сначала выберите термин.');
        return;
      }
      if (selectedTerm.getAttribute('data-ex-pair') === pairId) {
        selectedTerm.classList.add('is-done');
        selectedTerm.disabled = true;
        target.classList.add('is-done');
        target.disabled = true;
        resetPicked();
        var left = $$('.ex-game-btn[data-ex-side="term"]', game).filter(function (b) { return !b.disabled; }).length;
        if (!left) {
          record.gameDone = true;
          rememberTopic(record, topicId, title);
          saveState(state);
          setStatus(status, 'Готово: все пары собраны.');
        } else {
          setStatus(status, 'Пара найдена. Осталось пар: ' + left + '.');
        }
      } else {
        target.classList.add('is-wrong');
        setStatus(status, 'Не совпало — попробуйте другое значение.');
        window.setTimeout(function () { target.classList.remove('is-wrong'); }, 700);
        resetPicked();
      }
    });
  }

  /* ─── «Объясни своими словами» ─── */
  function initSelf(topicId, title) {
    var field = $('[data-ex-self]');
    if (!field) return;
    var status = $('[data-ex-self-status]');
    var state = readState();
    var record = topicState(state, topicId);
    if (typeof record.self === 'string') field.value = record.self;
    var timer = 0;
    function save() {
      record.self = field.value;
      rememberTopic(record, topicId, title);
      var ok = saveState(state);
      setStatus(status, ok ? 'Сохранено в этом браузере.' : 'Сохранение недоступно в этом браузере.');
    }
    field.addEventListener('input', function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(save, 350);
    });
    field.addEventListener('blur', save);
  }

  /* ─── Чек-лист ─── */
  function initChecklist(topicId, title) {
    var inputs = $$('[data-ex-check]');
    if (!inputs.length) return;
    var state = readState();
    var record = topicState(state, topicId);
    if (!record.checks || typeof record.checks !== 'object') record.checks = {};
    inputs.forEach(function (input) {
      var key = input.getAttribute('data-ex-check');
      if (record.checks[key]) input.checked = true;
      input.addEventListener('change', function () {
        record.checks[key] = input.checked;
        rememberTopic(record, topicId, title);
        saveState(state);
      });
    });
  }

  /* ─── Интервальное повторение ─── */
  function refreshReview(state, topicId, title) {
    var block = $('[data-ex-review]');
    if (!block) return;
    var record = topicState(state, topicId);
    var status = $('[data-ex-review-status]', block);
    var next = Number(record.reviewNext || 0);
    block.removeAttribute('hidden');
    if (next && next > Date.now()) {
      setStatus(status, 'Следующее повторение: ' + formatDate(next) + ' (через ' + daysLeft(next) + ' дн.).');
    } else if (next) {
      setStatus(status, 'Пора повторить: тема ждёт возврата.');
    } else {
      setStatus(status, 'Отметьте тему изученной или запланируйте повтор.');
    }
    return record;
  }
  function initReview(topicId, title) {
    var block = $('[data-ex-review]');
    if (!block) return;
    var state = readState();
    refreshReview(state, topicId, title);
    $$('[data-ex-review-step]', block).forEach(function (button) {
      button.addEventListener('click', function () {
        var record = topicState(state, topicId);
        var step = button.getAttribute('data-ex-review-step');
        var stage = Number(record.reviewStage || 0);
        if (step === 'again') stage = 0;
        else stage = Math.min(stage + 1, REVIEW_DAYS.length - 1);
        record.reviewStage = stage;
        record.reviewNext = Date.now() + REVIEW_DAYS[stage] * DAY_MS;
        if (!record.read) record.read = true;
        rememberTopic(record, topicId, title);
        saveState(state);
        refreshReview(state, topicId, title);
        refreshStatuses();
      });
    });
  }

  /* ─── Статусы тем на карточках ─── */
  function refreshStatuses() {
    var state = readState();
    var now = Date.now();
    $$('[data-ex-topic-card]').forEach(function (card) {
      var id = card.getAttribute('data-ex-topic');
      var record = id && state.topics[id];
      var node = $('[data-ex-status]', card);
      if (!node) return;
      if (!record) { node.textContent = ''; return; }
      if (record.reviewNext && Number(record.reviewNext) <= now) node.textContent = 'пора повторить';
      else if (record.read) node.textContent = 'изучено';
      else node.textContent = '';
    });
  }

  /* ─── План повторения на главном хабе ─── */
  function initDue() {
    var block = $('[data-ex-due]');
    if (!block) return;
    var text = $('[data-ex-due-text]', block);
    var list = $('[data-ex-due-list]', block);
    if (!list) return;
    var state = readState();
    var now = Date.now();
    var due = Object.keys(state.topics).map(function (id) {
      var record = state.topics[id] || {};
      return { id: id, record: record, next: Number(record.reviewNext || 0) };
    }).filter(function (item) { return item.next && item.next <= now; })
      .sort(function (a, b) { return a.next - b.next; });
    list.textContent = '';
    if (!due.length) {
      var readCount = Object.keys(state.topics).filter(function (id) { return state.topics[id] && state.topics[id].read; }).length;
      if (text) text.textContent = readCount
        ? 'Сейчас всё повторено. Новые темы с планом повторения появятся здесь, когда вы их отметите.'
        : 'Отмечайте изученные темы — здесь появится список тех, что пора повторить.';
      return;
    }
    if (text) text.textContent = 'Пора повторить: ' + due.length + ' тем.';
    due.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'ex-due-item';
      var link = document.createElement('a');
      link.className = 'ex-due-link';
      link.href = item.record.url || '#';
      link.textContent = item.record.title || 'Тема';
      var meta = document.createElement('span');
      meta.className = 'ex-due-meta';
      meta.textContent = 'пора повторить · ' + formatDate(item.next);
      li.appendChild(link);
      li.appendChild(meta);
      list.appendChild(li);
    });
  }

  /* ─── Фильтр тем на странице направления ─── */
  function initFilter() {
    var box = $('[data-ex-filter]');
    if (!box) return;
    var input = $('[data-ex-filter-input]', box);
    var chips = $$('[data-ex-filter-chip]', box);
    var status = $('[data-ex-filter-status]', box);
    var empty = $('[data-ex-filter-empty]');
    var cards = $$('[data-ex-topic-card]');
    var groups = $$('[data-ex-phase-group]');
    if (!cards.length) return;
    var activePhase = 'all';
    function apply() {
      var query = (input ? input.value : '').trim().toLowerCase();
      var visible = 0;
      cards.forEach(function (card) {
        var phase = card.getAttribute('data-ex-phase') || '';
        var haystack = card.getAttribute('data-ex-search') || '';
        var show = (activePhase === 'all' || phase === activePhase) && (!query || haystack.indexOf(query) !== -1);
        card.hidden = !show;
        if (show) visible += 1;
      });
      groups.forEach(function (group) {
        group.hidden = !$$('[data-ex-topic-card]', group).some(function (card) { return !card.hidden; });
      });
      if (empty) empty.hidden = visible !== 0;
      setStatus(status, visible === cards.length ? 'Все темы: ' + cards.length : 'Найдено тем: ' + visible + ' из ' + cards.length);
    }
    if (input) input.addEventListener('input', apply);
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        activePhase = chip.getAttribute('data-ex-filter-chip') || 'all';
        chips.forEach(function (other) { other.setAttribute('aria-pressed', other === chip ? 'true' : 'false'); });
        apply();
      });
    });
    apply();
  }

  function boot() {
    var main = $('#content');
    if (main && main.hasAttribute('data-ex-topic')) {
      var topicId = main.getAttribute('data-ex-topic');
      var title = main.getAttribute('data-ex-title') || '';
  /* ─── Подсветка активного раздела в оглавлении ─── */
  function initTocSpy() {
    var links = $('.ex-toc-link');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    var targets = [];
    links.forEach(function (link) {
      var id = (link.getAttribute('href') || '').replace('#', '');
      var el = id ? document.getElementById(id) : null;
      if (el) { map[id] = link; targets.push(el); }
    });
    if (!targets.length) return;
    var activeId = '';
    var visible = {};
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
      var next = '';
      for (var i = 0; i < targets.length; i += 1) { if (visible[targets[i].id]) { next = targets[i].id; break; } }
      if (next === activeId) return;
      activeId = next;
      links.forEach(function (link) { link.removeAttribute('aria-current'); });
      if (activeId && map[activeId]) map[activeId].setAttribute('aria-current', 'true');
    }, { rootMargin: '-15% 0px -70% 0px' });
    targets.forEach(function (el) { observer.observe(el); });
  }

  /* ─── Popover-термины: кнопка .term[data-term] раскрывает пояснение ─── */
  function initTermPopovers() {
    var terms = $$('.term[data-term]');
    if (!terms.length) return;
    var pops = [];
    function closeAll(except) {
      pops.forEach(function (pair) {
        if (pair.button === except) return;
        pair.pop.hidden = true;
        pair.button.setAttribute('aria-expanded', 'false');
      });
    }
    terms.forEach(function (button, index) {
      var text = button.getAttribute('data-term-text') || button.getAttribute('data-term') || '';
      if (!text) return;
      var pop = document.createElement('span');
      pop.className = 'term-pop';
      pop.id = 'term-pop-' + index;
      pop.hidden = true;
      pop.setAttribute('role', 'note');
      pop.textContent = text;
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', pop.id);
      if (button.nextSibling) button.parentNode.insertBefore(pop, button.nextSibling);
      else button.parentNode.appendChild(pop);
      var pair = { button: button, pop: pop };
      pops.push(pair);
      button.addEventListener('click', function (event) {
        event.preventDefault();
        var willOpen = pop.hidden;
        closeAll(button);
        pop.hidden = !willOpen;
        button.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    });
    document.addEventListener('click', function (event) {
      if (event.target.closest('.term') || event.target.closest('.term-pop')) return;
      closeAll(null);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      closeAll(null);
    });
  }

      initReading();
      initTocSpy();
      initTermPopovers();
      initComplete(topicId, title);
      initQuiz();
      initGame(topicId, title);
      initSelf(topicId, title);
      initChecklist(topicId, title);
      initReview(topicId, title);
      refreshStatuses();
      return;
    }
    if (main && main.hasAttribute('data-ex-hub')) {
      initFilter();
      initDue();
      refreshStatuses();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
