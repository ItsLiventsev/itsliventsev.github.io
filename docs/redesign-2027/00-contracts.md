# 00 · Карта контрактов (этап 0)

Источник: `AGENTS.md` §2. Контракты снимаются до правок и проверяются после
каждого этапа: нарушение = откат, а не спор. Ниже — рабочая выписка с
указанием файлов, которые держат каждый контракт.

## 1. URL постоянны

173 HTML-маршрута и якоря не переименовываются. Переезд — только
заглушка `<meta http-equiv="refresh">`, `noindex, follow` и канонический
адрес. Якоря главной (`#practice`, `#materials`, `#education`, `#activity`,
`#experience`, `#contact`, `#projects`) сохраняются и при новом скелете
страницы — на них ссылаются меню, подвал, поиск и внешние закладки.

Проверка: `scripts/test-sitemap.js`, `scripts/test-seo.js`,
`scripts/audit-html.py` (битые ссылки).

## 2. SEO-блоки генерируются

Между `<!-- SEO:AUTO:START -->` и `<!-- SEO:AUTO:END -->` правки руками
запрещены: их перезаписывают `scripts/build-seo.js` и `scripts/build-og.js`.

Проверка: `node scripts/build-seo.js --check`, `node scripts/test-seo.js`.

## 3. Хранилище обратно совместимо

Ключи и поля `localStorage` (`stands-profile`, `league-*`, `office-*`,
`ops-*`, `itsliventsev-theme`), JSON-бандлы и коды обмена (`ITS-LAB1…`,
`ITS-REV1…`) не меняются. Новые ключи (полка повторений) добавляются
с новым именем и не трогают старые.

Проверка: `scripts/runtime-smoke.js`, `scripts/browser-offline.js` (CI).

## 4. Service worker меняется в одном файле

Версия кэша и `PRECACHE` — только в `sw.js`. Номер в документации не
фиксируется.

Проверка: `node scripts/test-service-worker.js` (версию берёт из `sw.js`).

## 5. Сборка идёт через `build-all`

Порядок: related-css → материалы → заметки → офис → статика работ → мост →
каталоги → SEO → критический CSS → версии статики → поисковый индекс.

Проверка: `node scripts/build-all.js` и все `--check` в CI.

## 6. Общий слой не тянет лишнего

`pages.css` — общий; `knowledge.css` (`kn-*`) — только там, где есть классы;
`home.css` и `cases.css` — семейства; с редизайном добавляется
`explainers.css` (`ex-*`) по тому же контракту.

Проверка: `node scripts/test-css-split.js`, `node scripts/test-css-layers.js`.

## 7. Версия статики — хэш

Пути в шаблонах без `?v=`, штамп добавляет `scripts/lib/asset-version.js`.

Проверка: `node scripts/build-asset-tokens.js --check`.

## 8. Поисковый индекс только собирается

`python3 scripts/build-search-index.py` (+ `--check`).

## 9. Мост «теория ↔ практика» собирается

Связи в `assets/data/topics.json`, блоки между `RELATED:START/END`.

Проверка: `node scripts/build-related.js --check`.

## 10. Каталоги на одном контракте

`data-catalog-filter` / `data-catalog-tags` / `data-catalog-list` /
`data-catalog-status` / `data-catalog-empty` / `data-catalog-group`,
логика — `assets/catalog.js`. Свой фильтр в странице — регресс.

Проверка: `node scripts/regression-static.js`, `node scripts/test-catalog.js`.

## 11–12. Граф связей выведен · Кейс по одному шаблону

`blog/graph.html` — заглушка-редирект. Кейс: `section.esp-hero` →
`aside.case-facts` (четыре `.case-fact`) → `section.esp-section` →
`section#verdict` (три `.verdict-col`) → `section.case-outcome`.

## 13–14. Ноль зависимостей в рантайме · Работа без JS

jsdom/playwright/axe только в `scripts/`. Навигация и контент доступны без
скриптов; `.st-*` — осознанный no-JS фолбэк стенда.

## 15–16. Термины · Порядок разделов кабинета

«Трайб» — команда, «трайн» — поток. Порядок кабинета: 01 пропуск →
02 метрики → [доска] → роадмап → лента → обмен кодами → как это работает.

## 17. Документация сверяется с кодом

Каждый упомянутый `--u-*` существует в `tokens.css`; каждое «N ms» из
`docs/motion.md` есть в CSS или в счётных анимациях; reveal — через
`IntersectionObserver`.

Проверка: `node scripts/regression-static.js`,
`node scripts/test-design-doc.js`, `node scripts/test-palette.js`.

## 18. Карточка работы в роадмапе

Глиф маскота → заголовок → строка контекста `<p>` → полоса прогресса →
бейдж состояния и бейдж объёма.

## Контракты, добавленные переработкой

| # | Контракт | Проверка |
|---|---|---|
| Р1 | Число работ — 41 (15 + 10 + 16): `crew-ops.html` — служебный экран, не работа | `scripts/test-stats.js` |
| Р2 | Новые страницы (`about.html`, `explainers.html`, `explainers/*.html`) проходят те же per-page проверки, что и старые | `regression-static`, `test-head`, `audit-html`, `test-seo` |
| Р3 | Реестр `assets/data/explainers.json` — единственный источник списка моделей; каталог и главная читают его | `scripts/test-explainer.js` |
| Р4 | Каждая модель имеет учебный сценарий (цель, шаги, «что заметить»), no-JS-фолбэк и `prefers-reduced-motion` | `scripts/test-explainer.js` |
| Р5 | Новый слой `assets/explainers.css` подключается только на страницах с классами `ex-*` | `scripts/test-css-split.js` |
