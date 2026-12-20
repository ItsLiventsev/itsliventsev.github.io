# M4 · Деплой

## Как было и как стало

| | До v15 | После v15 |
|---|---|---|
| Сборка | не требуется: статика в корне | не требуется: та же статика |
| Публикация | legacy «Deploy from a branch»: `main`, `/`, встроенный `pages build and deployment` | GitHub Actions `.github/workflows/pages.yml`: `actions/configure-pages` → `actions/upload-pages-artifact` → `actions/deploy-pages` |
| Права workflow | — | `contents: read`, `pages: write`, `id-token: write`; environment `github-pages`; concurrency `pages` |
| Триггеры | push в `main` | push в `main`, `workflow_dispatch` |
| Источник Pages | `build_type: legacy`, `main /` | `build_type: workflow` (переключено через `PUT /repos/ItsLiventsev/itsliventsev.github.io/pages`) |

Версии actions сверены со стартер-шаблоном `actions/starter-workflows` → `pages/static.yml` (GitHub API,
20.12.2026): `actions/checkout@v4`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`
(артефакт — корень репозитория, `path: '.'`), `actions/deploy-pages@v5`. На 20.12.2026 у actions есть
более новые мажоры (checkout v7.0.1, configure-pages v6.0.0, upload-pages-artifact v5.0.1,
deploy-pages v5.0.1), но выбран официальный набор из стартера — он гарантированно совместим с фичами
Pages и не ломает `pages: write`/`id-token: write`.

## Ход публикации

1. Ветка `redesign/2026-v15` (worktree от `main` 81c7554) → коммит `51ab689`, merge `origin/main`
   (`0333f9a`, автоматический снимок активности) → `272e3fb`.
2. PR #171 `redesign/2026-v15 → main` создан и слит через GitHub API: merge-коммит `67df136`.
3. Push в `main` запустил: `site-checks` (id 50647960905), `Deploy static site to Pages` (id 50647960909),
   `activity` (50647960895, success), `post-index` (50647960932, success).
4. `PUT /pages {"build_type":"workflow"}` — ответ без тела (204), повторный `GET /pages`: `build_type: workflow`,
   `status: built`, `html_url: https://itsliventsev.github.io/`.
5. `Deploy static site to Pages` (50647960909): `completed / success`; шаги `Setup Pages`, `Upload artifact`,
   `Deploy to GitHub Pages` — success. Deployment `8707362693` на `67df136` создан от `github-actions`.

## Проверка живого сайта

Прямой `curl https://itsliventsev.github.io/` из окружения сборки недоступен (исходящий HTTPS к
`*.github.io` блокируется: ошибка TLS 35), поэтому живость подтверждена по GitHub API: job `deploy-pages`
завершён успешно, Pages `build_type: workflow`, `status: built`, деплой привязан к `67df136`.
После публикации этого отчёта (коммит в `main`) workflow перезапускается автоматически.

## Откат

- Вернуть прежнюю модель: `PUT /pages {"build_type":"legacy"}` — сайт снова собирается из ветки `main`.
- Или откатить коммит слияния `git revert -m 1 67df136` и запушить в `main`.

## Что осталось за пределами отчёта

- `site-checks` на `main` — длинный job (статический `verify` + jsdom + Chromium); локально все те же
  шаги пройдены (см. `40-qa-report.md`), результат на GitHub виден во вкладке Actions PR #171 и в
  истории `main`.
- Проверка внешних учебных ссылок (тренажёры, сетевой диск, buildin.ai, Яндекс Доска) — недоступна из
  окружения; ссылки перенесены с прежней главной без изменений.
