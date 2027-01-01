<div align="center">

# itsliventsev.github.io

**Личный сайт-портфолио и учебная платформа: сети, Linux, системное администрирование и IT-образование.**

Практика, теория, словарь, тренажёры и проекты в одном месте — без регистрации, на чистом HTML, CSS и JavaScript.

[![site-checks](https://github.com/ItsLiventsev/itsliventsev.github.io/actions/workflows/site-checks.yml/badge.svg?branch=main)](https://github.com/ItsLiventsev/itsliventsev.github.io/actions/workflows/site-checks.yml)
[![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-itsliventsev.github.io-2ea44f?logo=githubpages&logoColor=white)](https://itsliventsev.github.io/)
[![Код: MIT](https://img.shields.io/badge/код-MIT-blue.svg)](LICENSE)
[![Контент: CC BY-NC-SA 4.0](https://img.shields.io/badge/контент-CC_BY--NC--SA_4.0-lightgrey.svg)](LICENSE-CONTENT.md)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)](.nvmrc)
[![Runtime deps: 0](https://img.shields.io/badge/зависимости_в_рантайме-0-brightgreen.svg)](#стек)

[🌐 Сайт](https://itsliventsev.github.io/) · [📚 Практика](https://itsliventsev.github.io/stands/index.html) · [🧠 Теория](https://itsliventsev.github.io/explainers/index.html) · [🗂 Проекты](https://itsliventsev.github.io/projects.html)

</div>

<p align="center">
  <img src="docs/readme/home-light-1440.png" alt="Главная страница платформы itsliventsev.github.io" width="900">
</p>

## Оглавление

- [О проекте](#о-проекте)
- [Скриншоты](#скриншоты)
- [Возможности](#возможности)
- [Стек](#стек)
- [Как это устроено](#как-это-устроено)
- [Быстрый старт](#быстрый-старт)
- [Структура проекта](#структура-проекта)
- [Проверки и CI](#проверки-и-ci)
- [Документация](#документация)
- [Лицензия](#лицензия)
- [Контакты](#контакты)

## О проекте

**itsliventsev.github.io** — статический сайт-портфолио и учебная платформа, которая живёт на GitHub Pages.
Здесь собраны практические работы по сетям, офисным системам и эксплуатации, теория к ним, словарь с тренажёром,
учебные материалы и проекты автора. Всё работает **без бэкенда и без регистрации**: профиль, прогресс и история
хранятся в браузере пользователя (`localStorage`), а интерактив написан на ванильном JavaScript.

- 🌐 **Сайт:** <https://itsliventsev.github.io/>
- 📦 **Репозиторий:** <https://github.com/ItsLiventsev/itsliventsev.github.io>
- ⚙️ **CI:** GitHub Actions, workflow [`site-checks`](.github/workflows/site-checks.yml), публикация — [`pages`](.github/workflows/pages.yml)

Сейчас на сайте: **2 направления** — **Сетевое администрирование** (3 пространства, 41 работа) и
**Искусственный интеллект** (8 треков — МДК.01.01–МДК.03.03). Подробно: 3 пространства, 41 работа,
63 маршрута, 75 терминов — числа считает `scripts/lib/site-stats.js`, а сверяет с разметкой `scripts/test-stats.js`.

## Скриншоты

### Главная страница

<p align="center">
  <img src="docs/readme/home-light-1440.png" alt="Главная: герой, подбор направления и каталог практики" width="820">
</p>

| Практика: два направления и три пространства | Теория: тема с проверкой и повторением |
|:---:|:---:|
| <img src="docs/readme/practice-1440.png" alt="Хаб практики: два направления, три пространства" width="410"> | <img src="docs/readme/theory-1440.png" alt="Страница теории «Адресация и подсети»" width="410"> |
| **ИИ-лаборатория: 8 треков** | **Проекты: кейсы, платформа и личное** |
| <img src="docs/readme/ai-lab-1440.png" alt="ИИ-лаборатория: треки МДК.01.01–МДК.03.03" width="410"> | <img src="docs/readme/projects-1440.png" alt="Каталог проектов" width="410"> |
| **Тёмная тема** | **Мобильная версия (390 px)** |
| <img src="docs/readme/home-dark-1440.jpg" alt="Главная в тёмной теме" width="410"> | <img src="docs/readme/home-mobile-390.jpg" alt="Главная на телефоне, 390 px" width="190"> |

> Скриншоты сняты с живой страницы <https://itsliventsev.github.io/> в Chromium (1440×900 и 390×844).

### Launch-ролик

Покадровый 18-секундный ролик платформы: [`assets/media/launch-18s.mp4`](assets/media/launch-18s.mp4),
постер [`assets/media/launch-poster.jpg`](assets/media/launch-poster.jpg),
субтитры [`assets/media/launch-18s.vtt`](assets/media/launch-18s.vtt).
Исходник и сториборд — в [`docs/design-evidence/launch/`](docs/design-evidence/launch),
пересборка — `node scripts/build-launch-video.js` (Playwright + ffmpeg).

## Возможности

- **Два учебных направления.** «Сетевое администрирование» (Сетевая, Офисная и Серверная лаборатории) и
  «Искусственный интеллект» (8 треков по программе 09.02.13, МДК.01.01–МДК.03.03).
- **41 практическая работа** в четырёх фазах цикла: Понять → Сделать → Проверить → Разобрать.
  У каждой работы — бриф, теория, задания, вопрос на понимание и разбор.
- **42 темы теории** по четырём направлениям: определение, как работает, формулы, пример с числами,
  частые ошибки, источники, проверка в конце, объяснение своими словами и интервальное повторение (1, 3 и 7 дней).
- **Словарь на 75 терминов** с живым фильтром и тренажёром «проверь себя» (рекорд — в `localStorage`).
- **Профиль и прогресс без сервера.** Имя, группа, маскот и хэндл вида «лис #12» хранятся в браузере;
  прогресс можно скачать и перенести на другое устройство.
- **Поиск Ctrl+K** по 257 записям поискового индекса, с прощением одной опечатки и быстрыми переходами.
- **Светлая и тёмная темы**, `prefers-reduced-motion`, адаптив от 320 px, работа навигации без JavaScript.
- **Офлайн-режим** через service worker (`sw.js`): оболочка сайта и ключевые страницы доступны без сети.
- **Панель публикаций** `/admin.html`: редактор ленты `assets/data/feed.json` через GitHub Contents API,
  токен хранится только в `sessionStorage`.
- **Портфолио и платформа равноправны.** Кейсы, статьи, архив и учебные пространства живут в одном каталоге.
- **Ноль рантайм-зависимостей.** Сайт — статические HTML/CSS/JS; Node.js нужен только для сборки и проверок.

## Стек

| Слой | Технологии |
|---|---|
| Сайт | HTML5, CSS (токены `--hn-*`, слои, критический CSS), ванильный JavaScript, Service Worker |
| Хранение | `localStorage`, JSON-файлы в `assets/data/` |
| Сборка и SEO | Node.js 22 (`scripts/build-all.js`): генерация теории, SEO-блоков, sitemap, `feed.xml`, поискового индекса, версий ассетов |
| Проверки | Node.js, `jsdom`, `Playwright` + Chromium, `axe-core`, Lighthouse CI, `html-validate`, `lychee` (только `devDependencies`) |
| CI/CD | GitHub Actions → артефакт `_site/` → GitHub Pages |
| Хостинг | GitHub Pages (`.nojekyll`, публикация из `_site/`) |

## Как это устроено

```mermaid
flowchart LR
  A[main / Pull Request] --> B[site-checks: verify]
  B -->|зелёный| C[pages: build-all + build-site-artifact]
  B -->|красный| X[деплой заблокирован]
  C --> D[_site/]
  D --> E[GitHub Pages]
```

Публикация идёт из артефакта `_site/`, который собирает `scripts/build-site-artifact.js`: в него не попадают
`scripts/`, `docs/`, `.github/`, `*.md` и другие служебные файлы. URL готовых HTML-страниц не меняются —
это контракт проекта. Красный `site-checks` блокирует деплой: job `deploy` в `pages.yml` стартует только
после успешного `checks` (`needs: checks`).

## Быстрый старт

Требования: **Node.js 22** (см. `.nvmrc`). Python не нужен: сборка, проверки и локальный сервер — на Node.js.
Рантайм-зависимостей у сайта нет.

```bash
# локальный просмотр
npm run serve
# или напрямую:
node scripts/serve.js 8000

# сборка сгенерированных страниц, SEO, sitemap, поискового индекса и версий ассетов
node scripts/build-all.js

# статические проверки (полный набор — в .github/workflows/site-checks.yml)
node scripts/audit-html.js
node scripts/build-search-index.js --check
node scripts/regression-static.js
node scripts/build-asset-tokens.js --check
node scripts/build-seo.js --check
node scripts/test-seo.js
node scripts/test-sitemap.js
```

Проверки с `jsdom`, `Playwright` и `axe` устанавливают во временную папку вне репозитория — см.
[`.github/workflows/site-checks.yml`](.github/workflows/site-checks.yml) и раздел «Проверки» в
[`AGENTS.md`](AGENTS.md).

## Структура проекта

```text
.
├─ index.html, 404.html, robots.txt, sitemap.xml, feed.xml, site.webmanifest, sw.js
├─ yandex_*.html                 # служебные файлы подтверждения Яндекс.Вебмастера, не переименовывать
├─ stands/                       # практика: сетевая, офисная, серверная лаборатории и ИИ-треки
├─ explainers/                   # теория: 42 темы по четырём направлениям
├─ projects/ articles/ archive/  # кейсы, статьи и архив учебных материалов
├─ about.html                    # «О себе»
├─ faq.html, teachers.html, sitemap.html, admin.html
├─ assets/                       # CSS, JS, шрифты, изображения, данные, офлайн-заглушка
│  └─ data/                      # activity.json, topics.json и данные разделов
├─ content/theory/               # 42 Markdown-исходника теории (не публикуются на сайте)
├─ scripts/                      # сборка и проверки (не публикуются на сайте)
├─ docs/                         # документация и скриншоты для README (не публикуются на сайте)
├─ .github/workflows/            # site-checks, pages, design-gates, backup, notify, link-check
├─ README.md                     # этот файл
├─ AGENTS.md                     # контракты проекта для людей и агентов
├─ DESIGN_SYSTEM.md              # дизайн-система, версия пакета 19.4.0 (контракт — design-code.json)
├─ LICENSE                       # MIT для кода
└─ LICENSE-CONTENT.md            # условия для текстов, курсов и изображений
```

## Как добавлять контент

- **Пост через панель:** [`/admin.html`](https://itsliventsev.github.io/admin.html) (редактор `assets/data/feed.json`)
  коммитит изменения через GitHub API; токен вводится в панели и хранится только в `sessionStorage`.
  Подробности — в [`docs/admin.md`](docs/admin.md).
- **Обычная HTML-страница:** соблюдайте контракты из [`AGENTS.md`](AGENTS.md); SEO-блоки между
  `SEO:AUTO:START/END` и блоки `RELATED` генерируются скриптами (`node scripts/build-seo.js`,
  `node scripts/build-all.js`).
- **Теория:** исходники в `content/theory/*.md`, генератор — `scripts/build-theory.js`.
  Заметки и учебные материалы из main удалены (23.12.2026); материалы доступны в разделе `archive/`.

## Проверки и CI

Workflow [`site-checks`](.github/workflows/site-checks.yml) запускается на каждый push и pull request,
а также вызывается из [`pages.yml`](.github/workflows/pages.yml) как job `checks`: статические проверки HTML,
ссылок, SEO, sitemap, CSS-слоёв и service worker, затем браузерные проверки в Chromium с axe
(доступность в светлой и тёмной темах, офлайн-режим, критический CSS и LCP).

- [`pages.yml`](.github/workflows/pages.yml) пересобирает индексы, sitemap, feed, SEO-разметку и поисковый
  индекс прямо перед публикацией `_site/` (включая ежедневный запуск по расписанию).
- [`design-gates.yml`](.github/workflows/design-gates.yml) — `html-validate`, `lychee`, Lighthouse CI, axe,
  Dembrandt drift gate, скриншоты и бюджетные скрипты на PR и вручную.
- [`backup.yml`](.github/workflows/backup.yml) раз в неделю складывает полную копию репозитория
  (`git bundle`) в артефакт; [`link-check.yml`](.github/workflows/link-check.yml) проверяет внешние ссылки;
  [`notify.yml`](.github/workflows/notify.yml) открывает issue при сбое деплоя и публикует дайджест.

Локально перед пушем: `node scripts/build-site-artifact.js` и `npm run check` (см. [`AGENTS.md`](AGENTS.md) §6–7).

## Документация

- [`AGENTS.md`](AGENTS.md) — правила работы, контракты, матрица проверок и карта ответственности.
- [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) — визуальный язык (версия пакета 19.4.0); канонический контракт —
  [`design-code.json`](design-code.json), краткая карта — [`docs/design-code.md`](docs/design-code.md).
- [`docs/design-code.md`](docs/design-code.md) — единый дизайн-код для людей и ИИ: токены, базовые элементы,
  шкалы и рамки «что можно / что нельзя».
- [`docs/design-audit.md`](docs/design-audit.md) — аудит дизайн-системы §4: фокус, 44 px, микроанимации, тёмная тема.
- [`docs/performance-audit.md`](docs/performance-audit.md) — доступность, критический CSS, LCP, бюджеты CSS/JS,
  изображения, шрифты и офлайн §6.
- [`docs/motion.md`](docs/motion.md) — движение и тайминги.
- [`docs/seo.md`](docs/seo.md) и [`docs/seo/`](docs/seo) — SEO-инфраструктура, карта маршрутов и шаблоны JSON-LD.
- [`docs/ops.md`](docs/ops.md) — ограничения GitHub Pages (кэш, заголовки, gzip), мониторинг и пороги роста.
- [`docs/runbook-rollback.md`](docs/runbook-rollback.md) — откат сайта и восстановление из резервной копии.
- [`docs/templates.md`](docs/templates.md) — канон шаблонов страниц и критерии готовности новых страниц.
- [`docs/editorial-calendar.md`](docs/editorial-calendar.md) и [`docs/editorial-standard.md`](docs/editorial-standard.md) —
  редакционный календарь и единый стандарт контента.
- [`docs/accessibility-audit.md`](docs/accessibility-audit.md) — аудит доступности и UX: axe, live-browser smoke
  и что осталось проверить вручную.
- [`docs/local-development.md`](docs/local-development.md) — локальный запуск и разработка.
- [`CHANGELOG.md`](CHANGELOG.md) — история значимых версий.

## Лицензия

- **Код, скрипты и конфигурация** — MIT, см. [`LICENSE`](LICENSE).
- **Тексты, учебные материалы, изображения и оформление** — CC BY-NC-SA 4.0, см. [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md).

## Контакты

- GitHub: [@ItsLiventsev](https://github.com/ItsLiventsev)
- Сайт: <https://itsliventsev.github.io/>
- Telegram: [@itsliventsev](https://t.me/itsliventsev)

<div align="center">
  <sub>Сделано с вниманием к деталям: чистый HTML, ванильный JS и никаких фреймворков в рантайме.</sub>
</div>
