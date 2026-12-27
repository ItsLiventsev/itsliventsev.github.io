(function(){
  'use strict';
  var doc = document, root = doc.documentElement, dcl = root;
  var THEME_KEY = 'itsliventsev-theme';
  var META = doc.querySelector('meta[name="theme-color"]');
  function paintTheme(theme){
    if (theme === 'dark') dcl.setAttribute('data-theme', 'dark'); else dcl.removeAttribute('data-theme');
    if (META) META.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
    doc.querySelectorAll('[data-art-theme]').forEach(function(b){ b.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false'); b.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'); });
  }
  doc.querySelectorAll('[data-art-theme]').forEach(function(b){ b.addEventListener('click', function(){ var next = dcl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(THEME_KEY, next); } catch (e) {} paintTheme(next); }); });
  try { var saved = localStorage.getItem(THEME_KEY); paintTheme(saved === 'dark' || saved === 'light' ? saved : (dcl.getAttribute('data-theme') === 'dark' ? 'dark' : 'light')); } catch (e) { paintTheme(dcl.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'); }

  var menuOpen = doc.querySelector('[data-art-menu-open]'), menu = doc.querySelector('[data-art-mobile]');
  if (menuOpen && menu) {
    menuOpen.addEventListener('click', function(){ var hidden = menu.hasAttribute('hidden'); if (hidden) menu.removeAttribute('hidden'); else menu.setAttribute('hidden', ''); menuOpen.setAttribute('aria-expanded', hidden ? 'true' : 'false'); });
    menu.addEventListener('click', function(e){ if (e.target.closest('a')) { menu.setAttribute('hidden', ''); menuOpen.setAttribute('aria-expanded', 'false'); } });
    doc.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !menu.hasAttribute('hidden')) { menu.setAttribute('hidden', ''); menuOpen.setAttribute('aria-expanded', 'false'); menuOpen.focus(); } });
  }

  /* Рисунок 1: переключатель года показывает профиль vs непрофильные vs база колледжа */
  var figures = { 2021: [30, 45, 25], 2022: [40, 38, 22], 2023: [55, 28, 17], 2024: [70, 20, 10] };
  var plot = doc.querySelector('[data-art-plot]');
  function drawYear(y) {
    if (!plot || !figures[y]) return;
    var v = figures[y];
    var classes = ['is-full', 'is-roll', 'is-base'];
    plot.innerHTML = v.map(function (n, i) { return '<div class="art-plot-group"><span class="art-plot-bars"><span class="art-bar ' + classes[i] + '" data-h="' + n + '"></span></span><span>' + n + '</span></div>'; }).join('');
    doc.querySelectorAll('[data-fig-year]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-fig-year') === y)); });
  }
  doc.querySelectorAll('[data-fig-year]').forEach(function (b) { b.addEventListener('click', function () { drawYear(b.getAttribute('data-fig-year')); }); });

  /* Прогресс чтения + активный пункт оглавления */
  var pct = doc.querySelector('[data-art-pct]'), track = doc.querySelector('[data-art-track]'), bar = doc.querySelector('[data-art-progress]');
  var tocLinks = Array.prototype.slice.call(doc.querySelectorAll('.art-toc a'));
  var secs = tocLinks.map(function (a) { return doc.getElementById(a.hash.slice(1)); }).filter(Boolean);
  function updateProgress() {
    var h = doc.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? Math.max(0, Math.min(1, h.scrollTop / max)) : 0;
    if (pct) pct.textContent = Math.round(p * 100) + '%';
    if (track) track.style.setProperty('--art-progress', p.toFixed(3));
    if (bar) bar.style.setProperty('--art-progress', p.toFixed(3));
    var active = null;
    for (var i = 0; i < secs.length; i++) { if (secs[i].getBoundingClientRect().top < innerHeight * 0.35) active = secs[i].id; }
    if (!active && secs.length) active = secs[0].id;
    tocLinks.forEach(function (a) { if (a.hash.slice(1) === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  var tick = false;
  window.addEventListener('scroll', function () { if (!tick) { tick = true; window.requestAnimationFrame(function () { tick = false; updateProgress(); }); } }, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  /* Скопировать ссылку */
  var copyBtn = doc.querySelector('[data-art-copy]');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var text = location.href;
      var done = function () { copyBtn.setAttribute('data-copied', 'true'); var label = copyBtn.querySelector('[data-art-copy-label]'); if (label) label.textContent = 'Ссылка скопирована'; window.setTimeout(function () { copyBtn.setAttribute('data-copied', 'false'); if (label) label.textContent = 'Скопировать ссылку'; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
      function fallback() { window.prompt('Скопируйте ссылку:', text); }
    });
  }
})();
