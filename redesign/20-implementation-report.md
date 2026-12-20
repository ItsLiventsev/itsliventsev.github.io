# M2 · Отчёт о реализации v15 «Конспект»

Ветка `redesign/2026-v15` (worktree от `main` 81c7554). Все изменения — в статике сайта, сборка
`node scripts/build-all.js` воспроизводит результат.

## Что изменено

| Файл | Изменение |
|---|---|
| `assets/tokens.css` | v15: один Golos Text (2 `@font-face` вместо 7), системный моно, база 16 px, радиусы 3/6/10/12/14, плоские тени, `--u-grid`, заголовок героя `clamp(2.5rem,5.8vw,4.5rem)` |
| `assets/base.css` | клетчатый фон, шапка без пилюли, плоские ссылки меню с глиняным подчёркиванием, `.ui-nav-cta`, кикер без плашки, глиняное поле `.ui-pagehead`, удалены `.ui-emoji` и его анимации, радиусы кнопок/таббара |
| `assets/pages.css` | герой — плоский лист с глиняным полем (без градиента), `em` без курсива/анимации, `.home-about`, цитата без курсива, `u-hero-pop` удалён, ответ FAQ 17 px |
| `assets/home.css` | удалён `.checks-grid`, исправлен лишний `}` (дефект синтаксиса), добавлены `.edu-grid/.edu-card/.edu-lede/.edu-list/.edu-refs/.edu-note/.edu-arrow` |
| `index.html` | 9 эмодзи удалены; `#checks` удалён (CI-фраза — в журнале); `#resources` заменён на `#education` (5 ссылок студентам, 4 преподавателям, 6 внешних баз); герой: роль в кикере, `руками,` в `em`, CTA «Открыть практику» + «Связаться»; «О себе» — 2 абзаца; подвал без Literata |
| `assets/shell.js` | меню 5 пунктов + полный список разделов в шторке, `.ui-nav-cta` «Связаться», таббар «Материалы», поиск вынесен в ленивый загрузчик |
| `assets/search.js` | новый ленивый модуль палитры поиска (диалог, индекс, команды, опечатки) |
| `assets/feed.js` | `article role="listitem"` → `div role="listitem"` (Lighthouse `aria-allowed-role`) |
| `sw.js` | кэш v57, прекеш: `search.js`, `favicon.ico`; удалены Literata/JetBrains |
| `assets/fonts/` | удалены 5 woff2 и 2 OFL; остались Golos Text ×2 + OFL-Golos-Text.txt |
| `favicon.ico`, `assets/favicon.svg`, `icon-192/512.png`, `apple-touch-icon.png` | фавикон в палитре v15; `favicon.ico` добавлен в корень и во все `<head>` |
| 170 HTML | прелоад только Golos; ссылка `favicon.ico`; критические стили пересобраны |
| `.github/workflows/pages.yml` | новый workflow публикации через `configure-pages` + `upload-pages-artifact` + `deploy-pages` |
| `DESIGN_SYSTEM.md`, `docs/design-system.md`, `docs/motion.md`, `AGENTS.md` | переписаны под v15 |
| `scripts/regression-static.js`, `test-search.js`, `test-tabbar.js`, `browser-smoke.js`, `browser-critical.js` | контракты обновлены под новую систему (шрифты, секция `#education`, таббар, ленивый поиск, фавикон) |
| `redesign/*` | артефакты M0–M4 |

## Бюджеты (gzip, 1366 px, локальный gzip-сервер)

| Страница | Было: HTML/CSS/JS/шрифты/итого | Стало |
|---|---|---|
| `/` | 11,5 / 28,8 / 22,5 / 143,2 / 217,7 КБ | 11,7 / 29,2 / 19,6 / 53,4 / **128,3 КБ** |
| `/projects.html` | 4,1 / 25,6 / 18,6 / 116,8 | 4,1 / 25,8 / 15,7 / 53,4 / 103,9 |
| `/blog.html` | 15,7 / 32,1 / 19,3 / 116,8 | 15,7 / 32,2 / 16,4 / 53,4 / 122,6 |
| `/stands/index.html` | 4,9 / 46,8 / 15,7 / 116,8 | 4,9 / 46,8 / 12,8 / 53,4 / 122,9 |
| `/blog/kn-vlan.html` | 11,2 / 32,1 / 16,4 / 164,5 | 11,2 / 32,2 / 13,5 / 53,4 / 112,5 |

- Шрифты: **53,4 КБ** ≤ 150 КБ (7 файлов → 2). CSS: максимум 46,8 КБ ≤ 50 КБ. HTML: максимум 44,5 КБ ≤ 50 КБ.
- JS: `shell.js` 12,5 КБ gz (было 15,4); `search.js` 5,1 КБ gz грузится только по действию.
  На домашней странице с `feed.js` + `home-reading.js` — **19,6 КБ gz**, на каталогах с `catalog.js`
  — 15,7–16,4 КБ. **Исключение:** цель «JS ≤ 15 КБ на страницу» не достигнута на главной и
  каталогах (превышение 0,7–4,6 КБ); на стендах, заметках, статьях — в пределах цели.

## Исключения и известные ограничения

- OG-карточки (`assets/og*.png/svg`) остались в вёрстке v14 (Literata на картинке): пересборка
  требует `@resvg/resvg-js` и шрифтов, которых нет в окружении; на вес страниц не влияют.
- `docs/design-book-2026.md`, `docs/research-2026-trends.md`, `QA_REPORT.md` — исторические
  документы v14, оставлены как летопись; актуальное описание — `DESIGN_SYSTEM.md` и `redesign/`.
- `scripts/build-og.js` всё ещё ссылается на Literata/JetBrains для OG (см. выше).
