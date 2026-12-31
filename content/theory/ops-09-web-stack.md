# Веб-стек, Docker и reverse proxy

*Серверная лаборатория · фаза 02 Сделать · 3 ч · 150 неткоинов*

## Зачем
Упаковать приложение в контейнер и выставить его в интернет через reverse proxy (nginx).

## История и контекст
Две технологии, которые встречаются в этой работе, появились из разных проблем. **nginx** написал Игорь Сысоев в 2002–2004 годах, когда работал системным администратором: классический Apache в то время выделял отдельный процесс или поток на соединение и плохо справлялся с тысячами одновременных клиентов (эту проблему называют C10K). nginx построен вокруг событийной модели (event-driven), которая держит десятки тысяч соединений в небольшом объёме памяти; первая публичная версия вышла в 2004 году, ветка 1.0 — в 2011-м. Сегодня nginx — не только веб-сервер, но и самый распространённый reverse proxy (обратный прокси).

**Docker** появился в 2013 году: Соломон Хайкс (Solomon Hykes) показал его на конференции PyCon в марте 2013-го, а компания dotCloud вскоре переименовалась в Docker. Идея контейнеров не нова — chroot появился ещё в 1979 году, FreeBSD jails в 2000-м, cgroups и namespaces в Linux — в 2006–2008 годах (cgroups разработаны инженерами Google). Docker сделал контейнеры массовыми за счёт простого образа (image), слоёв и реестра (Docker Hub). В 2014 году вышла версия 1.0, а инструмент Fig (позже Docker Compose) позволил описывать несколько контейнеров одним файлом и поднимать их одной командой.

Проблему связка решает такую: приложение со всеми зависимостями собирается в образ и одинаково запускается на ноутбуке и на сервере; наружу смотрит только nginx, который принимает HTTPS и проксирует запросы к приложению по внутренней сети. Это даёт единый вход для шифрования, ограничения методов, балансировки и простого обновления сертификатов.

## Определение
Docker — runtime контейнеров; image (лекало) → container (запуск); port mapping host:container (8080:80); volumes; compose — оркестрация нескольких контейнеров. Reverse proxy — nginx перед backend; настройки: `upstream`, `location /`, SSL. HTTPS — через Let's Encrypt (certbot в nginx).

Разберём термины до механики. **Контейнер** — это изолированный процесс Linux, которому ядро через **namespaces** даёт собственное представление о сети, процессах, файловой системе, а через **cgroups** — лимиты CPU/RAM. **Образ (image)** — неизменяемый набор слоёв (layers) поверх минимальной базы (например, `nginx:alpine` — nginx на Alpine Linux, ~25–50 МБ); слои кэшируются, поэтому пересборка меняет только изменившийся слой. **Dockerfile** описывает сборку образа; **registry** (Docker Hub) хранит образы.

**Порт-маппинг** `8080:80` означает: слушать порт 8080 на хосте и передавать соединения на порт 80 внутри контейнера. Внутри контейнера приложение должно слушать `0.0.0.0`, а не `127.0.0.1`, иначе снаружи его не видно; при этом публиковать порт лучше только на `127.0.0.1:8080:80` — тогда доступ идёт лишь через nginx на той же машине. **Volume (том)** — хранилище, живущее вне контейнера: без него данные внутри контейнера исчезают при пересоздании. **Docker Compose** — YAML-файл с сервисами, сетями и томами; сервисы видят друг друга по имени сервиса (встроенный DNS Docker).

**Reverse proxy (обратный прокси)** — сервер, который принимает HTTP(S) от клиентов и перенаправляет их во внутренние приложения; в отличие от «прямого» прокси, он защищает не клиента, а сервер. nginx умеет терминацию TLS (расшифровывает HTTPS на границе), сжатие, буферизацию, балансировку между несколькими `upstream`-серверами. **Let's Encrypt** (запущен в 2015 году как некоммерческий центр сертификации) выдаёт бесплатные сертификаты по протоколу ACME; утилита **certbot** получает и автоматически обновляет их (сертификаты живут 90 дней).

## Ключевые люди / стандарты
- Игорь Сысоев — автор nginx (2002–2004, первая публичная версия 2004; nginx 1.0 — 2011); nginx Software / NGINX Inc. (основана в 2011, с 2019 входит в F5).
- Соломон Хайкс (Solomon Hykes) и команда dotCloud — Docker (2013); открытый исходный код с марта 2013, Docker 1.0 в июне 2014; compose-идея — Fig (Orchard Labs, 2014).
- Let's Encrypt (ISRG, 2015) и certbot (EFF) — ACME-сертификаты; протокол ACME — RFC 8555 (2019).
- Стандарты: HTTP/1.1 (RFC 7230–7235, 2014; новая нумерация RFC 9110–9114, 2022), HTTP/2 (RFC 7540, 2015), TLS 1.3 (RFC 8446, 2018), OCI image format (2017).

## Как работает
1. **Установить Docker**: `apt install docker.io docker-compose` (или официальный пакет с docs.docker.com). Проверка: `docker version`, `docker info`, `systemctl status docker`.
2. **Проверочный запуск**: `docker run -d --name web -p 8080:80 nginx` → `curl http://localhost:8080` → страница «Welcome to nginx!». `docker ps` (запущенные), `docker logs web`, `docker rm -f web` (удалить). `-d` — в фоне, `--name` — имя, `-p` — порт.
3. **docker-compose.yml**:
```
services:
  nginx:
    image: nginx:alpine
    ports: ["80:80", "443:443"]
  app:
    image: myapp:1.0
    expose: ["8080"]
```
Разница `ports` и `expose`: `ports` публикует порт на хост (и в мир), `expose` открывает порт только внутри сети Docker — именно так app остаётся недоступным снаружи, а nginx видит его по имени `app`.
4. **Reverse proxy**: конфиг nginx в `/etc/nginx/conf.d/site.conf`:
```
upstream app_backend { server app:8080; }
server {
  listen 80;
  server_name example.com;
  location / { proxy_pass http://app_backend; proxy_set_header Host $host;
               proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
               proxy_set_header X-Forwarded-Proto $scheme; }
}
```
Заголовки `Host` и `X-Forwarded-*` нужны, чтобы приложение знало реальное имя сайта, IP клиента и схему (http/https) — без них редиректы и логи будут «внутренними». nginx в публичный IP:80/443, app — только внутри.
5. **SSL**: `certbot --nginx -d example.com` → сертификаты в `/etc/letsencrypt/live/...`, nginx переключится на 443. После изменений: `nginx -t` (проверка синтаксиса, перед reload!), `systemctl reload nginx` или `nginx -s reload` — перезагрузка без обрыва соединений. Автопродление: таймер `certbot.timer` (дважды в день), тест `certbot renew --dry-run`.
6. **Проверка**: `curl -I https://example.com/health` → 200; `docker compose ps`; `docker compose logs -f nginx`; `ss -tlnp | grep -E ':80|:443'` — порт приложения наружу не слушается.

Поясняющий пример: если `curl http://localhost:8080` из шага 2 работает, а `curl http://localhost` — «Connection refused», значит nginx не запущен на хосте или не применился конфиг; `nginx -t` покажет ошибку синтаксиса с номером строки. А если 502 Bad Gateway — nginx работает, но `proxy_pass` не может достучаться до `app:8080`: проверяются имя сервиса в compose, `expose` и что контейнер app жив (`docker compose ps`).

## Формулы / числа
- Mapping `8080:80` — запись: хост:контейнер
- `nginx -t` — проверка конфига
- Сертификат Let's Encrypt: срок 90 дней, продление за 30 дней до истечения (таймер certbot — 2 раза в сутки)
- Образ `nginx:alpine` ~25–50 МБ против ~190 МБ `nginx:latest` на Debian — экономия на трафике и диске
- `proxy_read_timeout` по умолчанию 60 с — долгие запросы нужно увеличивать явно

## Частые ошибки
1. Открыт 80/443 напрямую до app — без nginx
2. Не привязали nginx к «безопасной» IP (127.0.0.1:8080)
3. Не настроили restart policy (`--restart always`)
4. Не привязали volume — контейнеры не переживают restart
5. SSL без reverse proxy

Дополнение: 6. забыть `nginx -t` перед reload — синтаксическая ошибка роняет конфиг; 7. `proxy_pass` с завершающим `/` меняет путь (тонкость: `location /api/ { proxy_pass http://app:8080/; }` срезает `/api/`), поэтому путь проверяют.

## Worked example
2 контейнера: `nginx` (reverse proxy) и `app` (Node.js). `docker-compose up -d`. Nginx слушает 80/443, `app` не открыт. Health check: `curl https://example.com/health` → 200.

## Хотелки (реализация)
> Пожелания к сайту; реализуются на этапе сборки.

<!-- MODEL: docker-compose stack — кликаешь по контейнерам, видишь port mapping, volumes и сеть; переключатель «наружу открыт / только внутри» -->
<!-- MODEL: интерактивный конструктор nginx-конфига — выбираешь upstream, домен, SSL, добавляются директивы; кнопка «nginx -t» показывает результат проверки и ошибки -->
<!-- MODEL: «до/после reverse proxy» — схема: слева клиент → app:8080 напрямую (риски), справа клиент → HTTPS 443 → nginx → app:8080 (плюсы), переключатель анимирует трафик -->
<!-- MODEL: симулятор кода ответа — выбери причину (неверный proxy_pass, упавший app, не тот порт, нет сертификата) и увидишь 502/503/404/SSL-ошибку -->
<!-- AI-IMAGE: схема «клиент → nginx (443, TLS) → app:8080 в контейнере», с подписью Docker-сети и volume, плоский стиль, русские подписи -->
<!-- CHECK: чек-лист запуска: nginx слушает 80/443 ✔; SSL ✔; restart policy ✔; порт до app не открыт ✔; `nginx -t` ✔; volume для данных ✔ -->

<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: одна проверка в конце темы («Проверьте себя»), мини-игра на пары, «Объясните своими словами», возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- MODEL: docker-compose stack — кликаешь по контейнерам, видишь port mapping и volumes -->
<!-- TABLE --> Docker commands: docker run, docker ps, docker logs, docker stop, docker-compose.yml
<!-- AI-IMAGE: схема «nginx → app контейнеры» -->
<!-- CHECK: nginx слушает 80/443 ✔; SSL ✔; restart policy ✔; порт до app не открыт ✔ -->

## Источники
1. [docker.com — how to use the official nginx image](https://www.docker.com/blog/how-to-use-the-official-nginx-docker-image)
2. [dev.to — reverse proxy with nginx and docker-compose](https://dev.to/domysee/setting-up-a-reverse-proxy-with-nginx-and-docker-compose-29jg)
3. [timeweb.cloud — Nginx Proxy Manager](https://timeweb.cloud/tutorials/network-security/nginx-proxy-manager-nastroika-ispolzovanie)
4. [nubes.ru — nginx/Docker/config](https://nubes.ru/blog/articles/nginx)
5. [docs.docker.com — Docker overview](https://docs.docker.com/get-started/docker-overview/)
6. [nginx.org — документация nginx (рус.)](https://nginx.org/ru/docs/)
7. [nginx.org — ngx_http_proxy_module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)
8. [Википедия — Docker](https://en.wikipedia.org/wiki/Docker_(software)) и [Википедия — nginx](https://en.wikipedia.org/wiki/Nginx)

## Проверочная таблица
| Термин | Значение | Проверка |
|---|---|---|
| image / container | лекало → запущенный экземпляр | `docker images`, `docker ps` |
| port mapping | хост:контейнер | `-p 127.0.0.1:8080:80` |
| volume | постоянное хранилище | `docker volume ls` |
| reverse proxy | nginx перед app | `proxy_pass`, `nginx -t` |
| TLS/ACME | сертификат HTTPS | `certbot --nginx`, `renew --dry-run` |
