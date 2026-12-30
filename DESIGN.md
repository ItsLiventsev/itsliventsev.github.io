# DESIGN.md — карта дизайн-системы

Короткая точка входа. Полный контракт и правила — в существующих документах:

- `DESIGN_SYSTEM.md` — слои, базовые элементы, типографика, доступность, правила изменений.
- `design-code.json` — машиночитаемый контракт: токены, классы, компоненты, рамки allowed/forbidden.
- `docs/design-code.md` — расшифровка контракта для людей и агентов.
- `tokens.json` — единственный источник значений токенов `--hn-*` (светлая и тёмная темы).
  Генератор: `node scripts/build-tokens.js --write`, проверка: `node scripts/build-tokens.js --check`.
  Блоки `:root` и `html[data-theme="dark"]` в `assets/home-v19.css` перезаписываются из `tokens.json`.
- `TASTE.md` — вкус и референсы: что берём и чего не делаем.
- `docs/baseline/` — снимок «до»: токены, WCAG-пары, инвентарь компонентов (фаза 0); зеркало для Dembrandt — `.dembrandt/`.
- `.dembrandt/` — baseline-снимок токенов/WCAG/компонентов для drift-гейта; обновляется `node scripts/dembrandt-drift.js --approve`.

Быстрые проверки дизайн-кода:

```bash
node scripts/build-tokens.js --check
node scripts/test-palette.js
node scripts/test-design-code.js
node scripts/test-design-doc.js
node scripts/test-css-layers.js
node scripts/test-css-split.js
node scripts/test-performance-budgets.js
```
