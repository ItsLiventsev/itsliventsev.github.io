/* ==========================================================================
   itsliventsev · search.js — палитра поиска (ленивый модуль, v15 «Конспект»)
   Скачивается только при первом обращении: клик по «Поиск», Ctrl/⌘+K или «/».
   До этого момента в оболочке нет ни диалога, ни индекса, ни правил разбора
   запроса — они живут здесь и на страницы с обычным чтением не попадают.
   Оболочка передаёт наружу минимум: window.__uiShell (см. shell.js).
   ========================================================================== */
(function () {
  'use strict';
  const shell = window.__uiShell;
  if (!shell || window.__uiSearch || document.documentElement.dataset.uiSearch === 'on') return;
  const doc = shell.doc;
  const body = shell.body;
  const svg = shell.svg;
  const networkResources = shell.networkResources;
  const toggleTheme = shell.toggleTheme;
  const reduceMotion = shell.reduceMotion;

  const dialog = doc.createElement('dialog');
  dialog.className = 'ui-search';
  dialog.setAttribute('aria-label', 'Поиск по материалам');
  dialog.innerHTML = '<form class="ui-search-form" method="dialog">' + svg('search')
    + '<input class="ui-search-input" type="search" placeholder="Тема, раздел или > команда" aria-label="Поисковый запрос" autocomplete="off">'
    + '<button class="ui-iconbtn" type="button" aria-label="Закрыть поиск">' + svg('close') + '</button></form>'
    + '<div class="ui-search-results" role="listbox" aria-label="Результаты поиска"></div>'
    + '<div class="ui-search-footer"><span><kbd>↑</kbd><kbd>↓</kbd> выбор · <kbd>↵</kbd> открыть · <kbd>Esc</kbd> закрыть</span><span data-ui-search-hint>Начните печатать</span></div>';
  body.append(dialog);
  const input = dialog.querySelector('.ui-search-input');
  const results = dialog.querySelector('.ui-search-results');
  const hint = dialog.querySelector('[data-ui-search-hint]');
  hint.setAttribute('aria-live', 'polite');
  let index = null, loadingIndex = false, active = -1;

  const commands = [
    { id: 'go-practice', label: 'Открыть практику', desc: 'направление Сетевой администрирование · задания и автопроверка', icon: 'network', run: () => { location.href = '/stands/index.html'; } },
    { id: 'go-trainer', label: 'Открыть сетевые тренажёры', desc: '4 практикума · отдельный сайт', icon: 'network', run: () => { window.open(networkResources[0].href, '_blank', 'noopener'); } },
    { id: 'go-drive', label: 'Открыть хранилище', desc: '24 файла и инструкции · отдельный сайт', icon: 'archive', run: () => { window.open(networkResources[1].href, '_blank', 'noopener'); } },
    { id: 'go-projects', label: 'Перейти в «Проекты»', desc: '/projects.html', icon: 'projects', run: () => { location.href = '/projects.html'; } },
    { id: 'go-articles', label: 'Перейти в «Статьи»', desc: '/articles.html', icon: 'document', run: () => { location.href = '/articles.html'; } },
    { id: 'go-notes', label: 'Перейти в «Статьи и заметки»', desc: '/articles.html', icon: 'document', run: () => { location.href = '/articles.html'; } },
    { id: 'go-archive', label: 'Перейти в «Архив»', desc: '/archive.html', icon: 'archive', run: () => { location.href = '/archive.html'; } },
    { id: 'toggle-theme', label: 'Переключить тему', desc: 'светлая ↔ тёмная', icon: 'moon', run: toggleTheme },
    { id: 'copy-link', label: 'Скопировать ссылку страницы', desc: 'в буфер обмена', icon: 'document', run: () => { if (navigator.clipboard) navigator.clipboard.writeText(location.href).catch(() => {}); } },
    { id: 'scroll-top', label: 'Наверх страницы', desc: 'к началу', icon: 'arrow-up', run: () => window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }) }
  ];
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const localUrl = value => {
    if (typeof value !== 'string') return null;
    try {
      const url = new URL(value, location.origin);
      return url.origin === location.origin ? url.pathname + url.search + url.hash : null;
    } catch (error) { return null; }
  };
  const externalResource = value => networkResources.find(item => item.href === value) || null;
  const networkSearchItems = networkResources.map((item, index) => ({
    title: item.label,
    url: item.href,
    category: 'Сетевые ресурсы',
    description: index === 0
      ? 'Пошаговая практика: T568B, розетка, квест-смена и коммутационная панель.'
      : 'Инструкции по развёртыванию стенда: виртуальная сеть, DNS, DHCP, базы данных и мониторинг.',
    content: 'учебная сеть кабель лабораторная практика инструкции файловый диск',
    tags: 'сеть практика обучение инструкции'
  }));
  const normalize = value => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  /* Поиск прощает опечатки: «во lan» находит VLAN, «комутатор» — коммутатор.
     Сравнение идёт по словарю индекса, а не по всему тексту: расстояние
     считается только для слов длиной от четырёх символов, поэтому ввод
     не тормозит. Одна правка — вставка, удаление, замена или перестановка. */
  const withinOneEdit = (a, b) => {
    if (a === b) return true;
    const [short, long] = a.length <= b.length ? [a, b] : [b, a];
    if (long.length - short.length > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < short.length && j < long.length) {
      if (short[i] === long[j]) { i += 1; j += 1; continue; }
      edits += 1;
      if (edits > 1) return false;
      if (short.length === long.length) {
        if (short[i + 1] === long[j + 1]) { i += 2; j += 2; continue; } // перестановка
        i += 1; j += 1; continue;                                        // замена
      }
      j += 1;                                                            // вставка в длинном
    }
    return edits + (short.length - i) + (long.length - j) <= 1;
  };
  const vocabularyOf = items => {
    const words = new Set();
    items.forEach(item => {
      [item.title, item.category, item.tags].forEach(source => {
        if (!source) return;
        normalize(Array.isArray(source) ? source.join(' ') : source).split(' ').forEach(word => {
          if (word.length >= 4) words.add(word);
        });
      });
    });
    return [...words];
  };
  let vocabulary = null;
  const suggestTerms = terms => {
    if (!vocabulary) return terms;
    return terms.map(term => {
    if (term.length < 4) return term;
    if (vocabulary.some(word => word === term || (word.startsWith(term) && word.length - term.length <= 1))) return term;
    const close = vocabulary.find(word => Math.abs(word.length - term.length) <= 1 && withinOneEdit(term, word));
    return close || term;
    });
  };

  function setActive(next) {
    const items = [...results.querySelectorAll('.ui-search-result')];
    if (!items.length) { active = -1; return; }
    active = Math.max(0, Math.min(next, items.length - 1));
    items.forEach((item, i) => {
      item.classList.toggle('is-active', i === active);
      item.setAttribute('aria-selected', i === active ? 'true' : 'false');
      if (i === active) item.scrollIntoView({ block: 'nearest' });
    });
    hint.textContent = (active + 1) + ' из ' + items.length;
  }
  function appendSearchResult(item) {
    const local = localUrl(item.url);
    const external = externalResource(item.url);
    if (!local && !external) return;
    const link = doc.createElement('a');
    link.className = 'ui-search-result';
    link.href = local || external.href;
    link.setAttribute('role', 'option');
    if (external) {
      link.target = '_blank';
      link.rel = 'noopener';
      link.addEventListener('click', () => { if (dialog.open) dialog.close(); });
    }
    link.innerHTML = svg(external ? 'network' : 'arrow-right')
      + '<span><strong>' + esc(item.title) + '</strong><small>' + esc(item.category || '')
      + (item.description ? ' · ' + esc(item.description) : '') + '</small>'
      + (external ? '<span class="sr-only"> (откроется в новой вкладке)</span>' : '')
      + '</span><span class="ui-search-result-meta" aria-hidden="true">' + (external ? '↗' : '↵') + '</span>';
    results.append(link);
  }
  function renderCommands(query) {
    const terms = normalize(query.replace(/^>/, '')).split(' ').filter(Boolean);
    const found = commands.filter(command => terms.every(term => normalize(command.id + ' ' + command.label + ' ' + command.desc).includes(term)));
    results.replaceChildren();
    if (!found.length) {
      results.innerHTML = '<div class="ui-empty">Команда не найдена. Попробуйте go-practice, go-trainer, go-drive или toggle-theme.</div>';
      hint.textContent = '0 команд';
      active = -1;
      return;
    }
    const caption = doc.createElement('div');
    caption.className = 'ui-search-group-caption';
    caption.textContent = 'Команды';
    results.append(caption);
    found.forEach(command => {
      const link = doc.createElement('a');
      link.className = 'ui-search-result';
      link.href = '#';
      link.setAttribute('role', 'option');
      link.setAttribute('data-cmd', command.id);
      link.innerHTML = svg(command.icon) + '<span><strong>' + esc(command.label) + '</strong><small>' + esc(command.desc) + '</small></span><span class="ui-search-result-meta">↵</span>';
      link.addEventListener('click', event => { event.preventDefault(); dialog.close(); command.run(); });
      results.append(link);
    });
    hint.textContent = found.length + ' команд';
    setActive(0);
  }
  function renderSearch(query) {
    if (query.trim().startsWith('>')) { renderCommands(query); return; }
    if (!index) return;
    const terms = normalize(query).split(' ').filter(Boolean);
    const searchable = index.concat(networkSearchItems);
    const scored = searchable.map(item => {
      const title = normalize(item.title), category = normalize(item.category), content = normalize(item.content + ' ' + item.description);
      let score = 0;
      terms.forEach(term => {
        if (title.includes(term)) score += 6;
        else if (category.includes(term)) score += 3;
        else if (content.includes(term)) score += 1;
      });
      return { item, score };
    }).filter(entry => entry.score > 0 || !terms.length)
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'ru'))
      .slice(0, 8);
    results.replaceChildren();
    if (!scored.length) {
      /* Второй проход по словарю: одна опечатка в слове не должна превращать
         поиск в «ничего не найдено». Подсказка честная — показываем, что искали. */
      const fixed = vocabulary ? suggestTerms(terms) : terms;
      const changed = fixed.some((term, i) => term !== terms[i]);
      if (changed) {
        const retry = searchable.map(item => {
          const title = normalize(item.title), category = normalize(item.category), content = normalize(item.content + ' ' + item.description);
          let score = 0;
          fixed.forEach(term => {
            if (title.includes(term)) score += 6;
            else if (category.includes(term)) score += 3;
            else if (content.includes(term)) score += 1;
          });
          return { item, score };
        }).filter(entry => entry.score > 0)
          .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'ru'))
          .slice(0, 8);
        if (retry.length) {
          const note = doc.createElement('div');
          note.className = 'ui-search-group-caption';
          note.textContent = 'Возможно, вы имели в виду: ' + fixed.join(' ');
          results.append(note);
          retry.forEach(({ item }) => appendSearchResult(item));
          hint.textContent = 'Похоже на «' + fixed.join(' ') + '»';
          setActive(0);
          return;
        }
      }
      results.innerHTML = '<div class="ui-empty">Ничего не найдено. Попробуйте «сети», «документы» или команду <code>&gt; go-projects</code>.</div>';
      hint.textContent = 'Нет результатов';
      active = -1;
      return;
    }
    scored.forEach(({ item }) => appendSearchResult(item));
    hint.textContent = scored.length + ' результатов';
    setActive(0);
  }
  function openSearch() {
    if (dialog.open) { input.focus(); return; }
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    input.focus();
    input.select();
    if (index) { renderSearch(input.value); return; }
    if (loadingIndex) return;
    loadingIndex = true;
    results.innerHTML = '<div class="ui-empty">Загружаю индекс…</div>';
    fetch('/assets/search-index.json')
      .then(response => { if (!response.ok) throw new Error('index'); return response.json(); })
      .then(data => {
        const items = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : []);
        index = items.filter(item => item && typeof item.title === 'string' && localUrl(item.url));
        vocabulary = vocabularyOf(index.concat(networkSearchItems));
        loadingIndex = false;
        renderSearch(input.value);
      })
      .catch(() => {
        loadingIndex = false;
        results.innerHTML = '<div class="ui-empty">Индекс недоступен. Разделы открываются из меню.</div>';
      });
  }
  const closeSearch = () => {
    if (dialog.open && dialog.close) dialog.close();
    else dialog.removeAttribute('open');
    const trigger = doc.querySelector('.ui-masthead .ui-search-open');
    if (trigger) trigger.focus();
  };
  dialog.querySelector('[aria-label="Закрыть поиск"]').addEventListener('click', closeSearch);
  input.addEventListener('input', () => renderSearch(input.value));
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); closeSearch(); return; }
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive(active + 1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive(active - 1); }
    if (event.key === 'Enter' && active >= 0) {
      const item = results.querySelectorAll('.ui-search-result')[active];
      if (item) { event.preventDefault(); item.click(); }
    }
  });

  window.__uiSearch = { open: openSearch, close: closeSearch };
  document.documentElement.dataset.uiSearch = 'on';
})();
