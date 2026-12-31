# Удалённый доступ SSH и RDP

*Серверная лаборатория · фаза 02 Сделать · 2 ч · 150 неткоинов*

## Зачем
Централизованное удалённое управление серверами и рабочей станцией.

## История и контекст
Удалённый доступ начинался с **telnet** (RFC 15, 1969) и **rlogin**: они передавали пароль и весь трафик открытым текстом, что в 1990-х стало массовой проблемой — пароли перехватывали снифферами в локальных сетях. В ответ в 1995 году **Тату Илонен (Tatu Ylönen)** из Технологического университета Хельсинки создал **SSH (Secure Shell)**: шифрованное подключение к оболочке, а затем и туннели. Первая версия SSH была выпущена как свободное ПО, позже появилась компания SSH Communications Security. Протокол переработали до SSH-2 (1996), а в 2006 году он был стандартизирован IETF в серии RFC 4250–4254. В 1999 году проект **OpenSSH** (на базе кода OSSH Бьёрна Грёнвалля) вошёл в OpenBSD и стал самой распространённой реализацией SSH в мире.

**RDP (Remote Desktop Protocol)** появился на другом фундаменте. Microsoft в 1996 году лицензировала технологии Citrix (WinFrame, основанные на OS/2 MultiWin), чтобы обеспечить многопользовательскую работу с Windows. В 1998 году в Windows NT 4.0 Terminal Server Edition вышел RDP 4.0 — протокол графического удалённого рабочего стола на порту 3389. В Windows Vista / Server 2008 появилась **NLA (Network Level Authentication, уровень сетевой аутентификации)**: проверка подлинности выполняется до создания графической сессии. С Windows 8.1 / Server 2012 R2 NLA включена по умолчанию. В 2019 году уязвимость **BlueKeep** (CVE-2019-0708) в старых версиях RDP показательно продемонстрировала, почему порт 3389 нельзя выставлять в интернет.

Проблема, которую решает связка: администратор управляет серверами и рабочими местами централизованно, не подходя к ним физически. При этом SSH и RDP — «входная дверь» в инфраструктуру, поэтому в Серверной лаборатории они настраиваются по принципу «минимум прав, максимум контроля»: ключи вместо паролей, отключённый root, NLA и VPN вместо публичного RDP.

## Определение
SSH (Secure Shell) — криптографический протокол, порт 22; 3 слоя: transport (key exchange, server auth, data confidentiality), user auth (mechanisms), connection (channels). SFTP поверх SSH. RDP (Remote Desktop Protocol) — проприетарный Microsoft, порт 3389; NLA (Network Level Authentication) обязательно; не выставлять в интернет.

Уточним механику. **SSH** (в версии 2) состоит из трёх подпротоколов: transport layer (обмен ключами, проверка ключа сервера, шифрование канала), user authentication (проверка пользователя: publickey, password, keyboard-interactive) и connection layer (мультиплексирование каналов — интерактивная оболочка, exec-команды, SFTP, проброс портов). Ключевая идея безопасности: **проверка ключа сервера** при первом подключении (отпечаток в `~/.ssh/known_hosts`), защита от подмены сервера; затем **аутентификация по ключу** — клиент подписывает случайное число закрытым ключом, сервер проверяет подпись публичным из `authorized_keys`. Поэтому пароль по сети не передаётся вовсе. SFTP (SSH File Transfer Protocol, RFC 4253-слой) работает поверх того же соединения.

**RDP** — протокол уровня приложений поверх TCP 3389 (в новых версиях также UDP для графики). Он передаёт не «картинку экрана», а операции отрисовки и ввод, с шифрованием TLS (RDP 5.1+). **NLA** добавляет обязательную аутентификацию CredSSP до входа в сеанс — это защищает от перебора и эксплойтов, работающих с неаутентифицированным графическим слоем. **RD Gateway** (Remote Desktop Gateway) — роль Windows Server, которая туннелирует RDP через HTTPS (443) с проверкой политик; **VPN** — второй способ не светить 3389. Также в Windows есть **RDS** (службы удалённых рабочих столов) для многопользовательской работы.

## Ключевые люди / стандарты
- Тату Илонен (Tatu Ylönen) — автор SSH (1995); SSH-2 — 1996, RFC 4251–4254 (2006); OpenSSH (1999, проект OpenBSD, лидер — Тео де Раадт / Theo de Raadt; ключевые авторы — Маркус Фридл, Мэттью Мерзавски и др.).
- Microsoft — RDP (1998, Windows NT 4.0 Terminal Server Edition, на основе технологий Citrix 1996); NLA (Windows Vista / Server 2008, 2006–2008); BlueKeep CVE-2019-0708 (2019).
- Стандарты: RFC 4251 — архитектура SSH, RFC 4253 — транспортный уровень, RFC 4254 — соединение; RFC 6146 не по теме; для TLS — RFC 8446 (2018).

## Как работает
1. **SSH**: создать ключ (`ssh-keygen -t ed25519 -C "admin@datapolis"`), добавить на сервер (`ssh-copy-id user@host` → строка в `~/.ssh/authorized_keys` с правами 600), отключить root-login и password auth, порт 22.
   Конкретно: в `/etc/ssh/sshd_config` (или отдельном файле в `sshd_config.d/`) выставляют `PermitRootLogin no`, `PasswordAuthentication no`, `PubkeyAuthentication yes`, при необходимости `AllowUsers admin1 admin2`. Проверка синтаксиса — `sshd -t`, затем `systemctl reload sshd`. Важно: сначала убедиться, что вход по ключу работает, и только потом отключать пароли, иначе можно потерять доступ.
2. **Проверка**: `ssh -v user@host` (видно согласование ключей и аутентификацию), `ssh -o BatchMode=yes user@host` (без интерактива). Туннель при необходимости: `ssh -L 5432:db.local:5432 user@jump` — локальный порт 5432 уходит через jump-хост к БД (проброс порта).
3. **RDP**: включить NLA, ограничить круг пользователей (группа «Remote Desktop Users» или отдельная группа), закрыть 3389 от интернета брандмауэром, использовать RD Gateway или VPN.
   Конкретно в PowerShell: `Set-ItemProperty -Path "HKLM:\System\CurrentControlSet\Control\Terminal Server" -Name "fDenyTSConnections" -Value 0` (разрешить RDP), `Set-ItemProperty -Path "HKLM:\System\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp" -Name "UserAuthentication" -Value 1` (NLA), `Enable-NetFirewallRule -DisplayGroup "Remote Desktop"`, а доступ извне — только через VPN/RD Gateway (порт 443).
4. **Аудит и контроль**: журнал входов SSH (`/var/log/auth.log`, `journalctl -u ssh`), в Windows — «Microsoft-Windows-TerminalServices», ограничение попыток (fail2ban, lockout policy), MFA на VPN/RD Gateway.

Поясняющий пример: если `ssh` упорно спрашивает пароль вместо ключа, проверьте права: `~/.ssh` — 700, `authorized_keys` — 600, владелец — пользователь; а также что в `sshd_config` стоит `PubkeyAuthentication yes` и лог (`/var/log/auth.log`) не содержит «Authentication refused: bad ownership or modes».

## Формулы / числа
- SSH — порт 22; RDP — порт 3389 (редко)
- SSH client: `ssh user@host`; время подключения — сек
- Ключ Ed25519 — 256 бит; RSA рекомендуется не короче 3072 бит (2048 — устаревший минимум)
- RD Gateway / VPN — порт 443; NLA — обязательна для 3389
- Отпечаток ключа сервера проверяется при первом входе (`ssh-keygen -lf`)

## Частые ошибки
1. RDP прямо в интернет — критичный риск
2. SSH root login — риск
3. Без ключа — password-bottleneck, слабый пароль
4. SSH открыт всем — brute-force
5. Забыть закрыть RDP без NLA — вход без аутентификации

Дополнение: 6. не проверить вход по ключу до отключения паролей — потеря доступа; 7. отдавать `authorized_keys` лишним пользователям (чужой ключ = постоянный доступ, его нужно удалять при увольнении).

## Worked example
SSH для 3 adminов: `ssh-keygen` на ноутбуке, keys в сервере, root login = no, password auth = no, port 22 → 3 adminы работают с DC-01. RDP: только для 1 admin через VPN, NLA включена. Результат: 0 root-входов, 0 RDP в интернет.

## Хотелки (реализация)
> Пожелания к сайту; реализуются на этапе сборки.

<!-- MODEL: интерактивный sshd_config — переключатели параметров (PermitRootLogin, PasswordAuthentication, PubkeyAuthentication, AllowUsers), рядом строка конфига и предупреждения «после этого перестань пускать пароли» -->
<!-- MODEL: переключатель «до/после hardening» — карточка сервера: до (22 открыт всем, root по паролю, 3389 в интернет) и после (ключи, no root, VPN), с кратким отчётом «что изменилось» -->
<!-- MODEL: мини-квиз «SSH или RDP?» — 8 ситуаций (Linux-сервер, Windows-станция с GUI, проброс порта, RD Gateway, SFTP) с разбором -->
<!-- AI-IMAGE: схема «SSH ↔ сервер» (порт 22, ключ ed25519) и «RDP через VPN/Gateway ↔ Windows» (порт 3389/443), подписи на русском -->
<!-- MODEL: симулятор подключения — клик по шагу (key exchange → host key → userauth → канал), при ошибке видно, где отказ («known_hosts changed», «Permission denied (publickey)») -->
<!-- CHECK: чек-лист: SSH key auth ✔; root disabled ✔; NLA on RDP ✔; порт 3389 не в интернете ✔; аудит входов включён ✔ -->

<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: одна проверка в конце темы («Проверьте себя»), мини-игра на пары, «Объясните своими словами», возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- TABLE --> SSH vs RDP: протокол, порт, интерфейс, безопасность, пример использования
<!-- AI-IMAGE: схема «SSH ↔ сервер» и «RDP ↔ Windows» -->
<!-- CHECK: SSH key auth ✔; root disabled ✔; NLA on RDP ✔; порт 3389 не в интернете ✔ -->

## Источники
1. [helpwire.app — SSH vs Remote Desktop](https://www.helpwire.app/blog/ssh-vs-remote-desktop)
2. [compromath.com — SSH-layers](https://compromath.com/ssh-vs-rdp)
3. [monovm.com — SSH/RDP детали](https://monovm.com/blog/ssh-vs-rdp)
4. [anyviewer.com — SSH vs RDP](https://www.anyviewer.com/kb/rdp-vs-ssh-2578.html)
5. [openssh.com — OpenSSH manual pages](https://www.openssh.com/manual.html)
6. [RFC 4251 — The Secure Shell (SSH) Protocol Architecture](https://www.rfc-editor.org/rfc/rfc4251)
7. [man sshd_config(5)](https://man.openbsd.org/sshd_config)
8. [Википедия — Remote Desktop Protocol](https://en.wikipedia.org/wiki/Remote_Desktop_Protocol)

## Проверочная таблица
| Термин | Значение | Проверка |
|---|---|---|
| SSH | шифрованный удалённый доступ, порт 22 | `ss -tlnp \| grep :22` |
| OpenSSH | реализации SSH | `sshd -t`, `ssh -V` |
| Public key auth | вход по ключу | `ssh -v`, `authorized_keys` |
| RDP | графический доступ Windows, порт 3389 | `mstsc /v`, правила брандмауэра |
| NLA | проверка подлинности до сессии | `UserAuthentication = 1` |
