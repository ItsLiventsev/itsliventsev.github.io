/* ==========================================================================
   AI Direction — движки
   Новые изолированные виджеты для «ИИ-лаборатории». Ноль зависимостей,
   состояние — в localStorage. Все виджеты живут на data-ai-*.
   1) Трекер ПК — чек-листы компетенций, прогресс в браузере
   2) Промпт-лаборатория — сборка промпта и оценка качества
   3) Прогресс направления — единый индикатор
   4) Геймификация — бейджи по рубежам
   Без JS страница читается и работает (табличные фолбэки).
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_PREFIX = 'ai-v1:';
  var KEY_PK = STORAGE_PREFIX + 'pk';
  var KEY_BADGE = STORAGE_PREFIX + 'badge';
  var KEY_HERO_ROUTE = STORAGE_PREFIX + 'hero-route';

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
  function has(el, cls) { return el.classList.contains(cls); }

  /* ---------- Общий прогресс направления ---------- */
  function updateHeroRoute() {
    var routeFill = $('[data-ai-hero-route]');
    if (!routeFill) return;
    var pk = readJSON(KEY_PK, {});
    var items = $all('.a-track-item input[data-ai-pk]');
    if (!items.length) return;
    var done = items.filter(function (i) { return i.checked; }).length;
    var pct = Math.round((done / items.length) * 100);
    routeFill.style.width = pct + '%';
    var label = $('[data-ai-hero-route-label]');
    if (label) label.textContent = pct + '% компетенций';
  }

  /* ---------- Трекер ПК ---------- */
  function initPK() {
    var root = $('[data-ai-pk-root]');
    if (!root) return;
    var items = $all('.a-track-item input[data-ai-pk]', root);
    var saved = readJSON(KEY_PK, {});
    items.forEach(function (input) {
      var id = input.getAttribute('data-ai-pk');
      if (saved[id] === true) input.checked = true;
      input.addEventListener('change', function () {
        saved[id] = input.checked;
        writeJSON(KEY_PK, saved);
        syncPK();
      });
    });
    // Рендер списка под именами — на всякий случай восстанавливаем состояние
    var list = $('[data-ai-pk-list]', root);
    if (list) list.textContent = items.filter(function (i) { return i.checked; }).length + ' из ' + items.length + ' ПК';
  }

  function syncPK() {
    var items = $all('.a-track-item input[data-ai-pk]');
    var done = items.filter(function (i) { return i.checked; }).length;
    var pct = items.length ? Math.round((done / items.length) * 100) : 0;
    $all('[data-ai-pk-meter]').forEach(function (meter) {
      var fill = meter.querySelector('i');
      if (fill) fill.style.width = pct + '%';
      var head = meter.parentElement && meter.parentElement.querySelector('[data-ai-pk-percent]');
      if (head) head.textContent = pct + '%';
    });
    $all('[data-ai-pk-list]').forEach(function (list) {
      list.textContent = done + ' из ' + items.length + ' ПК · ' + pct + '%';
    });
    updateHeroRoute();
    syncBadges();
  }

  /* ---------- Геймификация ---------- */
  function syncBadges() {
    var items = $all('.a-track-item input[data-ai-pk]');
    var done = items.filter(function (i) { return i.checked; }).length;
    var total = items.length || 1;
    var pct = done / total;
    // Четыре порога: 0 / 25 / 60 / 100
    var thresholds = [0.25, 0.6, 1.0];
    var unlocked = thresholds.reduce(function (acc, t) { return pct >= t ? acc + 1 : acc; }, 0);

    $all('.a-badge-card[data-ai-badge]').forEach(function (card) {
      var threshold = parseFloat(card.getAttribute('data-ai-badge')) || 0;
      var on = pct >= threshold;
      card.classList.toggle('a-badge-card--on', on);
      card.setAttribute('data-on', String(on));
    });
    var meter = $('[data-ai-badge-meter]');
    if (meter) {
      var fill = meter.querySelector('i');
      if (fill) fill.style.width = Math.round(pct * 100) + '%';
    }
    var stage = $('[data-ai-badge-stage]');
    if (stage) {
      if (pct >= 1) stage.textContent = 'Мастер ИИ';
      else if (pct >= 0.6) stage.textContent = 'Специалист';
      else if (pct >= 0.25) stage.textContent = 'Практик';
      else stage.textContent = 'Новичок';
    }
    var count = $('[data-ai-badge-count]');
    if (count) count.textContent = unlocked + ' из ' + thresholds.length + ' бейджей';
  }

  /* ---------- Промпт-лаборатория ---------- */
  function initPromptLab() {
    var form = $('[data-ai-prompt-lab]');
    if (!form) return;
    var out = $('[data-ai-prompt-out]', form);
    var scoreFill = $('[data-ai-score-fill]', form);
    var scoreLabel = $('[data-ai-score-label]', form);
    var tips = $('[data-ai-tips]', form);
    if (!out) return;

    var ROLES = {
      analyst: ['Ты — аналитик данных', 'Ты — инженер по обработке данных'],
      coder: ['Ты — бэкенд-разработчик', 'Ты — мобильный разработчик'],
      reviewer: ['Ты — ревьюер', 'Ты — тестировщик'],
      teacher: ['Ты — наставник', 'Ты — технолог'],
      designer: ['Ты — продуктовик', 'Ты — UX-дизайнер']
    };
    var FORMATS = {
      table: ['Выдавай таблицу Markdown', 'Формат ответа — таблица Markdown'],
      bullets: ['Выдавай маркированные списки', 'Формат ответа — маркированный список'],
      code: ['Выдавай код и краткие пояснения', 'Формат ответа — код с комментариями'],
      story: ['Выдавай повествование', 'Формат ответа — связный текст'],
      json: ['Выдавай чистый JSON', 'Формат ответа — JSON']
    };

    function score(prompt) {
      var s = 0;
      if (/[—–-]/.test(prompt) || prompt.length > 40) s += 20; // ширина
      if (/[*#]/.test(prompt) || /^[A-Z«][а-я]/.test(prompt)) s += 15; // структура
      if (/([«"][^»"]{4,}[»"])/.test(prompt)) s += 15; // цитаты
      if (prompt.match(/(роль|задача|контекст|формат|огранич|критер|результат)/gi)) s += 30; // якоря
      if (prompt.length > 180) s += 20; // полнота
      return Math.min(100, s);
    }

    function render() {
      var roleInput = $('[data-ai-role]', form);
      var taskInput = $('[data-ai-task]', form);
      var contextInput = $('[data-ai-context]', form);
      var constraintsInput = $('[data-ai-constraints]', form);
      var formatInput = $('[data-ai-format]', form);
      var roleKey = (roleInput && roleInput.value) || 'coder';
      var formatKey = (formatInput && formatInput.value) || 'bullets';
      var task = (taskInput && taskInput.value || '').trim();
      var context = (contextInput && contextInput.value || '').trim();
      var constraints = (constraintsInput && constraintsInput.value || '').trim();

      var role = ROLES[roleKey] ? ROLES[roleKey][0] : ROLES.coder[0];
      var formatLine = FORMATS[formatKey] ? FORMATS[formatKey][0] : FORMATS.bullets[0];

      var lines = [role + '.'];
      if (context) lines.push('Контекст: ' + context + '.');
      if (task) lines.push('Задача: ' + task + '.');
      lines.push('Формат: ' + formatLine + '.');
      if (constraints) lines.push('Ограничения: ' + constraints + '.');
      var prompt = lines.join('\n');
      out.textContent = prompt;

      var s = task ? score(prompt) : 0;
      if (scoreFill) scoreFill.style.width = s + '%';
      if (scoreLabel) scoreLabel.textContent = s + '%';
      if (tips) {
        var advice = [];
        if (!task) advice.push('Вставь конкретную задачу — без неё промпт не даёт работы.');
        if (!context) advice.push('Добавь контекст — когда/зачем/кто смотрит на результат.');
        if (!constraints) advice.push('Добавь ограничение — без него ответ раздуется.');
        if (!out || out.textContent.length < 60) advice.push('Пропиши формат — модель не должна самоделать структуру.');
        tips.textContent = advice.length ? advice.join(' ') : 'Промпт собран и проверен. Запускай.';
      }
    }

    ['input', 'change'].forEach(function (event) { form.addEventListener(event, render); });
    render();
    var copyBtn = form.querySelector('[data-ai-prompt-copy]');
    var copyStatus = form.querySelector('[data-ai-copy-status]');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = out.textContent || out.value || '';
        var done = function () {
          copyBtn.classList.add('is-copied');
          copyBtn.textContent = 'Скопировано';
          if (copyStatus) copyStatus.textContent = 'Промпт скопирован в буфер обмена';
          if (window.MTToast) window.MTToast.show('Промпт скопирован', { type: 'ok' });
          window.setTimeout(function () { copyBtn.classList.remove('is-copied'); copyBtn.textContent = 'Скопировать промпт'; }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(function () {
            if (copyStatus) copyStatus.textContent = 'Не удалось скопировать автоматически — выделите текст вручную.';
          });
        } else if (out.select) {
          out.select();
          try { document.execCommand('copy'); done(); } catch (error) { if (copyStatus) copyStatus.textContent = 'Скопируйте текст вручную.'; }
        }
      });
    }
  }

  /* ---------- ЭТАП: инициализация ---------- */
  function init() {
    initPK();
    syncPK();
    initPromptLab();
    // Горизонтальная шкала прогресса компетенций (ширину задаёт syncPK/updateHeroRoute).
    // Отдельного скролл-обработчика нет: он перезаписывал бы реальный прогресс ПК.
    updateHeroRoute();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
