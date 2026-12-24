/* itsliventsev · projects.js — общий скрипт раздела «Проекты» (v24)
   Тема, мобильное меню, наклон 3D-сцены витрины и появление блоков.
   Работает на всех страницах раздела: витрина, кейсы, объяснения, словарь,
   архив. Без скриптов страницы читаются, тема берётся из системной. */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  var THEME_KEY = 'itsliventsev-theme';
  var LIGHT_META = '#ffffff';
  var DARK_META = '#000000';
  var meta = doc.querySelector('meta[name="theme-color"]');

  function paintTheme(theme) {
    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    if (meta) meta.setAttribute('content', theme === 'dark' ? DARK_META : LIGHT_META);
    doc.querySelectorAll('[data-prj-theme]').forEach(function (button) {
      button.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      button.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    });
  }

  function savedTheme() {
    try { return localStorage.getItem(THEME_KEY) || ''; } catch (error) { return ''; }
  }

  doc.querySelectorAll('[data-prj-theme]').forEach(function (button) {
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch (error) { /* приватный режим */ }
      paintTheme(next);
    });
  });
  window.addEventListener('storage', function (event) {
    if (event.key !== THEME_KEY) return;
    paintTheme(event.newValue === 'dark' ? 'dark' : 'light');
  });
  if (window.matchMedia) {
    var media = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystem = function (event) {
      if (savedTheme() === 'dark' || savedTheme() === 'light') return;
      paintTheme(event.matches ? 'dark' : 'light');
    };
    if (media.addEventListener) media.addEventListener('change', onSystem);
    else if (media.addListener) media.addListener(onSystem);
  }
  paintTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  /* ——— мобильное меню ——— */
  var menuOpen = doc.querySelector('[data-prj-menu-open]');
  var menu = doc.querySelector('[data-prj-mobile]');
  if (menuOpen && menu) {
    var setMenu = function (open) {
      if (open) menu.removeAttribute('hidden');
      else menu.setAttribute('hidden', '');
      menuOpen.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    menuOpen.addEventListener('click', function () {
      setMenu(menu.hasAttribute('hidden'));
    });
    menu.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) setMenu(false);
    });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menu.hasAttribute('hidden')) {
        setMenu(false);
        menuOpen.focus();
      }
    });
  }

  /* ——— 3D-сцена витрины: наклон за указателем на десктопе ——— */
  var stage = doc.querySelector('[data-prj-stage]');
  var scene = doc.querySelector('[data-prj-scene]');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (stage && scene && !reduce && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    stage.addEventListener('pointermove', function (event) {
      var box = stage.getBoundingClientRect();
      var rx = ((event.clientY - box.top) / box.height - 0.5) * -10;
      var rz = ((event.clientX - box.left) / box.width - 0.5) * 12;
      scene.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      scene.style.setProperty('--rz', rz.toFixed(2) + 'deg');
    });
    stage.addEventListener('pointerleave', function () {
      scene.style.setProperty('--rx', '0deg');
      scene.style.setProperty('--rz', '0deg');
    });
  }

  /* ——— появление блоков при прокрутке ——— */
  var reveals = Array.prototype.slice.call(doc.querySelectorAll('.prj-reveal'));
  if (reveals.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      reveals.forEach(function (node) { node.classList.add('is-in'); });
    } else {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      reveals.forEach(function (node) { observer.observe(node); });
    }
  }

  body.classList.add('prj-js');
})();
