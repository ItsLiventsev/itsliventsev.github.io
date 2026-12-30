# Baseline дизайн-кода · 31.12.2026

Снято с локальной сборки `main` на коммите `a961b41` перед работами Platform 2.0.

## Состав

- `measurements.json` — 48 кадров: 8 шаблонов × 6 ширин (360, 390, 768, 1024, 1440, 1920), высоты, переполнение, заголовки, ошибки JS.
- `screens/` — верхние экраны (PNG, viewport) для визуального сравнения до/после.
- `top-20-pages.json` — отчёт `scripts/report-page-weight.js`: CSS/JS/inline gzip по всем 161 странице; 61 страница > 60 КБ gzip суммарно; топ-1 `stands/dhcp-alt.html` — 117.3 КБ (CSS 45.5 + JS 71.8).
- `dembrandt/` — снимок `.dembrandt/` (tokens, wcag, components), `tokens-and-wcag/` — `docs/baseline/`.
- `class-map.md` — в `docs/design-evidence/class-map.md` (вне baseline, рядом).

## Ключевые числа на 31.12.2026

| Метрика | Значение |
|---|---:|
| HTML-страниц | 167 (161 после исключения редиректов/yandex в отчёте) |
| Страниц > 60 КБ gzip (CSS+JS+inline) | 61 |
| Главная, CSS+JS+inline gzip | 35.9 КБ |
| `stands/dhcp-alt.html` | 117.3 КБ (CSS 45.5, JS 71.8) |
| Подключений `course-widgets.css` | 51 страница |
| UI-переполнения на 8×6 кадрах | 0 |
| Ошибки JS на baseline-кадрах | 0 |

## Примечание о Dembrandt

Локальный `dembrandt` CLI не установлен в зависимостях проекта; baseline зафиксирован существующим `.dembrandt/`-снимком и `scripts/dembrandt-drift.js` (tokens/WCAG/components), плюс собственный Playwright baseline. Подключение настоящего CLI (`--tokens`) запланировано в фазе 6 как отдельный гейт; до этого отчёт остаётся воспроизводимым без внешней сети.
