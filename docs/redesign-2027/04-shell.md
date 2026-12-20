# 04 · Оболочка и шаблоны: что изменено и чем проверено

## Оболочка (`assets/shell.js`)

- `navItems`: Обзор / Практика / Объяснения / Материалы / Проекты — ровно
  пять; «О себе» ушло на отдельную страницу `/about.html` (подвал и шторка).
- Таббар: Обзор / Практика / Объяснения / База / Ещё; `morePaths` включает
  `/projects.html`, `/about.html` и служебные маршруты — активный пункт
  горит на всех пяти секциях (`test-tabbar`).
- Крошки: слаги `explainers`, `podseti`, `dhcp-dora`, `put-paketa`,
  `tag-8021q`, `tablitsa-marshrutov`; guard `!main.querySelector('.ui-crumbs')`
  не даёт собрать вторые крошки, если они уже в шаблоне.
- Иконка пунктов — `nodes` (добавлен в `assets/icons.svg`).
- Поиск: `[data-ui-search-open]` → `openSearch` (тот же якорь, что и раньше).
- Прогресс: `initSpaceProgress()` читает `data-space-progress` /
  `data-works-total`, пишет `--p`, `data-progress-ready="true"` и подписи
  «N из M» / «прогресс считается в браузере». Контракт — в DESIGN_SYSTEM §3.16.

## Страницы

| Страница | Что сделано |
|---|---|
| `index.html` | hero с `.home-roles` (три входа), полоса прогресса, секция `#explainers`, `#materials`, `#projects` (включая группу «Свои проекты»), `#experience`, блок «О себе» → `/about.html`, футер v17, маркеры `CRITICAL:START/END` |
| `about.html` | новый: профиль def-list, стек-чипы, педагогика, контакты; подтверждён `test-css-split` (семейная проверка home/cases не сработала) |
| `projects.html` | три группы (`practice` 5, `case` 2, `own` 2), чипы `data-catalog-filter` включая `own`; `test-catalog` зелёный |
| 117 футеров | «О себе» и «Объяснения» добавлены вручную и в шаблоны `build-knowledge.js` / `build-materials.js`; офисные `st-footer` служебного nav не имеют — править нечего |
| `stands/glossary.html` | секция «Полка повторения» (этап 6, см. 06) |

## Уроки css-split (почему три селектора переехали в pages.css)

Семейная проверка `home.css` / `cases.css` = `classUsers` из CSS × классы
страниц и скриптов. Перенесены в `pages.css`:

1. `.home .ui-section` — селектор встречается глобально;
2. `.home-hero` — узел из `shell.js` (токены shell.js участвуют в classUsers);
3. `.index-list` — использовался в `about.html`, который `home.css` не линкует.

Правило зафиксировано в DESIGN_SYSTEM §7 и в этом протоколе: в
`home.css` / `cases.css` не класть селекторы, встречающиеся глобально
или в `shell.js`.

## Ворота этапа

| Проверка | Результат |
|---|---|
| `node scripts/build-all.js` | ✅ BUILD:0 |
| `node scripts/regression-static.js` | ✅ 5194 / 0 |
| `node scripts/test-tabbar.js` | ✅ |
| `node scripts/test-css-split.js` | ✅ |
| `node scripts/test-head.js` | ✅ 157 |
| `python3 scripts/audit-html.py` | ✅ 0 дублей id, 0 страниц без h1 |
| `npm run check` | ✅ (1314 ссылок, SEO 156+, JSON-LD, sitemap) |
