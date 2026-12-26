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
  var clear = doc.querySelector('[data-materials-clear]');
  var status = doc.querySelector('[data-materials-status]');
  var empty = doc.querySelector('[data-materials-empty]');

  function norm(value) {
    return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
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
  if (clear) {
    clear.addEventListener('click', function () {
      if (query) query.value = '';
      if (section) section.value = 'all';
      apply();
      if (query) query.focus();
    });
  }

  apply();
})();
