/* ==========================================================================
   continue.js — рендер единого CTA «Продолжить» из MTProgress (progress/2).
   Никаких собственных чтений старых ключей и отдельного формата экспорта.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  var box = doc.querySelector('[data-hn-continue]');
  if (!box) return;
  var P = window.MTProgress || null;
  if (!P) return;
  var where = box.querySelector('[data-continue-where]');
  var link = box.querySelector('[data-continue-link]');
  var note = box.querySelector('[data-continue-note]');
  var exportBtn = box.querySelector('[data-continue-export]');
  var importBtn = box.querySelector('[data-continue-import-btn]');
  var importInput = box.querySelector('[data-continue-import]');
  var path = location.pathname;
  var isHome = path === '/' || path === '/index.html';

  function targetHref(target) {
    if (!target || !target.href) return null;
    if (target.kind === 'ai-lab') return isHome ? target.href.replace(/^\//, '') : target.href;
    if (target.kind === 'network') return isHome ? target.href.replace(/^\//, '') : target.href;
    return target.href;
  }
  function paintSummary() {
    var s = P.summary();
    var ringEl = box.querySelector('[data-continue-progress]');
    if (ringEl) {
      ringEl.value = s.percent;
      ringEl.setAttribute('aria-valuetext', s.percent + '% · работ: ' + s.works + ' из ' + s.totalWorks + ' · XP: ' + s.xp);
    }
    if (note) note.textContent = 'Прогресс ' + s.schema + ': работ — ' + s.works + ' из ' + s.totalWorks + ', XP — ' + s.xp + ', записей — ' + s.keys + '. Копия прогресса сохраняется в этом браузере.';
  }
  function showTarget(target) {
    if (!target) return;
    if (where) where.textContent = target.title || 'в каталоге практики';
    if (link) link.setAttribute('href', targetHref(target) || 'stands/index.html');
    box.hidden = false;
    var headerCta = doc.querySelector('.hn-header-cta');
    if (headerCta && target.href) {
      headerCta.textContent = 'Продолжить';
      headerCta.setAttribute('href', target.href);
      headerCta.setAttribute('title', target.title || 'Продолжить');
    }
    var heroCta = doc.querySelector('.hn-hero-actions a.btn--primary');
    if (heroCta && target.href) {
      heroCta.textContent = 'Продолжить';
      heroCta.setAttribute('href', target.href);
    }
  }
  function init() {
    var target = P.getContinueTarget();
    if (!target) return;
    showTarget(target);
    paintSummary();
    if (target.kind === 'network' && target.standId) {
      fetch('/assets/data/works.json', { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          var work = data && data.works && data.works[target.standId];
          if (work && work.title && work.href) showTarget({ kind: 'network', title: work.title, href: work.href });
        })
        .catch(function () {});
    }
    P.subscribe(function () { var next = P.getContinueTarget(); if (next) showTarget(next); paintSummary(); });
  }
  if (exportBtn) {
    exportBtn.addEventListener('click', function () {
      var payload = P.exportData();
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = doc.createElement('a');
      a.href = url; a.download = 'progress-itsliventsev.json';
      doc.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
  }
  if (importBtn && importInput) {
    importBtn.addEventListener('click', function () { importInput.click(); });
    importInput.addEventListener('change', function () {
      var file = importInput.files && importInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result));
          if (!window.confirm('Загрузить копию прогресса? Текущие данные этих разделов в браузере будут заменены.')) return;
          var res = P.importData(parsed);
          if (!res.ok) { if (note) note.textContent = 'В файле не нашлось данных прогресса.'; return; }
          location.reload();
        } catch (error) { if (note) note.textContent = 'Не удалось прочитать файл: это не JSON-копия прогресса.'; }
      };
      reader.readAsText(file);
      importInput.value = '';
    });
  }
  init();
})();
