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
  }

  /* ——— Тема: светлая / тёмная, ключ совпадает с остальным сайтом ——— */
  var THEME_KEY = 'itsliventsev-theme';
  var LIGHT_META = '#fafaf7';
  var DARK_META = '#111111';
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
      var next = event.matches ? 'dark' : 'light';
      if (next === 'dark') root.setAttribute('data-theme', 'dark');
      else root.removeAttribute('data-theme');
      setThemeColor(next);
    };
    if (media.addEventListener) media.addEventListener('change', onSystemTheme);
    else if (media.addListener) media.addListener(onSystemTheme);
  }
  paintTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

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


/* ── its — медиа: перебор слов в кнопке-логотипе ── */
(function () {
  var doc = document;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.prototype.forEach.call(doc.querySelectorAll('[data-hn-its]'), function (logo) {
    var words = String(logo.getAttribute('data-hn-words') || '').split('|').map(function (w) { return w.trim(); }).filter(Boolean);
    var tones = String(logo.getAttribute('data-hn-tones') || '').split('|').map(function (t) { return t.trim(); });
    var slot = logo.querySelector('.hn-its-slot');
    if (words.length < 2 || !slot) return;
    slot.textContent = '';
    var nodes = words.map(function (word) {
      var el = doc.createElement('span');
      el.className = 'hn-its-word';
      for (var i = 0; i < word.length; i += 1) {
        var letter = doc.createElement('span');
        letter.className = 'hn-its-letter';
        letter.textContent = word.charAt(i);
        el.appendChild(letter);
      }
      slot.appendChild(el);
      return el;
    });
    var index = 0;
    var busy = false;
    nodes[0].classList.add('is-active');
    if (tones[0]) logo.setAttribute('data-hn-tone', tones[0]);
    if (reduce) return;
    function step() {
      if (busy || doc.hidden) return;
      busy = true;
      var current = nodes[index];
      var nextIndex = (index + 1) % nodes.length;
      var upcoming = nodes[nextIndex];
      if (tones[nextIndex]) logo.setAttribute('data-hn-tone', tones[nextIndex]);
      current.classList.add('is-leaving');
      window.setTimeout(function () {
        current.classList.remove('is-active', 'is-leaving');
        index = nextIndex;
        upcoming.classList.add('is-active', 'is-entering');
        window.setTimeout(function () {
          upcoming.classList.remove('is-entering');
          busy = false;
        }, 700);
      }, 380);
    }
    window.setInterval(step, 3100);
  });
})();
