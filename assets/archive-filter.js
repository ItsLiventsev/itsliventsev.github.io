/* Архив: поиск по материалам и фильтр по категориям без перезагрузки.
   Разметка остаётся рабочим оглавлением без JS; скрипт только скрывает
   лишние пункты и сообщает число совпадений. */
(function () {
  'use strict';

  var doc = document;
  var tools = doc.querySelector('[data-archive-tools]');
  if (!tools) return;
  var input = tools.querySelector('[data-archive-query]');
  var buttons = Array.prototype.slice.call(tools.querySelectorAll('[data-archive-cat]'));
  var status = tools.querySelector('[data-archive-status]');
  var empty = tools.querySelector('[data-archive-empty]');
  var groups = Array.prototype.slice.call(doc.querySelectorAll('.ar-cats .ar-cat'));
  var initialOpen = groups.map(function (group) { return group.hasAttribute('open'); });
  var active = 'all';

  function norm(value) {
    return String(value || '').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }

  function eachItem(group, fn) {
    Array.prototype.forEach.call(group.querySelectorAll('.ar-item'), function (item) { fn(item, 'file'); });
    Array.prototype.forEach.call(group.querySelectorAll('.ar-hist-list li'), function (item) { fn(item, 'history'); });
  }

  function render() {
    var q = norm(input ? input.value : '');
    var total = 0;
    var shown = 0;
    var anyGroup = false;
    groups.forEach(function (group, idx) {
      var groupMatch = active === 'all' || active === String(idx);
      var visibleInGroup = 0;
      eachItem(group, function (item, kind) {
        total += 1;
        var match = groupMatch && (!q || norm(item.textContent).indexOf(q) !== -1);
        item.hidden = !match;
        if (match) { visibleInGroup += 1; shown += 1; }
      });
      var showGroup = groupMatch && (visibleInGroup > 0 || !q);
      group.hidden = !showGroup;
      if (showGroup) {
        anyGroup = true;
        if (q) group.open = true;
        else if (active !== 'all') group.open = true;
        else group.open = initialOpen[idx];
      }
    });
    var filtering = q !== '' || active !== 'all';
    if (empty) empty.hidden = !(filtering && shown === 0);
    if (status) status.textContent = filtering ? ('найдено: ' + shown + ' из ' + total) : '';
    if (!anyGroup && empty) empty.hidden = false;
  }

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      active = button.getAttribute('data-archive-cat') || 'all';
      buttons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      render();
    });
  });
  if (input) input.addEventListener('input', render);
  render();
})();
