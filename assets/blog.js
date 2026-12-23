/* ==========================================================================
   itsliventsev · blog.js — лента заметок.
   Необязательные улучшения поверх статики:
   - 3D-наклон карточек за указателем (без движения по reduced-motion);
   - плавное появление карточек при прокрутке;
   - поиск и фильтры по карточкам (data-attrs, без библиотек);
   - анимация цифр в шапке.
   Сайт работает без JS — все карточки видны статически.
   ========================================================================== */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var root = document.querySelector('[data-blog]');
  if (!root) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cards = Array.prototype.slice.call(root.querySelectorAll('.blog-card'));
  var status = root.querySelector('[data-blog-status]');
  var clear = root.querySelector('[data-blog-clear]');
  var filters = Array.prototype.slice.call(root.querySelectorAll('[data-blog-filter]'));
  var searchInput = root.querySelector('input[type="search"]');

  var state = { query: '', filter: 'all' };

  function applyFilters() {
    var visible = 0;
    cards.forEach(function (card) {
      var zone = card.getAttribute('data-blog-zone') || 'other';
      var text = (card.getAttribute('data-blog-searchable') || card.textContent || '').toLowerCase();
      var matchFilter = state.filter === 'all' || zone === state.filter;
      var matchQuery = !state.query || text.indexOf(state.query) !== -1;
      var show = matchFilter && matchQuery;
      card.classList.toggle('is-hidden', !show);
      if (show) visible++;
    });
    if (status) {
      var total = cards.length;
      status.textContent = visible > 0
        ? 'показано ' + visible + ' из ' + total
        : 'ничего не найдено — попробуйте другой запрос или фильтр';
    }
    var empty = root.querySelector('[data-blog-empty]');
    if (empty) empty.hidden = visible > 0;
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      state.query = (searchInput.value || '').trim().toLowerCase();
      if (clear) clear.hidden = !state.query;
      applyFilters();
    });
  }
  if (clear) {
    clear.addEventListener('click', function () {
      if (searchInput) searchInput.value = '';
      state.query = '';
      clear.hidden = true;
      applyFilters();
      if (searchInput) searchInput.focus();
    });
  }
  filters.forEach(function (button) {
    button.addEventListener('click', function () {
      state.filter = button.getAttribute('data-blog-filter') || 'all';
      filters.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === button));
      });
      applyFilters();
    });
  });

  /* ─── 3D-наклон карточек ─── */
  if (!reduce && window.matchMedia && !window.matchMedia('(pointer: coarse)').matches) {
    cards.forEach(function (card) {
      card.addEventListener('pointermove', function (event) {
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width - 0.5;
        var py = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty('--ry', (px * 7).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-py * 7).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ─── Появление при прокрутке ─── */
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    cards.forEach(function (card, index) {
      card.style.transitionDelay = (Math.min(index, 5) * 80) + 'ms';
      io.observe(card);
    });
  } else {
    cards.forEach(function (card) { card.classList.add('is-visible'); });
  }

  /* ─── Плавная анимация цифр ─── */
  function countTo(el) {
    var target = parseInt(el.getAttribute('data-blog-count'), 10) || 0;
    if (target <= 0) { el.textContent = '0'; return; }
    var start = null;
    var duration = 700;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (!reduce) {
    var animateNums = root.querySelectorAll('[data-blog-count]');
    if ('IntersectionObserver' in window) {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            countTo(entry.target);
            io2.unobserve(entry.target);
          }
        });
      }, { threshold: 0.5 });
      animateNums.forEach(function (el) { io2.observe(el); });
    } else {
      animateNums.forEach(countTo);
    }
  } else {
    root.querySelectorAll('[data-blog-count]').forEach(function (el) {
      el.textContent = String(parseInt(el.getAttribute('data-blog-count'), 10) || 0);
    });
  }

  /* ─── Статус ленты по умолчанию ─── */
  applyFilters();
})();
