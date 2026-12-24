/* Единый хаб «Статьи, заметки и учебные материалы»: вкладки разделов,
   боковое оглавление, общий поиск по хабу, фильтр по разделу программы
   и освежение ленты публикаций из articles/posts.json.
   Без JS все разделы остаются видимыми, ссылки оглавления работают как якоря. */
(function () {
  'use strict';
  var doc = document;
  var body = doc.body;
  if (!body || !body.classList.contains('art-page--hub')) return;

  var panels = Array.prototype.slice.call(doc.querySelectorAll('[data-hub-panel]'));
  var tabs = Array.prototype.slice.call(doc.querySelectorAll('[data-hub-tab]'));
  var tabLinks = Array.prototype.slice.call(doc.querySelectorAll('[data-hub-tab-link]'));
  var query = doc.querySelector('[data-hub-query]');
  var clearBtn = doc.querySelector('[data-hub-clear]');
  var totalStatus = doc.querySelector('[data-hub-status]');
  var sectionSelect = doc.querySelector('[data-hub-section]');
  var storeStatus = doc.querySelector('[data-hub-store-status]');
  var pubList = doc.getElementById('pub-list');
  var pubStatus = doc.querySelector('[data-catalog-status]');
  var pubEmpty = doc.querySelector('[data-catalog-empty]');
  var chips = Array.prototype.slice.call(doc.querySelectorAll('[data-catalog-filter]'));

  var activeTab = 'notes';
  var activeType = 'all';

  function norm(value) {
    return String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }
  function panelOf(item) { return item.closest('[data-hub-panel]'); }
  function panelName(panel) { return panel ? panel.getAttribute('data-hub-panel') : ''; }
  function allItems() { return Array.prototype.slice.call(doc.querySelectorAll('[data-hub-item]')); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function setActive(name, withHash) {
    var exists = panels.some(function (panel) { return panelName(panel) === name; });
    if (!exists) name = 'notes';
    activeTab = name;
    panels.forEach(function (panel) {
      if (panelName(panel) === name) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
    });
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-hub-tab') === name;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
    });
    tabLinks.forEach(function (link) {
      var on = link.getAttribute('data-hub-tab-link') === name;
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    if (withHash && window.history && window.history.replaceState) {
      try { window.history.replaceState(null, '', '#' + name); } catch (error) { /* приватный режим */ }
    }
  }

  function updateCounts() {
    var byPanel = {};
    var totalShown = 0;
    panels.forEach(function (panel) {
      var name = panelName(panel);
      var shown = 0;
      allItems().forEach(function (item) {
        if (panelOf(item) === panel && !item.hasAttribute('hidden')) shown += 1;
      });
      byPanel[name] = shown;
      totalShown += shown;
      doc.querySelectorAll('[data-hub-count="' + name + '"]').forEach(function (el) {
        el.textContent = String(shown);
      });
      var empty = doc.querySelector('[data-hub-empty="' + name + '"]');
      if (empty) empty.hidden = shown !== 0;
    });
    return { byPanel: byPanel, totalShown: totalShown };
  }

  function apply() {
    var q = query ? norm(query.value) : '';
    var section = sectionSelect ? sectionSelect.value : 'all';
    var items = allItems();
    var visibleTotal = 0;
    var matTotal = 0;
    var matShown = 0;

    items.forEach(function (item) {
      var panel = panelOf(item);
      var name = panelName(panel);
      var match = !q || norm(item.textContent).indexOf(q) !== -1;
      if (name === 'materials') {
        matTotal += 1;
        if (section && section !== 'all' && item.getAttribute('data-hub-section') !== section) match = false;
        if (match) matShown += 1;
      }
      if (name === 'publications' && activeType !== 'all') {
        var tags = (item.getAttribute('data-catalog-tags') || '').split(/\s+/);
        if (tags.indexOf(activeType) === -1) match = false;
      }
      if (match) item.removeAttribute('hidden');
      else item.setAttribute('hidden', '');
      if (match) visibleTotal += 1;
    });

    var counts = updateCounts();
    var anyFilter = !!q || activeType !== 'all' || (section && section !== 'all');

    if (totalStatus) {
      if (anyFilter) totalStatus.textContent = visibleTotal ? 'Найдено: ' + visibleTotal + ' из ' + items.length : 'Ничего не найдено по запросу';
      else totalStatus.textContent = 'Показано: ' + items.length + ' из ' + items.length;
    }
    if (storeStatus) storeStatus.textContent = 'Показано: ' + matShown + ' из ' + matTotal;
    if (pubStatus) {
      var pubShown = counts.byPanel.publications || 0;
      pubStatus.textContent = (activeType !== 'all' || q) ? (pubShown ? 'Найдено: ' + pubShown : 'Ничего не найдено') : '';
    }
    if (pubEmpty) pubEmpty.hidden = !((activeType !== 'all' || q) && (counts.byPanel.publications || 0) === 0);
    if (clearBtn) clearBtn.hidden = !anyFilter;

    if (q && (counts.byPanel[activeTab] || 0) === 0 && visibleTotal > 0) {
      var first = Object.keys(counts.byPanel).filter(function (key) { return counts.byPanel[key] > 0; })[0];
      if (first) setActive(first, true);
    }
  }

  body.classList.add('art-hub-js');

  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      setActive(tab.getAttribute('data-hub-tab'), true);
      apply();
      if (tab.getAttribute('data-hub-tab') === 'materials' && sectionSelect) sectionSelect.focus();
    });
    tab.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      var next = tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      setActive(next.getAttribute('data-hub-tab'), true);
      apply();
    });
  });

  function activateFromHash() {
    var hash = (window.location.hash || '').replace('#', '');
    if (['notes', 'publications', 'materials'].indexOf(hash) !== -1) setActive(hash, false);
    else setActive(activeTab, false);
  }
  window.addEventListener('hashchange', activateFromHash);

  if (query) query.addEventListener('input', apply);
  if (sectionSelect) sectionSelect.addEventListener('change', apply);

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      activeType = chip.getAttribute('data-catalog-filter') || 'all';
      chips.forEach(function (other) { other.setAttribute('aria-pressed', other === chip ? 'true' : 'false'); });
      apply();
    });
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (query) query.value = '';
      if (sectionSelect) sectionSelect.value = 'all';
      activeType = 'all';
      chips.forEach(function (chip) { chip.setAttribute('aria-pressed', chip.getAttribute('data-catalog-filter') === 'all' ? 'true' : 'false'); });
      apply();
      if (query) query.focus();
    });
  }

  var labels = { conference: 'конференция', methodical: 'методический материал', book: 'книга / сборник' };
  var year = function (s) { var m = String(s || '').match(/\d{4}/); return m ? m[0] : ''; };
  var cover = function (type) {
    if (type === 'conference') return '<svg viewBox="0 0 300 120" focusable="false"><rect x="14" y="68" width="22" height="40" rx="4"/><rect x="52" y="52" width="22" height="56" rx="4"/><rect x="90" y="36" width="22" height="72" rx="4"/><rect x="128" y="20" width="22" height="88" rx="4"/><path d="M18 60 L160 14"/><circle cx="228" cy="44" r="22"/><path d="M228 22 V66 M206 44 H250"/><path d="M196 84 H284 M196 96 H258"/></svg>';
    if (type === 'methodical') return '<svg viewBox="0 0 300 120" focusable="false"><path d="M40 30 H132 V100 H40 Z"/><path d="M168 30 H260 V100 H168 Z"/><path d="M58 52 H114 M58 68 H106 M58 84 H96"/><path d="M186 52 H242 M186 68 H234 M186 84 H224"/><path d="M132 65 H168"/></svg>';
    return '<svg viewBox="0 0 300 120" focusable="false"><path d="M30 100 H270 M48 100 V20 M48 100 H270"/><path d="M70 78 L120 52 L166 68 L214 36 L252 24"/><circle cx="120" cy="52" r="4"/><circle cx="214" cy="36" r="4"/></svg>';
  };
  var toneOf = function (type, i) { if (i === 0) return 'clay'; return type === 'methodical' ? 'olive' : type === 'book' ? 'plum' : 'clay'; };
  function renderPosts(posts) {
    if (!pubList || !posts.length) return;
    pubList.innerHTML = posts.map(function (p, i) {
      var type = p.type || 'conference';
      var meta = [];
      if (p.date) meta.push('<span>' + esc(year(p.date) || p.date) + '</span>');
      if (p.readtime) meta.push('<span>≈ ' + esc(p.readtime) + '</span>');
      if (p.source) meta.push('<span>' + esc(p.source) + '</span>');
      var tags = (p.tags || []).map(function (t) { return '<span class="art-tag">' + esc(t) + '</span>'; }).join('');
      return '<a class="art-paper' + (i === 0 ? ' art-paper--lead' : '') + ' art-tone--' + toneOf(type, i) + '" data-catalog-tags="' + esc(type) + '" data-hub-item href="articles/' + esc(p.file) + '">'
        + (i === 0 ? '<span class="art-paper-cover" aria-hidden="true"><span class="art-paper-stamp">ведущая публикация</span>' + cover(type) + '</span>' : '')
        + '<span class="art-paper-body">'
        + '<span class="art-paper-kicker"><span class="art-paper-index">' + String(i + 1).padStart(2, '0') + '</span><span>' + esc(labels[type] || type) + (p.date ? ' · ' + esc(year(p.date) || p.date) : '') + '</span></span>'
        + '<span class="art-paper-title">' + esc(p.title) + '</span>'
        + (p.excerpt ? '<span class="art-paper-desc">' + esc(p.excerpt) + '</span>' : '')
        + '<span class="art-paper-meta">' + meta.join('<span class="art-dot" aria-hidden="true"></span>') + '</span>'
        + (tags ? '<span class="art-tags">' + tags + '</span>' : '')
        + '<span class="art-paper-foot"><span class="art-paper-cta">Читать статью <span class="art-paper-arrow" aria-hidden="true"><svg class="art-icon" viewBox="0 0 24 24" focusable="false"><use href="/assets/icons.svg#arrow-right"></use></svg></span></span></span>'
        + '</span></a>';
    }).join('');
  }

  activateFromHash();
  apply();

  if (typeof window.fetch === 'function' && pubList) {
    window.fetch('articles/posts.json').then(function (response) {
      if (!response.ok) throw new Error(String(response.status));
      return response.json();
    }).then(function (data) {
      var posts = Array.isArray(data) ? data.filter(function (p) { return p && p.status !== 'draft'; }) : [];
      if (!posts.length) return;
      renderPosts(posts);
      apply();
    }).catch(function () { /* остаётся статическая разметка */ });
  }
})();
