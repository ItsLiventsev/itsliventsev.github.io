# Локальный Dembrandt-аналог (2026-12-30)

Внешний Dembrandt CLI недоступен в окружении (npm EPERM/ECONNRESET), поэтому проверка
выполнена локальным скриптом `scripts/dembrandt-local.js` без сети и внешних зависимостей.

| Проверка | Результат |
|---|---:|
| Токенов в `tokens.json` | light: 146, dark: 47 |
| Объявлений `--hn-*` в CSS ядра | light: 116, dark: 47 |
| Листьев DTCG | 146, совпало значений: 292 |
| Расхождений с baseline | 0 |
| Расхождений CSS ↔ tokens.json | 0 |
| Off-token (DTCG ↔ tokens.json) | 0 |
| **max-off-token** | **0** |

## Дрейфы

Нет: CSS, tokens.json и baseline совпадают.

## Off-token

Нет: DTCG-выгрузка соответствует tokens.json.
