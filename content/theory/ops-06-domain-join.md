# Ввод рабочих станций в домен

*Серверная лаборатория · фаза 02 Сделать · 2 ч · 150 неткоинов*

## Зачем
Подключить рабочие станции/серверы в AD для единого учётного контура и политик.

## История и контекст
Ввод компьютеров в домен появился вместе с доменами Windows NT в 1993–1996 годах, но в привычном виде — с **Active Directory в Windows 2000**: тогда компьютер стал полноценным объектом каталога, а не строкой в SAM. В Windows NT компьютер доверял домену через учётную запись `ИМЯ$` и защищённый канал с контроллером; этот механизм — **Netlogon secure channel** — сохранился до сих пор, только проверка подлинности теперь проходит по Kerberos.

В Windows 7 / Server 2008 R2 появился **offline domain join** (`djoin.exe`): компьютер можно «завести» в домен заранее, выгрузив файл с учётными данными, и присоединить без прямого доступа к контроллеру — полезно для филиалов и автоматизированной раскатки образов. В PowerShell (версия 2.0, 2009) появился командлет `Add-Computer`, который заменил часть ручной работы. В 2010-х к домену AD добавились Azure AD Join и гибридный вход, но классический доменный join остаётся базовым сценарием для корпоративных сетей.

Проблема, которую решает доменный ввод: пользователь входит на рабочую станцию своим доменным логином, а не локальной учёткой; компьютер получает групповые политики, доступ к файловым ресурсам и централизованное обновление. Обратная сторона — без работающего DNS и доступного DC ввод в домен не проходит, поэтому join — это ещё и проверка готовности инфраструктуры.

## Определение
Domain join — процесс регистрации компьютера в домене; после join создается учетная запись компьютера в AD.

Что происходит на уровне механизмов:
- **Учётная запись компьютера** — объект AD с именем вида `WS-07$` (суффикс `$` — признак компьютера). У неё есть пароль (по умолчанию меняется автоматически каждые 30 дней) и права.
- **Защищённый канал (secure channel)** — доверительные отношения между компьютером и контроллером домена; их проверяет служба Netlogon, а для аутентификации используется Kerberos. Команда `nltest /sc_verify:corp.contoso.local` и `Test-ComputerSecureChannel` показывают состояние канала.
- **Права на ввод**: по умолчанию члены группы «Domain Admins» и «Enterprise Admins» могут добавлять компьютеры; обычные пользователи — не более 10 машин (атрибут `ms-DS-MachineAccountQuota`, по умолчанию 10). В организации квоту обычно обнуляют, а ввод доверяют учётной записи службы с минимальными правами.
- **Где окажется объект**: без явного указания — в контейнере `CN=Computers`. Чтобы компьютер сразу попал в нужное OU и получил политики, путь задаётся вручную (`-OUPath` / `netdom ... /OU:`).
- **Требования к ОС**: Windows Pro, Enterprise или Education; в Home Edition ввод в домен недоступен. Linux-клиенты вводятся в домен отдельно (через Samba winbind/SSSD), в этой работе речь о Windows-станциях.

## Ключевые люди / стандарты
- Microsoft — разработчик доменов Windows NT (1993–1996) и Active Directory (Windows 2000, 2000); механизм Netlogon secure channel.
- Offline domain join (`djoin.exe`) — Windows 7 / Server 2008 R2 (2009).
- PowerShell (Джеффри Сновер, 2006) — `Add-Computer` (PowerShell 2.0, 2009); `netdom` — штатная утилита Windows Server.
- Kerberos v5 (RFC 4120) и DNS SRV-записи — то, на чём держится аутентификация и поиск контроллера.

## Как работает
1. **Проверить DNS**: разрешает ли `corp.contoso.local` FQDN? На клиенте: `nslookup corp.contoso.local`, `Resolve-DnsName -Type SRV _kerberos._tcp.corp.contoso.local`. Почему первым шагом: Windows ищет DC по SRV-записям `_ldap._tcp.dc._msdcs.<домен>`; если DNS-сервером клиента указан роутер или провайдер, поиск DC молча не находит — ошибка будет выглядеть как «домен не найден».
2. **Убедиться, что локальная политика позволяет join, и что компьютер — Pro+ версия (не Home)**. Проверка: `Get-ComputerInfo | Select WindowsProductName`; для ввода нужны права локального администратора, а после join — учётные данные домена.
3. **Join через один из способов**:
   - PowerShell: `Add-Computer -DomainName "corp.contoso.local" -Credential (Get-Credential CONTOSO\Administrator) -OUPath "OU=Workstations,OU=Buhgalteria,DC=corp,DC=contoso,DC=local" -Restart`
   - netdom: `netdom join WS-07 /domain:corp.contoso.local /userd:CONTOSO\Administrator /passwordD:'P@ssw0rd!' /ou:"OU=Workstations,OU=Buhgalteria,DC=corp,DC=contoso,DC=local" /reboot`
   - GUI: System Properties → Computer Name → Change → Domain, ввод логина/пароля, перезагрузка.
   - Для филиалов без связи с DC: `djoin /provision /domain corp.contoso.local /machine WS-07 /savefile ws07.txt`, перенос файла на компьютер, `djoin /requestODJ /loadfile ws07.txt /windowspath C:\Windows /localos`.
4. **Перезагрузка → проверка**: `whoami` → `CONTOSO\ws07$`; `netdom query` → домен работает. Дополнительно: `nltest /sc_verify:corp.contoso.local` (канал доверия OK), `klist` (билет получен), `gpupdate /force` + `gpresult /r` (политики применились).
5. **Зафиксировать в CMDB**: имя компьютера, OU, кто вводил, дата, модель, серийный номер.

Поясняющий пример: если после перезагрузки `whoami` показывает локальную учётку `WS-07\User`, значит вход выполнен как локальный администратор, а не доменный пользователь. А если `nltest /sc_verify` говорит «status 5 (access denied)», чаще всего виноват сбитый пароль канала или недоступность DC по времени — проверяются `w32tm /query /status` и `Test-NetConnection <dc> -Port 389`.

## Формулы / числа
- Время join: 1–3 мин + перезагрузка 5–10 мин
- Требования: Pro/Enterprise/Education (не Home), рабочий DNS-разрешитель, доступ к DC, локальный администратор для join
- Квота самозаписи компьютеров в AD: 10 (`ms-DS-MachineAccountQuota`), по умолчанию
- Ротация пароля учётной записи компьютера: раз в 30 дней

## Частые ошибки
1. Попытка join на Home Edition — отказ
2. DNS не работает → join молча не проходит («unqualified name»)
3. Непредварительное создание учетной записи компьютера → `netdom` ругается
4. Join без WinRM/Kerberos → ошибка «access denied» (нужно `-Credential`)
5. Забыть `netdom query` — считать домен завершенным по факту перезагрузки

## Worked example
WS-07 (Windows 11 Pro), `netdom join` с учеткой `CONTOSO\Administrator`. Статус через 2 мин — «join complete». После перезагрузки: `whoami` = `CONTOSO\ws07$`. В ОУ `Workstations/Buhgalteria`. Результат: 1 заведённая рабочая станция.

## Хотелки (реализация)
> Пожелания к сайту; реализуются на этапе сборки.

<!-- MODEL: симулятор join — выбираешь способ (GUI / PowerShell / netdom / djoin), вводишь параметры, «консоль» показывает ход: DNS → поиск DC → secure channel → учётная запись → перезагрузка, а при ошибке — понятную диагностику -->
<!-- MODEL: переключатель «до/после join» — карточка рабочей станции меняет поля: локальная учётка → доменная, локальные политики → GPO из OU, `whoami` до/после -->
<!-- MODEL: мини-квиз «почему join не прошёл» — 6 типичных сообщений об ошибке (unqualified name, access denied, Home Edition, DNS timeout...) и правильный шаг проверки -->
<!-- AI-IMAGE: схема join: клиент → DNS (SRV-запрос) → DC → создание учетной записи `ws07$` → перезагрузка → GPO, с подписями на русском -->
<!-- CHECK: чек-лист перед join и после join: версия ОС Pro+ ✔; DNS FQDN ✔; учётная запись компьютера ✔; nltest /sc_verify ✔; перезагрузка ✔ -->
<!-- DO-DONT: таблица «правильно / неправильно» для команды netdom (правильный синтаксис /OU и экранирование пароля) -->

<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: одна проверка в конце темы («Проверьте себя»), мини-игра на пары, «Объясните своими словами», возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- TABLE --> Способы join: GUI / PowerShell / netdom / Djoin — с синтаксисом
<!-- AI-IMAGE: схема join: клиент → DNS → DC → новая учетная запись → перезагрузка -->
<!-- CHECK: версия ОС Pro+ ✔; DNS FQDN ✔; учетная запись компьютера ✔; перезагрузка ✔ -->

## Источники
1. [winitpro.ru — добавить компьютер в домен AD](https://winitpro.ru/index.php/2022/10/06/dobavit-kompyuter-windows-v-domen-ad)
2. [learn.microsoft.com — netdom join](https://learn.microsoft.com/ru-ru/windows-server/administration/windows-commands/netdom-join)
3. [servermon.ru — присоединение к домену AD](https://servermon.ru/blog/pomoshch-v-active-directory/podrobnyy-gayd-prisoedinenie-ustroystva-k-domenu-active-directory.html)
4. [Microsoft Learn — Add-Computer](https://learn.microsoft.com/ru-ru/powershell/module/microsoft.powershell.management/add-computer)
5. [Microsoft Learn — djoin](https://learn.microsoft.com/en-us/windows-server/remote/remote-access/directaccess/directaccess-offline-domain-join) — автономный ввод в домен
6. [Microsoft Learn — nltest](https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/cc731935%28v=ws.11%29) — проверка канала доверия
7. [Википедия — Active Directory](https://en.wikipedia.org/wiki/Active_Directory)

## Проверочная таблица
| Термин | Значение | Проверка |
|---|---|---|
| Учётная запись компьютера | объект AD `WS-07$` | `Get-ADComputer WS-07` |
| Secure channel | доверие «компьютер ↔ DC» | `nltest /sc_verify:<домен>` |
| SRV-запись | локатор DC в DNS | `nslookup -type=SRV _ldap._tcp.dc._msdcs.<домен>` |
| ms-DS-MachineAccountQuota | квота ввода обычными пользователями | 10 по умолчанию |
| djoin | offline domain join | `djoin /provision` |
