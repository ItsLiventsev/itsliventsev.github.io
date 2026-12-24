/* Каталог: поиск и фильтр по рубрике — один контракт на все витрины.
 *
 * До этого у трёх каталогов было три реализации: «Проекты» искали через этот
 * файл, «Статьи» фильтровали себя инлайновым скриптом по `data-type-filter`,
 * а лента заметок — своим кодом в `knowledge.js` по `data-kn-zone`. Поведение
 * расходилось: где-то пустой результат гасил список, где-то нет; поиск и
 * фильтр не складывались; статус говорил разными словами.
 *
 * Контракт (разметка задаёт данные, скрипт только показывает):
 *   [data-catalog-search] — панель поиска: input + [data-catalog-clear];
 *   [data-catalog-filter] — чипы, значение = тег («all» — без фильтра);
 *   [data-catalog-list]   — контейнер списка (их может быть несколько);
 *   [data-catalog-tags]   — элемент списка; теги через пробел;
 *   [data-catalog-status] — строка состояния (aria-live в разметке);
 *   [data-catalog-empty]  — заглушка «под этот фильтр ничего нет»;
 *   [data-catalog-group]  — раздел вокруг части списка: пустой раздел
 *                           сворачивается вместе со своим заголовком.
 *
 * Фильтр и поиск складываются: чип сужает список, запрос сужает остаток.
 */
(function () {
  'use strict';

  /* Разметку читаем на каждый проход, а не один раз при загрузке: «Статьи»
     рисуют и строки, и чипы уже после того, как скрипт отработал, — при
     связывании обработчиков «на месте» такие чипы оставались мёртвыми. */
  const chipNodes = () => [...document.querySelectorAll('[data-catalog-filter]')];
  const listNodes = () => [...document.querySelectorAll('[data-catalog-list]')];
  const statusNode = () => document.querySelector('[data-catalog-status]');
  const emptyNode = () => document.querySelector('[data-catalog-empty]');
  const panelNode = () => document.querySelector('[data-catalog-search]');
  const groupNodes = () => [...document.querySelectorAll('[data-catalog-group]')];

  if (!listNodes().length && !chipNodes().length && !panelNode()) return;

  const normalize = text => String(text || '').toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  const items = () => {
    const lists = listNodes();
    return lists.length
      ? lists.flatMap(list => [...list.querySelectorAll('[data-catalog-tags]')])
      : [...document.querySelectorAll('[data-catalog-tags]')];
  };

  let active = 'all';

  /* Лента «its» делится состоянием: /its.html?tag=кино&q=... открывает её уже отфильтрованной. */
  const isMedPage = !!(document.body && document.body.classList.contains('med-page'));
  let urlParams = null;
  if (isMedPage && typeof URLSearchParams === 'function') {
    try { urlParams = new URLSearchParams(window.location.search); } catch (e) { urlParams = null; }
  }
  if (urlParams) {
    const tagParam = urlParams.get('tag');
    if (tagParam && chipNodes().some(chip => (chip.dataset.catalogFilter || '') === tagParam)) active = tagParam;
    const qParam = urlParams.get('q');
    const firstInput = panelNode() && panelNode().querySelector('input');
    if (qParam && firstInput) firstInput.value = qParam;
  }

  /* Подсветка совпадений в карточках ленты «its»: <mark class="med-mark">. */
  let lastHighlight = null;
  const HIGHLIGHT_SELECTOR = '.med-card-title a, .med-story-title a, .med-mini-title a, .med-card-text, .med-story-text, .med-mini-text';
  function highlight(all, words) {
    if (!isMedPage) return;
    const key = words.join(' ');
    if (key === lastHighlight) return;
    lastHighlight = key;
    const pattern = words
      .map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/е/g, '[её]'))
      .filter(Boolean)
      .join('|');
    const re = pattern ? new RegExp('(' + pattern + ')', 'gi') : null;
    for (const item of all) {
      for (const el of item.querySelectorAll(HIGHLIGHT_SELECTOR)) {
        if (el.dataset.medText === undefined) el.dataset.medText = el.textContent;
        const original = el.dataset.medText;
        if (!re) {
          if (el.querySelector('.med-mark')) el.textContent = original;
          continue;
        }
        el.textContent = '';
        let last = 0;
        let m;
        re.lastIndex = 0;
        while ((m = re.exec(original))) {
          if (!m[0].length) { re.lastIndex += 1; continue; }
          if (m.index > last) el.appendChild(document.createTextNode(original.slice(last, m.index)));
          const mark = document.createElement('mark');
          mark.className = 'med-mark';
          mark.textContent = m[0];
          el.appendChild(mark);
          last = m.index + m[0].length;
        }
        if (last < original.length) el.appendChild(document.createTextNode(original.slice(last)));
      }
    }
  }

  function update() {
    const panel = panelNode();
    const input = panel ? panel.querySelector('input') : null;
    const clear = panel ? panel.querySelector('[data-catalog-clear]') : null;
    const status = statusNode();
    const empty = emptyNode();
    const chips = chipNodes();
    const query = input ? normalize(input.value) : '';
    const words = query.split(' ').filter(Boolean);
    const tag = chips.length ? active : 'all';
    const all = items();
    let shown = 0;

    for (const item of all) {
      const tags = normalize(item.dataset.catalogTags).split(' ').filter(Boolean);
      const tagOk = tag === 'all' || tags.includes(tag);
      const textOk = !words.length || words.every(word => normalize(item.textContent).includes(word));
      const visible = tagOk && textOk;
      if (item.hidden === visible) item.hidden = !visible;
      if (visible) shown++;
    }

    /* Раздел, в котором после фильтра не осталось ни одной карточки, целиком
       уходит вместе с заголовком — иначе на странице висят пустые секции. */
    for (const group of groupNodes()) {
      const inside = all.filter(item => group.contains(item));
      if (!inside.length) continue;
      const anyVisible = inside.some(item => !item.hidden);
      if (group.hidden !== !anyVisible) group.hidden = !anyVisible;
    }

    for (const chip of chips) chip.setAttribute('aria-pressed', String((chip.dataset.catalogFilter || 'all') === tag));
    const filtered = tag !== 'all' || words.length;
    if (clear) clear.hidden = !query;
    /* Заглушка — про фильтр, а не про загрузку: пока список пуст целиком,
       честнее оставить «Загружаю список…» из разметки. */
    if (empty) empty.hidden = !(filtered && shown === 0 && all.length > 0);

    if (status) {
      const queryRaw = input ? input.value.trim() : '';
      const text = !filtered || !all.length
        ? ''
        : shown
          ? (isMedPage && queryRaw ? 'Найдено: ' + shown + ' по запросу «' + queryRaw + '»' : 'Найдено: ' + shown)
          : (isMedPage && queryRaw ? 'Ничего не найдено по запросу «' + queryRaw + '». Попробуйте другой запрос.' : 'Ничего не найдено. Попробуйте другой запрос.');
      /* Пишем только изменения: иначе правка текста сама будит наблюдатель. */
      if (status.textContent !== text) status.textContent = text;
    }

    highlight(all, words);

    /* Состояние ленты «its» живет в адресе: ?tag=...&q=... — ссылкой можно поделиться. */
    if (isMedPage && urlParams && window.history && window.history.replaceState) {
      const params = new URLSearchParams();
      if (tag !== 'all') params.set('tag', tag);
      if (input && input.value.trim()) params.set('q', input.value.trim());
      const queryString = params.toString();
      const nextUrl = window.location.pathname + (queryString ? '?' + queryString : '') + window.location.hash;
      try { window.history.replaceState(null, '', nextUrl); } catch (e) {}
    }
  }

  const panel = panelNode();
  if (panel) panel.hidden = false;

  /* Делегирование вместо привязки к найденным чипам: активным может быть один
     в группе, а групп и перерисовок на странице бывает несколько. */
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    const clear = target && target.closest('[data-catalog-clear]');
    if (clear) {
      const field = panelNode() && panelNode().querySelector('input');
      if (field) { field.value = ''; update(); field.focus(); }
      return;
    }
    const reset = target && target.closest('[data-catalog-reset]');
    if (reset) {
      active = 'all';
      const field = panelNode() && panelNode().querySelector('input');
      if (field) field.value = '';
      update();
      return;
    }
    const chip = target && target.closest('[data-catalog-filter]');
    if (!chip) return;
    active = chip.dataset.catalogFilter || 'all';
    update();
  });

  document.addEventListener('input', event => {
    const field = event.target;
    const bar = panelNode();
    if (!bar || !field || field !== bar.querySelector('input')) return;
    update();
  });

  /* Esc в поле поиска — очистить запрос и вернуть полный список. */
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const bar = panelNode();
    const field = bar && bar.querySelector('input');
    if (!field || document.activeElement !== field || !field.value) return;
    event.stopPropagation();
    field.value = '';
    update();
  });

  /* Списки и чипы дорисовывают скрипты (статьи из posts.json) — держим фильтр,
     статус и aria-pressed в согласии с тем, что реально лежит в разметке. */
  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    Promise.resolve().then(() => { queued = false; update(); });
  });
  observer.observe(document.body, { childList: true, subtree: true });

  update();
})();
