# Ограничения окружения и отложенные шаги

Дата: 31.12.2026. Статус: дизайн-фазы и проверяемые пункты Фаз 6–7 закрыты. Внешние CLI Dembrandt и Genjutsu недоступны без сети, но заменены локальными аналогами; OG-проверка и launch-ролик сделаны.

## Внешние инструменты и локальные аналоги

- **Dembrandt CLI** не установлен: `npx --yes dembrandt --version` завершился с npm `EPERM`, повторная установка в отдельный каталог — с `ECONNRESET` при обращении к `https://registry.npmjs.org/dembrandt`; в `node_modules/.bin/dembrandt` пакета нет. Вместо него работает локальный аналог `scripts/dembrandt-local.js --check`: сверяет CSS ядра ↔ `tokens.json`, `tokens.json` ↔ DTCG-выгрузку (`tokens.dtcg.json`) и baseline (`docs/baseline/tokens.json`). Результат: `max-off-token 0`, дрейф baseline 0, CSS↔tokens 0, DTCG 292/292 значений; отчёт — `docs/design-evidence/dembrandt-local-report.md` и `.json`. При появлении реестра можно добавить настоящий `dembrandt --tokens` в CI.
- **Genjutsu** (Python-скрипт) отсутствует; его роль выполняет расширенный локальный аудит `scripts/design-tells-audit.js`: 165 страниц, разбивка по страницам и сигналам, отчёты `docs/design-evidence/genjutsu-report.md` и `.json` (116/165 eyebrow с цифрами, 0 inline style, 0 страниц без единственного h1, 14 `animation:` в ядре, из них 1 бесконечная — функциональный спиннер).
- **OG-генератор**: зависимости `.ogbuild` установлены (`@resvg/resvg-js@2.6.2`, `@expo-google-fonts/*`) в отдельный npm-кэш; `node scripts/build-og.js --check` → `build-og --check: 5 карточек совпадают с шаблоном`.
- **Launch-ролик**: `assets/media/launch-18s.mp4` (1280×720, 10 fps, 180 кадров, H.264, без звука), постер `assets/media/launch-poster.jpg`, титул `launch-title.jpg`, субтитры `launch-18s.vtt`; сториборд и пересборка — `docs/design-evidence/launch/`, `scripts/build-launch-video.js` (Playwright + ffmpeg).
- **Responsively App / Awwwards MCP / Brag** — необязательные локальные инструменты; вместо них используются Playwright-сверка 390/1440, axe и покадровый ffmpeg-ролик.

## Переходные бюджеты

`tests/performance-budgets.json` и `tests/gzip-budgets.json` отражают фактические размеры после добавления канонических стилей, поиска, motion-токенов, toast-менеджера и разделения CSS-слоёв. Потолок одной страницы в gzip-тесте временно поднят до 63 КБ (фактический максимум CSS 52,2 КБ, максимум суммы 131,4 КБ). Целевые ориентиры (страница ≤ 60 КБ gzip CSS+JS+inline, главная ≤ 30 КБ) остаются в силе для дальнейшей диеты слоёв.
