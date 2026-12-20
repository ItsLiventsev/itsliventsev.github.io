# M4 · QA-отчёт v15 «Конспект»

Окружение: Windows, Node 24, Edge (Chromium) через Playwright, jsdom 30, axe-core 4.10, Lighthouse 12.6.
Серверы: plain `http://127.0.0.1:8010` (python http.server) и gzip `http://127.0.0.1:8080` (локальный
node-сервер) — оба раздают рабочую копию `redesign/2026-v15`.

## Статические проверки (все — зелёные)

`audit-html.py` (171 страница, 0 ошибок, 0 битых ссылок) · `build-search-index.py --check` (151 запись) ·
`build-related.js --check` (62 страницы, 45 связей) · `build-related-css.js --check` ·
`build-critical-css.js --check` · `test-critical-knowledge.js` (43 заметки) · `build-materials.js --check`
(30 тем) · `regression-static.js` (**5015 passed, 0 failed**) · `runtime-smoke.js` · `test-service-worker.js`
(v57) · `test-palette.js` · `test-stats.js` · `test-design-doc.js` (100 классов) · `test-css-layers.js`
(144 селектора, 0 конфликтов) · `test-css-split.js` (81/92) · `test-head.js` (153 страницы) ·
`build-asset-tokens.js --check` (1278 ссылок) · `build-knowledge.js --check` (43) · `build-seo.js --check`
(151) · `test-sitemap.js` (151 URL) · `test-seo.js` (297 JSON-LD) · `build-lab-static.js --check` (39) ·
`build-stand-catalog.js --check` (3) · `seo-audit.py --quiet`.

## jsdom и браузер (Chromium/Edge, headless)

`test-activity`, `test-search` (ленивый `search.js` подключён в тесте так же, как его грузит оболочка),
`test-reading`, `test-catalog`, `test-materials-unified`, `test-glossary`, `test-theme`, `test-tabbar`
(таббар «Обзор/Практика/Материалы/Проекты/Ещё») — OK.
`browser-offline`, `browser-smoke`, `browser-critical` (1440/390 × 2 темы + noscript), `browser-lcp`,
`browser-reading`, `browser-faq`, `AUDIT_STRICT=1 audit-classes` (0 классов без правил) — OK.
`browser-a11y`: **154 страницы светлой темы + 154 тёмной, блокирующих нарушений 0, советов 0**.

## Lighthouse (mobile, gzip-сервер, главная)

| Метрика | Порог | Было (v14) | Стало (v15) |
|---|---|---|---|
| Performance | ≥ 90 | 94 | **97** |
| Accessibility | 100 | 100 | **100** |
| Best Practices | ≥ 95 | 100 | **100** |
| SEO | 100 | 100 | **100** |
| LCP / TBT / CLS | — | 2,5 с / 170 мс / 0,008 | **1,8 с / 161 мс / 0** |

Первая волна v15 дала Accessibility 99 из-за `aria-allowed-role` у `<article role="listitem">` в
`feed.js`; элемент заменён на `<div role="listitem">`, повторный прогон — 100. Lighthouse — лабораторная
оценка на локальном gzip-сервере, не полевое измерение.

## Вес (gzip, 1366 px)

| Страница | HTML | CSS | JS | Шрифты | Итого | Было |
|---|---:|---:|---:|---:|---:|---:|
| `/` | 11,7 | 29,2 | 19,6 | 53,4 | **128,3 КБ** | 217,7 |
| `/projects.html` | 4,1 | 25,8 | 15,7 | 53,4 | 103,9 | 169,6 |
| `/blog.html` | 15,7 | 32,2 | 16,4 | 53,4 | 122,6 | 183,9 |
| `/stands/index.html` | 4,9 | 46,8 | 12,8 | 53,4 | 122,9 | 184,2 |
| `/blog/kn-vlan.html` | 11,2 | 32,2 | 13,5 | 53,4 | 112,5 | 224,2 |

Бюджеты: шрифты **53,4 КБ ≤ 150 КБ** (2 файла) — выполнено; HTML ≤ 50 КБ (макс. 44,5 КБ) — выполнено;
CSS ≤ 50 КБ gzip (макс. 46,8 КБ) — выполнено; JS ≤ 15 КБ — **не выполнено на главной (19,6 КБ) и
каталогах (15,7–16,4 КБ)**: `shell.js` 12,5 КБ + `catalog.js` 2,6 / `feed.js` 4,4 + `home-reading.js` 1,8.
Дальнейшее сокращение — вынос `catalog.js`/`feed.js` в ленивые модули (не сделано в этой итерации).

## Чек-лист приёмки

- [x] Статика на GitHub Pages, контент и навигация без JS (проверено `browser-critical` с выключенным JS).
- [x] Шрифты: 2 файла, 53,4 КБ, локально, OFL сохранён.
- [x] HTML ≤ 50 КБ, CSS ≤ 50 КБ gzip.
- [ ] JS ≤ 15 КБ gzip на страницу — на главной и каталогах превышение 0,7–4,6 КБ (см. выше).
- [x] Lighthouse mobile: 97 / 100 / 100 / 100.
- [x] WCAG 2.2 AA: axe 154+154 прогона без блокирующих; контраст пар — `test-palette`.
- [x] Меню ≤ 5 пунктов + отдельное действие «Связаться».
- [x] Один акцент (глина), без эмодзи, без стекла и фиолетовых градиентов; светлая и тёмная темы.
- [x] JSON-LD (297 блоков), sitemap (151), robots, `favicon.ico`, RSS.
- [x] Workflow Pages (`configure-pages` + `upload-pages-artifact` + `deploy-pages`).
- [x] Артефакты `redesign/00…41` и `redesign/content/*.md`.
- [x] Факты и URL не выдуманы: новые тексты собраны из существующих страниц; внешние ссылки перенесены без изменений.
- [ ] Внешние учебные ссылки (тренажёры, диск, buildin.ai, Яндекс Доска) не проверялись сетью — доступ к внешним хостам из окружения ограничен.
- OG-карточки остались в вёрстке v14 (см. `20-implementation-report.md`).
