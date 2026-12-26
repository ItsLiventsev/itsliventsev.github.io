# Движение интерфейса

Актуальная система движения живёт в активных слоях из `design-code.json`:
`assets/home-v19.css` (ядро, шапка, кнопки, мобильное меню, reveal),
`assets/articles.css`, `assets/projects.css`, `assets/feed.css`,
`assets/materials.css`, `assets/explainers.css`, `assets/course.css`,
`assets/ai.css`, `assets/admin-v19.css` и в `assets/home-v19.js`.

Базовые правила:

- анимируются `transform`, `opacity` и цвет; раскладка не пересчитывается;
- длительности — 120–320 ms (`--hn-ease` и медиа-ветки домашнего слоя),
  декоративные циклы сцен отключаются при `prefers-reduced-motion: reduce`;
- появление секций идёт через `IntersectionObserver` в `home-v19.js` и не
  меняет прозрачность текста до прохождения проверки контраста;
- view transitions сознательно не включены;
- любое новое число сначала описывается в `docs/design-code.md` и активном
  CSS-слое, затем проверяется `scripts/regression-static.js`.

Устаревшие `tokens.css`, `base.css`, `pages.css`, `knowledge.css` и `shell.js`
удалены вместе со старой шкалой `--u-dur-*`; исторические значения остались
только в `docs/redesign-2027/`.
