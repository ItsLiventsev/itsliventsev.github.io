# Дизайн-система — краткая справка

Актуальная версия — 19.4.0. Полное описание и правила:
[`DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md), машиночитаемый контракт —
[`design-code.json`](../design-code.json), расширенный регламент —
[`design-code.md`](design-code.md).

Канонический источник айдентики, токенов и шрифтов — `assets/home-v19.css`.
Остальные активные слои перечислены в `design-code.json.pageLayers` и только
раскладывают компоненты страниц. Старые `tokens.css`, `base.css`, `pages.css`,
`home.css`, `cases.css`, `knowledge.css`, `shell.js`, `search.js` и `knowledge.js`
удалены; в новых работах их использовать нельзя.

Коротко о правилах:

- три шрифта: Unbounded (бренд, числа, акценты), Golos Text (заголовки страниц,
  интерфейс и чтение), JetBrains Mono (код и метки);
- минимальный кегль 11 px, заголовки h1–h6 по порядку, один h1 на страницу;
- отступы кратны шагу 4–40 px, радиусы из шкалы `--hn-r-*`, фокус
  `outline-offset: 2px`, интерактивные цели не ниже 44 px;
- цвета и поверхности — только через `--hn-*`; акцент один на блок;
- движение — `transform`/`opacity`/цвет, 120–320 ms, с отключением по
  `prefers-reduced-motion`;
- глобальный поиск — `assets/global-search.js`, скролл-зацепки — `.hn-scroll`.

Движение интерфейса описано в [`motion.md`](motion.md); визуальные правила — в [`DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md) и [`design-code.json`](../design-code.json).
