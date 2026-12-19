# Ограничения глубокой переработки дизайна

Назначение документа — зафиксировать всё, что проверяется автоматикой и контрактами проекта
`itsliventsev.github.io`, чтобы редизайн (новые токены, палитра, типографика, анимации, эмодзи,
вёрстка главной и страниц) не уронил CI и не разошёлся с дизайн-системой.

Источники разобраны по состоянию рабочей копии: `AGENTS.md` (§2, §3, §7, §11), `DESIGN_SYSTEM.md`,
`QA_REPORT.md`, `docs/motion.md`, `scripts/*` и `assets/shell.js`.

---

## 1. Что нельзя менять (жёсткие контракты)

### 1.1 URL, разметка-контракты и генераторы

1. **Все HTML-маршруты постоянны** (AGENTS.md §2.1): переименование страницы — только заглушка
   с `<meta http-equiv="refresh">`, `noindex, follow` и каноническим адресом.
   `regression-static.js` считает ровно `74 + knowledgePages.length + materialPages.length`
   контентных страниц (`scripts/regression-static.js:47`), ровно `52` учебных маршрута
   (`:50`), наличие `assets/offline.html` (`:51`).
2. **Генерируемые блоки не правятся руками**:
   `<!-- SEO:AUTO:START --> … <!-- SEO:AUTO:END -->` (`build-seo.js`, `build-og.js`),
   `<!-- RELATED:START --> … <!-- RELATED:END -->` (`build-related.js`),
   `<!-- CRITICAL:START --> … <!-- CRITICAL:END -->` (`build-critical-css.js`,
   `scripts/lib/critical-knowledge.js`), `KN:AUTO` в `blog.html` (`build-knowledge.js`),
   `FAQ:LD:START` в `faq.html`. Контракт `test-design-doc` отдельно держит отсутствие `<img>`
   в 43+ заметках `blog/kn-*.html` (`scripts/test-design-doc.js:60-63`).
3. **`localStorage`-ключи и JSON-бандлы** (AGENTS.md §2.3): `stands-profile`, `league-*`, `office-*`,
   `ops-*`, `itsliventsev-theme`, `itsliventsev:activity:v2`, `itsliventsev-drill-v1`
   (последние два явно проверяются в `regression-static.js:215` и `DESIGN_SYSTEM.md` §11).
   Коды обмена `ITS-LAB1…`, `ITS-REV1…` менять нельзя.
4. **Каждая контентная страница обязана содержать** (`scripts/regression-static.js:77-114`):
   - подключения `/assets/tokens.css`, `/assets/base.css`, `/assets/pages.css`, `/assets/shell.js`;
   - ровно один `<main>`, ровно один `<h1>`, `lang="ru"`, `skip-link`, `<nav>`;
   - ни одного ` style="` (инлайн-стили), ни одного литерала `undefined` в разметке;
   - ни одного удалённого ассета (`workspace*.css`, `site.js`, `shared-chrome.js`, `i18n.js`,
     `home-activity.js`, `catalog.css`, `stands.css`, `ops.css`, `office.css`);
   - ни одной внешней загрузки шрифтов (`fonts.googleapis.com`, `DM+Serif+Display`);
   - прелоад `literata-cyrillic-wght-normal.woff2` и `golos-text-cyrillic-wght-normal.woff2`;
   - ни `class="ambient"`, ни `class="floating-elements"`, ни `scroll-progress`,
     ни классов `glass`/`backdrop-blur`;
   - инлайн-скрипт темы с `prefers-color-scheme: dark` (для не-редиректов);
   - у каждого `<img>` — `alt=""`, `width`, `height`, `loading="lazy"`;
   - для `stands/*` — подключение `/assets/course.css` и хук `data-ws-`/класса `st-`/`ops-`/`office-`/`lab-`/`league-`;
   - запрещён мёртвый атрибут `data-accent=`;
   - на вложенных страницах (кроме `projects/glossary.html`) — `<time data-footer-updated>`.
5. **Один экземпляр сущностей в `<head>`** (`scripts/test-head.js:50-97`): ровно один
   `<title>`, одна `meta viewport`, один `charset`, не более одного `description`/`canonical`;
   без дублей `<link>` и JSON-LD; `theme-color` совпадает со светлым `--u-paper`;
   `color-scheme` строго `light dark`; инлайн-скрипт темы (`itsliventsev-theme`) идёт **до**
   первого `rel="stylesheet"`; тёмный литерал в скрипте темы совпадает с тёмным `--u-paper`.
6. **Шапка, таббар, поиск, тема — это `assets/shell.js`**, а не разметка страниц:
   `class="ui-tabbar"` не должен встречаться ни в одном HTML (`scripts/regression-static.js:439`,
   `scripts/test-tabbar.js:91-95`). Функциональные строки, без которых `shell.js` не пройдёт
   `regression-static.js:210-213`: `aria-current`, `aria-expanded`, `IntersectionObserver`,
   `search-index.json`, `'Escape'`, `data-ui-theme-toggle`, `ui-toc`, `ui-drawer`,
   `ui-tabbar`, `matchMedia`, поиск `.st-topbar` через `doc.querySelector` (не `root`),
   а также `'[data-ws-value]'` (`:205`).
7. **Обязательные классы-контракты CSS**:
   - `base.css` (`regression-static.js:180-182`): `.ui-masthead`, `.ui-navlink`, `.ui-drawer`,
     `.ui-tabbar`, `dialog.ui-search`, `.ui-crumbs`, `.ui-footer`, `.ui-btn`, `.skip-link`,
     `:focus-visible`; плюс `.ui-search-field input` (`:454`).
   - Семейные слои `pages+home+cases` (`:183-186`): `.home-hero`, `.bento`, `.catalog-row`,
     `.editorial`, `.faq`, `.map-grid`, `.archive-cat`, `.glossary-grid`, `.case-facts`,
     `.feed-item`, `.ui-section`.
   - `course.css` (`:191`, `:206`): `[data-ws-hero]`, `[data-ws-surface]`, `[data-ws-progress]`.
   - `base.css` не содержит `backdrop-filter`, число `!important` меньше 12 (`:187-188`).
8. **Главная** (`regression-static.js:404-422`, `:468-471`): обязательны
   `data-activity`, `data-activity-list`, `data-activity-chart`, `data-activity-count`,
   `data-reading-shelf`, `data-reading-list`; секции с id `about`, `projects`, `practice`,
   `resources`, `contact`, `activity`; секция журнала строго
   `<section class="ui-section journal" id="activity"`.
   CSS журнала обязан содержать (проверяется регексами по `pages.css + home.css`): `.journal`
   с `background: var(--u-inverse)`, переопределения `--u-ink`, `--u-accent`, `--u-line: color-mix`,
   активный чип `.journal .feed-filter[aria-pressed="true"]` с `background: var(--u-inverse-accent)`,
   hover `.journal .ui-inline-link:hover` с `background: var(--u-inverse-accent)`,
   `.journal .ui-section-head` с `border-block-end`; и **нельзя** переопределять `--u-paper` внутри `.journal`.
9. **Шаблон кейса** (`regression-static.js:295-309`): `class="editorial case-study"`,
   `class="esp-hero"`, `.esp-hero-main`, ровно 4 `.case-fact`, ≥ 4 `<section class="esp-section`,
   `id="verdict"`, ровно 3 `.verdict-col` в порядке `.verdict-col` → `.verdict-col is-growth` →
   `.verdict-col is-future`, `class="case-outcome"`, `class="mono is-info">итог`, ни одной
   безымянной `<section>`.
10. **Числа главной** (`scripts/test-stats.js`): ровно 5 плиток-ссылок в герое вида
    `<li><a href="/…html"><b>N</b><span>…</span></a></li>`, уникальные href на существующие
    страницы, числа совпадают с `scripts/lib/site-stats.js` (3 пространства, 42 работы,
    52 маршрута, 74 термина, 43 заметки), те же числа в лиде практики, в `stands/index.html`
    (`<span>N практические работы</span>`), в `projects.html` и `REFERENCES.md`.
11. **Словарь** (`scripts/test-glossary.js`, `DESIGN_SYSTEM.md` §11): тренажёр живёт в
    `assets/glossary.js`, состояние — `data-state`, ключи `1`–`4`/`Escape`, ключ хранения
    `itsliventsev-drill-v1`, без JS страница остаётся словарём.
12. **Каталоги** (`regression-static.js:240-258`): `projects.html`, `articles.html`, `blog.html`
    обязаны иметь `data-catalog-filter`, `data-catalog-tags`, `data-catalog-list`,
    `data-catalog-status`, `data-catalog-empty`; в `projects.html` ровно 2 `data-catalog-group`;
    обработчики — делегированием в `assets/catalog.js`.
13. **Мост «теория ↔ практика»** (`regression-static.js:515-544`): стили `.rel-block` только в
    `knowledge.css` и `course.css`, не в `pages.css`; `.rel-*` генерируется из `assets/related.css`
    скриптом `build-related-css.js`.
14. **Дизайн-система как контракт** (`scripts/test-design-doc.js`):
    - каждый класс, упомянутый в `DESIGN_SYSTEM.md` в бэктиках как `` `.class` ``, обязан
      существовать в CSS-слоях (`:17-31`); семейства `` `.foo-*` `` проверяются на наличие основы;
    - удалённые классы нельзя возвращать в справку (`:34-39`): `catalog-stat`, `ui-btn--ghost`,
      `ui-meta-row`, `ui-hairline`, `ui-grid-2`, `ui-grid-3`, `ui-stack`, `ui-field`, `ui-label`,
      `ui-input`, `ui-select`, `ui-textarea`, `editorial-meta`, `is-danger`, `fs-105`,
      `kn-graph-fallback`, `kn-card--lead`, `kn-card--tall`, `notice-rose`;
    - обязательные к упоминанию компоненты (`:49-52`): `ui-tabbar`, `ui-subbar`, `home-stats`,
      `ui-callout`, `catalog-row`, `kn-card`, `kn-card--wide`, `kn-card--half`, `kn-card--flat`;
    - точные фразы: `до 820 px подбар скрыт` (`:55`), заголовок `### 3.11 Мобильный таббар`
      (`regression-static.js:440`), запрет `960×540` (`:59`).
15. **Мёртвые классы и ассеты не возвращаются** (`regression-static.js:443-455`, `:458-460`):
    список из 29 классов (`ui-btn--ghost`, `ui-meta-row`, `pill-*`, `is-danger`, `fs-105`,
    `kn-card--lead/tall/text`, `notice-rose` и др.) и 10 удалённых ассетов.
16. **Service worker** (`AGENTS.md` §2.4, `scripts/test-service-worker.js`): версия объявляется
    только строкой `const CACHE = 'itsliventsev-v<NN>';` в `sw.js`; `PRECACHE` обязан включать
    `tokens/base/pages/home/cases/knowledge/course.css`, `shell.js`, `catalog.js`, `feed.js`,
    `home-reading.js`, все шрифты, `offline.html` и др.; версия и старые кэши вычисляются из
    `sw.js`. Документы (`QA_REPORT.md`, `REFERENCES.md`, `DESIGN_SYSTEM.md`, `CONTENT_QA.md`,
    `AGENTS.md` и **любой** `docs/*.md`) не имеют права фиксировать номер кэша —
    тест ищет регекс `itsliventsev-v\d+` (`:92-103`), поэтому в этом файле номер не приводится.
17. **Версия статики — хэш содержимого** (`scripts/lib/asset-version.js`,
    `build-asset-tokens.js`): каждая ссылка на JS/CSS в HTML должна быть вида
    `/assets/<file>?v=<8 hex>`; `--check` падает при расхождении. Руками токены не правятся.
18. **Порядок сборки** (`scripts/build-all.js`): `build-related-css` → `build-materials` →
    `build-knowledge` → `build-office` → `build-lab-static` → `build-related` →
    `build-stand-catalog` → `build-seo` → `build-critical-css` → `build-asset-tokens --write` →
    `build-search-index.py`. Нарушение порядка (например, `build-office` после `build-related`)
    стирает мост.

### 1.2 Палитра и токены

19. **Формат токенов цвета менять нельзя**: `test-palette.js` и `regression-static.js`
    извлекают цвета регексами `--u-([\w-]+):\s*(#[0-9a-f]{6})\s*;` (`test-palette.js:7,9`) и
    `name + ':\\s*(#[0-9a-fA-F]{6})'` (`regression-static.js:126`). Любой `oklch()`, `rgb()`,
    `color-mix()` в значении токена-цвета ломает чтение палитры. Светлая тема отделяется от
    тёмной строго по `:root[data-theme="dark"]` (`test-palette.js:6-8`, `test-head.js:35-38`,
    `test-theme.js`).
20. **Захардкоженные опорные цвета светлой темы** (`test-palette.js:18-20`):
    `--u-paper` = `#efeee9`, `--u-surface` = `#ffffff`, `--u-accent` = `#a8391d`.
    Их изменение без правки теста падает. (Их же ждёт `test-head.js` для `theme-color`.)
21. **Пары контраста ≥ 4.5:1** проверяет `test-palette.js`:
    - для каждого имени `accent, ok, info, warn, danger, net, office, ops` обязательны
      `<name>` и `<name>-soft`; `<name>` контрастен `<name>-soft`, `paper`, `surface` (`:21-28`);
    - в обеих темах `ink`, `ink-2`, `muted`, `accent` контрастны `paper` и `surface` (`:29-35`);
    - в обеих темах обязательны `inverse`, `inverse-ink`, `inverse-accent`, `inverse-ok`,
      `inverse-muted`, и последние четыре контрастны `inverse` (`:38-44`);
    - `--u-net` не должен уходить в фиолетово-синий: проверка
      `!(rgb[2] > rgb[1] + 24 && rgb[0] > 40)` (`:45-46`).
    Дополнительно `regression-static.js:132-135` проверяет светлые пары
    `ink/paper`, `ink-2/paper`, `muted/paper`, `faint/paper`, `accent/paper` и все семь `*/soft`.
22. **Гарнитуры зафиксированы** (`regression-static.js:122-124`): `--u-font-ui: "Golos Text"`,
    `--u-font-display: "Golos Display"` или `"Golos Text"`, `--u-font-serif: "Literata"`;
    стек с `Inter|Roboto|Arial|system-ui` в `--u-font-ui`/`--u-font-display` запрещён.
    Обязательны локальные файлы шрифтов (`:463`): `literata-{cyrillic,latin}-wght-normal.woff2`,
    `golos-text-{cyrillic,latin}-wght-normal.woff2`, `jetbrains-mono-cyrillic-wght-normal.woff2`.
23. **Обязательные имена токенов** (`regression-static.js:119`): `--u-paper`, `--u-surface`,
    `--u-ink`, `--u-ink-2`, `--u-muted`, `--u-accent`, `--u-line`, `--u-font-display`, `--u-font-ui`,
    `--u-font-mono`, `--u-fs-4xl`, `--u-s4`, `--u-s8`, `--u-r-xs`, `--u-r-md`, `--u-r-lg`; в
    `tokens.css` обязателен `prefers-reduced-motion` (`:118`) и точные токены времени
    `--u-dur-1: 120ms`, `--u-dur-2: 200ms`, `--u-dur-3: 320ms` (`:364-367`).
24. **Запреты дизайн-кода** (AGENTS.md §3, DESIGN_SYSTEM.md §9, регрессия):
    `backdrop-filter` в любом CSS (`regression-static.js:202-204`), фиолетово-синие градиенты
    (`linear-gradient` с `#6d28d9|#7c3aed|#8b5cf6|#4f46e5`, `:189`), инлайн-`style=` в HTML
    (`:91`) и JS (`:199`), `setAttribute('style')` (`:200`), эмодзи-иконки, второй акцент,
    градиентные заголовки, капс в русских надписях, `!important` вне `[hidden]` и
    `prefers-reduced-motion`. Хекс в компонентах вместо токенов — ошибка.
25. **Движение**: только `transform`/`opacity`/`box-shadow`, 120–320 мс (`--u-dur-1…3`),
    `--u-ease`, всё под `prefers-reduced-motion`; бесконечных декоративных циклов нет;
    reveal — через `IntersectionObserver` (`shell.js:698-716`), не `animation-timeline`;
    сдвиг 14 px без изменения прозрачности; `data-ui-reveal` — не больше 3 явных и до 12 авто.
    Числа в `docs/motion.md` сверяются с CSS/JS (`regression-static.js:348-362`): каждое `N ms`
    из документа должно встречаться в коде или быть параметром счётной анимации.
26. **Один селектор — одно правило**: `test-css-layers.js` запрещает перекрытие свойства
    простого `.class` из `base.css` поздним слоем с другим значением (`:40-52`) и полные дубли
    правил между слоями (`:54-66`; исключение — `.rel-*` в `knowledge.css`/`course.css`).
    Порядок слоёв задан `scripts/lib/css-layers.js`:
    `tokens → base → pages → home → cases → knowledge → course`.

---

## 2. Что проверяют тесты по дизайну (с цитатами и строками)

### 2.1 `scripts/test-palette.js`

- Читает `assets/tokens.css`, делит по `:root[data-theme="dark"]`, собирает только 6-разрядные
  hex-токены (`:5-9`), считает относительную яркость и контраст (`:10-17`).
- `assert.equal(values.paper.toLowerCase(), '#efeee9', 'canvas должен оставаться тёплым светлым #efeee9');`
- `assert.equal(values.surface.toLowerCase(), '#ffffff', 'карточки должны быть белыми');`
- `assert.equal(values.accent.toLowerCase(), '#a8391d', 'акцент — глиняный, не фиолетовый');`
- Пары `name/name-soft`, `name/paper`, `name/surface` ≥ 4.5 для `accent, ok, info, warn, danger,
  net, office, ops` (`:21-28`).
- В светлой и тёмной теме: `ink, ink-2, muted, accent` против `paper` и `surface` ≥ 4.5 (`:29-35`).
- Инверсные пары: `inverse-ink`, `inverse-accent`, `inverse-ok`, `inverse-muted` против
  `inverse` ≥ 4.5 (`:38-44`).
- `assert(!(rgb[2] > rgb[1] + 24 && rgb[0] > 40), 'сетевой акцент не должен уходить в фиолетово-синий');`
- Итог: `Palette: paper, clay accent, semantic washes and inverse surface meet 4.5:1 in both themes`.
- **Как добавлять/менять цвета:** сначала объявить пару `--u-имя` и `--u-имя-soft` в светлой и
  тёмной теме 6-значным hex; при добавлении нового смыслового цвета — дописать его в список
  `['accent','ok','info','warn','danger','net','office','ops']` теста и в `regression-static.js:132`;
  для инверсной подложки — держать `--u-inverse-accent/-ok/-muted`; менять `paper`/`surface`/`accent`
  только вместе с `test-palette.js:18-20`, `test-head.js` и `browser-smoke.js` (см. 2.10).
  Проверять `node scripts/test-palette.js`.

### 2.2 `scripts/regression-static.js`

Счётчик: в конце печатает `regression-static: ${pass} passed, ${fail} failed` (`:568`).
Число `passing` нигде не захардкожено и не сравнивается; ориентир из AGENTS.md §7.1 — **4787**
(в `QA_REPORT.md` локальный прогон Windows даёт 4825). Правило: число passing не уменьшается,
новые проверки только добавляют утверждения.

Дизайн-релевантные блоки:

| Строки | Что проверяется |
|---|---|
| `:47-51` | число контентных страниц, 52 учебных маршрута, `assets/offline.html` |
| `:77-114` | цикл по всем страницам: токены/base/pages/shell.js, нет `style=`, нет legacy-ассетов, нет внешних шрифтов, прелоад Literata+Golos, нет `ambient`/`floating-elements`/`scroll-progress`, нет `glass`/`backdrop-blur`, системная тема в `head`, атрибуты `<img>`, `course.css` на стендах, нет `data-accent`, `<time data-footer-updated>` |
| `:116-135` | токены: `prefers-reduced-motion`; обязательные имена (`:119`); запрет `Inter|Roboto|Arial|system-ui`; `--u-font-ui: "Golos Text"`, `--u-font-display: "Golos (Display|Text)"`, `--u-font-serif: "Literata"`; контраст 12 светлых пар ≥ 4.5 |
| `:145-191` | `cssStructure` для `pages.css`/`base.css` (незакрытые блоки, лишние `}`, объявления без селектора); контракты `.ui-*` в `base.css`; контракты семейств; `!important` < 12; запрет `backdrop-filter`; запрет фиолетовых градиентов; `[data-ws-hero]`/`[data-ws-surface]` в `course.css` |
| `:193-206` | во всех `assets/*.js` нет ` style="` и `setAttribute('style')`; во всех `assets/*.css` нет `backdrop-filter`; `shell.js` содержит `'[data-ws-value]'`; `course.css` содержит `[data-ws-progress]` |
| `:208-213` | функциональные контракты `shell.js` (см. 1.1 п. 6) |
| `:229-233` | контракты `home-reading.js` |
| `:240-258` | контракт каталога и делегирование в `catalog.js` |
| `:263-289` | заглушка `blog/graph.html`, отсутствие графа, дерево материалов, `st-process-card` ×4, ссылки без подписи |
| `:295-309` | шаблон кейса |
| `:311-318` | `feed-counts.blog === blog/posts.json.length` |
| `:325-368` | документация: все `--u-*` из `DESIGN_SYSTEM.md`, `docs/design-system.md`, `docs/motion.md` существуют в `tokens.css`; нет `animation-timeline`; `shell.js` содержит `IntersectionObserver`; все `N ms` из `docs/motion.md` есть в CSS/JS; `--u-dur-1…3` = 120/200/320 ms |
| `:370-402` | OG-карточки 5 PNG 1200×630 + SVG-источники; `build-og.js --check`; `og:image` ведут на файлы |
| `:404-422` | журнал: класс `.journal` на `index.html`, регексы инверсной подложки, активный чип и hover |
| `:424-441` | мобильная навигация: `const tabs = […]` с `'#ui-menu'`, ровно 5 пунктов, пятый `'#ui-menu', 'menu', 'Ещё'`, `morePaths = ['/faq.html', '/sitemap.html', '/archive.html', '/admin.html']`, группа `'Раздел стендов'`, `legacyNav.dataset.uiSubbar = ''`, `@media (max-width: 820px) { .ui-subbar… display: none; }`, `.ui-subbar.ui-subbar-nav { display: none; }` в `course.css`, таббар не захардкожен, раздел `### 3.11 Мобильный таббар` |
| `:443-455` | мёртвые классы не вернулись в CSS; `.ui-search-field input` в `base.css` |
| `:458-465` | удалённые ассеты отсутствуют; 5 файлов шрифтов на месте |
| `:467-503` | контент главной и ключевых страниц (секции, `faq` ≥ 17 `<details>` с id `faq-*`, ответ > 80 символов, FAQPage, `archive`, `sitemap`, `404`, нет `agent-plan.html`) |
| `:506-513` | `admin.js` и `build-office.js` ссылаются на `assets/tokens.css`, `assets/shell.js`, `prefers-color-scheme`, без `workspace.css`; `sw.js` кэширует `tokens.css`/`shell.js` |
| `:515-544` | мост `.rel-block` |
| `:546-566` | поисковый индекс ≥ 70 записей, уникальные url, непустые title/description/category, `content.length > 150`, все страницы (кроме `admin.html`, `404.html`, редиректов) проиндексированы |

Проверок эмодзи/капса/спелла в `regression-static.js` **нет** (поиск по `emoji|эмодзи|uppercase|text-transform|капс|spell`
совпадений не даёт). Эти требования держатся дизайн-кодом (AGENTS.md §3, DESIGN_SYSTEM.md §9) и
ревизией, а не автоматикой; нарушение не роняет CI, но считается регрессом дизайн-системы.
Отдельного `scripts/test-iter-strip.js` и `assets/iter-strip.js` в репозитории нет — удалены.

### 2.3 `scripts/test-design-doc.js`

- `const known = new Set([...css.matchAll(/\.([a-zA-Z][\w-]+)/g)]...)` по всем `LAYERS`.
- `const mentioned = [...doc.matchAll(/`\.([a-zA-Z][\w-]*)(\*)?`/g)]` — ошибка
  `'справка называет классы, которых нет в CSS: …'` (`:17-31`).
- Удалённые классы: `assert(!new RegExp('`\\.' + dead + '`').test(doc), 'справка описывает удалённый класс .' + dead)` (`:34-39`).
- Семейства `` `.foo-*` ``: основа `.foo` должна существовать в CSS (`:42-46`).
- Обязательные компоненты (`:49-52`): `ui-tabbar`, `ui-subbar`, `home-stats`, `ui-callout`,
  `catalog-row`, `kn-card`, `kn-card--wide`, `kn-card--half`, `kn-card--flat`.
- `assert(doc.includes('до 820 px подбар скрыт'), …)` и `/max-width: 820px/.test(course.css)` (`:55-56`).
- `assert(!doc.includes('960×540'), …)`; заметки `blog/kn-*.html` не содержат `<img>` (`:59-63`).
- Итог: `Design doc: N классов в справке существуют в CSS, удалённые компоненты не вернулись`.

### 2.4 `scripts/test-css-split.js`

- `OPTIONAL = { 'assets/knowledge.css': ['kn-'] }` (`:16-18`), `SHARED = {}` (`:21`).
- Страница обязана подключать `knowledge.css`, если в ней есть `class="… kn-…`, и не подключать,
  если таких классов нет (`:50-59`). `pages.css` не должен содержать `.kn-*` в начале строки (`:62-68`).
- Мост: страница с `rel-` имеет ровно один из `knowledge.css`/`course.css` (`:70-76`);
  `.rel-*` нет в `pages.css`; `.rel-block` есть в обоих (`:77-80`).
- Семейные файлы `assets/home.css` и `assets/cases.css`: аудитория классов считается через
  `require('./lib/css-split')` с учётом классов из JS (`classUsers`, `routes`), лишний или
  недостающий слой — ошибка (`:82-94`). `.feed-list`, `.feed-note` обязаны быть в `pages.css` (`:96-99`).
- Итог: `CSS split: N страниц подключают опциональные слои, M обходятся общим pages.css`.

### 2.5 `scripts/test-css-layers.js`

- Парсит `LAYERS` из `scripts/lib/css-layers.js`; комментарии и `@keyframes` вырезаются (`:18-34`).
- Конфликт: простой селектор `.class` из `base.css` объявляет свойство, которое поздний слой
  переопределяет другим значением → ошибка `'слои спорят за одно свойство'` (`:40-52`).
- Клон: одинаковый селектор с одинаковым набором свойств в двух слоях → `'правило объявлено дважды без изменений'`
  (`:54-66`), исключение только для `.rel-*` между `knowledge.css` и `course.css`.
- Итог: `CSS layers: базовый слой не перекрывается (N селекторов делят слои, конфликтов 0)`.

### 2.6 `scripts/test-critical-knowledge.js` и `scripts/lib/critical-knowledge.js`

- Для всех `notes` из `assets/data/knowledge/notes.json` проверяется: в `blog/<id>.html` ровно
  один `<!-- CRITICAL:START -->`, блок совпадает с `criticalBlock()`, отложенные `tokens/pages/knowledge`
  со `stamp(stylesheet(sheet, true))` (media="print" onload + `<noscript>`), синхронный `base.css`
  со `stamp(stylesheet('base', false))` (`test-critical-knowledge.js:9-17`).
- В критический CSS заметок попадают правила `assets/knowledge.css`, чьи селекторы подходят под
  `/\.kn-(?:note|def|ai|rail|mini|ref|facts|tagcloud)(?:\b|-)|\.kn-minitoc\b/` (`critical-knowledge.js:9`),
  и требуется наличие `.kn-note-head h1`. Значит, переименование/удаление этих классов ломает сборку.

### 2.7 `scripts/build-critical-css.js` (главная)

- В критический блок `index.html` инлайнятся: весь `assets/tokens.css` + правила героя из
  `pages.css` и `home.css`, чьи селекторы подходят под
  `/\.home-(?:hero|lede|actions|stats)(?:\b|-)/` (`:13-21`). Эти классы обязаны остаться.
- Блок обрамляется `<!-- CRITICAL:START -->` / `<!-- CRITICAL:END -->` и `<style id="critical-home">`
  (`:23`), вставляется до `<link rel="stylesheet" href="/assets/tokens.css` (`:29-34`).
- В `index.html` обязательны для `tokens.css`, `pages.css`, `home.css` обе ветки (`:36-41`):
  `<link rel="stylesheet" href="/assets/<name>.css?v=…" media="print" onload="this.media='all'">`
  и `<noscript><link rel="stylesheet" href="/assets/<name>.css?v=…"></noscript>`.

### 2.8 `scripts/build-related-css.js`

- Источник — `assets/related.css`; блок между
  `/* RELATED CSS:START — generated from assets/related.css */` и `/* RELATED CSS:END */`
  вставляется/сверяется в `assets/knowledge.css` и `assets/course.css` (`:8-29`).

### 2.9 `scripts/build-asset-tokens.js` и `scripts/lib/asset-version.js`

- Регекс ссылок: `/((?:\.\.\/)*\/?assets\/[\w./-]+\.(?:js|css))(\?v=[^"'\s>]*)?/g` (`:21`).
- `version()` = первые 8 hex `sha1` от содержимого файла после нормализации `\r\n` → `\n`
  (`asset-version.js`); `assetUrl()` → `/<file>?v=<hash>`.
- `--check` выводит `build-asset-tokens: разметка отстала от файлов статики (N)` и выходит с кодом 1;
  `--write` переписывает HTML. Штамп применяется генераторами через `stamp(html)`.

### 2.10 Браузерные проверки

- **`scripts/browser-a11y.js`**: axe (playwright-core + axe-core) по WCAG 2.0/2.1/2.2 A/AA
  (`runOnly` `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`, `:72-74`) на всех контентных
  страницах (кроме редиректов и `yandex_*.html`), сначала светло, затем темно (`:116-132`);
  ожидание `document.documentElement.dataset.uiReady === 'true'` (`:70`); `serious`/`critical`
  валят сборку (`:40`, `:177`), блокирующее нарушение перепроверяется один раз после 500 мс
  (`:92-101`). Отчёт пишется в `a11y-report.json` (`:152`). Контраст текста в обеих темах —
  главный риск редизайна; прозрачность, градиенты, полупрозрачные подложки и мелкий шрифт
  ловятся здесь.
- **`scripts/browser-smoke.js`** (viewport 390×844 и 360×800, `reducedMotion: 'reduce'`):
  - `noOverflow` = `document.documentElement.scrollWidth <= window.innerWidth + 1` (`:23`);
    проверяется на главной, каталоге, стенде, в заметках и во всех темах, на 360 px для 11
    маршрутов (`:209-222`) и всех страниц материалов (`:226-234`);
  - шапка `.ui-masthead` ниже 120 px на 390 px (`:34`);
  - кнопка `.ui-search-open` имеет `aria-label="Поиск по материалам, Ctrl K"` (`:35`);
  - `.ui-menu-open`, `.ui-drawer.is-open`, ссылка «Пространства» ведёт на `/stands/index.html`;
  - `.ui-tabbar` видим, ровно 5 ссылок, активен «Практика», одна `.ui-subbar`, на телефоне
    подбар скрыт, высота таббара ≥ 44 px (`:56-72`);
  - тема: `[data-ui-theme-toggle]` переключает `data-theme`, переживает перезагрузку (`:76-82`);
  - график `[data-activity-chart] i` — 14 столбцов, фильтр `[data-impact="fix"]` оставляет 1 запись;
  - каталоги: чипы, поиск, `aria-pressed`, статус `Найдено: N`, заглушка, сворачивание разделов;
  - база знаний: `.kn-wiki` слева не перекрывает `.kn-wiki-doc`, контент ≥ 250 px, дерево ≥ 20 ссылок,
    на 390 px `.kn-wiki-disclosure` свёрнут и открывается `.kn-wiki-home`, без JS дерево работает;
  - `st-process-card` ×4, `display: grid`, ширина > 240 px на телефоне;
  - **жёсткие RGB журнала** (`:246-264`): светлая тема `#activity` background `rgb(20, 19, 14)`,
    карточка отличается, активный чип `rgb(255, 156, 115)`, текст чипа `rgb(20, 19, 14)`,
    заголовок `rgb(248, 247, 242)`; тёмная тема фон `rgb(245, 242, 231)`, чип `rgb(168, 57, 29)`.
    Смена палитры требует синхронной правки этого теста;
  - на 360 px цели `.ui-btn, button, .ui-navlink, .ui-tabbar a, .ui-search-open` не ниже 27 px (`:218-221`);
  - консоль главной без ошибок (`:268`).
- **`scripts/test-tabbar.js`**: `TABS = ['Обзор', 'Практика', 'Статьи', 'Проекты', 'Ещё']` (`:13`);
  таббар один на странице, `aria-label="Быстрая навигация"` (`:36`); подбар `.ui-subbar` имеет
  `data-ui-subbar` и ≥ 5 ссылок, его ссылки совпадают с группой меню «Раздел стендов» (`:39-45`);
  группы «Разделы», «Практика», «Сетевые ресурсы», «Ещё» на месте; внешние ресурсы —
  `target="_blank"`, `rel` содержит `noopener`, стрелка `↗` и `.sr-only` про новую вкладку;
  внутренняя стрелка `→`; активная метка для 8 маршрутов (`index` → «Обзор», `blog/kn-vlan` и
  `articles` → «Статьи», `projects` → «Проекты», `archive/faq/sitemap` → «Ещё», `stands/index` → «Практика);
  в `base.css` в блоке `@media (max-width: 1180px)…@media (max-width: 1080px)` обязаны быть
  `.ui-navlink:nth-last-child(-n+2) { display: none; }` и `.ui-menu-open { display: inline-flex; }` (`:51-55`).
- **`scripts/browser-critical.js`**: сравнивает до/после отложенной загрузки `tokens/pages/home.css`
  вычисленные стили селекторов `.home-hero`, `.home-hero h1`, `.home-lede`, `.home-actions`,
  `.home-stats`, `.home-stats li` (и `.kn-note-head`, `.kn-def`, `.kn-note-body > p`, `.kn-rail-card`,
  `.kn-minitoc`, `.kn-tagcloud` и др.) на 390/1440, в светлой/тёмной теме, при `reducedMotion: reduce`;
  расхождение > 1 px по геометрии или любое по цвету/шрифту — ошибка.
- **`scripts/test-theme.js`**: инлайн-скрипт темы в `<head>` главной обязан существовать и
  применять `prefers-color-scheme`; `theme-color` берётся из `--u-paper` светлой/тёмной темы;
  сохранённый выбор в `itsliventsev-theme` главнее; живое переключение ОС отслеживается,
  пока выбор не сделан.
- **`scripts/audit-html.py`**: баланс тегов, ровно один `h1` на страницу, нет дублей `id` внутри
  страницы, нет битых относительных ссылок; при ошибках — exit 1.
- **`scripts/audit-classes.js`** (`AUDIT_STRICT=1` в CI): на 13 страницах стендов каждый класс
  из DOM должен встречаться хотя бы в одном CSS-селекторе; исключения — `IGNORE` (`sr-only`,
  `ui-ready`, `is-*`, `active`, `hidden` и др., см. `scripts/audit-classes.js:45-52`).
  Новые классы из JS-движков обязаны быть стилизованы.
- **`scripts/build-search-index.py`**: текст берётся из `<main>` (без `header/footer/nav`-служебных
  классов `skip-link`, `ui-masthead`, `ui-footer`, `ui-crumbs`, `ui-drawer`, `ui-tabbar`, `ui-search`);
  `content > 150` символов; каталоги с JS-списком — нижняя граница 150. После правок `<main>`
  индекс пересобирается, иначе `--check` в CI падает.
- **Прочие jsdom-тесты**: `test-search.js`, `test-glossary.js`, `test-catalog.js`, `test-reading.js`,
  `test-activity.js`, `test-materials-unified.js` — проверяют поведение соответствующих компонентов
  на реальной разметке; ломаются при переименовании хуков/классов, даже если вёрстка выглядит так же.

---

## 3. Какие файлы генерируются и чем пересобираются

| Файл / блок | Генератор | Проверка |
|---|---|---|
| `blog/*.html` (заметки), `blog/topics*`, `blog/posts.json`, `feed-counts.json`, `blog.html` (`KN:AUTO`) | `node scripts/build-knowledge.js` | `node scripts/build-knowledge.js --check` |
| `blog/materials.html`, `blog/materials/<id>.html` | `node scripts/build-materials.js` | `node scripts/build-materials.js --check` |
| офисные стенды (`stands/office/*`, `publish`-страницы) | `node scripts/build-office.js` | (входит в `build-all`; отдельного `--check` нет) |
| статический текст 39 учебных работ | `node scripts/build-lab-static.js` | `node scripts/build-lab-static.js --check` |
| блоки `RELATED:START/END` на стендах и заметках | `node scripts/build-related.js` | `node scripts/build-related.js --check` |
| `.rel-*` в `assets/knowledge.css` и `assets/course.css` | `node scripts/build-related-css.js` (источник `assets/related.css`) | `node scripts/build-related-css.js --check` |
| списки работ по спринтам в каталогах | `node scripts/build-stand-catalog.js` | `node scripts/build-stand-catalog.js --check` |
| `SEO:AUTO`-блоки, `sitemap.xml`, `feed.xml` | `node scripts/build-seo.js` | `node scripts/build-seo.js --check` |
| `<!-- CRITICAL:START -->` в `index.html` (`<style id="critical-home">`) | `node scripts/build-critical-css.js` | `node scripts/build-critical-css.js --check` |
| `<!-- CRITICAL:START -->` в `blog/<id>.html` (43 заметки) | внутри `node scripts/build-knowledge.js` (через `scripts/lib/critical-knowledge.js`) | `node scripts/test-critical-knowledge.js` |
| `?v=<hash>` у всех JS/CSS-ссылок в HTML | `node scripts/build-asset-tokens.js --write` | `node scripts/build-asset-tokens.js --check` |
| `assets/search-index.json` | `python3 scripts/build-search-index.py` | `python3 scripts/build-search-index.py --check` |
| `assets/og*.png` из `assets/og*.svg` | `node scripts/build-og.js` (CI `post-index.yml`) | `node scripts/build-og.js --check` |
| `assets/data/activity.json` | `node scripts/build-activity.js` (CI `activity.yml`) | `regression-static.js:222-228` |
| `feed-counts.json` (в т.ч. счётчики) | `build-knowledge.js` / `build-post-index.js`, `build-all` | `regression-static.js:314-318` |
| `sw.js` (`CACHE`, `PRECACHE`) | **правится вручную и только здесь** | `node scripts/test-service-worker.js` |

Общая сборка: `node scripts/build-all.js` — выполняет шаги в фиксированном порядке
(`build-related-css` → `build-materials` → `build-knowledge` → `build-office` → `build-lab-static` →
`build-related` → `build-stand-catalog` → `build-seo` → `build-critical-css` →
`build-asset-tokens --write` → `build-search-index.py`).

---

## 4. Порядок пересборки после правок UI

Ниже — рабочий порядок для редизайна; после каждого крупного шага запускать быстрые проверки.

1. **Правки токенов/палитры (`assets/tokens.css`).**
   - При смене цветов — сверить `node scripts/test-palette.js`, `node scripts/test-head.js`,
     `node scripts/test-theme.js`, `node scripts/browser-smoke.js` (журнал).
   - При смене шрифтов — `regression-static.js` (строки 122-124, 463) и прелоады в `<head>` всех
     страниц.
   - Если меняются служебные классы/токены, упомянутые в справке, — обновить `DESIGN_SYSTEM.md`
     и `docs/design-system.md`/`docs/motion.md`.
   - `node scripts/test-css-layers.js` — базовый слой не спорит с поздними.
2. **Правки CSS (`base.css`, `pages.css`, `home.css`, `cases.css`, `knowledge.css`, `course.css`,
   `related.css`).**
   - Если менялся `related.css` → `node scripts/build-related-css.js` (копии в `knowledge.css`/`course.css`).
   - `node scripts/test-css-layers.js` и `node scripts/test-css-split.js` (подключение
     `knowledge.css`, `home.css`, `cases.css` к страницам, `.rel-*`).
   - `node scripts/test-design-doc.js` — если затронуты классы из справки.
   - `node scripts/regression-static.js` — контракты слоёв и селекторов.
   - `node scripts/audit-classes.js` (`AUDIT_CLASSES`/`AUDIT_STRICT=1` после локального сервера) —
     классы стендов из JS имеют стили.
3. **Правки главной (`index.html`), шапки/оболочки (`assets/shell.js`).**
   - Сначала CSS-слои и разметка, затем:
     `node scripts/build-critical-css.js` (пересобирает критический CSS главной; требуется
     сохранить async+nоscript-ветки `tokens/pages/home`);
   - `node scripts/build-asset-tokens.js --write` (штамп `?v=` для `shell.js`,
     `tokens/base/pages/home`, `feed.js` и т. д.);
   - `python3 scripts/build-search-index.py` (текст `<main>` главной изменился);
   - `node scripts/test-stats.js` (5 плиток и их ссылки/числа), `node scripts/test-tabbar.js`
     (если затронута оболочка), `node scripts/browser-critical.js`, `node scripts/browser-smoke.js`,
     `node scripts/browser-a11y.js`, `node scripts/audit-html.py`.
4. **Правки заметок/материалов/стендов.**
   - `node scripts/build-knowledge.js` (пересоберёт 43 заметки, в т.ч. их критический CSS с новыми
     `tokens.css`/`knowledge.css`), затем `node scripts/build-seo.js` (иначе SEO-блоки обнулятся!),
     `node scripts/build-related.js`, `node scripts/build-materials.js` (если затронуты темы),
     `node scripts/build-office.js` (если затронуты офисные стенды).
   - `node scripts/test-critical-knowledge.js`.
5. **Полная сборка перед коммитом**: `node scripts/build-all.js`.
6. **Штампы и сервис-воркер.**
   - `node scripts/build-asset-tokens.js --write` (последним из меняющих HTML, либо в составе `build-all`).
   - Если менялся любой CSS/JS — поднять `CACHE` в `sw.js` на единицу вручную; при добавлении
     нового CSS/JS-файла — добавить его в `PRECACHE` и в `scripts/lib/css-layers.js` (если это слой),
     а также в `test-service-worker.js`/соответствующие проверки не нужно, но ссылки на страницах
     обязательны. **Номер кэша не писать в документации.**
7. **Полный статический прогон (как в CI `verify`):**
   `python3 scripts/audit-html.py`;
   `python3 scripts/build-search-index.py --check`;
   `node scripts/build-related.js --check`;
   `node scripts/build-related-css.js --check`;
   `node scripts/build-critical-css.js --check`;
   `node scripts/test-critical-knowledge.js`;
   `node scripts/build-materials.js --check`;
   `node scripts/regression-static.js`;
   `node scripts/runtime-smoke.js`;
   `node scripts/test-service-worker.js`;
   `node scripts/test-palette.js`;
   `node scripts/test-stats.js`;
   `node scripts/test-design-doc.js`;
   `node scripts/test-css-layers.js`;
   `node scripts/test-css-split.js`;
   `node scripts/test-head.js`;
   `node scripts/build-asset-tokens.js --check`;
   `node scripts/build-knowledge.js --check`;
   `node scripts/build-seo.js --check`;
   `node scripts/test-sitemap.js`;
   `node scripts/test-seo.js`;
   `node scripts/build-lab-static.js --check`;
   `node scripts/build-stand-catalog.js --check`;
   `python3 scripts/seo-audit.py --quiet`.
8. **Браузерный контур** (после `python3 -m http.server 8000 --bind 127.0.0.1` и установки
   `jsdom@30.1.3 playwright@1.64.1 axe-core@4.10.3` вне репозитория, `NODE_PATH=…`):
   `test-activity`, `test-search`, `test-reading`, `test-catalog`, `test-materials-unified`,
   `test-glossary`, `test-theme`, `test-tabbar`, `browser-offline`, затем `browser-critical`,
   `browser-lcp`, `browser-smoke`, `browser-reading`, `browser-faq`,
   `AUDIT_STRICT=1 audit-classes`, `browser-a11y`.

---

## 5. Риски и ловушки для редизайна

1. **Новая палитра в `oklch()`/`color-mix()`/`rgb()` ломает парсеры тестов.** Все ключевые
   токены-цвета должны остаться `#rrggbb` в `:root`, а тёмная тема — строго в блоке
   `:root[data-theme="dark"]` (светлая часть читается как «всё до него»).
2. **Три цвета захардкожены в тесте**: `#efeee9`, `#ffffff`, `#a8391d` (`test-palette.js:18-20`).
   Хотите новый canvas/акцент — правьте тест осознанно, иначе CI красный.
3. **RGB-литералы журнала в `browser-smoke.js:253-264`** (`rgb(20, 19, 14)`, `rgb(255, 156, 115)`,
   `rgb(248, 247, 242)`, `rgb(245, 242, 231)`, `rgb(168, 57, 29)`). Любая правка `--u-inverse*`
   или `--u-accent` требует обновить эти ожидания.
4. **`theme-color` в `<head>` всех 150+ страниц** должен совпадать со светлым `--u-paper`, а
   тёмный литерал в инлайн-скрипте — с тёмным `--u-paper`; скрипт темы — до первого stylesheet;
   `color-scheme` строго `light dark`. Меняете `--u-paper` — синхронно правьте все страницы
   и генераторы (`scripts/build-office.js`, `assets/admin.js`).
5. **Критический CSS главной** собирается регексом по селекторам `.home-hero|lede|actions|stats`.
   Переименуете классы героя или добавите новые стили первого экрана в другой класс — они
   не попадут в `<style id="critical-home">`, и `browser-critical.js` поймает расхождение
   до/после загрузки. `index.html` обязан сохранить async-ссылки и `<noscript>` для
   `tokens.css`, `pages.css`, `home.css`.
6. **Критический CSS заметок** зависит от префиксов `.kn-note|def|ai|rail|mini|ref|facts|tagcloud`
   и `.kn-minitoc`; переименование этих классов ломает `test-critical-knowledge` (43 страницы)
   и требует правки `scripts/lib/critical-knowledge.js`.
7. **Правка `assets/home.css`/`pages.css` автоматически меняет критический CSS главной**, а
   `tokens.css` — критический CSS и главной, и 43 заметок. После любой правки — `build-critical-css.js`
   и `build-knowledge.js` (заметки), иначе `--check`/`test-critical-knowledge` упадут.
8. **Правка `tokens.css` меняет хэш версии**, и все ссылки `?v=` в 150+ страницах устаревают.
   Без `build-asset-tokens.js --write` падает `--check`; сервис-воркер держит старые версии в
   `PRECACHE`/рантайме — поднимите `CACHE` в `sw.js`, иначе пользователи получат старый CSS.
9. **Слои нельзя перекрывать молча.** Перенос свойства из `base.css` в `pages.css`/`home.css`
   с другим значением — конфликт `test-css-layers.js`; одинаковое полное правило в двух слоях —
   клон. Исключение только `.rel-*` (генерируется в `knowledge.css`/`course.css`). Держите
   «одно свойство — один слой» и помните, что парсер теста видит только простые селекторы
   в верхнеуровневых правилах без переноса селектора на новую строку.
10. **Новый опциональный слой** (например, отдельный CSS для редизайна) — это правка сразу
    пяти мест: `scripts/lib/css-layers.js`, ссылки в HTML (включая async/noscript на главной и
    генерируемые заметки), `test-css-split.js` (`OPTIONAL`/логика семейных слоёв), `sw.js`
    `PRECACHE`, `test-service-worker.js` (если он ждёт офлайн-слой, как `home.css`/`cases.css`).
11. **Запрещённые приёмы «модного» дизайна**: `backdrop-filter` (стекло) — падает регрессия;
    инлайновые `style=` и `setAttribute('style')` — падает регрессия; прозрачные/градиентные
    заголовки и фиолетовые градиенты — запрещены; эмодзи-иконки — запрещены дизайн-кодом;
    капс в русских надписях (`text-transform: uppercase`) — запрещён дизайн-кодом; второй акцент —
    запрещён. Иконки берутся из `/assets/icons.svg` (спрайт `<use>`), а не эмодзи.
12. **Scroll-reveal и анимации**: только `IntersectionObserver`, только `transform`/`opacity`,
    без изменения прозрачности (иначе axe ловит промежуточный контраст), 120–320 мс из токенов;
    числа в `docs/motion.md` сверяются с CSS/JS буквально (`N ms`), поэтому новую длительность
    сначала добавляйте токеном/правилом, потом описывайте. Никаких `animation-timeline`.
    Бесконечные декоративные циклы запрещены; в `tokens.css` обязателен блок
    `prefers-reduced-motion` (анимации 0.01 ms).
13. **Шапка, таббар и меню жёстко проверяются в браузере**: `.ui-masthead` < 120 px на 390 px;
    пять пунктов таббара с точными подписями и активной меткой; `.ui-tabbar` высотой ≥ 44 px;
    скрытые на ≤ 1180 px последние два `.ui-navlink` одновременно с появлением `.ui-menu-open`;
    `.ui-subbar.ui-subbar-nav` скрыт на ≤ 820 px; подбар в меню повторяет ссылки 1:1.
    Нельзя менять `aria-label` кнопки поиска, таббара, названия групп меню и стрелки `→`/`↗`.
14. **Горизонтальное переполнение**: `html { overflow-x: clip }` не используется (маскирует
    ошибки). Проверки на 360/390 px идут по `scrollWidth`, плюс поиск конкретных элементов,
    вылезающих вправо. Новые крупные кегли, длинные подписи, `min-width: fit-content`,
    абсолютные декоративные элементы — типичные причины падения `browser-smoke`.
15. **Мелкие цели**: на 360 px интерактивные элементы `.ui-btn, button, .ui-navlink, .ui-tabbar a,
    .ui-search-open` должны быть не ниже 27 px (по факту дизайн требует 40–44 px), а таббар —
    ≥ 44 px. Уменьшение пилюль/иконок ради «воздуха» ловит `browser-smoke`.
16. **axe в двух темах**: контраст проверяется на фактических вычисленных цветах в светлом и тёмном
    режиме; прозрачные подложки, полупрозрачный текст, `opacity` на подписях, сливающиеся
    состояния `hover/focus` и `aria-hidden` на значимых элементах — блокирующие `serious`/`critical`.
    Повторный прогон прощает только разовое нарушение из-за анимации входа.
17. **`DESIGN_SYSTEM.md` — контракт с тестом**: любой класс в бэктиках обязан существовать в CSS;
    удалённые классы нельзя упоминать в бэктиках; обязательны 9 ключевых компонентов, фраза
    «до 820 px подбар скрыт» и раздел «### 3.11 Мобильный таббар». Нельзя упоминать `960×540`
    и возвращать обложки в заметки.
18. **`docs/*.md` не фиксируют номер кэша** `itsliventsev-v<цифры>` — иначе `test-service-worker.js`
    падает на сканировании каталога `docs/`. Номер живёт только в `sw.js`.
19. **Генерируемые файлы**: ручная правка `blog/<id>.html`, `blog.html` (внутри `KN:AUTO`),
    `.rel-*`-блоков, SEO-блоков, `search-index.json`, `sitemap.xml` будет стёрта следующей
    сборкой. Особенно опасно правка `search-index.json` руками: CI сравнивает его с разметкой.
20. **Порядок генераторов**: `build-knowledge.js` без последующего `build-seo.js` обнуляет
    SEO-блоки во всех заметках (в diff это «удалено 1300 строк»); `build-office.js` после
    `build-related.js` стирает мост. Используйте только `build-all.js`.
21. **Тесты не покрывают эмодзи/капс/спелл**: отсутствие автоматической проверки не означает
    разрешения — эти правила зафиксированы в AGENTS.md §3 и DESIGN_SYSTEM.md §9 и проверяются
    на ревью. Аналогично «один акцент», «тень вместо рамки», «асимметрия вместо трёх колонок»,
    «две гарнитуры на страницу» — контракт дизайн-системы, отражённый в справке.
22. **JS-ядро оболочки**: `assets/shell.js` — единственный источник шапки, оглавления `.ui-toc`,
    меню `.ui-drawer`, таббара `.ui-tabbar`, поиска `dialog.ui-search`, темы, кнопки «наверх»
    `.ui-to-top`, счётчиков `[data-count-to]` (700 ms), reveal `ui-reveal`/`is-revealed`,
    кнопок копирования `.ui-copy`, обёрток таблиц `[data-ui-table-wrap]`, хуков `decorate()`
    (`data-ws-surface`, `data-ws-hero`, `data-ws-progress`, `data-ws-value` → `--p`, `data-ws-tone`
    и др.). Дизайн-правки не должны переименовывать эти классы/атрибуты и ломать порядок
    инициализации (`body.ui-ready`, `documentElement.dataset.uiReady = 'true'`).
23. **Локальный запуск браузерных тестов**: Node-модули `jsdom`, `playwright-core`, `axe-core`
    ставятся вне репозитория и подключаются через `NODE_PATH`; без этого jsdom-тесты падают
    на `require('jsdom')`. Это ограничение среды, а не ошибка правок.
24. **Число `passing` в `regression-static.js`** — ориентир (4787 по AGENTS.md, 4825 в локальном
    прогоне QA_REPORT.md на Windows), а не жёсткое ожидание в коде. Снижение числа означает, что
    часть контентных страниц выпала из обхода (например, изменился счётчик страниц).
