# Карта классов → канонические компоненты (Interaction Kit)

- Дата: 31.12.2026
- Источник: `design-code.json` v1.2.0 → цель v2.0.0
- Правило: канонические классы — единственные базовые. Старые классы на время миграции получают алиас и дату удаления; новые страницы используют только канонические.

| Сейчас | Вхождений (HTML) | Канонический компонент | Стратегия |
|---|---:|---|---|
| `.btn`, `.btn--primary/secondary/ghost/danger`, `.btn--sm/lg/block` | ~1677 | `.btn` + модификаторы | База; расширить six states и `<button>`/`<a>` API |
| `.btn-primary`, `.btn-sm`, `.btn-danger` | 14 | `.btn .btn--primary`, `.btn .btn--sm`, `.btn .btn--danger` | Заменить в admin/старых фрагментах; алиасы на один релиз |
| `.prj-btn*`, `.prj-chip`, `.prj-iconbtn` | 7+ | `.btn`, `.chip`, `.icon-btn` | Заменить разметку на проектах |
| `.fd-chip`, `.fd-tag`, `.fd-tag-link`, `.fd-year-link` | 25+ | `.chip.chip--filter`, `.chip.chip--tag` | Поднять цели до 44 px, оставить `.fd-*` как обёртки раскладки |
| `.hn-chip` | 110 | `.chip` (алиас `.hn-chip`) | Оставить алиас; новые — `.chip` |
| `a-chip`, `a-chip-link`, `hub-chip` | 64+ | `.chip.chip--tag` | Мигрировать; CSS-алиасы |
| `ai-term-chip`, `ai-pill` | 37+ | `.chip.chip--filter`, `.badge` | Мигрировать; кнопки-термины — `.chip` |
| `.ex-quiz-opt`, `.hn-quiz-opt` | 672+5 | `.quiz-option` | Добавить `.quiz-option` + radio-семантику; старые классы сохранить для JS-стабов |
| `.ex-review-btn`, `.ex-read-btn` | 84+42 | `.btn .btn--ghost .btn--sm` | Мигрировать; `.ex-*` оставить только как data-hook |
| `.mt-save`, `.mt-unified`, `.mt-clear`, `.mt-work-link` | 25+ | `.btn .btn--sm`, `.btn .btn--ghost .btn--sm` | Мигрировать |
| `.nl-tool-btn`, `.nl-pal-btn`, `.nl-dock-tab` | 6+4+5 | `.btn`, `.segmented`, `.tabs` | Сетлаб: сегменты/табы |
| `.ai-pipe-btn`, `.ai-flow-btn`, `.ai-term-run/reset` | 5+5+7 | `.btn`, `.segmented`, `.chip` | ИИ-лаборатория |
| `.lg-tab` | 5 | `.tabs` | Лига: `role=tablist`, URL-state |
| `.fm-step-tab`, `.fm-step-arrow`, `.fm-seg-btn` | 4+8+2 | `.tabs`, `.icon-btn`, `.segmented` | Формуляр: общий shell, свои обёртки раскладки |
| `.admin-tab`, `.admin-seg`, `.admin-btngroup` | 1+3+3 | `.tabs`, `.segmented`, `.btn` | Админка |
| `.site-search-open` | JS | `.icon-btn` + явная кнопка поиска | Сделать частью разметки + текстовый лейбл на десктопе |
| `.hn-iconbtn`, `.hn-theme`, `.hn-menu-btn`, `.hn-home` | 356 | `.icon-btn` (алиас `.hn-iconbtn`) | Сохранить алиасы |
| `.card`, `.fd-card`, `.mt-card`, `.prj-card`, `.hub-card`, `.a-card` | 55+ | `.card` + `--media/--interactive/--stat` | Постепенно; карточки разделов — варианты `.card` |
| `.dialog`, `.drawer`, `.toast`, `.tooltip`, `.tooltip-wrap` | — | `.dialog`, `.drawer`, `.toast`, `.popover/.tooltip` | `ui-components.*` → общий оверлейный слой |
| `.field`, `.flat-input` | — | `.field` | Поля стендов и форм |
| `.table-wrap`, `.ex-table`, `.lab-static-table`, `.st-table`, `.lg-table`, `.sub-table` | 54+ | `.table-wrap > .table` | Единый scroll-контейнер |

## Дата удаления legacy-алиасов

После завершения фаз 2–3 (миграция HTML и JS) старые классы удаляются из CSS/HTML, кроме data-hook классов, используемых движками лабораторных (`lab-kit`, `ai-labs`, `ops-engine`). Каждая строка таблицы закрывается отдельным PR с проверкой скриншотов.
