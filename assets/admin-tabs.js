/* Сегменты панели: изолированы от .admin-tab (вход PAT/Device) —
   свой контракт data-seg/data-section, стрелки клавиатуры и hash-ссылки. */
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.admin-seg'));
  var sections = Array.prototype.slice.call(document.querySelectorAll('.admin-section'));
  if (!tabs.length) return;
  function show(name, push) {
    tabs.forEach(function (t) {
      var on = t.dataset.seg === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    sections.forEach(function (s) { s.hidden = s.dataset.section !== name; });
    if (push && history.replaceState) history.replaceState(null, '', '#' + name);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(t.dataset.seg, true); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var next = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      tabs[next].focus();
      show(tabs[next].dataset.seg, true);
    });
  });
  var initial = ['journal', 'activity', 'posts'].indexOf(location.hash.slice(1)) >= 0 ? location.hash.slice(1) : 'journal';
  show(initial, false);
})();
