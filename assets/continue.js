/* ==========================================================================
   itsliventsev · continue.js — блок «Продолжить» на главной
   Читает прогресс ИИ-лаборатории (ai-v1:lab:*) и профиль сетевой лаборатории
   из localStorage, показывает возвратному студенту точку входа и умеет
   экспортировать/импортировать копию прогресса. Ключи не мутируются при чтении.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  (function initContinue() {
    var path = location.pathname;
    if (path !== '/' && path !== '/index.html') return;
    var box = doc.querySelector('[data-hn-continue]');
    if (!box) return;
    var where = box.querySelector('[data-continue-where]');
    var link = box.querySelector('[data-continue-link]');
    var note = box.querySelector('[data-continue-note]');
    var exportBtn = box.querySelector('[data-continue-export]');
    var importBtn = box.querySelector('[data-continue-import-btn]');
    var importInput = box.querySelector('[data-continue-import]');
    var PREFIXES = ['ai-v1:', 'stands-', 'league-', 'office-', 'ops-', 'formulyar.'];
    var LAB_TITLES = {
      'm01-01': 'ИИ-лаборатория · модуль для вызова модели',
      'm01-02': 'ИИ-лаборатория · экран приложения с ИИ-подсказкой',
      'm01-03': 'ИИ-лаборатория · тестирование ИИ-модуля',
      'm02-01': 'ИИ-лаборатория · база данных учебного помощника',
      'm02-02': 'ИИ-лаборатория · SQL и данные для ИИ',
      'm03-01': 'ИИ-лаборатория · обучение и оценка модели',
      'm03-02': 'ИИ-лаборатория · сервис с моделью',
      'm03-03': 'ИИ-лаборатория · промпты и визуализация'
    };
    function storageKeys() {
      try { return Object.keys(localStorage); } catch (error) { return []; }
    }
    function readKey(key) {
      try { return localStorage.getItem(key); } catch (error) { return null; }
    }
    function isProgressKey(key) {
      return PREFIXES.some(function (prefix) { return key.indexOf(prefix) === 0; });
    }
    function showContinue() { box.hidden = false; }

    var labs = [];
    storageKeys().forEach(function (key) {
      if (key.indexOf('ai-v1:lab:') !== 0) return;
      var id = key.slice('ai-v1:lab:'.length);
      if (!LAB_TITLES[id]) return;
      var state = null;
      try { state = JSON.parse(readKey(key) || 'null'); } catch (error) { state = null; }
      if (!state) return;
      var score = (state.done && state.done.quiz ? 1 : 0) + (state.done && state.done.sim ? 1 : 0);
      var tasks = state.tasks || {};
      Object.keys(tasks).forEach(function (taskKey) {
        if (tasks[taskKey] && tasks[taskKey].passed && tasks[taskKey].passed.pass) score += 1;
      });
      labs.push({ id: id, score: score, title: LAB_TITLES[id], href: 'stands/ai/' + id + '.html' });
    });
    labs.sort(function (a, b) { return b.score - a.score; });

    var profile = null;
    try { profile = JSON.parse(readKey('stands-profile') || 'null'); } catch (error) { profile = null; }
    var ledger = [];
    try { ledger = JSON.parse(readKey('league-ledger') || '[]'); } catch (error) { ledger = []; }

    if (labs.length) {
      var best = labs[0];
      if (where) where.textContent = best.title + (best.score ? '' : ' · начало положено');
      if (link) link.setAttribute('href', best.href);
      showContinue();
    } else if (profile && profile.id) {
      if (where) where.textContent = 'Сетевая лаборатория';
      if (link) link.setAttribute('href', 'stands/setpolis.html#cab-dashboard');
      showContinue();
      var last = null;
      if (Array.isArray(ledger)) {
        ledger.forEach(function (event) {
          if (event && event.profileId === profile.id && event.standId && (!last || String(event.at || '') >= String(last.at || ''))) last = event;
        });
      }
      if (last) {
        fetch('/assets/data/works.json', { cache: 'no-cache' })
          .then(function (response) { return response.ok ? response.json() : null; })
          .then(function (data) {
            var work = data && data.works && data.works[last.standId];
            if (!work || !work.href || !work.title) return;
            if (where) where.textContent = work.title;
            if (link) link.setAttribute('href', work.href);
          })
          .catch(function () { /* остаётся ссылка на кабинет */ });
      }
    } else {
      return;
    }

    var ringEl = box.querySelector('[data-continue-progress]');
    if (ringEl && window.MTProgress) {
      var ps = window.MTProgress.summary();
      var pct = ps.works ? Math.min(100, Math.round(ps.works / 15 * 100)) : 0;
      ringEl.value = pct;
      ringEl.setAttribute('aria-valuetext', pct + '% · работ: ' + ps.works + ' · XP: ' + ps.xp);
      if (note) note.textContent = 'Прогресс ' + ps.schema + ': работ — ' + ps.works + ', XP — ' + ps.xp + ', записей — ' + ps.keys + '. Копия прогресса сохраняется в этом браузере.';
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var data = {};
        storageKeys().forEach(function (key) {
          if (isProgressKey(key)) data[key] = readKey(key);
        });
        var payload = { version: 1, exportedAt: new Date().toISOString(), data: data };
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var anchor = doc.createElement('a');
        anchor.href = url;
        anchor.download = 'progress-itsliventsev.json';
        doc.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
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
            var data = parsed && parsed.data ? parsed.data : parsed;
            var keys = Object.keys(data || {}).filter(function (key) {
              return typeof data[key] === 'string' && isProgressKey(key);
            });
            if (!keys.length) {
              if (note) note.textContent = 'В файле не нашлось данных прогресса.';
              return;
            }
            if (!window.confirm('Загрузить копию прогресса? Текущие данные этих разделов в браузере будут заменены.')) return;
            keys.forEach(function (key) {
              try { localStorage.setItem(key, data[key]); } catch (error) { /* приватный режим */ }
            });
            location.reload();
          } catch (error) {
            if (note) note.textContent = 'Не удалось прочитать файл: это не JSON-копия прогресса.';
          }
        };
        reader.readAsText(file);
        importInput.value = '';
      });
    }
  })();

})();
