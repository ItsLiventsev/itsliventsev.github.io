# itsliventsev.github.io

Личный сайт-портфолио и учебная платформа: сети, Linux, системное администрирование и IT-образование.

- Сайт: <https://itsliventsev.github.io/>
- Репозиторий: <https://github.com/ItsLiventsev/itsliventsev.github.io>
- CI: GitHub Actions, workflow `site-checks`

Сейчас на сайте: 2 направления — **Сетевое администрирование** (3 пространства, 41 работа) и **Искусственный интеллект** (8 треков — МДК.01.01–МДК.03.03). Подробно: 3 пространства, 41 работа, 63 маршрута, 75 терминов — числа считает `scripts/lib/site-stats.js`, а сверяет с разметкой `scripts/test-stats.js`.

## Что внутри

- `index.html` — главная в актуальном дизайн-коде 19.4.0 (см. `DESIGN_SYSTEM.md`, `design-code.json`): объёмный первый экран с орбитой, роли, практика с прогрессом, живая мини-модель подсетей, материалы, проекты любого профиля, журнал изменений, контакты.
- `about.html` — «О себе»: профиль, стек, педагогика и контакты.
- `explainers.html`, `explainers/` — теория: 42 темы по четырём направлениям (Сетевая лаборатория, Офисная лаборатория, Серверная лаборатория, ИИ-лаборатория), единый блок проверки в конце, мини-игра, объяснение своими словами и интервальное повторение. Исходники — `content/theory/*.md`, генератор — `scripts/build-theory.js`.
- stands/ — направление «Сетевое администрирование»: три пространства (Сетевая лаборатория, Офисная лаборатория в stands/office/ и Серверная лаборатория в stands/ops/), 41 практическая работа в 4 фазах цикла (Понять → Сделать → Проверить → Разобрать), словарь, биржи привилегий и методика агентного обучения. Направление «Искусственный интеллект» (stands/ai/) — 8 треков по программе 09.02.13 (МДК.01.01–МДК.03.03): страницы треков с работами, ПК-трекером и парным протоколом, а также промпт-лаборатория и движки; только МДК, без дипломной работы.
- `archive/` — архив статей и прошлых учебных материалов.
- `projects/`, `articles/`, `archive/` — кейсы, статьи и архивные работы.
- `faq.html`, `sitemap.html`, `admin.html` — справка, карта сайта и локальная панель публикации: редактор `assets/data/feed.json` через GitHub Contents API.
- `assets/` — стили, ванильный JS, шрифты, изображения и данные; рантайм-зависимостей нет.

## Быстрый старт

Требования: Node.js 22 (см. `.nvmrc`). Python не нужен: сборка, проверки и локальный сервер — на Node.js. Рантайм-зависимостей у сайта нет.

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

Проверки с jsdom, Playwright и axe устанавливают во временную папку вне репозитория — см. `.github/workflows/site-checks.yml` и раздел «Проверки» в [`AGENTS.md`](AGENTS.md).

## Структура проекта

```text
.
├─ index.html, 404.html, robots.txt, sitemap.xml, feed.xml, site.webmanifest, sw.js
├─ yandex_*.html                 # служебные файлы подтверждения Яндекс.Вебмастера, не переименовывать
├─ stands/ projects/ articles/ archive/ explainers/   # публичные разделы сайта
├─ about.html                   # страница «О себе»
├─ assets/                       # CSS, JS, шрифты, изображения, данные, офлайн-заглушка
│  └─ data/                      # activity.json, topics.json и данные разделов
├─ content/theory/               # 42 Markdown-исходника теории (не публикуются на сайте)
├─ scripts/                      # сборка и проверки (не публикуются на сайте)
├─ docs/                         # актуальная документация (не публикуется на сайте)
├─ .github/workflows/            # site-checks, pages, design-gates, backup, notify
├─ README.md                     # этот файл
├─ AGENTS.md                     # контракты проекта для людей и агентов
├─ DESIGN_SYSTEM.md              # дизайн-система, версия пакета 19.4.0 (контракт — design-code.json)
├─ LICENSE                       # MIT для кода
└─ LICENSE-CONTENT.md            # условия для текстов, курсов и изображений
```

Публикация на GitHub Pages идёт из артефакта `_site/`, который собирает `scripts/build-site-artifact.js`: в него не попадают `scripts/`, `docs/`, `.github/`, `*.md` и другие служебные файлы. URL готовых HTML-страниц не меняются — это контракт проекта.

## Как добавлять контент

- **Пост через панель:** `/admin.html` (редактор `assets/data/feed.json`) коммитит изменения через GitHub API; токен вводится в панели и хранится только в `sessionStorage`. Подробности — в [`docs/admin.md`](docs/admin.md).
- **Обычная HTML-страница:** соблюдайте контракты из [`AGENTS.md`](AGENTS.md); SEO-блоки между `SEO:AUTO:START/END` и блоки `RELATED` генерируются скриптами (`node scripts/build-seo.js`, `node scripts/build-all.js`).
- **Заметки и учебные материалы:** исходники базы знаний и генераторы `build-knowledge.js` / `build-materials.js` из main удалены (23.12.2026); материалы доступны в разделе `archive/`.

## Документация

- [`AGENTS.md`](AGENTS.md) — правила работы, контракты, матрица проверок и карта ответственности.
- [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) — визуальный язык (версия пакета 19.4.0), канонический контракт [`design-code.json`](design-code.json), токены `--hn-*` и слои; краткая карта — [`docs/design-system.md`](docs/design-system.md).
- [`docs/motion.md`](docs/motion.md) — движение и тайминги.
- [`docs/seo.md`](docs/seo.md) — SEO-инфраструктура; [`docs/seo/`](docs/seo/) — карта маршрутов и шаблоны JSON-LD.
- [`docs/runbook-rollback.md`](docs/runbook-rollback.md) — откат сайта и восстановление из резервной копии.
- [`docs/ops.md`](docs/ops.md) — ограничения GitHub Pages (кэш, заголовки, gzip), мониторинг и пороги роста.
- [`design-code.json`](design-code.json) и [`docs/design-code.md`](docs/design-code.md) — единый дизайн-код для людей и ИИ: токены, базовые элементы, шкалы и рамки «что можно / что нельзя».
- [`docs/design-audit.md`](docs/design-audit.md) — аудит дизайн-системы §4: фокус, 44 px, микроанимации, тёмная тема.
- [`docs/templates.md`](docs/templates.md) — канон шаблонов страниц и критерии готовности для новых страниц.
- [`docs/editorial-calendar.md`](docs/editorial-calendar.md) и [`docs/editorial-standard.md`](docs/editorial-standard.md) — редакционный календарь и единый стандарт контента.
- [`docs/accessibility-audit.md`](docs/accessibility-audit.md) — аудит доступности и UX: axe, live-browser smoke и что осталось проверить вручную.
- [`docs/performance-audit.md`](docs/performance-audit.md) — доступность, критический CSS, LCP, бюджеты CSS/JS, изображения, шрифты и офлайн §6.
- [`CHANGELOG.md`](CHANGELOG.md) — история значимых версий.

## Проверки и CI

Workflow `site-checks` запускается на каждый push и pull request, а также вызывается из `pages.yml` как job `checks`: статические проверки HTML, ссылок, SEO, sitemap, CSS-слоёв и service worker, затем браузерные проверки в Chromium с axe (доступность в светлой и тёмной темах, офлайн-режим, критический CSS и LCP). Красный `site-checks` блокирует деплой: job `deploy` в `pages.yml` стартует только после успешного `checks` (`needs: checks`).

Workflow `pages` сам пересобирает индексы, sitemap, feed, SEO-разметку, поисковый индекс и снимок истории GitHub прямо перед публикацией `_site/` (включая ежедневный запуск по расписанию), поэтому боты больше не коммитят в защищённую `main`; `backup` раз в неделю складывает полную копию репозитория (`git bundle`) в артефакт workflow; `link-check` раз в неделю проверяет ключевые URL сайта и внешние ссылки; `notify` открывает/обновляет issue при сбое деплоя или сборки в main и публикует еженедельный дайджест изменений. Для крупных правок процесс — ветка → PR → зелёный `site-checks` и `design-gates` → merge; локально перед пушем: `node scripts/build-site-artifact.js` и `npm run check` (см. `AGENTS.md` §6).

## Launch-ролик

Покадровый 18-секундный ролик платформы: [`assets/media/launch-18s.mp4`](assets/media/launch-18s.mp4), постер [`assets/media/launch-poster.jpg`](assets/media/launch-poster.jpg), субтитры [`assets/media/launch-18s.vtt`](assets/media/launch-18s.vtt). Исходник и сториборд — в [`docs/design-evidence/launch/`](docs/design-evidence/launch/), пересборка: `node scripts/build-launch-video.js` (Playwright + ffmpeg).

<video controls preload="none" poster="/assets/media/launch-poster.jpg" width="1280" height="720">
  <source src="/assets/media/launch-18s.mp4" type="video/mp4">
  <track kind="subtitles" src="/assets/media/launch-18s.vtt" srclang="ru" label="Русский">
</video>

## Лицензия

- Код, скрипты и конфигурация — MIT, см. [`LICENSE`](LICENSE).
- Тексты, учебные материалы, изображения и оформление — CC BY-NC-SA 4.0, см. [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md).

## Контакты

- GitHub: <https://github.com/ItsLiventsev>
- Сайт: <https://itsliventsev.github.io/>
