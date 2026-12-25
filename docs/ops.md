# Эксплуатация и ограничения хостинга

Короткая памятка: что сайт умеет на GitHub Pages, чего не умеет, как это обходится
и куда смотреть при инциденте.

## Ограничения GitHub Pages

- **Кэш:** Pages отдаёт все файлы с `Cache-Control: max-age=600` (10 минут); настроить
  `immutable` или отдельные сроки нельзя. Основное смягчение — `?v=<хеш>` у ссылок на
  CSS/JS (штамп `scripts/build-asset-tokens.js`): при изменении файла меняется URL и браузер
  тянет новую версию сразу. Шрифты и изображения без `?v=` перепроверяются каждые 10 минут
  (ETag → 304).
- **Сжатие:** только gzip, Brotli не поддерживается.
- **Заголовки:** собственные HTTP-заголовки (`CSP`, `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) на Pages задать нельзя,
  файл `_headers` Pages игнорирует. Компенсация в разметке: `<meta name="referrer"
  content="strict-origin-when-cross-origin">` и `<meta http-equiv="Content-Security-Policy">`
  на каждой странице (генерирует `scripts/build-seo.js` сразу после `<meta charset>`).
  CSP считается на страницу: `script-src 'self'` + sha256 всех исполняемых инлайн-скриптов
  (у inline-обработчиков — `'unsafe-hashes'`), `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: https://itsliventsev.github.io`, `connect-src 'self'
  https://api.github.com https://github.com https://raw.githubusercontent.com`.
  Через meta не работают `frame-ancestors` и `report-uri`; `X-Content-Type-Options`,
  `Permissions-Policy` остаются недоступны до переезда на хостинг с заголовками. Сторонних
  скриптов и рантайм-зависимостей нет, пользовательские данные в админке/стендах
  санитайзятся.
- **Редиректы:** серверных 301 нет; legacy-адреса (`blog.html`, `explainers.html`,
  `projects/glossary.html`) отдают 200 с `meta refresh`, `canonical` и `noindex, follow`.

Если понадобятся длинный `immutable`-кэш, Brotli и настоящие заголовки — это отдельное
решение о переезде на хостинг с `_headers` (Cloudflare Pages / Netlify), вне репозитория.

## Мониторинг

- **Link-check:** workflow `link-check` (`.github/workflows/link-check.yml`) раз в неделю
  запускает `scripts/link-check.js`: ключевые URL прода (главная, практика, статьи, проекты,
  словарь, объяснения, карта сайта, «О себе») и внешние ссылки из HTML-страниц. Отчёт
  сохраняется артефактом; при ошибке создаётся issue с меткой `ops` (если доступно) и шаг
  падает.
- **Уведомления:** включите в GitHub Settings → Notifications письма о падениях workflow
  (Actions → Watch → Custom → Failed workflows), иначе еженедельный отчёт можно не заметить.
- **Внешний uptime-чек:** по желанию — бесплатный внешний мониторинг на `/` и
  `/stands/index.html` (например, UptimeRobot), настраивается вне репозитория.
- **Аналитика:** серверной аналитики и cookie нет; подтверждение в Яндекс.Вебмастере —
  `yandex_*.html` в корне. При добавлении счётчика учесть политику обработки данных.

## Инциденты и откат

- Откат деплоя, восстановление из `git bundle`, проверка после отката — в
  [`runbook-rollback.md`](runbook-rollback.md).
- Автокоммиты (`activity`, `post-index`) не запускают `push`-триггер Pages, поэтому
  `pages.yml` слушает `workflow_run` завершения этих workflow; ручной запуск деплоя —
  Actions → `Deploy static site to Pages` → Run workflow.
- Красный `site-checks` блокирует деплой: job `deploy` зависит от `checks`.

## Пороги роста

- Полный axe-прогон по всем страницам в двух темах идёт одним job (~15 минут): при росте
  числа страниц свыше ~200 — разбить на матрицу по разделам.
- Рантайм-кэш service worker ограничен (`MAX_RUNTIME_ENTRIES` в `sw.js`); при росте числа
  страниц/ассетов проверить лимит и размеры кэша.
- Поисковый индекс (`assets/search-index.json`): при > 500 записей проверить размер и
  подумать о ленивой загрузке по разделам.
- При > 200 страниц — разнести `browser-a11y.js` и `audit-classes.js` на части.

## Локальные проверки

- Полный статический набор: `npm run test:static` (требуется Python 3 и Node 22).
- `npm run check` — быстрые контракты (регрессия, версии ассетов, SEO, sitemap/лента).
- Сборка артефакта для Pages: `node scripts/build-site-artifact.js` → `_site/`.
