/* ==========================================================================
   itsliventsev · blog.js — раздел «its — медиа» (blog.html).
   Необязательные улучшения поверх статики:
   - логотип: слово после «its» перебирается буквами
     (liventsev → новости → игры → кино → сериалы → аниме → медиа);
   - переключатель темы (база — тёмная, светлая — по выбору);
   - мобильное меню;
   - форма «прислать своё»: собирает письмо mailto из полей;
   - появление секций при прокрутке (IntersectionObserver).
   Без JS страница целая: логотип показывает «liventsev», форма остаётся
   обычным набором полей, все блоки видны.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  if (!body || !body.classList.contains('med-page')) return;

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var THEME_KEY = 'itsliventsev-theme';
  var THEME_COLORS = { dark: '#0a0b0f', light: '#f5f4ef' };

  /* ── тема ── */
  var themeMeta = doc.querySelector('meta[name="theme-color"]');
  function paintTheme(theme) {
    var dark = theme === 'dark';
    if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
    if (themeMeta) themeMeta.setAttribute('content', dark ? THEME_COLORS.dark : THEME_COLORS.light);
    Array.prototype.forEach.call(doc.querySelectorAll('[data-med-theme]'), function (button) {
      button.setAttribute('aria-pressed', dark ? 'true' : 'false');
      button.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
    });
  }
  Array.prototype.forEach.call(doc.querySelectorAll('[data-med-theme]'), function (button) {
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch (error) {}
      paintTheme(next);
    });
  });
  paintTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  /* ── логотип: перебор слов буквами ── */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-med-logo]'), function (logo) {
    var words = String(logo.getAttribute('data-med-words') || '').split('|').map(function (w) { return w.trim(); }).filter(Boolean);
    var tones = String(logo.getAttribute('data-med-tones') || '').split('|').map(function (t) { return t.trim(); });
    var slot = logo.querySelector('.med-logo-slot');
    if (words.length < 2 || !slot) return;

    slot.textContent = '';
    var nodes = words.map(function (word) {
      var el = doc.createElement('span');
      el.className = 'med-logo-word';
      for (var i = 0; i < word.length; i += 1) {
        var letter = doc.createElement('span');
        letter.className = 'med-letter';
        letter.textContent = word.charAt(i);
        el.appendChild(letter);
      }
      slot.appendChild(el);
      return el;
    });

    var index = 0;
    var busy = false;
    nodes[0].classList.add('is-active');
    if (tones[0]) logo.setAttribute('data-med-tone', tones[0]);

    if (reduceMotion) return;

    function step() {
      if (busy || doc.hidden) return;
      busy = true;
      var current = nodes[index];
      var nextIndex = (index + 1) % nodes.length;
      var upcoming = nodes[nextIndex];
      if (tones[nextIndex]) logo.setAttribute('data-med-tone', tones[nextIndex]);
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

  /* ── мобильное меню ── */
  var menuOpen = doc.querySelector('[data-med-menu-open]');
  var mobile = doc.querySelector('[data-med-mobile]');
  if (menuOpen && mobile) {
    var setMenu = function (open) {
      if (open) mobile.removeAttribute('hidden'); else mobile.setAttribute('hidden', '');
      menuOpen.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuOpen.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    };
    menuOpen.addEventListener('click', function () { setMenu(mobile.hasAttribute('hidden')); });
    mobile.addEventListener('click', function (event) { if (event.target.closest('a')) setMenu(false); });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !mobile.hasAttribute('hidden')) { setMenu(false); menuOpen.focus(); }
    });
  }

  /* ── форма «прислать своё»: собирает письмо, ничего не отправляет само ── */
  var form = doc.querySelector('[data-med-submit]');
  var state = doc.querySelector('[data-med-submit-state]');
  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var read = function (name) {
        var field = form.elements[name];
        return field && typeof field.value === 'string' ? field.value.trim() : '';
      };
      var kind = read('kind') || 'Материал';
      var topic = read('topic');
      var text = read('body');
      var author = read('name');
      var link = read('link');
      if (!topic && !text) {
        if (state) state.textContent = 'Заполните тему и пару слов по сути — иначе письмо получится пустым.';
        var topicField = form.elements['topic'];
        if (topicField && topicField.focus) topicField.focus();
        return;
      }
      var subject = 'Материал для its · ' + (topic || kind);
      var lines = ['Тип материала: ' + kind];
      if (topic) lines.push('Тема: ' + topic);
      if (text) lines.push('', text);
      lines.push('', 'Автор: ' + (author || 'не указан'));
      if (link) lines.push('Ссылка: ' + link);
      var mailto = 'mailto:livencev01@ya.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
      if (state) state.textContent = 'Письмо собрано — открываем почтовый клиент. Если он не открылся, напишите на livencev01@ya.ru.';
      window.location.href = mailto;
    });
  }

  /* ── появление при прокрутке ── */
  var revealNodes = Array.prototype.slice.call(doc.querySelectorAll('.med-reveal'));
  if (revealNodes.length && !reduceMotion && 'IntersectionObserver' in window) {
    root.classList.add('med-js');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    revealNodes.forEach(function (node) { observer.observe(node); });
  }

  /* ── дата обновления в подвале ── */
  var updated = doc.querySelector('time[data-footer-updated]');
  var lastModified = new Date(doc.lastModified);
  if (updated && !isNaN(lastModified.getTime())) {
    var pad = function (value) { return String(value).padStart(2, '0'); };
    updated.dateTime = lastModified.getFullYear() + '-' + pad(lastModified.getMonth() + 1) + '-' + pad(lastModified.getDate());
    updated.textContent = 'Обновлено ' + lastModified.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
})();
