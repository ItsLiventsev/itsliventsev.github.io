# Откат сайта и восстановление из резервной копии

Runbook для инцидентов на `itsliventsev.github.io`: неудачный деплой, массовая ошибка в контенте,
потеря файлов или нежелательная правка в `main`.

## Что уже есть

- Прод публикуется workflow `pages.yml` из артефакта `_site/` (сборка `scripts/build-site-artifact.js`).
  Перед деплоем `pages.yml` вызывает `site-checks.yml` (job `checks`); если проверки красные,
  `deploy` не запускается.
- Каждый деплой — отдельный запуск workflow, поэтому прод легко откатить к предыдущему
  состоянию через историю git.
- `backup.yml` раз в неделю (и по кнопке `workflow_dispatch`) собирает полный слепок репозитория
  `git bundle` и прикладывает его к запуску как артефакт `repo-bundle` (хранится 90 дней).

## 1. Быстрый откат неудачного деплоя

1. Откройте вкладку Actions → `Deploy static site to Pages` и найдите последний зелёный запуск до
   инцидента.
2. Откатите контент к его коммиту одним из способов:
   - **через revert (безопасно, история сохраняется):**
     ```bash
     git revert --no-commit <bad_sha>
     git commit -m "revert: откат <bad_sha>"
     git push origin main
     ```
   - **через возврат файлов:** `git checkout <good_sha> -- <файлы>`, затем коммит и push.
3. Дождитесь зелёных `site-checks` и нового запуска `pages`. Прод обновится из `main`.

`push --force` в `main` не использовать: он переписывает историю и не оставляет следа для отката.

Если деплой сломан, а коммит уже в `main`: Actions → `Deploy static site to Pages` → откройте
последний **успешный** запуск → `Re-run all jobs` (или `Settings → Pages → передеплой` после
ручного запуска workflow). После этого проверьте прод по ключевым URL. Три шага отката:
(1) `git revert <commit>` (или revert merge) → push → дождаться `pages.yml`;
(2) сломанный деплой → Re-run последнего успешного `Deploy static site to Pages`;
(3) контент — восстановить из бэкапа (`backup.yml`, `git bundle`), см. разделы ниже.
Версия и история значимых изменений — в [`CHANGELOG.md`](../CHANGELOG.md).

## 2. Полное восстановление из резервной копии

1. Скачайте артефакт `repo-bundle` последнего зелёного запуска `backup` (Actions → backup → Artifacts).
2. Проверьте копию восстановлением в отдельную папку:
   ```bash
   git clone repo.bundle restore-check
   cd restore-check
   git log -1 --oneline
   ```
3. Если копия читается, восстановите нужную ветку:
   ```bash
   git clone --branch main repo.bundle site-restored
   cd site-restored
   git remote add origin https://github.com/ItsLiventsev/itsliventsev.github.io.git
   git push origin main
   ```
4. Прогоните проверки из `README.md` (`node scripts/regression-static.js`,
   `node scripts/test-stats.js`) и убедитесь, что `Deploy static site to Pages` зелёный.

## 3. Резервная копия вне GitHub и вне рабочей машины

Артефакт `repo-bundle` хранится на GitHub, поэтому по требованию после инцидента нужна копия ещё
и вне GitHub: раз в неделю владелец скачивает последний `repo.bundle` и кладёт его в личное
хранилище (внешний диск / облако). Проверка — тем же `git clone repo.bundle restore-check`.

## 4. Проверка после отката

- [ ] `site-checks` на `main` зелёный;
- [ ] `Deploy static site to Pages` завершился успешно;
- [ ] открываются ключевые URL: `/`, `/stands/`, `/projects.html`, `/articles.html`;
- [ ] в `assets/data/activity.json` дата не старше суток (иначе запустите `activity` вручную).
