/* ==========================================================================
   Лента · поиск, фильтры по типу и тегам, порции по 12 записей.
   Без JS страница показывает все записи: скрипт только улучшает просмотр.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  var body = doc.body;
  if (!body || !body.classList.contains('fd-page')) return;

  var list = doc.querySelector('[data-feed-list]');
  if (!list) return;

  var items = Array.prototype.slice.call(list.querySelectorAll('[data-feed-item]'));
  var months = Array.prototype.slice.call(list.querySelectorAll('[data-feed-month]'));
  var chips = Array.prototype.slice.call(doc.querySelectorAll('[data-feed-filter]'));
  var tags = Array.prototype.slice.call(doc.querySelectorAll('[data-feed-tag]'));
  var query = doc.querySelector('[data-feed-query]');
  var clear = doc.querySelector('[data-feed-clear]');
  var status = doc.querySelector('[data-feed-status]');
  var empty = doc.querySelector('[data-feed-empty]');
  var more = doc.querySelector('[data-feed-more]');
  var PAGE_SIZE = 12;

  var state = { type: 'all', tag: 'all', query: '', shown: PAGE_SIZE };

  function norm(value) {
    return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }

  function matches(item, q) {
    if (state.type !== 'all' && item.getAttribute('data-feed-type') !== state.type) return false;
    if (state.tag !== 'all') {
      var itemTags = (item.getAttribute('data-feed-tags') || '').split('|');
      if (itemTags.indexOf(state.tag) === -1) return false;
    }
    if (q && norm(item.textContent).indexOf(q) === -1) return false;
    return true;
  }

  function syncPressed() {
    chips.forEach(function (chip) {
      chip.setAttribute('aria-pressed', chip.getAttribute('data-feed-filter') === state.type ? 'true' : 'false');
    });
    tags.forEach(function (tag) {
      tag.setAttribute('aria-pressed', tag.getAttribute('data-feed-tag') === state.tag ? 'true' : 'false');
    });
  }

  function render(resetPagination) {
    if (resetPagination) state.shown = PAGE_SIZE;
    var q = norm(query ? query.value : '');
    state.query = q;
    var matched = 0;
    var matchedSet = new Set();
    items.forEach(function (item) {
      if (matches(item, q)) {
        matched += 1;
        matchedSet.add(item);
      }
    });

    var visibleInPage = 0;
    items.forEach(function (item) {
      var ok = matchedSet.has(item);
      if (ok && visibleInPage < state.shown) {
        visibleInPage += 1;
        item.hidden = false;
      } else {
        item.hidden = true;
      }
    });

    months.forEach(function (month) {
      var monthItems = Array.prototype.slice.call(month.querySelectorAll('[data-feed-item]'));
      var visible = monthItems.filter(function (item) { return !item.hidden; }).length;
      month.hidden = visible === 0;
      var count = month.querySelector('[data-feed-month-count]');
      if (count) count.textContent = String(visible);
    });

    var filtered = q !== '' || state.type !== 'all' || state.tag !== 'all';
    if (status) {
      if (!matched) {
        status.textContent = filtered ? 'Ничего не найдено' : 'Всего записей: ' + items.length;
      } else if (filtered) {
        status.textContent = 'Найдено: ' + matched + ' из ' + items.length + (matched > visibleInPage ? ' · показано: ' + visibleInPage : '');
      } else {
        status.textContent = 'Показано: ' + visibleInPage + ' из ' + items.length;
      }
    }
    if (empty) empty.hidden = matched !== 0;
    if (clear) clear.hidden = q === '';
    if (more) {
      var remaining = matched - visibleInPage;
      more.hidden = remaining <= 0;
      if (remaining > 0) more.textContent = 'Показать ещё (' + remaining + ')';
    }
  }

  if (query) {
    query.addEventListener('input', function () { render(true); });
    query.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && query.value) {
        query.value = '';
        render(true);
      }
    });
  }
  if (clear) {
    clear.addEventListener('click', function () {
      if (query) query.value = '';
      render(true);
      if (query) query.focus();
    });
  }
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      state.type = chip.getAttribute('data-feed-filter') || 'all';
      syncPressed();
      render(true);
    });
  });
  tags.forEach(function (tag) {
    tag.addEventListener('click', function () {
      var value = tag.getAttribute('data-feed-tag') || 'all';
      state.tag = state.tag === value ? 'all' : value;
      syncPressed();
      render(true);
    });
  });
  if (more) {
    more.addEventListener('click', function () {
      state.shown += PAGE_SIZE;
      render(false);
      if (!more.hidden) more.focus();
    });
  }

  syncPressed();
  render(true);
})();
