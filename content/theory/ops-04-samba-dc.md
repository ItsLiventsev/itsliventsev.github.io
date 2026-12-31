# Samba DC · домен и учётные записи

*Серверная лаборатория · фаза 02 Сделать · 3 ч · 150 неткоинов*

## Зачем
Разворачивать AD-совместимый домен на Linux. Это ядро доменной инфраструктуры — «Альт Домен».

## История и контекст
История Samba началась в 1991–1992 годах, когда Эндрю Триджелл (Andrew Tridgell), аспирант Австралийского национального университета, написал утилиту для доступа к файлам с Unix-машин из PC-клиентов — по сути, разобрал протокол SMB (Server Message Block) методом обратной разработки. Имя «Samba» проект получил позже; в 1994 году вышла версия 1.0, в 1999-м — 2.0 с поддержкой доменов Windows NT. Главная задача Samba все эти годы — совместимость: Windows-клиент должен видеть Linux-сервер как родной файловый сервер.

Поворотным стал Samba 4.0: разработка началась в 2005 году (руководитель AD-направления — Эндрю Бартлетт, Andrew Bartlett), а первый стабильный релиз четвёртой ветки вышел 11 декабря 2012 года. В Samba 4.0 впервые появилась полноценная реализация контроллера домена Active Directory: собственный KDC Kerberos, LDAP-сервер, DNS-сервер и репликация. Kerberos, на котором держится домен, появился ещё раньше — в MIT в 1980-х годах, версия 5 описана в RFC 4120 (2005). LDAP вырос из стандарта X.500 и описан в RFC 4511 (2006). Samba 4 объединила всё это в один пакет `samba-dc` и открыла дорогу доменам на Linux — в том числе «Альт Домену» в российских организациях.

Проблему Samba решает простую и дорогую: домен Active Directory без покупки Windows Server. Клиенты Windows присоединяются к такому домену штатно, вводят логин/пароль в одном месте, получают групповые политики и файловые права.

## Определение
Samba (подсистема `samba-dc`) поднимает Windows-совместимый домен AD: базу данных (SAM/LDAP), Kerberos KDC, DNS-зону, сервисы `smbd`, `winbind`, `nmbd`, `krb5-kdc`. Realm (область Kerberos) — DNS-имя домена, заглавными буквами; домен (workgroup) — короткое имя, обычно в верхнем регистре. Стандартный AD-порт-набор: 53 (DNS), 88 (Kerberos), 389 (LDAP), 445 (SMB).

Разберём, что именно хранит контроллер. Каталог `sam.ldb` (формат LDB, надстройка над LDAP-данными) содержит объекты: пользователей, группы, компьютеры, подразделения, политики; он же служит хранилищем LDAP и SAM. **KDC** (Key Distribution Center) выдаёт билеты Kerberos — «удостоверения» для входа на клиентов и обращения к службам. **DNS-зона** домена нужна Kerberos и клиентам, чтобы находить DC по SRV-записям вида `_ldap._tcp.dc._msdcs.test.alt`. Служба `smbd` отвечает за SMB (файлы и печать), встроенный DNS — за разрешение имён, а `samba-tool` — единая утилита администрирования (пользователи, группы, домен, репликация, FSMO-роли).

Границы: Samba DC — это не Windows Server, но совместимый с AD контроллер. Часть возможностей Windows (например, некоторые расширения схемы, специфические GPO) может работать не в полном объёме — перед внедрением проверяется сценарий. Для Серверной лаборатории выбираем `--dns-backend=SAMBA_INTERNAL` (встроенный DNS), чтобы не ставить BIND, и `--use-rfc2307`, чтобы хранить в LDAP атрибуты Unix (UID/GID) — это пригодится для NFS (Работа 08) и единого входа.

## Ключевые люди / стандарты
- Эндрю Триджелл (Andrew Tridgell) — основатель проекта Samba (1992), автор первоначальной реализации SMB-сервера.
- Samba Team — сообщество разработчиков; Джереми Эллисон (Jeremy Allison) — один из ключевых разработчиков; Эндрю Бартлетт (Andrew Bartlett) — руководитель разработки Samba AD DC; Стефан Метцмахер (Stefan Metzmacher) — один из ведущих авторов Samba 4.
- MIT (Массачусетский технологический институт) — создатели Kerberos (1980-е); RFC 4120 (2005) — Kerberos V5; RFC 4511 (2006) — LDAP.
- Samba 4.0 (11 декабря 2012) — первый стабильный AD DC; Samba Team, документация smb.conf / samba-tool.

## Как работает (создание домена)
1. **[КРИТИЧНО] Удалить `/etc/samba/smb.conf`** (иначе provision упадёт). Почему: `samba-tool domain provision` ожидает «чистую» конфигурацию; существующий файл с параметрами файлового сервера (или заглушка из дистрибутива) приводит к FATAL-ошибке.
2. Установить пакеты `task-samba-dc` / `samba-dc`; заодно `tzdata` (часовой пояс) и `chrony`/`systemd-timesyncd` для синхронизации времени.
3. Запустить provision:
```
samba-tool domain provision \
  --realm=TEST.ALT \
  --domain=TEST \
  --adminpass='P@ssw0rd2026!' \
  --dns-backend=SAMBA_INTERNAL \
  --option="dns forwarder=8.8.8.8" \
  --server-role=dc \
  --use-rfc2307
```
4. После provision: smbd останавливается, winbind/nmbd/krb5-kdc переходят под управление samba-ad-dc. Что реально создано: `/var/lib/samba/private/sam.ldb` (каталог), `/var/lib/samba/private/dns/` (DNS-зона), `/etc/krb5.conf` (ссылка на сгенерированный файл с realm), системная служба `samba-ad-dc`. Почему поднимается именно `samba-ad-dc`: в режиме DC демон сам исполняет роли KDC, LDAP, DNS и SMB, поэтому отдельные `smbd`/`winbind`/`nmbd` запускать не нужно — их включать нельзя.
5. Проверить: `samba-tool domain info` — realm, domain, master backend; `samba-tool domain level show` — функциональный уровень; `samba-tool fsmo show` — роли.
6. Проверить DNS и Kerberos: `/etc/resolv.conf` → `nameserver 127.0.0.1`; `host -t SRV _ldap._tcp.test.alt 127.0.0.1`; `kinit administrator` + `klist` (билет получен).
7. Проверить синхронизацию времени, доступы, DNS: `timedatectl`, расхождение часов с внешним источником < 1 с, иначе Kerberos отклонит запрос (порог 5 минут).

Поясняющий пример: если `systemctl-resolved` слушает 127.0.0.53:53, встроенный DNS Samba не сможет занять порт 53. Тогда отключают stub-слушатель (`DNSStubListener=no` в `/etc/systemd/resolved.conf`, перезапуск `systemd-resolved`) и указывают `nameserver 127.0.0.1` в `/etc/resolv.conf` — это типовая причина «домен есть, но клиенты его не находят».

## Числа и ориентиры
- Порты: 53 (DNS), 88 (Kerberos), 389 (LDAP), 445 (SMB), 135 (RPC), 464 (kpasswd)
- Provision: ~40 секунд; минимальный домен — 1 DC + 1 клиент
- Допуск Kerberos по времени: 5 минут (практический ориентир — < 1 секунды)
- Пароль администратора: ≥8 символов, 3 из 4 классов; лучше 14+ символов

## Частые ошибки
1. Не удалён старый smb.conf — provision падает «FATAL»
2. Realm в нижнем регистре — Kerberos не стартует
3. systemd-resolved занимает порт 53 — Internal DNS не работает
4. Внешний DNS не переадресован (`--option="dns forwarder=..."`)
5. Забыли установить krb5-user с нужным realm до provision

## Worked example
Сервер DC-01, realm `TEST.ALT`, domain `TEST`. Provision за ~40 секунд. Результат: `samba-tool domain info` показывает realm TEST.ALT, domain TEST, master backend SAMBA_INTERNAL. Resolver на DC-01 → 127.0.0.1, forwarder 8.8.8.8. Клиент: `net ads join -U Administrator` → «Joined».

## Хотелки (реализация)
> Пожелания к сайту; реализуются на этапе сборки.

<!-- MODEL: provisioning-сессия — кликаешь по шагам, видишь, что создаётся: sam.ldb, DNS-зона, KDC, krb5.conf, служба samba-ad-dc -->
<!-- MODEL: тренажёр «убери лишнее» — дана строка provision, пользователь выбирает параметры (realm, domain, dns-backend, forwarder), симулятор валидирует: realm заглавными, домен ≤15 символов, пароль сложный -->
<!-- MODEL: мини-квиз «почему не стартует Kerberos» — 5 сценариев (нижний регистр realm, часы 6 минут, порт 53 занят) с выбором причины -->
<!-- AI-IMAGE: схема Samba DC: realm → KDC → DNS → LDAP → SMB, с портами (53/88/389/445) и подписями на русском -->
<!-- MODEL: «до/после provision» — переключатель показывает список служб до (smbd, winbind, nmbd) и после (samba-ad-dc) -->
<!-- CHECK: чек-лист provision: smb.conf удалён ✔; realm заглавными ✔; dns forwarder ✔; время синхронизировано ✔; kinit проходит ✔ -->

<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: одна проверка в конце темы («Проверьте себя»), мини-игра на пары, «Объясните своими словами», возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- MODEL: provisioning-сессия — кликаешь по шагам, видишь: sam.ldb, DNS-зона, KDC, сертификаты -->
<!-- TABLE --> Порты DC: 53/88/389/445 — с протоколами и назначением
<!-- AI-IMAGE: схема Samba DC: realm → KDC → DNS → LDAP → SMB -->
<!-- CHECK: старый smb.conf удалён ✔; realm заглавными ✔; dns forwarder ✔; время синхронизировано ✔ -->

## Источники
1. [docs.altlinux.org — Samba DC manual](https://docs.altlinux.org/ru-RU/alt-server/11.1/html/alt-server/sambadc-manual.html)
2. [dmosk.ru — provisioning](https://www.dmosk.ru/miniinstruktions.php?mini=samba-dc)
3. [itfresh.ru — Samba AD DC](https://itfresh.ru/articles/samba-ad-dc-linux-domain.html)
4. [Samba Wiki — Setting up Samba as an Active Directory Domain Controller](https://wiki.samba.org/index.php/Setting_up_Samba_as_an_Active_Directory_Domain_Controller)
5. [samba.org — справочник man-страниц Samba (samba-tool)](https://www.samba.org/samba/docs/current/man-html/samba-tool.8.html)
6. [RFC 4120 — Kerberos V5](https://www.rfc-editor.org/rfc/rfc4120)
7. [RFC 4511 — LDAP](https://www.rfc-editor.org/rfc/rfc4511)
8. [Википедия — Samba](https://en.wikipedia.org/wiki/Samba_(software)) — история и версии

## Проверочная таблица
| Шаг | Что проверяется |
|---|---|
| Provision | запуск provision: realm/domain/adminpass/dns |
| Порты | 53/88/389/445 слушаются |
| Время | Kerberos требует синхронизации (< 5 мин) |
| DNS | `host -t SRV _ldap._tcp.<realm>` отвечает с 127.0.0.1 |
| Kerberos | `kinit administrator` + `klist` выдают билет |
