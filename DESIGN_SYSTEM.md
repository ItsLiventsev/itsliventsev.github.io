# Дизайн-система сайта

Версия пакета: **19.4.0**. Канонический контракт — [`design-code.json`](design-code.json)
и [`docs/design-code.md`](docs/design-code.md). Источник айдентики, токенов, шрифтов
и базовых элементов — **`assets/home-v19.css`**. Страничные слои только раскладывают
компоненты и не заводят собственных констант.

## 1. Слои

| Назначение | Файл |
|---|---|
| Ядро: темы, шрифты, типографика, кнопки, чипы, панели, шапка и подвал | `assets/home-v19.css` |
| Поиск | `assets/global-search.css` |
| Главная и служебные страницы | `assets/faq-v19.css`, `assets/about-v19.css` |
| Статьи и материалы | `assets/articles.css`, `assets/materials.css` |
| Проекты | `assets/projects.css` |
| Лента | `assets/feed.css` |
| Практика и стенды: база (шапка пространства, поверхности, сетки, контролы) | `assets/course.css` |
| Практика: герой и карточки статического хаба `/stands/` | `assets/course-hub.css` |
| Теория | `assets/explainers.css` |
| ИИ-лаборатория | `assets/ai.css` |
| Панель преподавателя | `assets/admin-v19.css` |
| Сетевая студия (3D-конструктор) | `assets/netlab.css` |
| Мост «теория ↔ практика» | `assets/related.css` |
| Уведомления и счётчики (toast, анимированное число) | `assets/ui-kit.css` |
| Компоненты v2: кнопка, карточка, поле, диалог, шторка, тост (витрина) | `assets/ui-components.css`, `assets/ui-components.js` |
| Лендинг itsformulyar (`/formulyar/`) | `assets/formulyar.css`, `assets/formulyar.js` |

Порядок слоёв: `@layer reset, tokens, base, pages, components, utilities;` (объявлен в каждом CSS-файле перед слоем). Ядро и все исторические слои упакованы в `@layer base`, слой компонентов v2 (`assets/ui-components.css`) — в `@layer components`; порядок внутри `base` сохраняет каскад исходной загрузки.

Старые общие слои `tokens.css`, `base.css`, `pages.css`, `home.css`, `cases.css`,
`knowledge.css`, а также `shell.js`, `search.js`, `knowledge.js` удалены из
репозитория. Новые страницы подключают только файлы из `design-code.json`.

## 2. Базовые элементы

- Каркас: `.hn-wrap`, `.hn-section`, `.hn-panel`.
- Типографика: `.hn-eyebrow`, `.hn-h2`, `.hn-lede`, токены `--hn-fs-hero`,
  `--hn-fs-h2`, `--hn-fs-h3`, `--hn-fs-h4`, `--hn-fs-eyebrow`, `--hn-fs-caption`.
- Действия: `.btn`, `.btn--primary`, `.btn--ghost`, `.btn--sm`,
  `.btn--lg`, `.hn-iconbtn`, `.hn-chip`, `.hn-badge`.
- Единая семья компонентов: `.btn` (`.btn--primary`, `.btn--secondary`, `.btn--ghost`,
  `.btn--danger`, `.btn--sm`, `.btn--lg`, `.btn--block`), `.card`, `.field`, `.dialog`, `.drawer`,
  `.toast`, `.tooltip`, `.icon-btn`, `.chip`, `.badge`, `.skeleton`, `.tabs` (панель вкладок с `role="tablist"`/`aria-selected`),
  `.segmented` (сегментный переключатель), `.quiz-option` (вариант ответа), `.stat` (показатель),
  `.progress` (полоса прогресса), `.disclosure` (раскрывающийся блок) — слой `assets/ui-components.css`, витрина `styleguide.html`.
- Примитивы в духе coss ui (ванильный порт без React и Tailwind, паттерны из `github.com/cosscom/ui`, MIT):
  `.kbd` и `.kbd-group` (подсказки клавиш, в том числе внутри кнопки), `.spinner` (индикатор загрузки,
  `role="status"`), загрузка кнопки по `aria-busy="true"` — текст скрывается, спиннер по центру, ширина не прыгает;
  статусные плашки `.badge--ok`, `.badge--warn`, `.badge--bad`, `.badge--info`, `.badge--outline`;
  оповещения `.alert` (`.alert--info`, `.alert--ok`, `.alert--warn`, `.alert--bad`), `.alert__title`,
  `.alert__desc`; пустое состояние `.empty` (`.empty__icon`, `.empty__title`, `.empty__desc`,
  `.empty__actions`) — всё в `assets/ui-components.css`, витрина `styleguide.html`.
- Шапка и подвал: `.hn-header`, `.hn-footer`, `.hn-mobile`, `.hn-theme`,
  `.hn-menu-btn`.
- Уведомления и счётчики: `.ui-toast`, `.ui-toast-close`, `.ui-count`.
- Шаблон прозы и терминов: `.prose`, `.callout`, `.term`, `.term-pop` —
  коллауты, popover-пояснения к терминам и «Проверь себя» на страницах теории.
- Карточки и заметки: `.fd-card`, `.mt-card`, `.prj-card`, `.hub-card`,
  `.hn-step-icon`, `.hn-ex-art`, `.art-note`, `.a-note`, `.a-fold`.
- Формы и списки: `.flat-input`, `.fd-chip`, `.prj-chip`, `.fd-details`,
  `.mt-history`, `.a-track-item`.
- Оверлеи и таблицы: `.site-search-panel`, `.sub-modal`, `.ex-table-wrap`,
  `.lab-static-tablewrap`, `.lab-panel`, `.ex-quiz`.

Контракт «что можно / что нельзя» — в `design-code.json` (`limits.allowed`,
`limits.forbidden`) и `docs/design-code.md`.

## 3. Типографика и доступность

- Три семейства: **Golos Text** (заголовки страниц, интерфейс и чтение),
  **Unbounded** (бренд, числа и акценты), **JetBrains Mono** (код и метки).
  Внешние шрифты запрещены.
- Минимальный видимый кегль — **11 px** (`--hn-fs-caption`); служебные
  надзаголовки — 12,5 px (`--hn-fs-eyebrow`).
- Один `h1` на страницу, уровни заголовков не перепрыгивают; крупный текст
  без смысловой роли заменяется на `.hn-eyebrow` или `.hn-lede`.
- Интерактивные цели — не ниже **44 px** по короткой стороне.
- Фокус: `outline: 2.5px solid var(--hn-focus); outline-offset: 2px;` — без
  подмены радиуса и без `outline: none`.
- Контраст текста и элементов управления — не ниже WCAG AA (4.5:1 / 3:1).
- `prefers-reduced-motion: reduce` отключает движение и плавные переходы.

## 4. Поиск и навигация

Глобальная палитра `assets/global-search.js` открывается по `Ctrl/⌘+K`,
работает по собранному `assets/search-index.json` и использует `.site-search-panel`.
Верхнее меню — четыре пункта: «Практика», «Теория», «Проекты», «Лента»; навигация «О платформе»
собрана в dropdown «О платформе» рядом с основной кнопкой, «Как учиться» живёт отдельной страницей
`/stands/methodology.html` (есть в dropdown, подвале и мобильной шторке).
Клавиатурные сценарии: `Escape` закрывает палитру и мобильное меню `.hn-mobile`;
переключатель темы `.hn-theme` синхронизирует `localStorage` и системную тему.
Скролл-зацепки `.hn-scroll` ведут к следующему блоку и не дублируют навигацию.

## 5. Правила изменений

### Согласованность: что запускать

Любая правка проверяется одним набором — он же гейт CI (`.github/workflows/site-checks.yml`):

- `node scripts/audit-html.js` — структура HTML, один `h1`, дубли `id`, битые внутренние ссылки.
- `node scripts/test-head.js` и `node scripts/test-csp.js` — `<head>` без дублей, CSP совпадает с содержимым (инлайн-скриптов нет: тема вынесена в `assets/theme-init.js`).
- `node scripts/test-css-layers.js`, `test-css-split.js`, `test-design-code.js`, `test-design-doc.js` — слои, токены, разметка и справка согласованы; любой названный в этом документе класс существует в CSS.
- `node scripts/test-palette.js` — контраст текста, мягких подложек и кнопок акцента в обеих темах.
- `node scripts/regression-static.js` — контракты разметки, данных и скриптов.
- `node scripts/build-all.js` и `node scripts/check-clean-build.js` — генераторы воспроизводимы из чистого дерева; `--check` у каждого генератора ловит ручные правки внутри маркеров.

Новая страница должна пройти `test-head`, `test-csp`, `test-css-split`; новый слой — ещё `test-css-layers` и `test-design-code`; новый компонент — `test-design-doc` и `test-palette`.


- Новый визуальный токен сначала добавляется в `home-v19.css` и `design-code.json`,
  затем используется в компонентах.
- Новый страничный CSS-слой добавляется в `pageLayers` и проходит
  `scripts/test-design-code.js`, `scripts/test-css-layers.js` и `scripts/test-css-split.js`.
- Запрещены: четвёртый шрифт, внешние CDN, `@font-face` вне `home-v19.css`,
  хардкод палитры в компонентах вместо `--hn-*`, декоративный `backdrop-filter`
  вне шапки и поиска, анимации без `prefers-reduced-motion`.
