/* ==========================================================================
   Глобальный поиск по сайту: Ctrl+K / «/» или кнопка в шапке.
   Индекс /assets/search-index.json загружается лениво при первом открытии.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  if (window.__siteSearchInit) return;
  window.__siteSearchInit = true;
  var index = null, loading = null, modal = null, input = null, results = null, status = null, lastFocus = null, triggers = [];

  function normalize(value) {
    return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/gi, ' ').replace(/\s+/g, ' ').trim();
  }
  function isField(target) {
    if (!target) return false;
    var tag = (target.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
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
        return data;
      }).catch(function (error) { loading = null; throw error; });
    }
    return loading;
  }
  function setStatus(text) { if (status) status.textContent = text; }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    doc.documentElement.classList.remove('site-search-modal-open');
    doc.documentElement.style.removeProperty('--site-search-scrollbar');
    triggers.forEach(function (btn) { btn.setAttribute('aria-expanded', 'false'); });
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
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
      '<input id="site-search-input" type="search" autocomplete="off" placeholder="Поиск: материалы, словарь, объяснения…" aria-describedby="site-search-status">' +
      '<button class="site-search-close" type="button" aria-label="Закрыть поиск">×</button></div>' +
      '<p class="site-search-status" id="site-search-status" role="status" aria-live="polite">Введите запрос — ищем по страницам, материалам, словарю и объяснениям.</p>' +
      '<ul class="site-search-results" role="list"></ul>' +
      '<nav class="site-search-links" aria-label="Разделы сайта">' +
      '<a href="/stands/index.html">Практика</a><a href="/explainers/index.html">Объяснения</a>' +
      '<a href="/stands/glossary.html">Словарь</a><a href="/articles.html">Материалы</a>' +
      '<a href="/faq.html">Справка</a><a href="/sitemap.html">Карта сайта</a></nav></div>';
    doc.body.appendChild(modal);
    input = modal.querySelector('#site-search-input');
    results = modal.querySelector('.site-search-results');
    status = modal.querySelector('#site-search-status');
    modal.querySelector('.site-search-close').addEventListener('click', closeModal);
    modal.addEventListener('mousedown', function (event) { if (event.target === modal) closeModal(); });
    input.addEventListener('input', runSearch);
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        var first = results.querySelector('a');
        if (first) { event.preventDefault(); first.click(); }
      }
    });
    modal.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        var links = Array.prototype.slice.call(results.querySelectorAll('a'));
        if (!links.length) return;
        var idx = links.indexOf(doc.activeElement);
        var step = event.key === 'ArrowDown' ? 1 : -1;
        var next = idx === -1
          ? links[event.key === 'ArrowDown' ? 0 : links.length - 1]
          : links[(idx + step + links.length) % links.length];
        event.preventDefault();
        next.focus();
        if (next.scrollIntoView) next.scrollIntoView({ block: 'nearest' });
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
  function render(items, query, note) {
    results.textContent = '';
    items.slice(0, 10).forEach(function (item) {
      var li = doc.createElement('li');
      li.className = 'site-search-result';
      var a = doc.createElement('a');
      a.href = typeof item.url === 'string' && item.url.charAt(0) === '/' ? item.url : '/';
      var title = doc.createElement('span'); title.className = 'site-search-result-title'; title.textContent = item.title || item.url;
      var meta = doc.createElement('span'); meta.className = 'site-search-result-meta'; meta.textContent = item.category || 'Страница';
      var text = doc.createElement('span'); text.className = 'site-search-result-text';
      var source = normalize((item.description || '') + ' ' + (item.content || ''));
      var pos = source.indexOf(normalize(query).split(' ')[0] || '');
      text.textContent = (item.description || (item.content || '').slice(0, 160)).trim();
      a.appendChild(meta); a.appendChild(title); a.appendChild(text);
      li.appendChild(a); results.appendChild(li);
    });
    if (!items.length) { setStatus(note || 'Ничего не найдено — попробуйте другой запрос.'); return; }
    if (items.length > 10) setStatus('Найдено: ' + items.length + ' · показаны первые 10');
  }
  function runSearch() {
    if (!input) return;
    var query = input.value.trim();
    if (!query) { results.textContent = ''; setStatus('Введите запрос — ищем по страницам, материалам, словарю и объяснениям.'); return; }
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
      if (!found.length) { results.textContent = ''; setStatus('Ничего не найдено — попробуйте другой запрос.'); return; }
      render(found.map(function (x) { return x.item; }), query);
      if (found.length <= 10) setStatus('Найдено: ' + found.length + (found.length === 1 ? ' страница' : (found.length < 5 ? ' страницы' : ' страниц')));
    }).catch(function () {
      if (input.value.trim() !== query) return;
      results.textContent = '';
      setStatus('Индекс недоступен — проверьте подключение и попробуйте ещё раз.');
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
    loadIndex().then(function () {
      if (input.value.trim()) runSearch();
      else setStatus('Введите запрос — ищем по всем разделам сайта.');
    }).catch(function () { setStatus('Индекс недоступен — проверьте подключение и попробуйте ещё раз.'); });
  }
  function addTriggers() {
    var host = doc.querySelector('.hn-header-actions, .hn-tools');
    if (host && !host.querySelector('.site-search-open')) {
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'site-search-open';
      btn.setAttribute('data-site-search-open', '');
      btn.setAttribute('aria-label', 'Поиск по сайту, Ctrl K');
      btn.setAttribute('aria-keyshortcuts', 'Control+K');
      btn.setAttribute('aria-expanded', 'false');
      btn.title = 'Поиск по сайту (Ctrl+K)';
      btn.innerHTML = '<svg class="site-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#search"></use></svg>';
      host.insertBefore(btn, host.firstElementChild);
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
