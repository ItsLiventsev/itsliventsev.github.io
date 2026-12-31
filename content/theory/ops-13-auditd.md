# Журналы, auditd и ротация

*Серверная лаборатория · фаза 03 Проверить · 2 ч · 150 неткоинов*

## Зачем
Фиксировать действия пользователей, защиту логов; доказуемость в инцидентах.

## История и контекст
Журналирование в Unix выросло из **syslog**: его написал Эрик Оллман (Eric Allman) в проекте Berkeley Software Distribution (BSD) в 1980-х годах, и он стал стандартом передачи сообщений о событиях системы. В 2004 году Райнер Герхардс (Rainer Gerhards) создал **rsyslog** — расширение syslog с фильтрами, очередями и транспортом, которое заменило старый sysklogd в большинстве дистрибутивов Linux.

Ядерный **аудит Linux** (audit subsystem) появился в 2003–2006 годах в рамках работ Red Hat по SELinux: требовалось фиксировать, кто и что делает с файлами, чтобы обеспечивать и проверять мандатный доступ. Пользовательскую часть — демон **auditd**, утилиты `auditctl`, `ausearch`, `aureport` — возглавил Стив Грабб (Steve Grubb) из Red Hat. Демон получает события от ядра через netlink-сокет и записывает их в `/var/log/audit/audit.log`. Правила задают, что именно перехватывать: изменения `/etc/passwd`, запуск процессов, обращения к файлам с правами аудита.

Параллельно жила задача «логи растут». Утилита **logrotate** (Эрик Троан, Эрик **Троан** / Erik Troan, Red Hat, середина 1990-х) решает её просто: раз в неделю или по достижении размера сжимает старый файл, создаёт новый, удаляет самые старые копии. Стандарт PCI DSS и практики ИБ требуют хранить журналы от 3 месяцев до года, поэтому «один файл навсегда» — не вариант. С приходом systemd (2010-е) появился **journald** — бинарные журналы, которые умеют читать `journalctl`; rsyslog и journald часто работают вместе.

Проблема, которую решает связка auditd + logrotate + rsyslog: восстановить картину инцидента. «Кто удалил файл?», «кто менял пароль?», «когда был вход по SSH?» — ответы должны быть в неизменённых логах, а старые записи не должны теряться.

## Определение
auditd — системный аудитор Linux; правила `-w` (файл), `-k` (ключ), `-p` (permissions: `wa` — write+append). logrotate — ротация логов: по дате/размеру со сжатием, удалением старых копий. journald — централизованный сбор логов.

Разберём механику. **auditd** — демон, который принимает от ядра события аудита и пишет их в журнал. Правила аудита задаются в `/etc/audit/rules.d/*.rules` и применяются утилитой `augenrules` (или динамически через `auditctl`). У правила есть:
- `-a always,exit` — действие (список «always» и фильтр «exit»: проверять при выходе из системного вызова);
- `-F arch=b64` — только 64-битные вызовы (важно, иначе правила «разъедутся» между 32- и 64-битными процессами);
- `-S open` / `-S execve` — какой системный вызов перехватывать;
- `-w /etc/passwd` — «сторож» на файл (эквивалент `-F path=...`);
- `-p wa` — маска прав: `w` — запись, `a` — изменение атрибутов (chmod/chown);
- `-k passwd_changes` — ключ для последующего поиска (`ausearch -k passwd_changes`).

Событие в журнале — строка с полями `type=`, `pid=`, `uid=`, `auid=` (реальный UID пользователя, а не эффективный), `comm=`, `exe=`, `key=`. **auid** критичен: он показывает, кто реально запустил процесс, даже если тот сменил euid на root.

**logrotate** описывается в `/etc/logrotate.d/<имя>`: `daily/weekly/monthly` (период), `rotate N` (сколько старых хранить), `compress` (gzip), `delaycompress` (сжимать на следующем цикле, чтобы программа успела освободить файл), `missingok`, `notifempty`, `copytruncate` (копировать и обнулить вместо переименования — нужно программам, которые держат файл открытым), `postrotate`/`endscript` — команды после ротации (например, `systemctl reload nginx`). Состояние храниться в `/var/lib/logrotate/status`; проверка конфигурации — `logrotate -d`, принудительная ротация — `logrotate -f`.

**journald** — подсистема systemd, собирающая логи ядра, служб и stdout. Хранение настраивается в `/etc/systemd/journald.conf` (`Storage=persistent`, `SystemMaxUse=1G`), чтение — `journalctl -u ssh`, `journalctl --since "1 hour ago"`. При `Storage=persistent` журнал переживает перезагрузку в `/var/log/journal`.

## Ключевые люди / стандарты
- Эрик Оллман (Eric Allman) — syslog (BSD, 1980-е); Райнер Герхардс (Rainer Gerhards) — rsyslog (2004).
- Стив Грабб (Steve Grubb, Red Hat) — auditd и пользовательские утилиты аудита; Linux kernel audit (2003–2006, в связке с SELinux).
- Эрик Троан (Erik Troan, Red Hat) — logrotate (1990-е); Леннарт Петерлинг (Lennart Poettering) — systemd/journald (2010-е).
- Стандарты: RFC 5424 (syslog, 2009), RFC 5425 (syslog over TLS, 2009); PCI DSS (требования к хранению журналов).

## Как работает
1. **Установить auditd**: `apt install auditd audispd-plugins`; служба `systemctl enable --now auditd`.
2. **Список правил**: `auditctl -l` — покажет активные правила; `auditctl -s` — состояние (enabled, backlog, lost).
3. **Добавить правило**: `auditctl -a always,exit -F arch=b64 -S open -k passwd_changes -w /etc/passwd`. Пояснение: «на каждом выходе из `open` для `/etc/passwd` (64-бит) писать событие с ключом `passwd_changes`». Постоянные правила кладут в `/etc/audit/rules.d/passwd.rules` и применяют `augenrules --load`. Проверка: `auditctl -l | grep passwd`, затем попытка изменить файл и `ausearch -k passwd_changes -i`.
4. **logrotate**: `/etc/logrotate.d/myapp`:
```
/var/log/myapp/*.log {
    weekly
    rotate 4
    compress
    missingok
    notifempty
    copytruncate
}
```
Проверка: `logrotate -d /etc/logrotate.d/myapp` (пробный прогон, ничего не меняет), `logrotate -vf` (принудительно, подробно). Почему `copytruncate`: приложение держит файл открытым; переименование без `postrotate` оставило бы его писать в старый дескриптор.
5. **journald**: ограничить размер (`SystemMaxUse=1G`), при необходимости `Storage=persistent`; системные логи также можно экспортировать в syslog.
6. **(Опционально) rsyslog + TLS: централизованный сбор**: на сервере — приём на 514/TCP (или 6514/TLS, RFC 5425), на клиентах — форвардинг с очередью на диске (чтобы не терять записи при обрыве). Аудит-логи дополнительно отправляют через `audisp-remote` (плагин `audispd-plugins`). Централизация защищает от того, что злоумышленник затрёт локальные логи.

Поясняющий пример: если `auditctl -l` пуст, а правила в файле есть — значит, не выполнен `augenrules --load` или `auditd` не перезапущен. Если `ausearch -k passwd_changes` не находит событий, проверьте `auid`: действие могло идти от непривилегированного пользователя через `sudo` — тогда событие будет с `auid=1000`, а не `auid=0`.

## Формулы / числа
- `weekly` — раз в неделю; `rotate 4` — 4 старых файла; `compress` — сжатие
- Port 514 (TCP/UDP) для rsyslog; 6514/TCP — syslog over TLS (RFC 5425)
- auditd.conf: `max_log_file = 8` (МБ), `num_logs = 5`, `max_log_file_action = ROTATE` — типовые значения (проверить в своей системе)
- `rotate 4` + `weekly` = ~1 месяц истории; для года нужно `rotate 52` или смена периода

## Частые ошибки
1. Не проверил правила через `auditctl -l`
2. Жёсткая ссылка на лог-файл без `-k`
3. logrotate без `compress` — росло бесконечно
4. Logs не shipped — локализованы, быстро перезаписываются
5. Ignoring `max_log_file_action` → не ротация

Дополнение: 6. `copytruncate` без `delaycompress` и с программами, пишущими очень быстро, теряет строки; 7. забыть `-F arch=b64` — на x86_64 правила не ловят 64-битные вызовы; 8. журнал аудита не защищён правами (должен быть 640, владелец root) — его может прочитать любой.

## Worked example
Хосты 20. Правило `auditctl -a always,exit -F arch=b64 -S open -k passwd_changes -w /etc/passwd`. Журнал ротируется еженедельно, 4 файла, сжатие. Через 7 дней журнал `/var/log/audit.log` новая ротация 597 байт. 10 тестовых записей; rsyslog TLS порт 514 → коллектор.

## Хотелки (реализация)
> Пожелания к сайту; реализуются на этапе сборки.

<!-- MODEL: конструктор правила auditd — выбираешь файл / системный вызов / права / ключ, получаешь строку `auditctl` и предпросмотр события в журнале -->
<!-- MODEL: «до/после ротации» — переключатель показывает каталог `/var/log/myapp`: до (один файл 2,3 ГБ) и после (5 файлов `.gz`), с пояснением `rotate 4` -->
<!-- MODEL: мини-квиз «почему ротации не было» — 6 причин (не тот путь, `notifempty` при пустом файле, нет `copytruncate`, нет прав, синтаксис, статус-файл) -->
<!-- AI-IMAGE: схема «auditd → audit.log → rsyslog TLS (6514) → коллектор», плюс «logrotate: .log → .log.1.gz → удаление», русские подписи -->
<!-- MODEL: тренажёр `ausearch` — по готовому набору строк аудита найти «кто менял /etc/passwd», выбирая фильтры `-k`, `-ua`, `-i` -->
<!-- CHECK: чек-лист: правила в rules.d ✔; `auditctl -l` не пуст ✔; logrotate -d без ошибок ✔; compress ✔; отправка на коллектор ✔ -->

<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: одна проверка в конце темы («Проверьте себя»), мини-игра на пары, «Объясните своими словами», возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- TABLE --> logrotate опции: weekly/daily/monthly, compress, rotate, missingok, notifempty, copytruncate
<!-- MODEL: auditd pipeline — правило → событийная запись → локаль → rsyslog → коллектор -->
<!-- AI-IMAGE: схема «auditd → audit log → rsyslog TLS → коллектор» -->
<!-- CHECK: правила проверены ✔; logrotate rotate 4 ✔; compress ✔; rsyslog (опц.) ✔ -->

## Источники
1. [habr.com — auditd настройка](https://habr.com/ru/companies/pt/articles/925894)
2. [kb.kuma-community.ru — auditd](https://kb.kuma-community.ru/books/podkliucenie-istocnikov/page/nastroika-auditd-na-unix-sistemax)
3. [wiki.astralinux.ru — logrotate](https://wiki.astralinux.ru/pages/viewpage.action?pageId=18874537)
4. [admin-wiki.ru — централизованный сбор логов (rsyslog + auditd TLS)](https://admin-wiki.ru/article/nastrojka-tsentralizovannogo-sbora-logov-audita-rsyslog--auditd-s-tls--prakticheskoe-rukovodstvo)
5. [man auditd.conf(5)](https://man7.org/linux/man-pages/man5/auditd.conf.5.html)
6. [man auditctl(8)](https://man7.org/linux/man-pages/man8/auditctl.8.html)
7. [man logrotate(8)](https://man7.org/linux/man-pages/man8/logrotate.8.html)
8. [man audit.rules(7)](https://man7.org/linux/man-pages/man7/audit.rules.7.html)

## Проверочная таблица
| Термин | Значение | Проверка |
|---|---|---|
| auditd | демон аудита Linux | `auditctl -s`, `/var/log/audit/audit.log` |
| аудит-правило | `-w`, `-p`, `-k`, `-F arch` | `auditctl -l` |
| logrotate | ротация и сжатие логов | `logrotate -d`, `/var/lib/logrotate/status` |
| journald | журналы systemd | `journalctl -u ssh` |
| rsyslog TLS | централизованная отправка | порт 6514/TCP |
