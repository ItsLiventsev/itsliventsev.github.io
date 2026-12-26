# Локальный запуск и переносимость

Сайт — статический: его можно открыть с любого HTTP-сервера и собрать без
GitHub, токенов и внешних сервисов. Node и Python нужны только для сборки и
проверок; для простого просмотра готовых файлов достаточно статического сервера.

## Что установить

- Node.js 22+ (для сборки, тестов и `npm run serve`);
- Python 3 (для `build-search-index.py`, `audit-html.py`, `seo-audit.py`);
- для браузерных тестов — зависимости `npm ci` и браузеры Playwright:
  `npx playwright install chromium firefox webkit` (или `npx playwright install --with-deps ...` в Linux).

Версии инструментов зафиксированы в `package.json`, `package-lock.json` и
workflow; зависимости в рантайме сайта отсутствуют.

## Быстрый просмотр без сборки

Из корня репозитория:

```powershell
# вариант 1: встроенный скрипт (Node + Python, как в CI)
npm run serve
# вариант 2: любой статический сервер
python -m http.server 8000 --bind 127.0.0.1
# затем открыть http://127.0.0.1:8000/
```

`file://` подходит только для чтения отдельных страниц: service worker,
`fetch`, JSON-данные и локальное хранилище требуют `http://localhost` или
HTTPS. Полный сценарий проверяется через локальный сервер.

## Сборка и проверки

```bash
npm ci
node scripts/build-all.js          # пересобрать зависимые HTML, SEO, CSS-токены, поиск
node scripts/build-site-artifact.js # собрать чистый _site/ для хостинга
node scripts/check-clean-build.js  # проверить чистый клон и воспроизводимость
node scripts/test-global-search.js # DOM-тест поиска (нужен jsdom)
node scripts/test-performance-budgets.js # бюджеты CSS/JS по типам страниц
node scripts/test-base-path.js     # сборка и HTTP-раздача под /preview
npm run check                      # базовые статические проверки
```

Сборка под подпапку (исходники не меняются, переписывается только артефакт):

```bash
BASE_PATH=/preview SITE_ORIGIN=https://example.test node scripts/build-site-artifact.js
# PowerShell: $env:BASE_PATH='/preview'; $env:SITE_ORIGIN='https://example.test'; node scripts/build-site-artifact.js
```

Отдельные браузерные тесты ждут сервер на `BASE_URL` (по умолчанию
`http://127.0.0.1:8000`):

```bash
# терминал 1: сервер
python -m http.server 8000 --bind 127.0.0.1
# терминал 2: примеры
node scripts/browser-crossbrowser.js
node scripts/browser-visual.js
node scripts/browser-layout-audit.js
```

В CI используется `NODE_PATH` из `$RUNNER_TEMP/site-tests/node_modules`; локально
достаточно `NODE_PATH="$PWD/node_modules"` (Windows PowerShell:
`$env:NODE_PATH = "$PWD\node_modules"`).

## Сборка без GitHub

- `node scripts/build-all.js` читает данные из `assets/data/*.json` и локальных
  файлов; доступ в интернет не требуется.
- `admin.html` — необязательная панель: экспорт/импорт `feed.json` и локальная
  правка работают без токена; коммит через GitHub API требует fine-grained PAT,
  который хранится только в `sessionStorage` вкладки.
- Внешние данные активности (`activity.json`) и OG-карточки уже лежат в
  репозитории; обновляющие их workflow — удобство, а не зависимость сайта.

## Переносимость на другой хостинг

`_site/` — самодостаточный статический артефакт: его можно положить на nginx,
Caddy, S3/Cloudflare или открыть локальным сервером. Основные ограничения:

- внутренние ссылки, `site.webmanifest`, `sw.js`, поисковый индекс, данные ленты и `sitemap.xml` переписываются на этапе сборки артефакта. Задайте `BASE_PATH` (например `/preview`) и при необходимости `SITE_ORIGIN` (например `https://example.test`); исходники не меняются, а `canonical`, Open Graph и sitemap остаются абсолютными с новым origin и base-path. `node scripts/test-base-path.js` проверяет сборку и HTTP-раздачу под `/preview`;
- на GitHub Pages нет серверных заголовков и редиректов — всё, что можно,
  генерируется статически; 404 оформлен файлом `404.html`;
- сервис-воркер и офлайн работают на HTTPS и localhost, но не на `file://`.

## Что проверяет CI

`site-checks` запускает статические проверки, `test-design-code`, `test-csp`,
`check-clean-build`, кросс-браузерный smoke (Chromium, Firefox, WebKit),
визуальную регрессию, layout-аудит, axe-доступность и офлайн-проверку.
Локальный запуск этих же скриптов воспроизводит CI (кроме Linux-специфичных
различий рендеринга шрифтов, которые допускаются в визуальной регрессии).
