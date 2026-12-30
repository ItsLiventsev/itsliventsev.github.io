# Движение интерфейса

Актуальная система движения живёт в активных слоях из `design-code.json`:
`assets/home-v19.css`, `assets/ui-components.css`, `assets/global-search.css`,
`assets/articles.css`, `assets/projects.css`, `assets/feed.css`, `assets/materials.css`,
`assets/explainers.css`, `assets/course.css`, `assets/ai.css`, `assets/formulyar.css`,
`assets/admin-v19.css` и в `assets/home-v19.js`.

## Шкала Motion 2.0

Токены объявлены в `tokens.json` (группа reference, префикс `--hn-motion-*`):

| Токен | Значение | Где применять |
|---|---:|---|
| `--hn-motion-press` | 120 ms | нажатие, `:active` |
| `--hn-motion-hover` | 160 ms | hover/focus-подсветка |
| `--hn-motion-popover` | 200 ms | popover/dropdown/tooltip |
| `--hn-motion-dialog` | 240 ms | диалог, панель поиска |
| `--hn-motion-sheet` | 320 ms | мобильный bottom sheet, drawer |
| `--hn-motion-reveal` | 400 ms | появление секций по IntersectionObserver |
| `--hn-motion-count` | 700 ms | счётчики/числа при изменении значения |
| `--hn-motion-scene` | 1100 ms | крупные сцены, только без reduced-motion |

Правила:

- анимируются `transform`, `opacity`, цвет, тень и `clip-path`; раскладка не пересчитывается;
- отклик интерфейса — не дольше 320 ms; 700/1100 ms — только числа и крупные сцены;
- `prefers-reduced-motion: reduce` отключает декоративные переходы и анимации;
- бесконечные циклы допустимы только как индикатор статуса и останавливаются вне экрана/в скрытой вкладке;
- View Transitions включены осознанно: `@view-transition { navigation: auto; }` и `hn-vt-in/out` в `home-v19.css` работают как progressive enhancement и отключаются при `prefers-reduced-motion`;
- новые компоненты используют `--hn-motion-*`; в старых страничных слоях остаются исторические длительности 120–320 ms (и длиннее в декоративных сценах) — их миграция запланирована в фазе 6 и контролируется отчётом `docs/design-evidence/`.

Устаревшие `tokens.css`, `base.css`, `pages.css`, `knowledge.css` и `shell.js` удалены вместе со старой шкалой `--u-dur-*`.
