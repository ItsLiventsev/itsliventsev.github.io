# Launch-ролик и сториборд

18-секундный ролик платформы, собранный покадрово без внешнего видеоредактора:

- видео: `assets/media/launch-18s.mp4` — 1280×720, 10 fps, 180 кадров, H.264, без звука;
- постер: `assets/media/launch-poster.jpg`;
- титульный кадр: `assets/media/launch-title.jpg`;
- субтитры: `assets/media/launch-18s.vtt`;
- сториборд-исходник: `storyboard.json` + `storyboard.tpl` в этой папке (шаблон вне проверяемых страниц сайта).

## Встраивание

```html
<video controls preload="none" poster="/assets/media/launch-poster.jpg" width="1280" height="720">
  <source src="/assets/media/launch-18s.mp4" type="video/mp4">
  <track kind="subtitles" src="/assets/media/launch-18s.vtt" srclang="ru" label="Русский">
</video>
```

## Пересборка

```bash
node scripts/build-launch-video.js
```

Скрипт поднимает локальный `scripts/serve.js`, подставляет `storyboard.json` в `storyboard.tpl`, открывает шаблон в Playwright, снимает 180 кадров через `window.renderFrame(t)` и кодирует их `ffmpeg` (H.264, `+faststart`). Нужны установленные Playwright/Chromium и `ffmpeg` в `PATH` или переменной `FFMPEG`.

## Сцены

| Время | Сцена | Тезис |
|---|---|---|
| 0–3 с | `hello` | платформа и портфолио в одном месте |
| 3–6 с | `works` | 41 работа в трёх лабораториях |
| 6–9 с | `theory` | 42 темы, словарь и проверка себя |
| 9–12 с | `system` | токены, Motion 2.0 и доступность |
| 12–15 с | `search` | прогресс v2 и поиск Ctrl+K |
| 15–18 с | `cta` | `itsliventsev.github.io` |

Все параметры сцен и субтитры синхронизированы через `storyboard.json` и `assets/media/launch-18s.vtt`.
