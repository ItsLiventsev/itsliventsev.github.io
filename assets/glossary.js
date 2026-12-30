/* Словарь практик: живой фильтр терминов и тренажёр «проверь себя».
   Zero-dep, подключается только на stands/glossary.html.

   Фильтр: ищем по тексту карточки и по направления, скрываем пустые разделы,
   результат уходит в role=status.
   Тренажёр: десять случайных терминов, к каждому четыре определения — одно
   верное и три из словаря. Ответ разбирается сразу: показываем полное
   определение и объясняем промах. Лучший результат живёт в localStorage,
   сервер не нужен. Без JS страница остаётся обычным словарём. */
(function () {
  'use strict';

  var doc = document;

  function syncProgress() {
    try {
      if (typeof window !== 'undefined' && window.MTProgress && typeof window.MTProgress.sync === 'function') {
        window.MTProgress.sync();
      }
    } catch (error) { /* прогресс не обязателен для работы словаря */ }
  }

  /* ——— 1. Фильтр ——— */
  function initFilter() {
    var input = doc.getElementById('glossary-search');
    if (!input) return;
    var heads = Array.prototype.slice.call(doc.querySelectorAll('.st-section-head'));
    var grids = Array.prototype.slice.call(doc.querySelectorAll('dl.glossary-grid'));
    var filters = Array.prototype.slice.call(doc.querySelectorAll('[data-ws-glossary-filter]'));
    var alphaBox = doc.querySelector('[data-glossary-alpha]');
    var status = doc.getElementById('glossary-status');
    var empty = doc.getElementById('glossary-empty');
    var items = Array.prototype.slice.call(doc.querySelectorAll('.glossary-item'));
    var total = items.length;
    var activeFilter = 'all';
    var activeLetter = 'all';
    var itemTerms = [];
    var letters = {};

    function norm(value) {
      return String(value || '').toLocaleLowerCase('ru').replace(/ё/g, 'е');
    }

    /* Первая буква термина без тега направления: по ней строится алфавитный
       указатель, а поиск и фильтр направлений продолжают работать вместе с ним. */
    items.forEach(function (item) {
      var dt = item.querySelector('dt');
      var label = dt ? dt.cloneNode(true) : null;
      if (label) Array.prototype.forEach.call(label.querySelectorAll('.gl-term-tag, .gl-where'), function (tag) { tag.remove(); });
      var term = label ? String(label.textContent || '').replace(/\s+/g, ' ').trim() : '';
      var first = norm(term).charAt(0);
      if (!/[а-я]/.test(first)) first = '';
      itemTerms.push({ item: item, first: first });
      if (first) letters[first] = true;
    });

    function buildAlpha() {
      if (!alphaBox || !total) return;
      var alphabet = 'абвгдежзийклмнопрстуфхцчшщъыьэюя'.split('');
      var all = doc.createElement('button');
      all.type = 'button';
      all.setAttribute('data-glossary-letter', 'all');
      all.setAttribute('aria-pressed', 'true');
      all.textContent = 'все буквы';
      alphaBox.appendChild(all);
      var buttons = [all];
      alphabet.forEach(function (letter) {
        if (!letters[letter]) return;
        var button = doc.createElement('button');
        button.type = 'button';
        button.setAttribute('data-glossary-letter', letter);
        button.setAttribute('aria-pressed', 'false');
        button.textContent = letter.toLocaleUpperCase('ru');
        button.addEventListener('click', function () {
          activeLetter = activeLetter === letter ? 'all' : letter;
          buttons.forEach(function (other) {
            other.setAttribute('aria-pressed', String(other.getAttribute('data-glossary-letter') === activeLetter));
          });
          render();
        });
        alphaBox.appendChild(button);
        buttons.push(button);
      });
      all.addEventListener('click', function () {
        activeLetter = 'all';
        buttons.forEach(function (other) {
          other.setAttribute('aria-pressed', String(other === all));
        });
        render();
      });
    }

    function render() {
      var q = norm(input.value.trim());
      var shown = 0;
      grids.forEach(function (dl, idx) {
        var sectionCount = 0;
        dl.querySelectorAll('.glossary-item').forEach(function (item) {
          var text = norm(item.textContent);
          /* Общие термины (например, «работа») помечены тегом «общее для всех
             направлений» и должны оставаться видимыми при любом фильтре. */
          var shared = text.indexOf('общее для всех направлений') !== -1;
          var universeMatch = activeFilter === 'all' || shared || text.indexOf(activeFilter.toLocaleLowerCase('ru')) !== -1;
          var textMatch = !q || text.indexOf(q) !== -1;
          var entry = itemTerms.filter(function (candidate) { return candidate.item === item; })[0];
          var letterMatch = activeLetter === 'all' || (entry && entry.first === activeLetter);
          var hit = universeMatch && textMatch && letterMatch;
          item.hidden = !hit;
          if (hit) sectionCount++;
        });
        if (heads[idx]) heads[idx].hidden = sectionCount === 0;
        dl.hidden = sectionCount === 0;
        shown += sectionCount;
      });
      if (empty) empty.hidden = shown !== 0;
      var filtering = q || activeFilter !== 'all' || activeLetter !== 'all';
      if (status) status.textContent = filtering ? ('найдено: ' + shown + ' из ' + total) : '';
    }

    buildAlpha();
    input.addEventListener('input', render);
    filters.forEach(function (button) {
      button.addEventListener('click', function () {
        activeFilter = button.getAttribute('data-ws-glossary-filter');
        filters.forEach(function (other) { other.setAttribute('aria-pressed', other === button ? 'true' : 'false'); });
        render();
      });
    });
  }

  /* ——— 2. Тренажёр ——— */
  var ROUND = 10;
  var STORE_KEY = 'itsliventsev-drill-v1';
  var SHELF_KEY = 'itsliventsev-shelf-v1';
  var OPTION_LIMIT = 150;

  function clean(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  /* Определение в варианте ответа обрезаем по границе слова: читать четыре
     абзаца на мобильном — работа, а терять смысл нельзя. Полный текст
     показываем после ответа. */
  function shorten(text, limit) {
    var value = clean(text);
    if (value.length <= limit) return value;
    var cut = value.slice(0, limit);
    var space = cut.lastIndexOf(' ');
    if (space > limit * 0.6) cut = cut.slice(0, space);
    return cut.replace(/[.,;:—–-]+$/, '') + '…';
  }

  function readItems() {
    var items = [];
    Array.prototype.forEach.call(doc.querySelectorAll('dl.glossary-grid'), function (dl, groupIdx) {
      var head = dl.previousElementSibling;
      while (head && !/st-section-head/.test(head.className || '')) head = head.previousElementSibling;
      var title = head ? clean((head.querySelector('h2') || {}).textContent) : '';
      Array.prototype.forEach.call(dl.querySelectorAll('.glossary-item'), function (item) {
        var dt = item.querySelector('dt');
        var dd = item.querySelector('dd');
        if (!dt || !dd) return;
        var label = dt.cloneNode(true);
        Array.prototype.forEach.call(label.querySelectorAll('.gl-term-tag'), function (tag) { tag.remove(); });
        var term = clean(label.textContent);
        /* Ссылки на работы лежат внутри <dd>, но в определение термина не входят. */
        var defBox = dd.cloneNode(true);
        Array.prototype.forEach.call(defBox.querySelectorAll('.gl-work'), function (link) { link.remove(); });
        var def = clean(defBox.textContent);
        if (!term || !def) return;
        var tag = dt.querySelector('.gl-term-tag');
        items.push({
          term: term,
          def: def,
          universe: tag && !tag.classList.contains('gl-term-new') ? clean(tag.textContent) : '',
          group: groupIdx,
          title: title
        });
      });
    });
    return items;
  }

  function shuffle(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  /* Три неверных определения: сначала из того же раздела — так варианты
     не подсказывают ответ очевидной тематикой. Если рядом мало терминов,
     добираем из остального словаря. */
  function buildOptions(question, items) {
    var near = shuffle(items.filter(function (item) {
      return item !== question && item.group === question.group;
    }));
    var far = shuffle(items.filter(function (item) {
      return item !== question && item.group !== question.group;
    }));
    var pool = near.concat(far).filter(function (item) { return item.def !== question.def; });
    var options = [];
    var seen = {};
    seen[question.def] = true;
    for (var i = 0; i < pool.length && options.length < 3; i++) {
      if (seen[pool[i].def]) continue;
      seen[pool[i].def] = true;
      options.push({ text: shorten(pool[i].def, OPTION_LIMIT), full: pool[i].def, correct: false });
    }
    options.push({ text: shorten(question.def, OPTION_LIMIT), full: question.def, correct: true });
    return shuffle(options);
  }

  function loadBest() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var value = raw ? JSON.parse(raw) : null;
      if (!value || typeof value.right !== 'number' || typeof value.total !== 'number') return null;
      return value;
    } catch (e) { return null; }
  }

  function saveBest(right, total) {
    try {
      var best = loadBest();
      if (!best || right > best.right) {
        localStorage.setItem(STORE_KEY, JSON.stringify({ right: right, total: total }));
        syncProgress();
        return { right: right, total: total, fresh: true };
      }
      return best;
    } catch (e) { return null; }
  }

  /* ——— Полка повторения ———
     Промах тренажёра кладёт термин на полку; срок повторения растёт с числом
     промахов (1–4 дня). Данные — только localStorage, экспорт/импорт JSON
     переносит полку между устройствами. Новый ключ, старые не трогаем. */
  function shelfRead() {
    try {
      var raw = localStorage.getItem(SHELF_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function shelfWrite(list) {
    try { localStorage.setItem(SHELF_KEY, JSON.stringify(list)); } catch (e) { /* приватный режим */ }
  }

  function shelfDue(entry) {
    var step = Math.min(entry.misses || 1, 4) * 86400000;
    return (entry.last || entry.added || 0) + step - Date.now();
  }

  function shelfAdd(term) {
    if (!term) return;
    var list = shelfRead();
    var now = Date.now();
    var entry = null;
    for (var i = 0; i < list.length; i += 1) if (list[i].term === term) entry = list[i];
    if (entry) { entry.misses = (entry.misses || 1) + 1; entry.last = now; }
    else list.push({ term: term, misses: 1, added: now, last: now });
    shelfWrite(list);
    syncProgress();
    renderShelf();
  }

  function renderShelf() {
    var section = doc.querySelector('[data-shelf]');
    if (!section) return;
    var listBox = section.querySelector('[data-shelf-list]');
    var countBox = section.querySelector('[data-shelf-count]');
    var emptyBox = section.querySelector('[data-shelf-empty]');
    var list = shelfRead();
    section.hidden = list.length === 0;
    if (countBox) countBox.textContent = list.length ? list.length + ' на полке' : '';
    if (emptyBox) emptyBox.hidden = list.length !== 0;
    if (!listBox) return;
    listBox.innerHTML = '';
    list.forEach(function (entry) {
      var left = shelfDue(entry);
      var item = document.createElement('li');
      item.className = 'gl-shelf-item';
      var term = document.createElement('span');
      term.className = 'gl-shelf-term';
      term.textContent = entry.term;
      var due = document.createElement('span');
      due.className = 'gl-shelf-due';
      due.textContent = left <= 0
        ? 'пора повторить · промахов: ' + (entry.misses || 1)
        : 'через ' + Math.max(1, Math.ceil(left / 86400000)) + ' дн. · промахов: ' + (entry.misses || 1);
      var done = document.createElement('button');
      done.type = 'button';
      done.className = 'btn btn--ghost btn--sm gl-shelf-done';
      done.setAttribute('data-shelf-done', entry.term);
      done.textContent = 'вспомнил';
      item.appendChild(term);
      item.appendChild(due);
      item.appendChild(done);
      listBox.appendChild(item);
    });
  }

  function initShelf() {
    var section = doc.querySelector('[data-shelf]');
    if (!section) return;
    renderShelf();

    section.addEventListener('click', function (event) {
      var done = event.target && event.target.closest ? event.target.closest('[data-shelf-done]') : null;
      if (done) {
        var term = done.getAttribute('data-shelf-done');
        var list = shelfRead().filter(function (entry) { return entry.term !== term; });
        shelfWrite(list);
        syncProgress();
        renderShelf();
        var status = section.querySelector('[data-shelf-status]');
        if (status) status.textContent = '«' + term + '» снят с полки';
        return;
      }
      var exportBtn = event.target && event.target.closest ? event.target.closest('[data-shelf-export]') : null;
      if (exportBtn) {
        var payload = JSON.stringify({ version: 1, kind: 'itsliventsev-shelf', exported: new Date().toISOString(), entries: shelfRead() }, null, 2);
        var blob = new Blob([payload], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var link = doc.createElement('a');
        link.href = url;
        link.download = 'polka-povtoreniya.json';
        doc.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        var st = section.querySelector('[data-shelf-status]');
        if (st) st.textContent = 'файл выгружен';
        return;
      }
      var openBtn = event.target && event.target.closest ? event.target.closest('[data-shelf-import-open]') : null;
      if (openBtn) {
        var input = section.querySelector('[data-shelf-import]');
        if (input) input.click();
      }
    });

    var file = section.querySelector('[data-shelf-import]');
    if (file) {
      file.addEventListener('change', function () {
        var status = section.querySelector('[data-shelf-status]');
        var picked = file.files && file.files[0];
        if (!picked) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var data = JSON.parse(String(reader.result));
            var incoming = data && Array.isArray(data.entries) ? data.entries : [];
            var merged = shelfRead();
            incoming.forEach(function (entry) {
              if (!entry || typeof entry.term !== 'string' || !entry.term) return;
              var found = null;
              for (var i = 0; i < merged.length; i += 1) if (merged[i].term === entry.term) found = merged[i];
              if (found) {
                found.misses = Math.max(found.misses || 1, entry.misses || 1);
                found.added = Math.min(found.added || Date.now(), entry.added || Date.now());
                found.last = Math.max(found.last || 0, entry.last || 0);
              } else {
                merged.push({ term: entry.term, misses: entry.misses || 1, added: entry.added || Date.now(), last: entry.last || Date.now() });
              }
            });
            shelfWrite(merged);
            syncProgress();
            renderShelf();
            if (status) status.textContent = 'импортировано записей: ' + incoming.length;
          } catch (error) {
            if (status) status.textContent = 'файл не похож на выгрузку полки';
          }
          file.value = '';
        };
        reader.readAsText(picked);
      });
    }
  }

  function initDrill() {
    var zone = doc.querySelector('[data-drill-zone]');
    var panel = doc.querySelector('[data-drill]');
    var trigger = doc.querySelector('[data-drill-open]');
    if (!zone || !panel || !trigger) return;

    var items = readItems();
    if (items.length < 4) return;

    var count = panel.querySelector('[data-drill-count]');
    var dots = panel.querySelector('[data-drill-dots]');
    var termBox = panel.querySelector('[data-drill-term]');
    var optionsBox = panel.querySelector('[data-drill-options]');
    var verdict = panel.querySelector('[data-drill-verdict]');
    var next = panel.querySelector('[data-drill-next]');
    var again = panel.querySelector('[data-drill-again]');
    var bestBox = panel.querySelector('[data-drill-best]');
    var close = panel.querySelector('[data-drill-close]');

    var questions = [];
    var index = 0;
    var right = 0;
    var answered = false;
    var finished = false;

    zone.hidden = false;
    trigger.hidden = false;

    function showBest() {
      if (!bestBox) return;
      var best = loadBest();
      bestBox.textContent = best ? ('лучший результат: ' + best.right + ' из ' + best.total) : '';
    }

    function paintDots() {
      if (!dots) return;
      dots.innerHTML = '';
      questions.forEach(function (question, i) {
        var dot = doc.createElement('i');
        dot.setAttribute('data-dot', '');
        if (i < index) dot.setAttribute('data-state', 'done');
        else if (i === index && !finished) dot.setAttribute('data-state', 'now');
        dots.appendChild(dot);
      });
    }

    function start() {
      questions = shuffle(items).slice(0, Math.min(ROUND, items.length));
      index = 0;
      right = 0;
      finished = false;
      panel.hidden = false;
      showBest();
      render();
    }

    function render() {
      var question = questions[index];
      if (!question) return finish();
      answered = false;
      finished = false;
      if (count) count.textContent = (index + 1) + ' / ' + questions.length;
      if (termBox) {
        termBox.textContent = question.term;
        termBox.setAttribute('data-universe', question.universe || 'словарь');
      }
      if (verdict) {
        verdict.textContent = 'выберите верное определение';
        verdict.removeAttribute('data-state');
      }
      if (next) next.hidden = true;
      if (again) again.hidden = true;
      if (optionsBox) {
        optionsBox.innerHTML = '';
        buildOptions(question, items).forEach(function (option, i) {
          var button = doc.createElement('button');
          button.type = 'button';
          button.className = 'gl-drill-option';
          button.setAttribute('data-drill-option', '');
          if (option.correct) button.setAttribute('data-correct', 'true');
          var key = doc.createElement('span');
          key.className = 'gl-drill-key';
          key.textContent = String(i + 1);
          var text = doc.createElement('span');
          text.className = 'gl-drill-def';
          text.textContent = option.text;
          button.appendChild(key);
          button.appendChild(text);
          button.addEventListener('click', function () { answer(button); });
          optionsBox.appendChild(button);
        });
      }
      paintDots();
    }

    function answer(button) {
      if (answered || finished) return;
      answered = true;
      var question = questions[index];
      var ok = button.getAttribute('data-correct') === 'true';
      if (ok) right++;
      else shelfAdd(question.term);
      Array.prototype.forEach.call(optionsBox.querySelectorAll('[data-drill-option]'), function (option) {
        option.disabled = true;
        if (option.getAttribute('data-correct') === 'true') option.setAttribute('data-state', 'right');
        else if (option === button) option.setAttribute('data-state', 'wrong');
      });
      if (verdict) {
        verdict.setAttribute('data-state', ok ? 'right' : 'wrong');
        verdict.textContent = (ok ? 'верно. ' : 'мимо. ') + question.term + ' — ' + question.def;
      }
      if (next) next.hidden = false;
      paintDots();
    }

    function finish() {
      finished = true;
      var best = saveBest(right, questions.length);
      if (count) count.textContent = right + ' из ' + questions.length;
      if (termBox) {
        termBox.textContent = 'круг закрыт';
        termBox.removeAttribute('data-universe');
      }
      if (optionsBox) optionsBox.innerHTML = '';
      if (verdict) {
        verdict.setAttribute('data-state', right >= Math.ceil(questions.length * 0.7) ? 'right' : 'wrong');
        verdict.textContent = right === questions.length
          ? 'чисто: все ' + questions.length + ' терминов угаданы без промаха.'
          : 'угадано ' + right + ' из ' + questions.length + '. Лучшее можно побить — раунд собирается заново из всего словаря.';
      }
      if (next) next.hidden = true;
      if (again) again.hidden = false;
      if (bestBox) {
        bestBox.textContent = best ? ('лучший результат: ' + best.right + ' из ' + best.total) : '';
      }
      paintDots();
      if (again) again.focus();
    }

    function open() {
      start();
      if (typeof panel.scrollIntoView === 'function') {
        try { panel.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { panel.scrollIntoView(); }
      }
      var first = optionsBox && optionsBox.querySelector('[data-drill-option]');
      if (first) first.focus();
    }

    function shut() {
      panel.hidden = true;
      trigger.focus();
    }

    trigger.addEventListener('click', open);
    if (close) close.addEventListener('click', shut);
    if (next) next.addEventListener('click', function () { index++; render(); });
    if (again) again.addEventListener('click', start);

    /* Клавиши 1–4 отвечают за вариант, Escape закрывает тренажёр: мышкой
       на десяти вопросах подряд работать медленно. */
    panel.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { event.preventDefault(); shut(); return; }
      var digit = parseInt(event.key, 10);
      if (!(digit >= 1 && digit <= 4) || answered || finished) return;
      var option = optionsBox && optionsBox.querySelectorAll('[data-drill-option]')[digit - 1];
      if (option) { event.preventDefault(); answer(option); }
    });
  }

  function initWhere() {
    var map = [
      ['Сетевая лаборатория', '/stands/setpolis.html', 'Сетевая лаборатория'],
      ['Офисная лаборатория', '/stands/office/index.html', 'Офисная лаборатория'],
      ['Серверная лаборатория', '/stands/ops/index.html', 'Серверная лаборатория'],
      ['ИИ-лаборатория', '/stands/ai/index.html', 'ИИ-лаборатория']
    ];
    Array.prototype.forEach.call(doc.querySelectorAll('.glossary-item'), function (item) {
      if (item.querySelector('.gl-where')) return;
      var tag = item.querySelector('.gl-term-tag');
      var label = tag ? tag.textContent.trim() : '';
      var hit = map.filter(function (m) { return m[0] === label; })[0] || ['', '/stands/index.html', 'Практика'];
      var p = doc.createElement('p');
      p.className = 'gl-where';
      var span = doc.createElement('span');
      span.textContent = 'Где встречается: ';
      var a = doc.createElement('a');
      a.href = hit[1];
      a.textContent = hit[2];
      p.appendChild(span); p.appendChild(a);
      var dd = item.querySelector('dd');
      if (dd) dd.appendChild(p); else item.appendChild(p);
    });
  }

  function boot() {
    initFilter();
    initDrill();
    initShelf();
    initWhere();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
