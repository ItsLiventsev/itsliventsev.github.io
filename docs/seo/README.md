# SEO-раздел: что где лежит

| Файл | Назначение |
| --- | --- |
| `page-map.csv` | карта маршрутов (генерируется, не править руками) |
| `structured-data-templates.md` | шаблоны JSON-LD: Person, BlogPosting, LearningResource, Quiz, DefinedTermSet |

## Пересобрать карту

```bash
python3 scripts/seo-audit.py          # сводка + page-map.csv
python3 scripts/seo-audit.py --quiet  # только CSV (для CI)
```

Шесть чисел, за которыми стоит следить: индексируемые маршруты, сироты,
«тонкие» страницы, длины title/description, битый JSON-LD, страницы вне sitemap.
Конвейер сборки SEO описан в `docs/seo.md`.
