# Baseline дизайн-кода · фаза 0

Дата снимка: 2026-12-30. Репозиторий: `itsliventsev.github.io`, коммит `f487d6e`.
Снимок «до» для плана развития дизайн-кода. Код страниц не менялся (кроме генератора токенов в фазе 1).

## Что внутри

| Файл | Что содержит |
|---|---|
| `tokens.json` | Снимок токенов `--hn-*`: светлая (66) и тёмная (39) темы из `assets/home-v19.css` |
| `wcag.json` | 88 пар «текст/фон» и «контрол/фон»: 0 провалов, минимальный текстовый контраст 4.78:1, контролов — 3.42:1 |
| `components.json` | Инвентарь: 18 активных CSS-слоёв, 2102 уникальных класса, 164 HTML-страницы, топ-префиксы и ключевые семейства |
| `screenshots` | 48 скриншотов: 6 страниц × ширины 360/390/768/1024/1280/1440; 390 и 1440 — в светлой и тёмной темах. Лежат в `../baseline/screenshots` (вне репозитория, чтобы не раздувать git) |
| `screenshots.json` | Манифест скриншотов и метрик: overflow, высота документа, шрифт/размер h1, цвета body |

## Замеры

- CSS: 19 файлов, 586 386 байт raw (~573 КБ). Самый большой — `course-app.css` 139 520 байт (6003 строки).
- Gzip CSS по страницам: главная — 27 КБ (лимит плана 35 КБ), максимум — 51 КБ (`stands/netlab/index.html`, лимит 60 КБ).
  Бюджеты сырых размеров — `tests/performance-budgets.json` — проходят (`Performance budgets OK: 159 страниц в 11 классах`).
- `!important`: 50 вхождений, все служебные (`[hidden]`, `prefers-reduced-motion`, короткая смена темы) — разрешены контрактом `DESIGN_SYSTEM.md`.
- Hex вне объявлений токенов: ядро `home-v19.css` — 2 значения в правиле `.hn-badge--new` (исправлено в фазе 1); в страничных слоях остаются дублирующие блоки токенов (`articles.css`, `projects.css`) и локальные палитры (`ai.css`, `course-app.css`, `netlab.css`, `global-search.css`).
- `:focus-visible`: есть во всех ключевых слоях, кроме `about-v19.css` и `course-hub.css` (в работе фазы 1).

## Dembrandt

Попытка установить `dembrandt` из npm не удалась: реестр `registry.npmjs.org` недоступен из сети (таймауты, `ECONNRESET`).
Эквивалентный снимок сделан собственным скриптом `scripts/baseline-audit.js` по тем же осям: токены, WCAG-пары,
инвентарь классов/слоёв. При появлении доступа Dembrandt можно запустить так:

```bash
npx dembrandt . --crawl 5 --dtcg --wcag --dark-mode --mobile --save-output
```

## Как воспроизвести

```bash
node scripts/baseline-audit.js                 # tokens.json, wcag.json, components.json
node scripts/serve.js 8018 --bind 127.0.0.1    # сервер для скриншотов
node baseline/capture-screenshots.js           # скрипт лежит рядом со скриншотами (вне репо)
node scripts/test-performance-budgets.js
```
