# 05 · Интерактивные объяснения: модель, реестр, ворота

Первая пятёрка из плана редизайна закрыта целиком: «Путь пакета»,
«Подсети», «DHCP DORA», «Тег 802.1Q», «Таблица маршрутизации».

## Реестр моделей

| id | Тип | Страница | Врезки (работа → материал) |
|---|---|---|---|
| `podseti` | scrubber (range 8–30) | `/explainers/podseti.html` | `lab-ip-subnet` → `raschet-podsetey` |
| `dhcp-dora` | player (4 шага, 2200 мс) | `/explainers/dhcp-dora.html` | `dhcp-alt` → `dhcp` |
| `put-paketa` | stepper (4 узла) | `/explainers/put-paketa.html` | `lab-intervlan` → `model-osi` |
| `tag-8021q` | player (4 кадра) | `/explainers/tag-8021q.html` | `lab-vlan-cisco` → `vlan-i-trunk` |
| `tablitsa-marshrutov` | stepper (longest match) | `/explainers/tablitsa-marshrutov.html` | `lab-static-cisco` → `staticheskaya-marshrutizaciya` |

## Контракт

- Источник правды — `assets/data/explainers.json`; страницы пишет
  `scripts/build-explainers.js` → `explainers.html` + 5 моделей
  (6 записей, `--check` сверяет без записи).
- Вывод генератора обёрнут в `stamp()` (шаблон build-knowledge/build-office),
  сравнение — индексный `stripSeo()` (`indexOf` START/END, без regex):
  regex-вариант был дважды убит экранированием слэшей и возвращаться к нему нельзя.
- Слои: `assets/explainers.css` (в LAYERS после course), `assets/explainers.js`
  (~4 КБ, подключается только на страницах объяснений).
- Прогрессивное улучшение: управление в `hidden`, пока скрипт не поставил
  `data-ex-ready`; без JS видны цель, все шаги, таблица, квиз и ссылки.
- Активное состояние — только `data-active` / `aria-current`.
- Микро-испытания: `.ex-quiz` — два вопроса «Проверьте себя» у **каждой**
  модели (требование этапа 7); факт-счётчик битов/шагов в `data-*`.

## Врезки

- В работах: `<aside class="ex-embed">` перед `LAB:STATIC:END` + условный
  `<link rel="stylesheet" href="/assets/explainers.css">`.
- В материалах: директива `{{ex:<id>}}` (валидатор `{{[a-z0-9-]+` её
  пропускает — `match[1] === 'ex'`) + тот же условный link через
  `head({ extraCss })`. Страница без `ex-*` за слой не платит —
  обе стороны следит `test-css-split`.

## SEO и кэш

- `seoTitle` в JSON — для заголовков длиннее 60 («Таблица маршрутизации…»);
  description каталога ≤ 165 символов; после каждой перезаписи генератором —
  `build-seo` и `build-search-index` (правило подтверждено дважды).
- `sw.js`: номер кэша живёт только в этом файле (документация его не
  фиксирует — правило AGENTS §2); PRECACHE = about + explainers.html +
  5 моделей + explainers.css/js; `test-service-worker` зелёный.

## Ворота

| Проверка | Результат |
|---|---|
| `node scripts/build-explainers.js --check` | ✅ 6 страниц совпадают |
| `node scripts/test-explainer.js` | ✅ 123 проверки (каталог, модели, врезки, слой, «пятёрка обязательна») |
| `node scripts/test-css-split.js` / `css-layers` | ✅ |
| `node scripts/test-seo.js` / `test-sitemap` | ✅ 309 JSON-LD, 158 маршрутов |
| `node scripts/test-service-worker.js` | ✅ (версия кэша сверяется с `sw.js`) |
