/* ==========================================================================
   Глобальный поиск по сайту: Ctrl+K / «/» или кнопка в шапке.
   Индекс /assets/search-index.json загружается лениво при первом открытии.
   Сценарии: быстрые переходы, недавние запросы, группы результатов и команды «>».
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  if (window.__siteSearchInit) return;
  window.__siteSearchInit = true;
  var index = null, loading = null, contentLoading = null, contentMap = null, modal = null, input = null, results = null, status = null,
    hint = null, lastFocus = null, triggers = [], activeIndex = -1, pendingActiveHref = null;
  var RECENT_KEY = 'itsliventsev-search-recent';
  var MAX_RECENT = 6;
  var QUICK = [
    { title: 'Материалы', url: '/articles.html', category: 'Быстрый переход', description: 'Учебные PDF-инструкции по разделам программы' },
    { title: 'Лента', url: '/feed.html', category: 'Быстрый переход', description: 'Обновления курсов, заметки, разборы и проекты' },
    { title: 'Проекты', url: '/projects.html', category: 'Быстрый переход', description: 'Каталог работ, кейсов и учебных материалов' },
    { title: 'Практика', url: '/stands/index.html', category: 'Быстрый переход', description: 'Три пространства: Сетевая лаборатория, Офисная лаборатория, Серверная лаборатория' },
    { title: 'Объяснения', url: '/explainers/index.html', category: 'Быстрый переход', description: 'Интерактивные модели по сетям, офису и данным' },
    { title: 'Словарь', url: '/stands/glossary.html', category: 'Быстрый переход', description: 'Термины сетей, систем и практики' },
    { title: 'Справка', url: '/faq.html', category: 'Быстрый переход', description: 'Ответы на частые вопросы о сайте и обучении' },
    { title: 'Карта сайта', url: '/sitemap.html', category: 'Быстрый переход', description: 'Все разделы и страницы одним списком' }
  ];
  var COMMANDS = [
    { id: 'go-materials', title: 'Открыть «Материалы»', desc: '/articles.html', keywords: 'материалы pdf учебные инструкции', url: '/articles.html' },
    { id: 'go-feed', title: 'Открыть «Ленту»', desc: '/feed.html', keywords: 'лента обновления заметки rss', url: '/feed.html' },
    { id: 'go-projects', title: 'Перейти в «Проекты»', desc: '/projects.html', keywords: 'проекты кейсы работы', url: '/projects.html' },
    { id: 'go-practice', title: 'Открыть практику', desc: '/stands/index.html', keywords: 'практика стенды направления сеть офис данные', url: '/stands/index.html' },
    { id: 'go-explainers', title: 'Открыть объяснения', desc: '/explainers/index.html', keywords: 'объяснения модели интерактив', url: '/explainers/index.html' },
    { id: 'go-glossary', title: 'Открыть словарь', desc: '/stands/glossary.html', keywords: 'словарь термины глоссарий', url: '/stands/glossary.html' },
    { id: 'go-faq', title: 'Открыть справку', desc: '/faq.html', keywords: 'справка вопросы faq помощь', url: '/faq.html' },
    { id: 'go-sitemap', title: 'Карта сайта', desc: '/sitemap.html', keywords: 'карта сайта навигация все страницы', url: '/sitemap.html' },
    { id: 'go-archive', title: 'Открыть архив', desc: '/archive.html', keywords: 'архив история материалы', url: '/archive.html' },
    { id: 'go-teachers', title: 'Преподавателям', desc: '/teachers.html', keywords: 'преподавателям методички программа', url: '/teachers.html' },
    { id: 'go-formulyar', title: 'itsformulyar', desc: '/formulyar/', keywords: 'формуляр документы практики приложение', url: '/formulyar/' },
    { id: 'copy-link', title: 'Скопировать ссылку на страницу', desc: 'текущий адрес в буфер обмена', keywords: 'копировать ссылку url буфер', action: 'copy' },
    { id: 'go-continue', title: 'Продолжить обучение', desc: 'перейти к последней работе', keywords: 'продолжить прогресс вернуться', action: 'continue' },
    { id: 'toggle-theme', title: 'Переключить тему', desc: 'светлая ↔ тёмная', keywords: 'тема темы светлая темная переключить', action: 'theme' }
  ];

  function normalize(value) {
    return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/gi, ' ').replace(/\s+/g, ' ').trim();
  }
  function isField(target) {
    if (!target) return false;
    var tag = (target.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
  }
  function getRecent() {
    try {
      var raw = window.localStorage.getItem(RECENT_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      return list.filter(function (item) { return typeof item === 'string' && item.trim(); }).slice(0, MAX_RECENT);
    } catch (error) { return []; }
  }
  function remember(query) {
    query = String(query || '').trim();
    if (!query || query.charAt(0) === '>') return;
    var list = getRecent().filter(function (item) { return item.toLowerCase() !== query.toLowerCase(); });
    list.unshift(query);
    try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT))); } catch (error) {}
  }
  function clearRecent() {
    try { window.localStorage.removeItem(RECENT_KEY); } catch (error) {}
  }
  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch('/assets/search-index.json').then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      }).then(function (data) {
        if (!Array.isArray(data)) throw new Error('bad index');
        index = data;
        loadContent();
        return data;
      }).catch(function (error) { loading = null; throw error; });
    }
    return loading;
  }
  /* Полные тексты страниц лежат в чанках assets/search/content-N.json
     (состав — в assets/search/manifest.json). Палитра открывается сразу по
     лёгкому индексу (title/description), а чанки догружаются в фоне; после
     загрузки текущий запрос повторяется уже с полным текстом. Если манифеста
     нет (старый индекс или тестовый fetch), поиск работает по лёгкому индексу. */
  function loadContent() {
    if (contentLoading) return contentLoading;
    contentLoading = fetch('/assets/search/manifest.json').then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (manifest) {
      if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.chunks) || !manifest.chunks.length) return null;
      return Promise.all(manifest.chunks.map(function (entry) {
        var url = typeof entry === 'string' ? entry : (entry && entry.url);
        if (!url) return Promise.resolve([]);
        return fetch(url).then(function (response) { return response.ok ? response.json() : []; }).catch(function () { return []; });
      })).then(function (parts) {
        var map = {};
        parts.forEach(function (part) {
          if (!Array.isArray(part)) return;
          part.forEach(function (pair) {
            if (Array.isArray(pair) && typeof pair[0] === 'string' && !map[pair[0]]) map[pair[0]] = String(pair[1] == null ? '' : pair[1]);
          });
        });
        contentMap = map;
        if (!index) return map;
        index.forEach(function (item) { if (map[item.url]) item.content = map[item.url]; });
        /* Чанки догружаются, пока пользователь уже листает результаты: запоминаем
           выделенную ссылку, чтобы после перерисовки выделение осталось на месте,
           а ↑/↓ продолжали движение от неё, а не прыгали в конец списка. */
        if (modal && !modal.hidden && input && input.value.trim() && input.value.trim().charAt(0) !== '>') {
          var activeLink = results ? results.querySelector('a.is-active') : null;
          pendingActiveHref = activeLink ? activeLink.getAttribute('href') : null;
          runSearch();
        }
        return map;
      });
    }).catch(function () { contentLoading = null; return null; });
    return contentLoading;
  }
  function setStatus(text) { if (status) status.textContent = text; }
  function setHint(text) { if (hint) hint.textContent = text; }
  function links() { return Array.prototype.slice.call(results.querySelectorAll('a')); }
  function applyActive(index) {
    activeIndex = index;
    var list = links();
    list.forEach(function (link, i) {
      if (!link.id) link.id = 'site-search-option-' + i;
      link.classList.toggle('is-active', i === activeIndex);
      link.setAttribute('aria-current', i === activeIndex ? 'true' : 'false');
      link.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
    });
    if (input) {
      if (activeIndex >= 0 && list[activeIndex]) input.setAttribute('aria-activedescendant', list[activeIndex].id);
      else input.removeAttribute('aria-activedescendant');
    }
    if (list[activeIndex] && list[activeIndex].scrollIntoView) list[activeIndex].scrollIntoView({ block: 'nearest' });
    setHint('Выбрано: ' + (activeIndex + 1) + ' из ' + list.length);
  }
  function setActive(next) {
    var list = links();
    if (!list.length) { activeIndex = -1; return; }
    var step = next < activeIndex ? -1 : 1;
    if (activeIndex < 0 && next < 0) applyActive(list.length - 1);
    else if (activeIndex < 0) applyActive(0);
    else applyActive((activeIndex + step + list.length) % list.length);
  }
  function resetActive() {
    activeIndex = -1;
    links().forEach(function (link) { link.classList.remove('is-active'); link.removeAttribute('aria-current'); link.setAttribute('aria-selected', 'false'); });
    if (input) input.removeAttribute('aria-activedescendant');
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    doc.documentElement.classList.remove('site-search-modal-open');
    doc.documentElement.style.removeProperty('--site-search-scrollbar');
    triggers.forEach(function (btn) { btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-expanded', 'false'); });
    if (input) { input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    if (lastFocus && typeof lastFocus.focus === 'function' && lastFocus.offsetParent !== null) lastFocus.focus();
    else {
      var fallback = doc.querySelector('.hn-header .site-search-open, [data-hn-menu-open]');
      if (fallback && fallback.offsetParent !== null) fallback.focus();
    }
  }
  function appendHeading(text, action) {
    var li = doc.createElement('li');
    li.className = 'site-search-group';
    li.setAttribute('role', 'presentation');
    var span = doc.createElement('span');
    span.className = 'site-search-group-title';
    span.textContent = text;
    li.appendChild(span);
    if (action && typeof action.onClick === 'function') {
      var button = doc.createElement('button');
      button.type = 'button';
      button.className = 'site-search-clear-recent';
      button.textContent = action.label;
      button.addEventListener('click', action.onClick);
      li.appendChild(button);
    }
    results.appendChild(li);
  }
  function addResult(item, query, kind) {
    var li = doc.createElement('li');
    li.className = 'site-search-result';
    var a = doc.createElement('a');
    a.href = typeof item.url === 'string' && item.url.charAt(0) === '/' ? item.url : '#';
    if (kind === 'recent') a.href = '#recent-' + encodeURIComponent(item.title);
    if (kind === 'command') a.href = '#command-' + item.id;
    a.setAttribute('role', 'option');
    a.setAttribute('aria-selected', 'false');
    var meta = doc.createElement('span');
    meta.className = 'site-search-result-meta';
    meta.textContent = kind === 'recent' ? 'Недавний запрос' : (kind === 'command' ? 'Команда · ' + item.id : (item.category || 'Страница'));
    var title = doc.createElement('span');
    title.className = 'site-search-result-title';
    title.textContent = item.title || item.url;
    var text = doc.createElement('span');
    text.className = 'site-search-result-text';
    text.textContent = (item.description || (item.content || '').slice(0, 160)).trim();
    a.appendChild(meta); a.appendChild(title);
    if (text.textContent) a.appendChild(text);
    a.addEventListener('click', function (event) {
      if (kind === 'recent') {
        event.preventDefault();
        input.value = item.title;
        runSearch();
        input.focus();
        return;
      }
      if (kind === 'command') {
        event.preventDefault();
        closeModal();
        if (item.action === 'theme') {
          var themeButton = doc.querySelector('.hn-theme');
          if (themeButton) themeButton.click();
          return;
        }
        if (item.action === 'copy') {
          var linkUrl = window.location.href;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(linkUrl).then(function () { setStatus('Ссылка скопирована: ' + linkUrl); }).catch(function () { setStatus('Не удалось скопировать ссылку'); });
          } else setStatus('Буфер обмена недоступен');
          return;
        }
        if (item.action === 'continue') {
          var target = window.MTProgress && window.MTProgress.getContinueTarget ? window.MTProgress.getContinueTarget() : null;
          window.location.href = target && target.href ? target.href : '/stands/index.html';
          return;
        }
        if (item.url) window.location.href = item.url;
        return;
      }
      if (query) remember(query);
      closeModal();
    });
    li.appendChild(a);
    results.appendChild(li);
  }
  function groupOf(item) {
    if (item.kind === 'material') return 'Материалы';
    if (item.kind === 'glossary') return 'Словарь';
    if (item.kind === 'explainer') return 'Объяснения';
    var category = String(item.category || '');
    if (category === 'Лента' || /^\/feed(\/|\.html)/.test(String(item.url || ''))) return 'Лента';
    if (category === 'Статьи' || /^\/articles\//.test(String(item.url || ''))) return 'Статьи';
    if (/учебная практика|^Практика/.test(category) || /^\/stands\//.test(String(item.url || ''))) return 'Практика и стенды';
    return 'Страницы и разделы';
  }
  function ensureModal() {
    if (modal) return modal;
    modal = doc.createElement('div');
    modal.className = 'site-search';
    modal.setAttribute('data-site-search', '');
    modal.hidden = true;
    modal.innerHTML = '<div class="site-search-panel" role="dialog" aria-modal="true" aria-labelledby="site-search-title">' +
      '<h2 id="site-search-title" class="site-search-sr">Поиск по сайту</h2>' +
      '<div class="site-search-head"><label class="site-search-sr" for="site-search-input">Поиск по сайту</label>' +
      '<input id="site-search-input" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="site-search-results" aria-expanded="true" aria-activedescendant="" placeholder="Поиск: материалы, словарь, объяснения… или > команда" aria-describedby="site-search-status site-search-hint">' +
      '<button class="site-search-close" type="button" aria-label="Закрыть поиск">×</button></div>' +
      '<p class="site-search-status" id="site-search-status" role="status" aria-live="polite">Введите запрос — ищем по страницам, материалам, словарю и объяснениям.</p>' +
      '<ul class="site-search-results" id="site-search-results" role="listbox" aria-label="Результаты поиска"></ul>' +
      '<p class="site-search-hint" id="site-search-hint">↑↓ выбрать · Enter открыть · Esc закрыть · &gt; команды</p>' +
      '<nav class="site-search-links" aria-label="Разделы сайта">' +
      '<a href="/stands/index.html">Практика</a><a href="/explainers/index.html">Теория</a>' +
      '<a href="/stands/glossary.html">Словарь</a><a href="/articles.html">Материалы</a>' +
      '<a href="/faq.html">Справка</a><a href="/sitemap.html">Карта сайта</a></nav></div>';
    doc.body.appendChild(modal);
    input = modal.querySelector('#site-search-input');
    results = modal.querySelector('.site-search-results');
    status = modal.querySelector('#site-search-status');
    hint = modal.querySelector('#site-search-hint');
    modal.querySelector('.site-search-close').addEventListener('click', closeModal);
    modal.addEventListener('mousedown', function (event) { if (event.target === modal) closeModal(); });
    input.addEventListener('input', runSearch);
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        var list = links();
        var target = activeIndex >= 0 && list[activeIndex] ? list[activeIndex] : list[0];
        if (target) { event.preventDefault(); target.click(); }
      }
    });
    modal.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        var list = links();
        if (!list.length) return;
        event.preventDefault();
        setActive(activeIndex + (event.key === 'ArrowDown' ? 1 : -1));
        return;
      }
      if (event.key !== 'Tab') return;
      var focusable = Array.prototype.slice.call(modal.querySelectorAll('a[href],button:not([disabled]),input:not([disabled])'));
      if (!focusable.length) return;
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    return modal;
  }
  function renderQuick() {
    results.textContent = '';
    activeIndex = -1;
    var recent = getRecent();
    if (recent.length) {
      appendHeading('Недавние запросы', { label: 'очистить', onClick: function () { clearRecent(); renderQuick(); input.focus(); } });
      recent.forEach(function (query) { addResult({ title: query }, '', 'recent'); });
    }
    appendHeading('Быстрые переходы');
    QUICK.forEach(function (item) { addResult(item, ''); });
    setStatus(recent.length ? 'Недавние запросы и быстрые переходы. Или введите запрос.' : 'Быстрые переходы. Введите запрос или команду через >.');
    setHint('↑↓ выбрать · Enter открыть · Esc закрыть · > команды');
  }
  function renderCommands(query) {
    var terms = normalize(query.replace(/^>/, '')).split(' ').filter(Boolean);
    var found = COMMANDS.filter(function (command) {
      var hay = normalize(command.id + ' ' + command.title + ' ' + command.desc + ' ' + command.keywords);
      return terms.every(function (term) { return hay.indexOf(term) !== -1; });
    });
    results.textContent = '';
    activeIndex = -1;
    if (!found.length) {
      var empty = doc.createElement('li');
      empty.className = 'site-search-empty';
      empty.textContent = 'Команда не найдена. Попробуйте go-practice, go-feed, go-materials или toggle-theme.';
      results.appendChild(empty);
      setStatus('Команда не найдена — попробуйте другой запрос.');
      setHint('0 команд');
      return;
    }
    appendHeading('Команды');
    found.forEach(function (command) { addResult(command, query, 'command'); });
    setStatus('Команд: ' + found.length);
    setHint('↑↓ выбрать · Enter выполнить');
    activeIndex = -1;
    setActive(1);
  }
  function renderItems(found, query) {
    results.textContent = '';
    activeIndex = -1;
    var order = ['Материалы', 'Словарь', 'Объяснения', 'Лента', 'Статьи', 'Практика и стенды', 'Страницы и разделы'];
    var buckets = {};
    found.forEach(function (item) { var group = groupOf(item); (buckets[group] = buckets[group] || []).push(item); });
    var shown = 0;
    order.forEach(function (group) {
      if (!buckets[group]) return;
      appendHeading(group);
      buckets[group].slice(0, 4).forEach(function (item) {
        addResult(item, query);
        shown += 1;
      });
    });
    if (!shown) {
      setStatus('Ничего не найдено — попробуйте другой запрос.');
      setHint('Нет результатов');
      return;
    }
    setStatus('Найдено: ' + found.length + ' · показаны первые ' + shown + (query ? ' · запрос «' + query + '»' : ''));
    setHint('↑↓ выбрать · Enter открыть · Esc закрыть');
    setActive(1);
    if (pendingActiveHref) {
      var keepHref = pendingActiveHref;
      pendingActiveHref = null;
      var keepIndex = -1;
      links().forEach(function (link, i) { if (keepIndex < 0 && link.getAttribute('href') === keepHref) keepIndex = i; });
      if (keepIndex >= 0) applyActive(keepIndex);
    }
  }
  function runSearch() {
    if (!input) return;
    var query = input.value.trim();
    if (!query) { renderQuick(); return; }
    if (query.charAt(0) === '>') { renderCommands(query); return; }
    loadIndex().then(function (data) {
      if (input.value.trim() !== query) return;
      var tokens = normalize(query).split(' ').filter(Boolean);
      if (!tokens.length) { setStatus('Введите запрос.'); return; }
      var found = [];
      data.forEach(function (item) {
        var title = normalize(item.title), category = normalize(item.category), desc = normalize(item.description), body = normalize(item.content);
        var hay = title + ' ' + category + ' ' + desc + ' ' + body;
        var score = 0, ok = true;
        tokens.forEach(function (token) {
          if (title.indexOf(token) !== -1) score += 12;
          else if (category.indexOf(token) !== -1) score += 6;
          else if (desc.indexOf(token) !== -1) score += 4;
          else if (body.indexOf(token) !== -1) score += 1;
          else if (token.length >= 4) {
            var stem = token.slice(0, Math.max(3, token.length - 2));
            if (hay.indexOf(stem) !== -1) score += 1;
            else ok = false;
          } else ok = false;
        });
        if (ok && score > 0) found.push({ item: item, score: score });
      });
      found.sort(function (a, b) { return b.score - a.score || String(a.item.title).localeCompare(String(b.item.title), 'ru'); });
      if (!found.length) {
        results.textContent = '';
        activeIndex = -1;
        setStatus('Ничего не найдено — попробуйте другой запрос или команду через >.');
        setHint('Нет результатов');
        return;
      }
      renderItems(found.map(function (x) { return x.item; }), query);
    }).catch(function () {
      if (input.value.trim() !== query) return;
      results.textContent = '';
      activeIndex = -1;
      setStatus('Индекс недоступен — проверьте подключение и попробуйте ещё раз.');
      setHint('Индекс недоступен');
    });
  }
  function openModal(trigger) {
    ensureModal();
    lastFocus = trigger || doc.activeElement;
    modal.hidden = false;
    var scrollbarWidth = Math.max(0, window.innerWidth - doc.documentElement.clientWidth);
    doc.documentElement.style.setProperty('--site-search-scrollbar', scrollbarWidth + 'px');
    doc.documentElement.classList.add('site-search-modal-open');
    triggers.forEach(function (btn) { btn.setAttribute('aria-expanded', 'true'); });
    input.focus();
    input.select();
    if (!input.value.trim()) renderQuick();
    loadIndex().then(function () {
      if (input.value.trim()) runSearch();
    }).catch(function () {
      if (!input.value.trim()) setStatus('Индекс недоступен — проверьте подключение и попробуйте ещё раз.');
    });
  }
  /* Открыть палитру с готовым запросом: используется подсказкой «Искать … по всему сайту» на /articles.html. */
  function openWithQuery(query, trigger) {
    ensureModal();
    if (query && input) input.value = String(query);
    openModal(trigger || doc.activeElement);
  }
  window.SiteSearch = { open: openWithQuery };
  function addTriggers() {
    var home = doc.querySelector('.hn-header .hn-home');
    var host = home && home.parentNode ? home.parentNode : doc.querySelector('.hn-header-actions, .hn-tools');
    if (host && !doc.querySelector('.site-search-open')) {
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'site-search-open';
      btn.setAttribute('data-site-search-open', '');
      var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      btn.setAttribute('aria-label', coarse ? 'Поиск по сайту' : 'Поиск по сайту, Ctrl K');
      btn.setAttribute('aria-keyshortcuts', 'Control+K');
      btn.setAttribute('aria-expanded', 'false');
      btn.title = coarse ? 'Поиск по сайту' : 'Поиск по сайту (Ctrl+K)';
      btn.innerHTML = '<svg class="site-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#search"></use></svg>';
      if (home && home.parentNode === host) host.insertBefore(btn, home.nextSibling);
      else host.insertBefore(btn, host.firstElementChild);
    }
    triggers = Array.prototype.slice.call(doc.querySelectorAll('.site-search-open, [data-site-search-open]'));
    triggers.forEach(function (trigger) {
      if (trigger.dataset.searchBound) return;
      trigger.dataset.searchBound = '1';
      trigger.addEventListener('click', function () { openModal(trigger); });
    });
  }
  doc.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (modal && !modal.hidden) closeModal(); else openModal(doc.activeElement);
      return;
    }
    if (event.key === '/' && !isField(event.target) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (event.defaultPrevented) return;
      event.preventDefault();
      /* Если на странице есть свой поиск по каталогу — ведём в него, а не в общую палитру. */
      var catalogInput = doc.querySelector('[data-catalog-search] input');
      if (catalogInput && !catalogInput.disabled && catalogInput.offsetParent !== null) {
        catalogInput.focus();
        return;
      }
      openModal(doc.activeElement);
      return;
    }
    if (event.key === 'Escape' && modal && !modal.hidden) closeModal();
  });
  addTriggers();
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', addTriggers);
})();
