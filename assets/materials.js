/* ==========================================================================
   Материалы · поиск, фильтр по разделу программы и пустое состояние.
   Без JS все 25 карточек остаются видимыми, ссылки открывают PDF.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  var body = doc.body;
  if (!body || !body.classList.contains('mt-page')) return;

  var list = doc.querySelector('[data-materials-list]');
  if (!list) return;

  var items = Array.prototype.slice.call(list.querySelectorAll('[data-materials-item]'));
  var groups = Array.prototype.slice.call(list.querySelectorAll('[data-materials-group]'));
  var query = doc.querySelector('[data-materials-query]');
  var section = doc.querySelector('[data-materials-section]');
  var sort = doc.querySelector('[data-materials-sort]');
  var clear = doc.querySelector('[data-materials-clear]');
  var status = doc.querySelector('[data-materials-status]');
  var empty = doc.querySelector('[data-materials-empty]');
  var globalHint = doc.querySelector('[data-materials-global-hint]');
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  function norm(value) {
    return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }

  function orderOf(item) {
    return Number(item.getAttribute('data-materials-order') || 0);
  }

  /* Сортировка идёт внутри своего раздела: программа остаётся оглавлением,
     а «по названию» и «сначала обновлённые» переставляют карточки в нём. */
  function sortItems() {
    var mode = sort ? sort.value : 'default';
    groups.forEach(function (group) {
      var box = group.querySelector('.mt-list');
      if (!box) return;
      var ordered = Array.prototype.slice.call(box.querySelectorAll('[data-materials-item]'));
      ordered.sort(function (a, b) {
        if (mode === 'title') {
          var byTitle = norm(a.getAttribute('data-materials-title') || a.textContent)
            .localeCompare(norm(b.getAttribute('data-materials-title') || b.textContent), 'ru');
          if (byTitle) return byTitle;
        } else if (mode === 'updated') {
          var byDate = String(b.getAttribute('data-materials-updated') || '')
            .localeCompare(String(a.getAttribute('data-materials-updated') || ''));
          if (byDate) return byDate;
        } else if (mode === 'saved') {
          var aSaved = a.querySelector('[data-materials-save][aria-pressed="true"]') ? 0 : 1;
          var bSaved = b.querySelector('[data-materials-save][aria-pressed="true"]') ? 0 : 1;
          if (aSaved !== bSaved) return aSaved - bSaved;
        }
        return orderOf(a) - orderOf(b);
      });
      ordered.forEach(function (item) { box.appendChild(item); });
    });
  }

  function apply() {
    var q = norm(query ? query.value : '');
    var sec = section ? section.value : 'all';
    var shown = 0;

    items.forEach(function (item) {
      var text = norm(item.getAttribute('data-materials-search') || item.textContent);
      var ok = (sec === 'all' || item.getAttribute('data-materials-part') === sec) && (!q || text.indexOf(q) !== -1);
      item.hidden = !ok;
      if (ok) shown += 1;
    });

    groups.forEach(function (group) {
      var count = Array.prototype.slice.call(group.querySelectorAll('[data-materials-item]')).filter(function (item) {
        return !item.hidden;
      }).length;
      group.hidden = count === 0;
      var counter = group.querySelector('[data-materials-count]');
      if (counter) counter.textContent = String(count);
    });

    var filtered = q !== '' || (sec && sec !== 'all');
    if (status) {
      if (filtered) status.textContent = shown ? 'Найдено: ' + shown + ' из ' + items.length : 'Ничего не найдено';
      else status.textContent = 'Показано: ' + shown + ' из ' + items.length;
    }
    if (empty) empty.hidden = shown !== 0;
    if (clear) clear.hidden = q === '' && (!sec || sec === 'all');
    if (globalHint) {
      var rawQuery = query ? query.value.trim().replace(/\s+/g, ' ') : '';
      if (rawQuery) {
        globalHint.hidden = false;
        globalHint.textContent = 'Искать «' + rawQuery + '» по всему сайту' + (coarse ? '' : ' (Ctrl+K)') + ' →';
      } else {
        globalHint.hidden = true;
        globalHint.textContent = '';
      }
    }
  }

  if (query) {
    query.addEventListener('input', apply);
    query.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && query.value) {
        query.value = '';
        apply();
      }
    });
  }
  if (section) section.addEventListener('change', apply);
  if (sort) sort.addEventListener('change', function () { sortItems(); apply(); });
  if (clear) {
    clear.addEventListener('click', function () {
      if (query) query.value = '';
      if (section) section.value = 'all';
      apply();
      if (query) query.focus();
    });
  }
  if (globalHint) {
    globalHint.addEventListener('click', function () {
      var q = query ? query.value.trim() : '';
      if (!q) return;
      if (window.SiteSearch && typeof window.SiteSearch.open === 'function') window.SiteSearch.open(q);
    });
  }

  /* Офлайн-сохранение материала через service worker (явное действие «Сохранить»). */
  var saveButtons = Array.prototype.slice.call(doc.querySelectorAll('[data-materials-save]'));
  var sw = 'serviceWorker' in navigator ? navigator.serviceWorker : null;

  function swRequest(message) {
    if (!sw) return Promise.resolve({ ok: false, error: 'не поддерживается' });
    return sw.ready.then(function (reg) {
      var worker = reg.active || sw.controller;
      if (!worker) return { ok: false, error: 'service worker ещё не готов' };
      return new Promise(function (resolve) {
        var channel = new MessageChannel();
        channel.port1.onmessage = function (event) { resolve(event.data || { ok: false }); };
        worker.postMessage(message, [channel.port2]);
      });
    }).catch(function (error) {
      return { ok: false, error: (error && error.message) || String(error) };
    });
  }

  function markSaved(urls) {
    var saved = {};
    (urls || []).forEach(function (url) {
      try { saved[new URL(url, location.href).href] = true; } catch (_) {}
    });
    saveButtons.forEach(function (btn) {
      var url = btn.getAttribute('data-save-url');
      var isSaved = false;
      try { isSaved = !!saved[new URL(url, location.href).href]; } catch (_) {}
      btn.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
      btn.textContent = isSaved ? 'Сохранено ✓' : 'Сохранить офлайн';
    });
    if (sort && sort.value === 'saved') { sortItems(); apply(); }
  }

  function saveMaterial(btn) {
    var item = btn.closest ? btn.closest('[data-materials-item]') : null;
    var status = item ? item.querySelector('[data-save-status]') : null;
    var urls = [btn.getAttribute('data-save-url')];
    var extra = btn.getAttribute('data-save-extra');
    if (extra) {
      try {
        var parsed = JSON.parse(decodeURIComponent(extra));
        if (Array.isArray(parsed)) urls = urls.concat(parsed);
      } catch (_) {}
    }
    btn.disabled = true;
    if (status) status.textContent = 'сохраняю…';
    swRequest({ type: 'SAVE_MATERIAL', urls: urls }).then(function (res) {
      btn.disabled = false;
      if (res && res.ok) {
        btn.setAttribute('aria-pressed', 'true');
        btn.textContent = 'Сохранено ✓';
        if (status) status.textContent = 'доступно офлайн';
        if (sort && sort.value === 'saved') { sortItems(); apply(); }
        if (typeof window !== 'undefined' && window.MTToast) window.MTToast.show('Материал сохранён для офлайна', { type: 'ok' });
      } else {
        if (status) status.textContent = 'не удалось сохранить' + (res && res.error ? ': ' + res.error : '');
        if (typeof window !== 'undefined' && window.MTToast) window.MTToast.show('Не удалось сохранить материал' + (res && res.error ? ': ' + res.error : ''), { type: 'bad' });
      }
    });
  }

  if (saveButtons.length) {
    saveButtons.forEach(function (btn) {
      btn.addEventListener('click', function () { saveMaterial(btn); });
    });
    if (sw) {
      swRequest({ type: 'GET_SAVED_MATERIALS' }).then(function (res) {
        if (res && res.ok) markSaved(res.saved);
      });
    }
  }

  sortItems();
  apply();
})();
