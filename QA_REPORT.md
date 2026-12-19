# QA-отчёт · 2026-12-19

Актуальное состояние после итераций v14 «Практикум» (Фазы 0–2). Предыдущая версия отчёта
(v13 «Витрина», 3 ноября 2026) описывала 76 страниц и 1487 утверждений и заменена.

---

## 1. Итог

| Область | Результат |
|---|---|
| Структура HTML (`scripts/audit-html.py`) | **171 страница** (173 HTML-файла минус 2 `yandex_*.html`): 0 ошибок структуры, 0 дублей `id` внутри страницы, 0 битых ссылок, у каждой ровно один `h1` |
| Состав сайта | 153 контентные страницы, 17 редиректов-заглушек, 2 служебных `yandex_*.html`, `assets/offline.html`; `sitemap.xml` — 152 URL; поисковый индекс — 151 запись |
| Статическая регрессия (`scripts/regression-static.js`) | **4825 passed, 0 failed** |
| Мост «теория ↔ практика» | `build-related --check`: 62 страницы, 45 связей; `build-related-css --check` — OK |
| База знаний и материалы | 43 заметки, 6 страниц рубрик, 30 тем материалов; `build-knowledge --check`, `build-materials --check`, `test-critical-knowledge` (43 страницы), `build-lab-static --check` (39 работ), `build-stand-catalog --check` (3 каталога) — OK |
| SEO и целостность данных | `build-seo --check` (152 страницы + sitemap/feed), `test-seo` (295 блоков JSON-LD), `test-sitemap`, `test-head` (153 страницы), `build-asset-tokens --check` (1279 ссылок) — OK |
| Доступность | CI `browser-a11y`: axe (WCAG 2.0/2.1/2.2 A/AA) на контентных страницах в светлой и тёмной темах — 0 блокирующих; `test-palette` — все пары ≥ 4.5:1; контраст ссылки `.iter-strip-lede a` проверен в браузере: 9.08:1 (светлая тема) и 5.73:1 (тёмная) |
| Сервис-воркер и офлайн | `test-service-worker` — OK; CSS/JS версионируются хэшем содержимого (`scripts/lib/asset-version.js`), номер кэша живёт только в `sw.js` |
| Инлайновые стили / `!important` в разметке | 0 / 0 |

---

## 2. Последний зелёный CI

- **Запуск:** `site-checks` **#173** на коммите `a49cf9e`, job `verify` — **success**.
  Ссылка: <https://github.com/ItsLiventsev/itsliventsev.github.io/actions/runs/50525200011>
- **Шаги `verify`:** Static and service worker checks · Activity and real offline checks ·
  Browser interaction checks (`browser-critical`, `browser-lcp`, `browser-smoke`,
  `browser-reading`, `browser-faq`, `audit-classes`, `browser-a11y`) — все пройдены.
- После этого в `main` пришёл только служебный снимок `activity` (`91410a3`), который не запускает
  `site-checks`; содержимое сайта не менялось.

---

## 3. Локальная проверка на Windows

Окружение: Windows, GitHub Desktop 4.0.1, Node 24.22.3 (встроенный рантайм MultiTool),
Python 3.15.3. Проверки выполнялись на рабочей копии с CRLF — без отдельной LF-копии, потому что
`scripts/lib/read-text.js` нормализует переводы строк.

- `regression-static.js` — 4825 passed, 0 failed;
- `build-related --check`, `build-related-css --check`, `build-critical-css --check`, `build-seo --check`,
  `build-asset-tokens --check`, `build-knowledge --check`, `build-materials --check`,
  `build-lab-static --check`, `build-stand-catalog --check`, `test-critical-knowledge` — OK;
- `runtime-smoke`, `test-service-worker`, `test-palette`, `test-head`, `test-css-split`,
  `test-css-layers`, `test-design-doc`, `test-stats` — OK;
- `python scripts/audit-html.py` — 171 страница, 0 ошибок, 0 битых ссылок;
- `python scripts/build-search-index.py --check` — 151 запись совпадает с разметкой;
- `python scripts/seo-audit.py --quiet` — exit 0 (скрипт перезаписывает `docs/seo/page-map.csv`;
  артефакт в коммит не входил).

В CI дополнительно проходят jsdom-тесты (`test-activity`, `test-search`, `test-reading`, `test-catalog`,
`test-materials-unified`, `test-glossary`, `test-theme`, `test-iter-strip`, `test-tabbar`,
`browser-offline`) и браузерные проверки Chromium + axe.

---

## 4. Исправлено в итерациях v14 (2026-12-19)

1. **Контраст ссылки в ленте итераций.** `.iter-strip-lede a` получила `--u-inverse-accent`
   (hover — `--u-inverse-ink`): было 2.89:1 и 1.83:1, стало 9.08:1 и 5.73:1.
2. **Автопубликация `post-index`.** В workflow добавлен шаг `scripts/build-asset-tokens.js --write`;
   `scripts/lib/asset-version.js` считает хэш по LF-нормализованному содержимому; перештампованы
   31 страница `blog/materials/*.html` (154 ссылки).
3. **Аудит доступности.** `scripts/browser-a11y.js` больше не проверяет служебные `yandex_*.html`
   (у токенов подтверждения нет `<title>` и `lang`).
4. **Переносимость Windows.** Добавлены `.gitattributes` (`* text=auto eol=lf`), `.gitignore`
   (`.gigatool/`) и общий `scripts/lib/read-text.js`; на него переведены `regression-static.js`,
   `build-related*`, `build-critical-css.js`, `build-seo.js`, `build-lab-static.js`,
   `build-stand-catalog.js`, `test-critical-knowledge.js` и их lib-модули; `build-seo.js`
   нормализует разделители путей.

---

## 5. Ограничения проверки

- Lighthouse в этой итерации не запускался; оценки v13 (Performance 98–100 и т. п.) не перепроверены.
- Локальные браузерные тесты требуют `jsdom`, `playwright-core` и `axe-core` вне репозитория;
  здесь использованы результаты CI.
- `python scripts/seo-audit.py --quiet` перезаписывает `docs/seo/page-map.csv`; обновление артефакта —
  отдельная итерация.
- `assets/offline.html` не имеет `meta description` (служебная страница, в поисковый индекс не входит).
- `html { overflow-x: clip }` не используется: он прячет ошибки адаптива, а не решает их.
