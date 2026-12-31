# Дизайн-код сайта

Короткий контракт для человека и ИИ. Машиночитаемая версия — [`design-code.json`](../design-code.json).
Канонический источник айдентики, токенов, шрифтов, базовых элементов и правил — **`assets/home-v19.css`**.
Остальные слои только раскладывают компоненты страниц и не заводят собственных констант.

## 1. Что где лежит

| Слой | Файл | Ответственность |
|---|---|---|
| Ядро | `assets/home-v19.css` | шрифты, светлая/тёмная темы, кегли, отступы, радиусы, фокус, шапка/подвал, кнопки, чипы, плашки, панели, иконочные квадраты, канонические `.tabs/.segmented/.quiz-option/.stat/.disclosure/.progress` |
| Поиск | `assets/global-search.css` | модальная палитра, использует `--hn-*` |
| UI-kit | `ui-components.css` | `.card`, `.field`, `.dialog`, `.drawer`, `.toast`, `.popover`, `.tooltip`, `.skeleton`; подключается на витрине и там, где используются классы |
| Практика и стенды | `course.css` (база + токены `--u-*`), `course-hub.css` (статический хаб `/stands/`), `course-cabinet.css`, `course-lab.css`, `course-editor.css`, `course-widgets.css` | слои стендов и кабинетов; диета запланирована фазой 4 |
| Страницы | `feed.css`, `materials.css`, `articles.css`, `projects.css`, `explainers.css`, `ai.css`, `formulyar.css`, `faq-v19.css`, `about-v19.css`, `admin-v19.css`, `related.css` | только раскладка и собственные компоненты, без новых шрифтов/палитр |

Старые общие слои (`tokens.css`, `base.css`, `pages.css`, `home.css`, `cases.css`, `knowledge.css`) и скрипты `shell.js`, `search.js`, `knowledge.js` удалены из репозитория — в новых работах их использовать нельзя.

## 2. Шрифты — ровно три

- **Golos Text** — интерфейс, заголовки и длинное чтение (`--hn-font`).
- **Unbounded** — крупные заголовки и словесный знак (`--hn-display`).
- **JetBrains Mono** — код, метки, числа (`--hn-mono`).

Запрещено: четвёртое семейство, подключение внешних шрифтов, `@font-face` вне `home-v19.css`.
Кегль любого видимого текста — не меньше **11 px** (`--hn-fs-caption`), подзаголовки-надзаголовки — **12,5 px** (`--hn-fs-eyebrow`).

## 3. Кегли и заголовки

| Роль | Токен | Диапазон |
|---|---|---|
| H1 / герой | `--hn-fs-hero` | 32–56 px |
| H2 | `--hn-fs-h2` | 25,6–36 px |
| H3 | `--hn-fs-h3` | 19,2–24 px |
| H4 | `--hn-fs-h4` | 17 px |
| Надзаголовок | `--hn-fs-eyebrow` | 12,5 px |
| Подпись | `--hn-fs-caption` | 11 px |

Правила: один `h1` на страницу, уровни не перепрыгивать, заголовок не является «просто крупным текстом» без смысловой роли.
Служебные надзаголовки (`.hn-eyebrow`) допустимы, но не заменяют основной заголовок раздела.

## 4. Отступы, сетка и радиусы

Единый шаг отступов: **4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 px** (`--hn-sp-1` … `--hn-sp-8`).
Контейнер — `.hn-wrap` (`--hn-gutter` 16–40 px, `--hn-max` 1240 px), вертикальный ритм — `.hn-section` (`--hn-section` 24–44 px).
Радиусы: `10 / 16 / 20 / 24 / 28 / 999 px` (`--hn-r-sm` … `--hn-r-pill`); кнопки — 12–16 px, панели — 20–28 px, плашки — 999 px.
Длина строки: 62–72ch для чтения, заголовки — `text-wrap: balance`.

## 5. Базовые элементы и айдентика

Основа — «графит и бумага»: нейтральные `--hn-bg / --hn-surface / --hn-panel / --hn-ink`, тонкие линии `--hn-line`, один смысловой акцент на блок парой `--hn-<цвет>` + `--hn-<цвет>-soft` (clay, olive, steel, plum, ochre, violet, green).

| Элемент | Канонические классы | Где применять |
|---|---|---|
| Кнопка | `.btn`, `.btn--primary`, `.btn--ghost`, `.btn--sm`, `.btn--lg` | действия в героях, панелях, карточках |
| Иконочная кнопка | `.hn-iconbtn` | тема, меню, поиск; 44×44 px |
| Чип / фильтр | `.hn-chip` (`button.hn-chip` для управления) | теги, фильтры, быстрые ссылки |
| Плашка / бейдж | `.hn-badge` | маленькие статусы и метки |
| Панель | `.hn-panel` | крупный смысловой блок с мягким тоном секции |
| Иконочный квадрат | `.hn-step-icon`, `.hn-ex-art` | иконка шага, иллюстрация карточки |
| Карточка | `.fd-card`, `.mt-card`, `.prj-card`, `.hub-card` | Лента, Материалы, Проекты, хабы стендов |
| Заметка / спойлер | `.art-note`, `.a-note`, `.a-fold` | пояснение, предупреждение, раскрываемый блок |
| Поле ввода | `.flat-input` | формы стендов и практикумов |
| Аккордеон | `.fd-details`, `.mt-history` | «читать полностью», история версий |
| Трекер компетенций | `.a-track-item` | чек-листы ПК в ИИ-модулях |
| Модальное окно | `.site-search-panel`, `.sub-modal` | поиск, детализация в админке |
| Таблица с прокруткой | `.ex-table-wrap`, `.lab-static-tablewrap` | широкие таблицы на мобильных |
| Панель стенда | `.lab-panel` | теория/шпаргалка/задание |
| Квиз | `.ex-quiz` | проверка понимания |

Состояния: выбранные чипы/кнопки — `aria-pressed="true"` или `aria-current`, наведение и `:active` обязательны, фокус — единый `outline: 2.5px solid var(--hn-focus, currentColor); outline-offset: 2px` без подмены `border-radius`.
Интерактивные цели — не меньше 44 px по высоте. Тёмная тема — только через `--hn-*`, без литералов.

### 5.1. Interaction Kit 2.0 (канонические классы)

| Компонент | Канонические классы | Состояния / семантика |
|---|---|---|
| Кнопка | `.btn`, `.btn--primary`, `.btn--secondary`, `.btn--ghost`, `.btn--danger`, `.btn--sm`, `.btn--lg`, `.btn--block` | hover, active, focus-visible, `[disabled]`, `[aria-busy]`, `[aria-pressed]` |
| Иконочная кнопка | `.icon-btn` (алиас `.hn-iconbtn`) | 44×44, hover, active, focus-visible |
| Чип/фильтр | `.chip`, `.chip--filter`, `.chip--tag` (алиас `.hn-chip`) | `aria-pressed="true"`, 44 px для интерактивных, 30 px для статических |
| Табы | `.tabs` + `role="tablist"` / `role="tab"` | `aria-selected`, roving tabindex, URL `?tab=` |
| Сегменты | `.segmented` | `aria-pressed` / `aria-selected`, 44 px |
| Поле | `.field`, `.field__control`, `.field__hint`, `.field__error` | `aria-invalid`, `aria-describedby`, focus-within |
| Раскрытие | `.disclosure` на `<details>` | нативный summary, focus-visible |
| Квиз | `.quiz-option` | `role="radio"`, `aria-checked`, клавиши-стрелки, `aria-live` для результата |
| Статистика/прогресс | `.stat`, `.progress`, `.ring` | tabular-nums, reduced-motion |
| Карточка/таблица/оверлеи | `.card`, `.table-wrap > .table`, `.dialog`, `.drawer`, `.toast`, `.popover`, `.tooltip` | шесть состояний контролов, focus trap, `inert` фона |
| Навигация | 5 разделов: Практика, Теория, Материалы, Проекты, Лента | `aria-current`, мобильный bottom sheet, `site-nav.json` |

`design-code.json` версии 2.0.0 перечисляет эти классы; `styleguide.html` содержит матрицу состояний. До завершения миграции старые классы (`ex-quiz-opt`, `fd-chip`, `prj-chip`, `mt-save` и др.) остаются legacy-алиасами по карте `docs/design-evidence/class-map.md`.

### 5.2. Примитивы в духе coss ui (ванильный порт)

Паттерны взяты из открытого репозитория `github.com/cosscom/ui` (React + Base UI + Tailwind, MIT) и перенесены в `assets/ui-components.css` без новых зависимостей и без Tailwind — только токены `--hn-*`:

| Компонент | Классы | Состояния и правила |
|---|---|---|
| Подсказки клавиш | `.kbd`, `.kbd-group` | статичные метки, допустимы внутри `.btn`; моноширинный 11 px, цель — не интерактивная |
| Индикатор загрузки | `.spinner` | `role="status"` и `aria-label`, вращение отключается `prefers-reduced-motion` |
| Загрузка кнопки | `.btn[aria-busy="true"]` | текст прозрачен, спиннер по центру, ширина кнопки не меняется; 44 px |
| Статусные плашки | `.badge--ok`, `.badge--warn`, `.badge--bad`, `.badge--info`, `.badge--outline` | цвет пары tone/soft из палитры, контраст ≥ 4.5:1 |
| Оповещения | `.alert`, `.alert--info`, `.alert--ok`, `.alert--warn`, `.alert--bad`, `.alert__title`, `.alert__desc` | заголовок и пояснение, фон — soft-пара тона |
| Пустое состояние | `.empty`, `.empty__icon`, `.empty__title`, `.empty__desc`, `.empty__actions` | иконка 44×44, кнопки — `.btn` |

Как и в coss ui, варианты — модификаторами, состояния — через `aria-*`; витрина — `styleguide.html`.

## 6. Что можно

- Использовать токены, шкалы и базовые классы из `design-code.json` без изменений.
- Собирать страницу из `.hn-wrap` + `.hn-section` + `.hn-panel` + карточек своего страничного слоя.
- Добавлять варианты существующего компонента через модификатор (`--sm`, `--accent`, `--ghost`) и обновлять `design-code.json`.
- Добавлять новый страничный CSS-слой только вместе с записью в `pageLayers` и проверкой `test-design-code.js`.
- Использовать семантические `h1–h6` по порядку и текстовые классы `.hn-eyebrow`, `.hn-h2`, `.hn-lede`.

## 7. Что нельзя

- Четвёртый шрифт, внешние шрифты, новый `@font-face` вне `assets/home-v19.css`.
- Текст меньше 11 px, H1 больше 3,5rem, H2 больше 2,25rem, H3 больше 1,5rem.
- Отступы и радиусы вне шкалы в новых компонентах; произвольные `margin: 27px` «на глаз».
- Литералы `#hex` / `rgb()` / `oklch()` в компонентах вместо `--hn-*` (кроме объявления токенов в ядре).
- Новый цветовой акцент, градиентная заливка фона, более одного акцента на блок.
- Кнопка/чип ниже 44 px, снятый `focus-visible`, анимация без `prefers-reduced-motion`.
- Новый базовый класс кнопки/панели/чипа в страничном слое — используйте `.btn`, `.hn-chip`, `.hn-panel`, `.hn-iconbtn`.
- Подключение удалённых слоёв `tokens.css`, `base.css`, `pages.css`, `home.css`, `cases.css`, `knowledge.css`, `shell.js`, `search.js`, `knowledge.js`.

## 8. Как добавить страницу или компонент

1. Подключите `assets/home-v19.css` и только нужный страничный слой (например `assets/feed.css`).
2. Возьмите цвета, кегли, радиусы и отступы из `--hn-*`; не копируйте `@font-face` и `:root`.
3. Используйте `.hn-wrap` и `.hn-section` для сетки/ритма, `.hn-panel` для панелей, `.btn`/`.hn-chip` для действий.
4. Проверьте:
   ```bash
   node scripts/test-design-code.js
   node scripts/test-docs-tree.js
   node scripts/browser-design-audit.js
   node scripts/browser-visual.js
   ```

## 9. Быстрый чек-лист для ИИ-агента

- [ ] Шрифтов не больше трёх, новых `@font-face` нет.
- [ ] Нет текста меньше 11 px, H1 ≤ 56 px, H2 ≤ 36 px, H3 ≤ 24 px.
- [ ] Отступы только из шкалы 4…40, сетка через `.hn-wrap`.
- [ ] Нет четвёртого акцента и литералов вместо `--hn-*`.
- [ ] Кнопки/чипы ≥ 44 px, фокус видимый, тёмная тема проверена.
- [ ] `test-design-code.js`, `browser-design-audit.js`, `browser-visual.js` зелёные.
