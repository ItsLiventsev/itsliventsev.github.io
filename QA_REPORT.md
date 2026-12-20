# QA-отчёт · 2026-12-19

Актуальное состояние после итераций v14 «Практикум» (Фазы 0–2). Предыдущая версия отчёта
(v13 «Витрина», 3 ноября 2026) описывала 76 страниц и 1487 утверждений и заменена.

---

## 1. Итог

| Область | Результат |
|---|---|
| Структура HTML (`scripts/audit-html.py`) | **171 страница** (173 HTML-файла минус 2 `yandex_*.html`): 0 ошибок структуры, 0 дублей `id` внутри страницы, 0 битых ссылок, у каждой ровно один `h1` |
| Состав сайта | 153 контентные страницы, 17 редиректов-заглушек, 2 служебных `yandex_*.html`, `assets/offline.html`; `sitemap.xml` — 152 URL; поисковый индекс — 151 запись |
| Статическая регрессия (`scripts/regression-static.js`) | **4787 passed, 0 failed** |
| Мост «теория ↔ практика» | `build-related --check`: 62 страницы, 45 связей; `build-related-css --check` — OK |
| База знаний и материалы | 43 заметки, 6 страниц рубрик, 30 тем материалов; `build-knowledge --check`, `build-materials --check`, `test-critical-knowledge` (43 страницы), `build-lab-static --check` (39 работ), `build-stand-catalog --check` (3 каталога) — OK |
| SEO и целостность данных | `build-seo --check` (151 страница + sitemap/feed), `test-seo` (297 блоков JSON-LD), `test-sitemap`, `test-head` (153 страницы), `build-asset-tokens --check` (1279 ссылок) — OK |
| Доступность | CI `browser-a11y`: axe (WCAG 2.0/2.1/2.2 A/AA) на контентных страницах в светлой и тёмной темах — 0 блокирующих; `test-palette` — все пары ≥ 4.5:1 |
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
`test-materials-unified`, `test-glossary`, `test-theme`, `test-tabbar`,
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

---

## 6. Редизайн v14 «Сигнал» (2026-12-20)

Глубокая переработка дизайна по референсам 2026 года: editorial-минимализм с кинетикой на токенах.
Палитра сознательно сохранена (тёплая бумага `#efeee9`, белые карточки, глиняный акцент `#a8391d`,
тёмная пара прежняя) — `test-palette`, `test-head` и RGB-ожидания журнала в `browser-smoke` не
менялись. Команда: советник (концепция), тренд-скаут (`docs/research-2026-trends.md`), аудитор
контрактов (`docs/redesign-constraints.md`), дизайн-бук (`docs/design-book-2026.md`), редактор
(тексты), лидер (внедрение и проверки).

**Что изменилось**

1. **Токены v14 «Сигнал»** (`assets/tokens.css`): добавлены `--u-fs-hero`, `--u-fs-display`,
   `--u-lh-hero`, `--u-ls-hero`, `--u-shadow-hard`, `--u-dur-4`, `--u-dur-5`, `--u-ease-out`,
   `--u-ease-spring`; шкала `--u-dur-1…3` (120/200/320 ms) и все цвета — без изменений; усилена
   обложка раздела `--u-fs-page-title`.
2. **Базовый слой** (`assets/base.css`): точечная бумажная фактура фона на `color-mix` токенов,
   кикеры `.ui-eyebrow` стали моно-чипами, добавлен `.ui-emoji` (декоративный эмодзи-акцент),
   заголовки разделов крупнее и плотнее, наклон эмодзи при hover — всё под
   `prefers-reduced-motion` (view transitions в итоге оставлены выключенными: Chromium пишет их
   отмену в консоль, а `browser-smoke` требует пустую консоль).
3. **Главная** (`index.html`, `assets/pages.css`, `assets/home.css`): плакатный `h1` с курсивом
   Literata и тёплым ореолом героя, каскадное появление первого экрана (transform-only, стаггер
   60 ms), асимметричные bento-плитки «Трёх пространств» (7/5/12), «Проверок» (`.checks-grid`, 2×2)
   и «С чего начать» (1.35fr · 1fr · 1fr · 1.15fr), жёсткая тень ключевых плиток на hover.
4. **Тексты**: новый голос «инженер объясняет коллеге» — `h1` «Учу сети и системы руками, не
   слайдами», короткий лид, обновлённые подписи; числа и регекс `test-stats` сохранены.
5. **Эмодзи**: девять декоративных акцентов в кикерах/заголовках внутри
   `<span class="ui-emoji" aria-hidden="true">`; навигация, кнопки и метаданные — без эмодзи.
6. **Документация**: `DESIGN_SYSTEM.md` → v14, `docs/motion.md`, `docs/design-system.md`,
   `AGENTS.md` §3; новые `docs/design-book-2026.md`, `docs/research-2026-trends.md`,
   `docs/redesign-constraints.md`; кэш service worker поднят в `sw.js`.

**Проверки (локально, Windows)**

- `regression-static.js` — **4802 passed, 0 failed**; `test-design-doc.js` — 100 классов;
  `test-palette.js`, `test-css-layers.js` (144 селектора, 0 конфликтов), `test-css-split.js`
  (81/92), `test-head.js`, `test-stats.js`, `runtime-smoke.js`, `test-service-worker.js` — OK.
- `build-all.js` → `build-critical-css --check`, `test-critical-knowledge` (43 страницы),
  `build-related --check`, `build-related-css --check`, `build-knowledge --check`,
  `build-seo --check`, `test-sitemap`, `test-seo`, `build-asset-tokens --check` (1278 ссылок),
  `build-materials --check`, `build-lab-static --check`, `build-stand-catalog --check`,
  `audit-html.py` (171 страница, 0 ошибок), `build-search-index.py --check` (151 запись) — OK.
- Браузерные проверки (axe в двух темах, smoke 360/390, browser-critical, LCP) — CI `site-checks`
  **#181** на `b9ead2e`: **success**, все шаги `verify` пройдены
  (<https://github.com/ItsLiventsev/itsliventsev.github.io/actions/runs/50543156301>). Первый прогон
  #180 на `6ed6ca6` упал на `browser-smoke`: Chromium писал в консоль отмену `@view-transition` —
  правило убрано. LCP-наблюдения (не блокируют): главная 1124 → 1196 мс (1440) и 1124 → 1184 мс
  (390), в пределах шума.

---

## 7. Редизайн v16 «Станция» (2026-12-20)

Полная смена дизайн-системы: тёплая бумага и глина заменены холодной OKLCH-палитрой.
Светлая тема — `--u-paper oklch(0.95 0.01 230)`, поверхность `oklch(1 0 0)`, чернила
`oklch(0.22 0.03 250)`, единственный акцент — бирюзовый сигнал `oklch(0.47 0.14 200)` (`#007079`);
тёмная — приборная панель `oklch(0.17 0.02 250)`, поверхности `oklch(0.22 0.025 250)`, акцент
`oklch(0.80 0.14 190)` (`#00dad2`). Клетчатая бумажная фактура удалена из `base.css`,
критический CSS главной пересобран.

- **Контраст посчитан, а не заявлен**: `scripts/lib/color.js` (oklch→linear sRGB→WCAG),
  `scripts/test-palette.js` переписан под OKLCH; по расчёту подобраны `--u-faint` (0.52 / 0.64)
  и `--u-inverse-muted` в тёмной теме (0.46).
- **Синхронизация**: `theme-color` и инлайн-скрипт темы в 173 HTML и генераторах, `admin.js`,
  `shell.js`, favicon, OG-SVG и `build-og.js`; `sw.js` → новая версия кэша (номер живёт только там).
- **Проверки**: `test-head.js`, `test-theme.js`, `regression-static.js`, `browser-smoke.js`
  переведены на OKLCH-строки и нормализацию чисел (`0.20 → 0.2`).
- **Документация**: `DESIGN_SYSTEM.md` → v16 «Станция», `docs/design-system.md` → v16, `AGENTS.md` §3.

**Проверки (локально, Windows)**
- `regression-static.js` — **5015 passed, 0 failed**; `test-palette.js` OK (accent 5.09 / 10.86,
  ink 14.98 / 16.06); `test-head.js` — 153 страницы; `test-css-layers.js` 144/0;
  `test-css-split.js` 81/92; `test-design-doc.js` — 100 классов; `test-stats.js`,
  `test-service-worker.js`, `test-sitemap.js`, `test-seo.js` (297 JSON-LD), `runtime-smoke.js`,
  `build-all.js` — OK.
- CI `site-checks` **#190** на `f2ebf63`: **success**
  (<https://github.com/ItsLiventsev/itsliventsev.github.io/actions/runs/50656625897>).
