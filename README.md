# itsliventsev.github.io

Личный сайт-портфолио и учебная платформа: сети, Linux, системное администрирование и IT-образование.

- Сайт: <https://itsliventsev.github.io/>
- Репозиторий: <https://github.com/ItsLiventsev/itsliventsev.github.io>
- CI: GitHub Actions, workflow `site-checks`

Сейчас на сайте: 2 направления — **Сетевая администрирование** (3 пространства, 41 работа) и **Искусственный интеллект** (8 треков — МДК.01.01–МДК.03.03). Подробно: 3 пространства, 41 работа, 62 маршрута, 74 термина — числа считает `scripts/lib/site-stats.js`, а сверяет с разметкой `scripts/test-stats.js`.

## Что внутри

- `index.html` — главная в дизайн-системе v18 «Импульс» (см. `DESIGN_SYSTEM.md`): объёмный первый экран с орбитой, роли, практика с прогрессом, живая мини-модель подсетей, материалы, проекты любого профиля, журнал изменений, контакты.
- `about.html` — «О себе»: профиль, стек, педагогика и контакты.
- `explainers.html`, `explainers/` — интерактивные объяснения: каталог и пять моделей (генератор `scripts/build-explainers.js`).
- stands/ — направление «Сетевая администрирование»: три пространства (СетьПолис, ОфисПолис в stands/office/ и ДатаПолис в stands/ops/), 41 практическая работа в 4 фазах цикла (Понять → Сделать → Проверить → Разобрать), словарь, биржи привилегий и методика агентного обучения. Направление «Искусственный интеллект» (stands/ai/) — 8 треков по программе 09.02.13 (МДК.01.01–МДК.03.03): страницы треков с работами, ПК-трекером и парным протоколом, а также промпт-лаборатория и движки; только МДК, без дипломной работы.
- `archive/` — архив статей и заметок; материалы базы знаний доступны в архиве.
- `projects/`, `articles/`, `archive/` — кейсы, статьи и архивные работы.
- `faq.html`, `sitemap.html`, `admin.html` — справка, карта сайта и локальная панель публикации постов.
- `assets/` — стили, ванильный JS, шрифты, изображения и данные; рантайм-зависимостей нет.

## Быстрый старт

Требования: Node.js 22 (см. `.nvmrc`), Python 3 (только стандартная библиотека). Рантайм-зависимостей у сайта нет.

```bash
# локальный просмотр
python3 -m http.server 8000
# или на Windows:
python -m http.server 8000

# сборка сгенерированных страниц, SEO, sitemap, поискового индекса и версий ассетов
node scripts/build-all.js

# статические проверки (полный набор — в .github/workflows/site-checks.yml)
python3 scripts/audit-html.py
python3 scripts/build-search-index.py --check
node scripts/regression-static.js
node scripts/build-asset-tokens.js --check
node scripts/build-seo.js --check
node scripts/test-seo.js
node scripts/test-sitemap.js
```

Проверки с jsdom, Playwright и axe устанавливают во временную папку вне репозитория — см. `.github/workflows/site-checks.yml` и раздел «Проверки» в [`AGENTS.md`](AGENTS.md).

## Структура проекта

```text
.
├─ index.html, 404.html, robots.txt, sitemap.xml, feed.xml, site.webmanifest, sw.js
├─ yandex_*.html                 # служебные файлы подтверждения Яндекс.Вебмастера, не переименовывать
├─ blog/ stands/ projects/ articles/ archive/ explainers/   # публичные разделы сайта
├─ about.html                   # страница «О себе»
├─ assets/                       # CSS, JS, шрифты, изображения, данные, офлайн-заглушка
│  └─ data/knowledge/            # исходники заметок и материалов (.md) + собранные JSON
├─ scripts/                      # сборка и проверки (не публикуются на сайте)
├─ docs/                         # актуальная документация (не публикуется на сайте)
├─ .github/workflows/            # site-checks, pages, post-index, activity
├─ README.md                     # этот файл
├─ AGENTS.md                     # контракты проекта для людей и агентов
├─ DESIGN_SYSTEM.md              # дизайн-система v17 «Маршрутная карта»
├─ LICENSE                       # MIT для кода
└─ LICENSE-CONTENT.md            # условия для текстов, курсов и изображений
```

Публикация на GitHub Pages идёт из артефакта `_site/`, который собирает `scripts/build-site-artifact.js`: в него не попадают `scripts/`, `docs/`, `.github/`, `*.md` и другие служебные файлы. URL готовых HTML-страниц не меняются — это контракт проекта.

## Как добавлять контент

- **Заметка:** Markdown-файл в `assets/data/knowledge/notes/` с фронтматтером, затем `node scripts/build-all.js`. Контракт полей — в [`docs/notes.md`](docs/notes.md).
- **Учебный материал:** `assets/data/knowledge/materials/*.md` и `materials.json`, контракт — в [`docs/materials.md`](docs/materials.md).
- **Пост через панель:** `/admin.html` коммитит страницу через GitHub API; токен вводится в панели и хранится только в `sessionStorage`. Подробности — в [`docs/admin.md`](docs/admin.md).
- **Обычная HTML-страница:** соблюдайте контракты из [`AGENTS.md`](AGENTS.md); SEO-блоки между `SEO:AUTO:START/END` и блоки `RELATED` генерируются скриптами.

## Документация

- [`AGENTS.md`](AGENTS.md) — правила работы, контракты, матрица проверок и карта ответственности.
- [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) — визуальный язык v16 «Станция»; краткая карта — [`docs/design-system.md`](docs/design-system.md).
- [`docs/motion.md`](docs/motion.md) — движение и тайминги.
- [`docs/seo.md`](docs/seo.md) — SEO-инфраструктура; [`docs/seo/`](docs/seo/) — карта маршрутов и шаблоны JSON-LD.
- [`blog/README.md`](blog/README.md) — как устроена база знаний.

## Проверки и CI

Workflow `site-checks` запускается на каждый push и pull request: статические проверки HTML, ссылок, SEO, sitemap, CSS-слоёв и service worker, затем браузерные проверки в Chromium с axe (доступность в светлой и тёмной темах, офлайн-режим, критический CSS и LCP). Красный `site-checks` блокирует изменения.

`post-index` автоматически пересобирает индексы, sitemap, feed и SEO-разметку после изменения HTML; `activity` раз в сутки обновляет снимок истории GitHub; `pages` публикует `_site/` на GitHub Pages.

## Лицензия

- Код, скрипты и конфигурация — MIT, см. [`LICENSE`](LICENSE).
- Тексты, учебные материалы, изображения и оформление — CC BY-NC-SA 4.0, см. [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md).

## Контакты

- GitHub: <https://github.com/ItsLiventsev>
- Сайт: <https://itsliventsev.github.io/>
