/* ==========================================================================
   Лента · поиск и фильтры по рубрикам и тегам на текущей странице.
   Без JS страница показывает все записи своей порции: скрипт только улучшает просмотр.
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
  /* Всего записей в ленте (включая другие страницы пагинации): «записей: 16»
     в шапке и статус «Показано: 12 из 16» должны говорить об одном и том же. */
  var total = parseInt(list.getAttribute('data-feed-total'), 10) || items.length;
  var state = { rubric: 'all', tag: 'all', query: '' };

  function norm(value) {
    return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }

  function matches(item, q) {
    if (state.rubric !== 'all' && item.getAttribute('data-feed-rubric') !== state.rubric) return false;
    if (state.tag !== 'all') {
      var itemTags = (item.getAttribute('data-feed-tags') || '').split('|');
      if (itemTags.indexOf(state.tag) === -1) return false;
    }
    if (q && norm(item.textContent).indexOf(q) === -1) return false;
    return true;
  }

  function syncPressed() {
    chips.forEach(function (chip) {
      chip.setAttribute('aria-pressed', chip.getAttribute('data-feed-filter') === state.rubric ? 'true' : 'false');
    });
    tags.forEach(function (tag) {
      tag.setAttribute('aria-pressed', tag.getAttribute('data-feed-tag') === state.tag ? 'true' : 'false');
    });
  }

  function render() {
    var q = norm(query ? query.value : '');
    state.query = q;
    var matched = 0;
    items.forEach(function (item) {
      var ok = matches(item, q);
      item.hidden = !ok;
      if (ok) matched += 1;
    });

    months.forEach(function (month) {
      var visible = Array.prototype.slice.call(month.querySelectorAll('[data-feed-item]')).filter(function (item) {
        return !item.hidden;
      }).length;
      month.hidden = visible === 0;
      var count = month.querySelector('[data-feed-month-count]');
      if (count) count.textContent = String(visible);
    });

    var filtered = q !== '' || state.rubric !== 'all' || state.tag !== 'all';
    if (status) {
      if (!matched) status.textContent = filtered ? 'Ничего не найдено' : 'Всего записей: ' + total;
      else if (filtered) status.textContent = 'Найдено: ' + matched + ' из ' + items.length;
      else status.textContent = 'Показано: ' + items.length + ' из ' + total;
    }
    if (empty) empty.hidden = matched !== 0;
    if (clear) clear.hidden = q === '';
  }

  if (query) {
    query.addEventListener('input', render);
    query.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && query.value) {
        query.value = '';
        render();
      }
    });
  }
  if (clear) {
    clear.addEventListener('click', function () {
      if (query) query.value = '';
      render();
      if (query) query.focus();
    });
  }
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      state.rubric = chip.getAttribute('data-feed-filter') || 'all';
      syncPressed();
      render();
    });
  });
  tags.forEach(function (tag) {
    tag.addEventListener('click', function () {
      var value = tag.getAttribute('data-feed-tag') || 'all';
      state.tag = state.tag === value ? 'all' : value;
      syncPressed();
      render();
    });
  });

  syncPressed();
  render();
})();
