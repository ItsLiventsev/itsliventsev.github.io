/* ==========================================================================
   itsliventsev · home-v19.js — интерактив главной «Графит и лайм»
   Только нативные элементы: меню, тема, подбор направления, фильтр проектов,
   плавное появление блоков. Без JS страница остаётся читаемой и навигабельной.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  if (!body || !body.classList.contains('hn')) return;
  body.classList.add('hn-js');

  /* ——— Шапка: тень-линия при прокрутке ——— */
  var header = doc.querySelector('[data-hn-header]');
  function onScroll() {
    if (!header) return;
    header.toggleAttribute('data-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ——— Мобильное меню ——— */
  var menuBtn = doc.querySelector('[data-hn-menu-open]');
  var mobile = doc.querySelector('[data-hn-mobile]');
  if (menuBtn && mobile) {
    var setMenu = function (open) {
      mobile.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      if (open) {
        var firstItem = mobile.querySelector('a, button');
        if (firstItem) firstItem.focus();
      }
    };
    menuBtn.addEventListener('click', function () {
      setMenu(mobile.hidden);
    });
    mobile.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('a')) setMenu(false);
    });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !mobile.hidden) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1020 && !mobile.hidden) setMenu(false);
    });
    doc.addEventListener('click', function (event) {
      if (mobile.hidden) return;
      if (menuBtn.contains(event.target) || mobile.contains(event.target)) return;
      setMenu(false);
    });
  }

  /* ——— Тема: светлая / тёмная, ключ совпадает с остальным сайтом ——— */
  var THEME_KEY = 'itsliventsev-theme';
  var LIGHT_META = '#ffffff';
  var DARK_META = '#000000';
  var themeMeta = doc.querySelector('meta[name="theme-color"]');
  function setThemeColor(theme) {
    if (themeMeta) themeMeta.setAttribute('content', theme === 'dark' ? DARK_META : LIGHT_META);
  }
  function paintTheme(theme) {
    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    setThemeColor(theme);
    doc.querySelectorAll('[data-hn-theme]').forEach(function (button) {
      var label = theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';
      button.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      button.setAttribute('aria-label', label);
      button.title = label;
    });
  }
  doc.querySelectorAll('[data-hn-theme]').forEach(function (button) {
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
  /* Пока пользователь не выбрал тему сам, следуем живой смене темы ОС. */
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if (media) {
    var onSystemTheme = function (event) {
      var saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (error) { /* приватный режим */ }
      if (saved === 'dark' || saved === 'light') return;
      paintTheme(event.matches ? 'dark' : 'light');
    };
    if (media.addEventListener) media.addEventListener('change', onSystemTheme);
    else if (media.addListener) media.addListener(onSystemTheme);
  }
  paintTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  /* ——— Персональный CTA «Продолжить» (E-007) ———
     Только на главной и в хабе практики: если в localStorage есть профиль,
     основной CTA ведёт в последнюю работу из журнала начислений, а без работ —
     в кабинет. ФИО на странице не показываем. */
  (function personalizeHero() {
    var path = location.pathname;
    var isTarget = path === '/' || path === '/index.html' || path === '/stands/' || path === '/stands/index.html';
    if (!isTarget) return;
    var profile = null;
    try { profile = JSON.parse(localStorage.getItem('stands-profile') || 'null'); } catch (e) { profile = null; }
    if (!profile || !profile.id) return;
    var actions = doc.querySelector('.hn-hero-actions');
    if (!actions) return;
    var cta = actions.querySelector('a.hn-btn--accent');
    if (!cta) return;
    var ledger = [];
    try { ledger = JSON.parse(localStorage.getItem('league-ledger') || '[]'); } catch (e) { ledger = []; }
    var last = null;
    if (Array.isArray(ledger)) {
      ledger.forEach(function (event) {
        if (event && event.profileId === profile.id && event.standId && (!last || String(event.at || '') >= String(last.at || ''))) last = event;
      });
    }
    function dashboard() {
      cta.textContent = 'Мой кабинет';
      cta.setAttribute('href', path.indexOf('/stands/') === 0 ? 'setpolis.html#cab-dashboard' : 'stands/setpolis.html#cab-dashboard');
    }
    if (!last) { dashboard(); return; }
    fetch('/assets/data/works.json', { cache: 'no-cache' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        var work = data && data.works && data.works[last.standId];
        if (!work || !work.href || !work.title) { dashboard(); return; }
        cta.textContent = 'Продолжить: ' + work.title;
        cta.setAttribute('href', work.href);
      })
      .catch(dashboard);
  })();

  /* ——— Меню логотипа: проекты itsliventsev ———
     Раскрывается при наведении (с задержкой, чтобы не мерцало), по кнопке-
     стрелке, с клавиатуры (фокус внутри и стрелки) и закрывается по Escape
     или клику вне меню. Без JS меню показывает CSS на :hover / :focus-within. */
  var brandWrap = doc.querySelector('[data-hn-brand]');
  if (brandWrap) {
    var brandToggle = brandWrap.querySelector('[data-hn-brand-toggle]');
    var brandMenu = brandWrap.querySelector('[data-hn-brand-menu]');
    var brandTimer = null;
    var setBrand = function (open) {
      if (!brandToggle || !brandMenu) return;
      brandWrap.setAttribute('data-open', open ? 'true' : 'false');
      brandToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    var brandItems = function () {
      return brandMenu ? Array.prototype.slice.call(brandMenu.querySelectorAll('a')) : [];
    };
    if (brandToggle && brandMenu) {
      setBrand(false);
      brandWrap.addEventListener('mouseenter', function () {
        window.clearTimeout(brandTimer);
        brandTimer = window.setTimeout(function () { setBrand(true); }, 120);
      });
      brandWrap.addEventListener('mouseleave', function () {
        window.clearTimeout(brandTimer);
        brandTimer = window.setTimeout(function () { setBrand(false); }, 180);
      });
      brandToggle.addEventListener('click', function () {
        window.clearTimeout(brandTimer);
        setBrand(brandWrap.getAttribute('data-open') !== 'true');
      });
      brandWrap.addEventListener('focusin', function () {
        window.clearTimeout(brandTimer);
        setBrand(true);
      });
      brandWrap.addEventListener('focusout', function (event) {
        if (!brandWrap.contains(event.relatedTarget)) {
          window.clearTimeout(brandTimer);
          setBrand(false);
        }
      });
      brandWrap.addEventListener('keydown', function (event) {
        var open = brandWrap.getAttribute('data-open') === 'true';
        if (event.key === 'Escape' && open) {
          setBrand(false);
          brandToggle.focus();
          return;
        }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        if (!open) { setBrand(true); }
        var items = brandItems();
        if (!items.length) return;
        event.preventDefault();
        var at = items.indexOf(doc.activeElement);
        var next = event.key === 'ArrowDown'
          ? (at < 0 ? 0 : (at + 1) % items.length)
          : (at <= 0 ? items.length - 1 : at - 1);
        items[next].focus();
      });
      doc.addEventListener('click', function (event) {
        if (!brandWrap.contains(event.target)) setBrand(false);
      });
    }
  }

  /* ——— Подбор направления ——— */
  var quiz = doc.querySelector('[data-hn-quiz]');
  if (quiz) {
    var options = Array.prototype.slice.call(quiz.querySelectorAll('[data-quiz-key]'));
    var result = quiz.querySelector('[data-quiz-result]');
    var resultTitle = quiz.querySelector('[data-quiz-title]');
    var resultText = quiz.querySelector('[data-quiz-text]');
    var resultLabel = quiz.querySelector('[data-quiz-label]');
    var resultLink = quiz.querySelector('[data-quiz-link]');
    var data = {};
    try { data = JSON.parse(quiz.getAttribute('data-results') || '{}'); } catch (error) { data = {}; }
    options.forEach(function (button) {
      button.addEventListener('click', function () {
        var key = button.getAttribute('data-quiz-key');
        var item = data[key];
        if (!item || !result || !resultTitle || !resultText || !resultLabel || !resultLink) return;
        options.forEach(function (other) {
          other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
        });
        resultTitle.textContent = item.title;
        resultText.textContent = item.text;
        resultLabel.textContent = item.label;
        resultLink.setAttribute('href', item.href);
        result.hidden = false;
      });
    });
  }

  /* ——— Фильтр проектов ——— */
  var chips = Array.prototype.slice.call(doc.querySelectorAll('[data-hn-filter]'));
  var cards = Array.prototype.slice.call(doc.querySelectorAll('[data-hn-project]'));
  var filterStatus = doc.querySelector('[data-hn-filter-status]');
  if (chips.length && cards.length) {
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var value = chip.getAttribute('data-hn-filter');
        var shown = 0;
        chips.forEach(function (other) {
          other.setAttribute('aria-pressed', other === chip ? 'true' : 'false');
        });
        cards.forEach(function (card) {
          var tags = (card.getAttribute('data-hn-project') || '').split(/\s+/);
          var visible = value === 'all' || tags.indexOf(value) !== -1;
          card.hidden = !visible;
          if (visible) shown += 1;
        });
        if (filterStatus) {
          filterStatus.textContent = value === 'all'
            ? 'Показаны все проекты: ' + shown + '.'
            : 'Показано проектов: ' + shown + '.';
        }
      });
    });
  }

  /* ——— Появление блоков при прокрутке ———
     Секции страницы получают hn-reveal и плавно проявляются, когда входят в
     кадр. Без JS, при reduced-motion и без IntersectionObserver страница
     показывается сразу, без анимации. */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveal = Array.prototype.slice.call(doc.querySelectorAll('main > section:not(.hn-hero)'));
  if (!reduce && 'IntersectionObserver' in window && reveal.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveal.forEach(function (node) {
      node.classList.add('hn-reveal');
      io.observe(node);
    });
  }
  /* ——— Полосы прогресса из данных ———
     Элементы с data-ws-value получают --p: 0.42 (её читает заливка полос),
     включая узлы, которые движки стендов добавляют после загрузки. */
  function paintProgress(scope) {
    var nodes = scope && scope.querySelectorAll ? scope.querySelectorAll('[data-ws-value]') : [];
    Array.prototype.forEach.call(nodes, function (el) {
      var raw = Number(String(el.getAttribute('data-ws-value')).replace('%', '').replace(',', '.'));
      if (!isFinite(raw)) return;
      el.style.setProperty('--p', String(Math.max(0, Math.min(100, raw)) / 100));
    });
  }
  paintProgress(doc);
  if ('MutationObserver' in window) {
    new MutationObserver(function (records) {
      records.forEach(function (record) {
        Array.prototype.forEach.call(record.addedNodes, function (node) {
          if (node.nodeType === 1) paintProgress(node);
        });
      });
    }).observe(doc.body, { childList: true, subtree: true });
  }

})();
