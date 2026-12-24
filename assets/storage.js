/* Единый хаб материалов: поиск и фильтр по разделам программы. */
(function () {
  'use strict';
  var root = document.querySelector('[data-store-root]');
  if (!root) return;
  var items = Array.prototype.slice.call(root.querySelectorAll('[data-store-item]'));
  var q = root.querySelector('[data-store-search]');
  var sec = root.querySelector('[data-store-section]');
  var clear = root.querySelector('[data-store-clear]');
  var status = root.querySelector('[data-store-status]');
  var empty = root.querySelector('[data-store-empty]');
  if (!q || !sec) return;
  function norm(value) {
    return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }
  function update() {
    var query = norm(q.value);
    var section = sec.value;
    var shown = 0;
    items.forEach(function (item) {
      var okSection = section === 'all' || item.getAttribute('data-store-section') === section;
      var okQuery = !query || norm(item.textContent).indexOf(query) !== -1;
      var visible = okSection && okQuery;
      if (visible) { item.removeAttribute('hidden'); shown++; }
      else item.setAttribute('hidden', '');
    });
    if (status) status.textContent = 'Показано: ' + shown + ' из ' + items.length;
    if (empty) empty.hidden = shown !== 0;
    if (clear) clear.hidden = !query && section === 'all';
  }
  q.addEventListener('input', update);
  sec.addEventListener('change', update);
  if (clear) clear.addEventListener('click', function () { q.value = ''; sec.value = 'all'; q.focus(); update(); });
  update();
})();
