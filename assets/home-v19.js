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

  /* ——— Мобильное меню: bottom sheet с focus trap, inert и свайпом ——— */
  var menuBtn = doc.querySelector('[data-hn-menu-open]');
  var mobile = doc.querySelector('[data-hn-mobile]');
  if (menuBtn && mobile) {
    var menuOpen = false;
    var menuTimer = 0;
    var lastMenuFocus = null;
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var backdrop = doc.querySelector('.hn-mobile-backdrop');
    if (!backdrop) {
      backdrop = doc.createElement('div');
      backdrop.className = 'hn-mobile-backdrop';
      backdrop.hidden = true;
      /* Шторка и подложка живут в body: backdrop-filter шапки создаёт containing block
         для position: fixed, из-за чего sheet иначе прижимается к шапке, а не к экрану. */
      doc.body.appendChild(backdrop);
      doc.body.appendChild(mobile);
      backdrop.addEventListener('click', function () { setMenu(false, true); });
    } else if (mobile.parentNode !== doc.body) {
      doc.body.appendChild(backdrop);
      doc.body.appendChild(mobile);
    }
    var menuBackground = Array.prototype.slice.call(doc.querySelectorAll('main, footer'));
    function menuFocusable() {
      return Array.prototype.slice.call(mobile.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return !el.hidden && el.offsetParent !== null; });
    }
    var setMenu = function (open, restoreFocus) {
      window.clearTimeout(menuTimer);
      menuOpen = open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      doc.documentElement.classList.toggle('hn-menu-open', open);
      menuBackground.forEach(function (el) { el.inert = open; });
      if (open) {
        lastMenuFocus = doc.activeElement;
        mobile.classList.remove('is-closing');
        mobile.hidden = false;
        mobile.setAttribute('role', 'dialog');
        mobile.setAttribute('aria-modal', 'true');
        backdrop.hidden = false;
        var firstItem = mobile.querySelector('a, button');
        if (firstItem) firstItem.focus();
      } else if (!mobile.hidden) {
        mobile.removeAttribute('role');
        mobile.removeAttribute('aria-modal');
        backdrop.hidden = true;
        if (restoreFocus && lastMenuFocus && typeof lastMenuFocus.focus === 'function') lastMenuFocus.focus();
        if (prefersReduced) {
          mobile.hidden = true;
          mobile.classList.remove('is-closing');
        } else {
          mobile.classList.add('is-closing');
          menuTimer = window.setTimeout(function () {
            mobile.hidden = true;
            mobile.classList.remove('is-closing');
          }, 160);
        }
      }
    };
    menuBtn.addEventListener('click', function () {
      setMenu(!menuOpen, !menuOpen);
    });
    mobile.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('a')) setMenu(false, false);
      if (target && target.closest && target.closest('[data-site-search-open]')) setMenu(false, false);
    });
    mobile.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuOpen) {
        event.preventDefault();
        setMenu(false, true);
        return;
      }
      if (event.key !== 'Tab' || !menuOpen) return;
      var list = menuFocusable();
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (event.shiftKey && (doc.activeElement === first || !mobile.contains(doc.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (doc.activeElement === last || !mobile.contains(doc.activeElement))) { event.preventDefault(); first.focus(); }
    });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuOpen) {
        setMenu(false, true);
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1020 && menuOpen) setMenu(false, false);
    });
    doc.addEventListener('click', function (event) {
      if (!menuOpen) return;
      if (menuBtn.contains(event.target) || mobile.contains(event.target) || backdrop.contains(event.target)) return;
      setMenu(false, false);
    });
    /* Свайп вниз по ручке/шапке шторки закрывает её. */
    var touchStartY = null;
    mobile.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse') return;
      var r = mobile.getBoundingClientRect();
      if (event.clientY - r.top < 80) touchStartY = event.clientY;
    });
    mobile.addEventListener('pointerup', function (event) {
      if (touchStartY !== null && event.clientY - touchStartY > 64) setMenu(false, true);
      touchStartY = null;
    });
  }

  /* ——— Dropdown логотипа: панель проектов ——— */
  var brandBtn = doc.querySelector('[data-hn-brand-menu]');
  var brandPanel = doc.querySelector('[data-hn-brand-panel]');
  if (brandBtn && brandPanel) {
    var brandOpen = false;
    var brandTimer = 0;
    var brandReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var setBrandMenu = function (open) {
      window.clearTimeout(brandTimer);
      brandOpen = open;
      brandBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      brandBtn.setAttribute('aria-label', open ? 'Закрыть проекты' : 'itsliventsev — проекты и разделы');
      if (open) {
        brandPanel.hidden = false;
        window.requestAnimationFrame(function () { brandPanel.classList.add('is-open'); });
        var firstLink = brandPanel.querySelector('a');
        if (firstLink) firstLink.focus();
      } else if (!brandPanel.hidden) {
        brandPanel.classList.remove('is-open');
        brandTimer = window.setTimeout(function () { brandPanel.hidden = true; }, brandReduced ? 0 : 180);
      }
    };
    brandBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      setBrandMenu(!brandOpen);
    });
    brandPanel.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('a')) setBrandMenu(false);
    });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && brandOpen) {
        setBrandMenu(false);
        brandBtn.focus();
      }
    });
    doc.addEventListener('click', function (event) {
      if (!brandOpen) return;
      if (brandBtn.contains(event.target) || brandPanel.contains(event.target)) return;
      setBrandMenu(false);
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

  /* Единый персональный CTA в шапке на всех страницах: читаем только progress/2.
     Никаких старых ключей и дублирующего выбора работы — логика совпадает с
     MTProgress.getContinueTarget() из progress.js. */
  (function headerProgressCta() {
    var cta = doc.querySelector('.hn-header-cta');
    if (!cta) return;
    var originalHref = cta.getAttribute('href') || '';
    if (/^https?:/i.test(originalHref) || originalHref.indexOf('edu_practice') !== -1) return;
    function paint(payload) {
      var data = payload && payload.data ? payload.data : null;
      if (!data) return;
      var best = null;
      Object.keys(data).forEach(function (key) {
        if (key.indexOf('ai-v1:lab:') !== 0) return;
        var id = key.slice('ai-v1:lab:'.length);
        var lab = null;
        try { lab = JSON.parse(data[key]); } catch (e) { lab = null; }
        if (!lab) return;
        var score = (lab.done && lab.done.quiz ? 1 : 0) + (lab.done && lab.done.sim ? 1 : 0);
        Object.keys(lab.tasks || {}).forEach(function (t) { if (lab.tasks[t] && lab.tasks[t].passed && lab.tasks[t].passed.pass) score += 1; });
        if (!best || score > best.score) best = { score: score, href: '/stands/ai/' + id + '.html' };
      });
      if (best) {
        cta.textContent = 'Продолжить';
        cta.setAttribute('href', best.href);
        cta.setAttribute('title', 'Продолжить: ИИ-лаборатория');
        return;
      }
      var profile = null;
      try { profile = JSON.parse(data['stands-profile'] || 'null'); } catch (e) { profile = null; }
      if (profile && profile.id) {
        cta.textContent = 'Продолжить';
        cta.setAttribute('href', '/stands/setpolis.html#cab-dashboard');
        cta.setAttribute('title', 'Продолжить: Сетевая лаборатория');
      }
    }
    function readLegacyFallback() {
      /* На страницах без progress.js старые модули могли писать в свои ключи;
         для CTA достаточно прочитать их без записи в progress/2. */
      var data = {};
      try {
        for (var i = 0; i < localStorage.length; i += 1) {
          var key = localStorage.key(i);
          if (key && (key.indexOf('ai-v1:lab:') === 0 || key === 'stands-profile' || key === 'league-ledger')) data[key] = localStorage.getItem(key);
        }
      } catch (e) { return null; }
      return Object.keys(data).length ? { data: data } : null;
    }
    try {
      var raw = localStorage.getItem('itsliventsev-progress-v2');
      var parsed = raw ? JSON.parse(raw) : readLegacyFallback();
      if (parsed) paint(parsed);
    } catch (e) { /* приватный режим */ }
    function reread() {
      try {
        var raw = localStorage.getItem('itsliventsev-progress-v2');
        var parsed = raw ? JSON.parse(raw) : readLegacyFallback();
        if (parsed) paint(parsed);
      } catch (e) {}
    }
    window.addEventListener('mtprogresschange', reread);
    window.addEventListener('storage', function (event) { if (!event.key || event.key === 'itsliventsev-progress-v2') reread(); });
  })();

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
