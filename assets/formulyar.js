/* ==========================================================================
   itsliventsev · formulyar.js — интерактив лендинга itsformulyar
   Всё на нативных элементах: шаги со скриншотами, расчёт состава пакета,
   счётчики чисел и копирование команды CLI. Без JS страница читается:
   все шаги и документы описаны в разметке, а расчёт показывает пример.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  var body = doc.body;
  if (!body || !body.classList.contains('fm-page')) return;

  /* ——— Шаги «Как работает»: вкладки со скриншотами ——— */
  var steps = doc.querySelector('[data-fm-steps]');
  if (steps) {
    var tabs = Array.prototype.slice.call(steps.querySelectorAll('[data-fm-step]'));
    var panels = Array.prototype.slice.call(steps.querySelectorAll('[data-fm-panel]'));
    var count = steps.querySelector('[data-fm-step-count]');
    var current = 0;
    var prev = steps.querySelector('[data-fm-step-prev]');
    var next = steps.querySelector('[data-fm-step-next]');
    var selectStep = function (index) {
      if (!panels.length) return;
      current = Math.max(0, Math.min(panels.length - 1, index));
      tabs.forEach(function (tab) {
        var active = Number(tab.getAttribute('data-fm-step')) === current + 1;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.setAttribute('tabindex', active ? '0' : '-1');
      });
      panels.forEach(function (panel) {
        var active = Number(panel.getAttribute('data-fm-panel')) === current + 1;
        panel.hidden = !active;
      });
      if (count) count.textContent = 'Шаг ' + (current + 1) + ' из ' + panels.length;
      if (prev) prev.disabled = current === 0;
      if (next) next.disabled = current === panels.length - 1;
    };
    var focusActiveTab = function () {
      if (tabs[current]) tabs[current].focus({ preventScroll: true });
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { selectStep(i); });
      tab.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          event.preventDefault();
          selectStep(current + 1);
          if (tabs[current]) tabs[current].focus();
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          event.preventDefault();
          selectStep(current - 1);
          if (tabs[current]) tabs[current].focus();
        } else if (event.key === 'Home') {
          event.preventDefault();
          selectStep(0);
          if (tabs[0]) tabs[0].focus();
        } else if (event.key === 'End') {
          event.preventDefault();
          selectStep(tabs.length - 1);
          if (tabs[tabs.length - 1]) tabs[tabs.length - 1].focus();
        }
      });
    });
    if (prev) prev.addEventListener('click', function () { selectStep(current - 1); focusActiveTab(); });
    if (next) next.addEventListener('click', function () { selectStep(current + 1); focusActiveTab(); });
    selectStep(0);
  }

  /* ——— «Настройте под себя»: считаем состав пакета ——— */
  var config = doc.querySelector('[data-fm-config]');
  if (config) {
    var roleButtons = Array.prototype.slice.call(config.querySelectorAll('[data-fm-role]'));
    var range = config.querySelector('[data-fm-students]');
    var rangeOut = config.querySelector('[data-fm-students-out]');
    var zip = config.querySelector('[data-fm-zip]');
    var totalEl = config.querySelector('[data-fm-total]');
    var rows = {
      assignment: config.querySelector('[data-fm-row="assignment"]'),
      diary: config.querySelector('[data-fm-row="diary"]'),
      attestation: config.querySelector('[data-fm-row="attestation"]'),
      characteristic: config.querySelector('[data-fm-row="characteristic"]'),
      tabyel: config.querySelector('[data-fm-row="tabyel"]'),
      archive: config.querySelector('[data-fm-row="archive"]')
    };
    var resultNote = config.querySelector('[data-fm-result-note]');
    var role = 'student';
    /* Числа считаются синхронно: раньше rAF-анимация показывала неверные
       промежуточные значения («10 студентов → 6 файлов»), а скринридер
       зачитывал их из aria-live. Анимируется только появление подписи. */
    var setNumber = function (el, value) {
      if (!el) return;
      el.textContent = String(value);
      el.setAttribute('data-value', String(value));
    };
    var recompute = function () {
      var n = Math.max(1, Math.min(40, Number(range ? range.value : 1) || 1));
      if (rangeOut) rangeOut.textContent = 'студентов: ' + n;
      var withZip = zip ? zip.checked : true;
      var docs = n * 5;
      var total = docs + (withZip ? 1 : 0);
      setNumber(totalEl, total);
      Object.keys(rows).forEach(function (key) {
        var row = rows[key];
        if (!row) return;
        var value = key === 'archive' ? (withZip ? 1 : 0) : n;
        var out = row.querySelector('b');
        if (out) setNumber(out, value);
        row.hidden = key === 'archive' && !withZip;
      });
      if (resultNote) {
        resultNote.textContent = role === 'teacher'
          ? 'Поток из ' + n + ' студентов: документы раскладываются по папкам студентов и групп, табели — в отдельную папку. Архив — один ZIP на всех.'
          : 'Анкета на одного студента: пять документов из одних данных. Всё собирается в браузере — файлы не покидают устройство.';
      }
    };
    roleButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        role = button.getAttribute('data-fm-role') || 'student';
        roleButtons.forEach(function (other) {
          other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
        });
        recompute();
      });
    });
    if (range) range.addEventListener('input', recompute);
    if (zip) zip.addEventListener('change', recompute);
    recompute();
  }

  /* ——— Счётчики чисел первого экрана ———
     Финальные значения стоят в разметке и не анимируются: раньше счётчик
     стартовал с нуля и первые ~600 мс показывал «3 документа» и «1 роль»
     вместо «5/1/2/0» (аудит F-05, Nielsen #1). */

  /* ——— Копирование команды CLI и уведомление ——— */
  var toast = doc.querySelector('[data-fm-toast]');
  var toastTimer = null;
  var notify = function (message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-on');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  };
  var copyButtons = Array.prototype.slice.call(doc.querySelectorAll('[data-fm-copy]'));
  copyButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var target = doc.querySelector(button.getAttribute('data-fm-copy'));
      var text = target ? target.textContent.trim() : '';
      var done = function (ok) { notify(ok ? 'Команда скопирована' : 'Не удалось скопировать — выделите команду вручную'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        try {
          var area = doc.createElement('textarea');
          area.value = text;
          area.setAttribute('readonly', '');
          area.hidden = true;
          doc.body.appendChild(area);
          area.select();
          var ok = doc.execCommand('copy');
          doc.body.removeChild(area);
          done(ok);
        } catch (error) { done(false); }
      }
    });
  });
})();
