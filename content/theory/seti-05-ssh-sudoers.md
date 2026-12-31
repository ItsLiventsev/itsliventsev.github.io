# SSH, sudoers и AAA

*Сетевая лаборатория · фаза 03 Проверить · 2 ч · 150 неткоинов*

## Зачем
Безопасный удалённый доступ к серверам — основа эксплуатации. Без AAA — нет аудита.

## История и контекст
До середины 1990-х удалённый доступ строили на telnet, rlogin и rsh: пароли и данные шли по сети открытым текстом. В 1995 году Тату Юлёнен (Tatu Ylönen) из Технологического университета Хельсинки, после серии перехватов паролей в университетской сети, выпустил SSH (Secure Shell) — бесплатную первую версию с шифрованием и аутентификацией. В 1996-м появился SSH-2 с более продуманным обменом ключей (Диффи — Хеллман) и новым транспортом; коммерческая SSH Communications Security была основана в 1995-м.

В 1999 году команда OpenBSD (Тео де Раад, Маркус Фридл, Нильс Провиос, Дэмиен Миллер и др.) взяла последнюю свободную версию SSH 1.2.12 и выпустила OpenSSH в составе OpenBSD 2.6 (декабрь 1999). Сегодня OpenSSH — эталонная реализация: его протокол описан в RFC 4250–4254 (январь 2006). Ed25519 (подпись, RFC 8032, 2017) пришёл в OpenSSH 6.5 (2014); в OpenSSH 8.8 (2021) отключили старый ssh-rsa (SHA-1). Порт 22 закреплён за SSH.

sudo появился раньше Linux: около 1980 года Боб Коггшелл (Bob Coggeshall) и Клифф Спенсер (Cliff Spencer) в Университете штата Нью-Йорк в Буффало написали «super-user do» для VAX-11/750 под 4.1BSD, чтобы давать администраторам ограниченные root-команды без обмена паролем root. В 1986-м Гарт Снайдер (Garth Snyder) доработал программу в CU-Boulder, а с 1994 года её сопровождает Тодд Миллер (Todd Miller); сейчас sudo — проект OpenBSD. Парадигма AAA (Authentication, Authorization, Accounting) оформилась в сетях доступа: TACACS (BBN, 1984) и RADIUS (Livingston, 1991; RFC 2865/2866, 2000) централизовали проверку, права и учёт сессий, а TACACS+ (Cisco, 1990-е; информационный RFC 8907, 2020) добавил шифрование всего обмена. В Linux с 1990-х работает PAM — модульный слой аутентификации (V. Samar, R. Schemers, 1995).

## Определение
SSH (Secure Shell) — криптографический протокол шифрованного оболочки. Ключи RSA/Ed25519 (пара). sudoers — файл `/etc/sudoers` с правилами прав доступа. AAA — Authentication / Authorization / Accounting.

Уточним границы. SSH — не только «терминал»: это протокол из трёх слоёв (RFC 4251): транспорт (шифрование, целостность, сжатие, серверная аутентификация по host key), пользовательская аутентификация (publickey, password, keyboard-interactive, gssapi, hostbased) и соединение (каналы: shell, exec, sftp, переадресация портов и X11). Асимметричная пара: закрытый ключ остаётся у клиента и подписывает данные, открытый кладётся на сервер в `~/.ssh/authorized_keys`. Сервер доказывает клиенту свою подлинность своим host key (проверка по `~/.ssh/known_hosts`, модель TOFU — trust on first use).

sudoers — не просто список: это грамматика «кто (User/Host) = от кого (Runas) и какие команды, с какими тегами». Теги: NOPASSWD/PASSWD, SETENV, LOG_INPUT. Правила можно класть в `/etc/sudoers.d/`; порядок — сверху вниз, последнее совпавшее побеждает; `%group` — группа, `ALL` — все, `!` — отрицание. Изменять файл можно только через `visudo` — он проверяет синтаксис до записи и блокирует файл, поэтому ошибка не приводит к потере доступа.

AAA (RFC 2989; термин из Cisco) — три функции: Authentication (кто ты), Authorization (что тебе можно), Accounting (что ты сделал и когда). RADIUS (RFC 2865) — UDP 1812/1813, шифрует пароль в атрибуте; TACACS+ — TCP 49, шифрует всё тело пакета и разделяет три функции; локальный AAA на Linux реализуют sudo, PAM, журналы auth.log/journald и auditd.

## Ключевые люди / технологии
- SSH — Tatu Ylönen (1995), SSH-2 (1996), протокол SSH-2 — RFC 4251–4254 (2006)
- OpenSSH — The OpenBSD Project (декабрь 1999); Ed25519 — RFC 8032 (2017), поддержка с OpenSSH 6.5 (2014)
- sudo — Bob Coggeshall, Cliff Spencer (SUNY Buffalo, ~1980); Todd Miller (с 1994); синтаксис sudoers (5)
- AAA — TACACS (1984, BBN), RADIUS (RFC 2865/2866, 2000), TACACS+ (Cisco; RFC 8907, 2020)
- PAM — V. Samar, R. Schemers (1995), модульная аутентификация Linux
- Kerberos — MIT, описан в RFC 1510 (1993), затем RFC 4120 (2005); билеты и SSO

## Как работает
1. Ключи: `ssh-keygen` → пара (public + private)
2. `~/.ssh/authorized_keys` — список публичных ключей
3. `~/.ssh/config` — aliases, port, user
4. Port 22 — дефолтный
5. sudoers: `visudo` (никогда не редактировать лично); `user ALL=(ALL:ALL) NOPASSWD: cmd`; Groups — `%sudo`
6. AAA: Cisco TACACS+/RADIUS — события сессии

**Механика подключения (что происходит на самом деле).**

1. Клиент открывает TCP 22.
2. Обмен версиями: сервер шлёт `SSH-2.0-OpenSSH_9.x`, клиент — свою.
3. KEXINIT: стороны согласуют key exchange (по умолчанию curve25519-sha256), шифр (chacha20-poly1305 или aes-gcm), MAC и сжатие.
4. Обмен ключами Диффи — Хеллмана: получаются общие сессионные ключи; сервер подписывает обмен host-ключом, клиент проверяет его в known_hosts.
5. NEWKEYS — с этого момента весь трафик шифруется.
6. `ssh-userauth` (RFC 4252): клиент просит publickey, сервер проверяет, есть ли такой ключ в authorized_keys и соответствует ли подпись.
7. Открывается канал (`session`), запускается shell или команда.

Пример: `ssh-keygen -t ed25519 -C "admin@laptop"` создаёт `id_ed25519` (закрытый, права 600) и `id_ed25519.pub`; `ssh-copy-id deploy@10.0.0.10` дописывает публичную строку на сервер. Важно: `~/.ssh` — каталог 700, authorized_keys — 600, владелец — целевой пользователь; при нарушении прав sshd молчит (StrictModes). Отлаживать: `ssh -vvv user@host`.

**Почему порт 22 и почему его меняют.** Порт 22 — регистрация IANA по умолчанию; его меняют в sshd_config (например, 2222) ради уменьшения шума автоматических сканирований, но это не полноценная защита — истинная защита это ключи, отключение пароля и ограничение доступа по адресам (AllowUsers, Match, nftables).

**sudo: как проверяются права.** При вызове `sudo command` демон sudo читает `/etc/sudoers` и `/etc/sudoers.d/*`, проверяет: хост, пользователя, от какого пользователя (Runas), команду и теги. Если нужен пароль — запрашивает свой пароль пользователя (не root) и кэширует его на `timestamp_timeout` (по умолчанию 5 минут). Затем сбрасывает окружение (env_reset) и подставляет безопасный `secure_path`, чтобы нельзя было подложить свой `ls` в PATH. Пример: `deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart nginx` — разрешает только одну команду; `deploy ALL=(ALL:ALL) ALL` — полные права (эквивалент root). Проверка: `visudo -c` (синтаксис) и `sudo -l -U deploy` (что разрешено). Правка — только `visudo` или файл в `/etc/sudoers.d/`; `visudo -f /etc/sudoers.d/90-ops`.

**AAA на практике.** RADIUS/TACACS+ применяют на сетевых устройствах (Cisco, Eltex) и Linux (PAM radius); события сессии (кто вошёл, когда, какие команды) — в accounting. На Linux минимум: `journalctl -u sshd`, `/var/log/auth.log`, `last`, auditd (`ausearch -m USER_AUTH`). Аудит sudo — отдельный файл/журнал (`Defaults logfile=/var/log/sudo.log`).

## Формулы / числа
- SSH: порт 22; `~/.ssh/authorized_keys` (права 600), `~/.ssh` (700)
- Ключи: RSA — минимум 2048 бит (лучше 3072/4096), Ed25519 — 256-бит кривая, публичный ключ строкой ~68 символов base64
- sudo: `%group` + NOPASSWD; `timestamp_timeout` = 5 мин по умолчанию; `env_reset`; `secure_path`
- RADIUS: UDP 1812 (auth), 1813 (accounting); TACACS+: TCP 49
- OpenSSH 8.8 (2021) отключил ssh-rsa (подпись SHA-1); OpenSSH 9.x по умолчанию Ed25519

## Частые ошибки
1. Не отключить root-login по SSH
2. Использовать пароли рядом с ключами — считай небезопасным
3. Редактировать /etc/sudoers без visudo — синтаксическая ошибка → доступ невозможен
4. Не задать `secure_path` — sudo с подставной PATH
5. Права на `~/.ssh` 777 или владелец root — сервер игнорирует authorized_keys
6. `PasswordAuthentication yes` оставлен включённым при ключевой аутентификации
7. `AllowUsers` / `Match` не настроены — доступ открыт всем

## Worked example
Администратор с ноутбука подключается к серверу 10.0.0.10:
1. `ssh-keygen -t ed25519 -C "admin@laptop"` → `~/.ssh/id_ed25519` + `.pub`;
2. `ssh-copy-id -i ~/.ssh/id_ed25519.pub deploy@10.0.0.10`;
3. `ssh deploy@10.0.0.10` → в `ssh -v` видно `Authenticated using "publickey"`;
4. На сервере `/etc/ssh/sshd_config`: `PermitRootLogin no`, `PasswordAuthentication no`, `PubkeyAuthentication yes`, `AllowUsers deploy`; проверка `sshd -t`, перезапуск `systemctl reload sshd`;
5. sudoers: `deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart nginx` — проверка `sudo -l -U deploy`; попытка `sudo cat /etc/shadow` → «not allowed».

<!-- TABLE --> методы аутентификации SSH: publickey, password, keyboard-interactive, hostbased, gssapi — плюсы, минусы, когда применять

## Хотелки (реализация)
<!-- MODEL: интерактивный «рукопожатие SSH» — пошаговая анимация: TCP → версии → KEXINIT → обмен ключами → NEWKEYS → usearauth → канал, с показом, что зашифровано -->
<!-- MODEL: тренажёр sudoers — собери правило из полей (кто, хост, runas, тег, команда), кнопка «проверить» показывает, разрешена ли команда и почему -->
<!-- MODEL: симулятор прав файлов — переключите chmod на ~/.ssh/authorized_keys и посмотрите, пройдёт ли вход -->
<!-- MODEL: мини-квиз «AAA: A/A/A» и карточки для повторения (порт, файлы, параметры sshd_config) -->
<!-- AI-IMAGE: схема SSH-подключения: client → server → key exchange, с подписью слоёв RFC 4251 -->
<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: одна проверка в конце темы («Проверьте себя»), мини-игра на пары, «Объясните своими словами», возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- IMG: SSH key pair diagram -->
<!-- AI-IMAGE: схема SSH-подключения: client → server → key exchange -->
<!-- TABLE --> параметры SSH: ключи, порт, ssh_config
<!-- CHECK: ключи ✔; root disabled ✔; sudoers set ✔; secure_path ✔ -->

## Источники
1. [RFC 4251 — The SSH Protocol Architecture](https://www.rfc-editor.org/rfc/rfc4251)
2. [RFC 4253 — The Secure Shell (SSH) Transport Layer Protocol](https://www.rfc-editor.org/rfc/rfc4253)
3. [RFC 8032 — Edwards-Curve Digital Signature Algorithm (EdDSA)](https://www.rfc-editor.org/rfc/rfc8032)
4. [OpenSSH — история проекта](https://www.openssh.org/history.html)
5. [sudo.ws — A Brief History of Sudo](https://www.sudo.ws/about/history)
6. [sudoers(5) — sudo.ws](https://www.sudo.ws/docs/man/sudoers.man/)
7. [man sshd_config(5), OpenBSD](https://man.openbsd.org/sshd_config.5)
8. [RFC 2865 — Remote Authentication Dial In User Service (RADIUS)](https://www.rfc-editor.org/rfc/rfc2865)

## Проверочная таблица
| Термин | Значение |
|---|---|
| SSH | Secure Shell, порт 22, протокол RFC 4251–4254 |
| authorized_keys | список публичных ключей пользователя на сервере (права 600) |
| visudo | безопасный редактор и проверка синтаксиса sudoers |
| NOPASSWD | тег sudoers: команда без запроса пароля |
| AAA | Authentication, Authorization, Accounting |
| RADIUS / TACACS+ | AAA-протоколы: UDP 1812/1813 и TCP 49; RFC 2865 / RFC 8907 |
