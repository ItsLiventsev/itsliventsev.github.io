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
| Практика и стенды | `assets/course.css` |
| Объяснения | `assets/explainers.css` |
| ИИ-лаборатория | `assets/ai.css` |
| Панель преподавателя | `assets/admin-v19.css` |

Старые общие слои `tokens.css`, `base.css`, `pages.css`, `home.css`, `cases.css`,
`knowledge.css`, а также `shell.js`, `search.js`, `knowledge.js` удалены из
репозитория. Новые страницы подключают только файлы из `design-code.json`.

## 2. Базовые элементы

- Каркас: `.hn-wrap`, `.hn-section`, `.hn-panel`.
- Типографика: `.hn-eyebrow`, `.hn-h2`, `.hn-lede`, токены `--hn-fs-hero`,
  `--hn-fs-h2`, `--hn-fs-h3`, `--hn-fs-h4`, `--hn-fs-eyebrow`, `--hn-fs-caption`.
- Действия: `.hn-btn`, `.hn-btn--accent`, `.hn-btn--ghost`, `.hn-btn--sm`,
  `.hn-btn--lg`, `.hn-iconbtn`, `.hn-chip`, `.hn-badge`.
- Шапка и подвал: `.hn-header`, `.hn-footer`, `.hn-mobile`, `.hn-theme`,
  `.hn-menu-btn`.
- Карточки и заметки: `.fd-card`, `.mt-card`, `.prj-card`, `.hub-card`,
  `.hn-step-icon`, `.hn-ex-art`, `.art-note`, `.a-note`, `.a-fold`.
- Формы и списки: `.flat-input`, `.fd-chip`, `.prj-chip`, `.fd-details`,
  `.mt-history`, `.a-track-item`.
- Оверлеи и таблицы: `.site-search-panel`, `.sub-modal`, `.ex-table-wrap`,
  `.lab-static-tablewrap`, `.lab-panel`, `.ex-quiz`.

Контракт «что можно / что нельзя» — в `design-code.json` (`limits.allowed`,
`limits.forbidden`) и `docs/design-code.md`.

## 3. Типографика и доступность

- Три семейства: **Golos Text** (интерфейс и чтение), **Unbounded** (крупные
  заголовки), **JetBrains Mono** (код и метки). Внешние шрифты запрещены.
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
Клавиатурные сценарии: `Escape` закрывает палитру и мобильное меню `.hn-mobile`;
переключатель темы `.hn-theme` синхронизирует `localStorage` и системную тему.
Скролл-зацепки `.hn-scroll` ведут к следующему блоку и не дублируют навигацию.

## 5. Правила изменений

- Новый визуальный токен сначала добавляется в `home-v19.css` и `design-code.json`,
  затем используется в компонентах.
- Новый страничный CSS-слой добавляется в `pageLayers` и проходит
  `scripts/test-design-code.js`, `scripts/test-css-layers.js` и `scripts/test-css-split.js`.
- Запрещены: четвёртый шрифт, внешние CDN, `@font-face` вне `home-v19.css`,
  хардкод палитры в компонентах вместо `--hn-*`, декоративный `backdrop-filter`
  вне шапки и поиска, анимации без `prefers-reduced-motion`.
