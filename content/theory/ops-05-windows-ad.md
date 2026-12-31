# Windows AD · подразделения и политики

*Серверная лаборатория · фаза 02 Сделать · 3 ч · 150 неткоинов*

## Зачем
Управлять тысячами объектов и политиками через логические контейнеры (ОУ), а не вручную.

## История и контекст
До Active Directory в Windows были «домены NT»: плоское пространство имён, один основной контроллер (PDC) и резервные (BDC), а база учётных записей (SAM) синхронизировалась по собственному протоколу. Для небольших сетей этого хватало, но масштабирование и делегирование прав давались тяжело: объекты жили в одной плоской таблице, а общих политик на сотни машин не было.

Active Directory появилась в **Windows 2000 Server** (2000 год): Microsoft выбрала открытые стандарты — LDAP для каталога, Kerberos v5 для проверки подлинности, DNS для поиска контроллеров. Иерархия «лес → домен → подразделение (OU)» позволила делегировать администрирование и применять настройки ко всем компьютерам и пользователям сразу. Вместе с AD в Windows 2000 появились **групповые политики (GPO)**: параметры реестра, безопасности, сценариев входа и установки ПО, которые клиент получает с контроллера. В Windows Server 2003/2008 рубрика расширилась: доменные функциональные уровни, RODC (2008), корзина AD (2008 R2), «тонкие» политики паролей (2008), а в 2006 году вышла консоль **GPMC** (Group Policy Management Console), вошедшая в поставку с Windows Vista и Server 2008.

Проблема, которую AD/GPO решают в Серверной лаборатории: не настраивать 100 компьютеров руками. Задал политику один раз на OU — и через ~1,5 часа она на всех машинах. Это же и главный риск: неверная политика на верхнем уровне мгновенно расходится по всему домену, поэтому тестировать и документировать привязки нужно до раскатки.

## Определение
Подразделение (OU — Organizational Unit) — логический контейнер внутри домена/леса. В ОУ инкапсулируются объекты и привязываются политики. Групповая политика (GPO — Group Policy Object) — набор параметров (Computer Config / User Config), привязанный к ОУ/домену/сайту; наследие «политики сверху вниз». Контейнеры `CN=Users` и `CN=Computers` по умолчанию нельзя защитить политикой — для политик нужны ОУ. GPMC — официальная консоль управления (`gpmc.msc`).

Поясним устройство. AD — это иерархия: **лес (forest)** содержит один или несколько **доменов**, домен содержит **OU**, OU — объекты (пользователи, группы, компьютеры, принтеры). Имена объектов записываются в LDAP-формате: `CN=WS-07,OU=Buhgalteria,OU=Workstations,DC=corp,DC=contoso,DC=local` (CN — Common Name, DC — Domain Component). **Схема (schema)** определяет, какие атрибуты бывают у объектов; её изменение — редкая и необратимая операция. **Глобальный каталог (Global Catalog, GC)** — частичная копия всего леса для быстрого поиска.

GPO состоит из двух частей: **GPC** (Group Policy Container) — объект в каталоге AD с метаданными и ссылками, и **GPT** (Group Policy Template) — папка с файлами в общем ресурсе `SYSVOL`, который реплицируется на все DC. Когда компьютер загружается или пользователь входит, клиент получает список применимых GPO от контроллера и применяет их в порядке **LSDOU**: Local → Site → Domain → OU (от локальной политики к самому близкому OU). Побеждает последняя настройка; **наследование (inheritance)** можно заблокировать (Block Inheritance) или, наоборот, принудительно включить (Enforced). Дополнительно работают **фильтр безопасности** (GPO применяется только к указанным группам) и **WMI-фильтр** (по условию, например, только к ноутбукам).

## Ключевые люди / стандарты
- Microsoft — разработчик Active Directory (Windows 2000 Server, 2000) и GPMC (2006, вошла в Windows Vista / Server 2008).
- Active Directory Domain Services — служба каталога на базе LDAP (RFC 4511) и Kerberos v5 (RFC 4120); DNS — локатор контроллеров (SRV-записи).
- FSMO-роли введены с AD в Windows 2000: 2 на лес и 3 на домен; команда `netdom query fsmo` — штатная проверка.
- Групповые политики: `gpupdate`, `gpresult`, `GPMC (gpmc.msc)`; PowerShell-модуль GroupPolicy (командлеты `New-GPO`, `New-GPLink`, `Get-GPO`).

## Как работает
1. **Создать ОУ** на нужном уровне (например, `OU=Workstations`, `OU=Buhgalteria`). Почему не в `CN=Users`: дефолтные контейнеры — не OU, к ним нельзя привязать GPO. Команда PowerShell: `New-ADOrganizationalUnit -Name "Workstations" -Path "DC=corp,DC=contoso,DC=local"`, вложенный — `-Path "...OU=Workstations,..."`.
2. **Создать GPO «WS-Base»** → привязать к ОУ: `New-GPO -Name "WS-Base"`; `New-GPLink -Name "WS-Base" -Target "OU=Workstations,DC=corp,DC=contoso,DC=local"`.
3. **Конфиг компьютера**: настройки безопасности, ограничение установок, обновления. Computer Configuration применяется при загрузке (и фоново), User Configuration — при входе пользователя; разделение важно, потому что политики компьютера не зависят от того, кто вошёл.
4. **Проверить применение**: `gpresult /r` или `gpupdate /force`. `gpresult /r` показывает, какие GPO применены к текущему пользователю/компьютеру, а `gpresult /h report.html` строит полный HTML-отчёт с победившими параметрами. `gpupdate /force` перечитывает политики немедленно (в обычном режиме клиент обновляет их каждые 90 минут со случайной задержкой 0–30 минут; DC — каждые 5 минут).
5. **Проверить наследование** (GPMC: «Inherited» vs «Applied»): если GPO не видно в отчёте, ищите Block Inheritance на OU или Enforced на верхнем уровне; порядок LSDOU определяет, какая политика победит при конфликте.
6. **Записать в документацию**: кому GPO применяется + негативный сценарий (блокировка наследования). Это пригодится при разборе инцидента и при изменении (Работа 15).
7. **FSMO-роли**: `netdom query fsmo` выводит владельцев пяти ролей — Schema Master и Domain Naming Master (на лес), PDC Emulator, RID Master и Infrastructure Master (на домен). При выводе контроллера из строя роли передаются заранее (например, `Move-ADDirectoryServerOperationMasterRole`).

Поясняющий пример: если `gpresult` на WS-02 показывает «WS-Base — Denied (Filtering: Security)», значит компьютер не входит в группу, на которую нацелен фильтр безопасности, либо GPO отключена на самом OU. Проверять нужно именно фильтрацию, а не перезагрузку.

## Формулы / числа
- FSMO-роли (5 шт.): 2 уровня леса (Schema Master, Domain Naming Master) + 3 уровня домена (PDC Emulator, RID Master, Infrastructure Master)
- Проверка применение — `gpresult` exit code 0 = ok
- Обновление политик: клиенты — каждые 90 мин (±0–30 мин), контроллеры домена — каждые 5 мин
- Глубина дерева OU: практичный предел 4–6 уровней (глубже — сложнее делегирование и отчёты)

## Частые ошибки
1. Привязка GPO к дефолтным контейнерам Users/Computers — не сработает
2. Слишком гранулярные GPO (десятки политик на ОУ)
3. Не проверили «Inherited» vs «Enforced» — политика «отменяется»
4. Без `gpupdate /force` — ожидание применения молча
5. Не зафиксировали FSMO-роли при изменении домена

## Worked example
Домен `corp.contoso.local`. Создана `OU=Workstations/Buhgalteria`. Привязана GPO «WS-Base» (ограничение по установке программ + автоматические обновления). `gpresult` в WS-07 → «Applied». Через WS-02 → «Not Applied» (политика не наследовалась из `OU=Groups`). Результат: политика работает у 32 машин.

## Хотелки (реализация)
> Пожелания к сайту; реализуются на этапе сборки.

<!-- MODEL: OU-дерево + GPO inheritance — drag-and-drop политики на ОУ, стрелка наследования, переключатели Block Inheritance / Enforced с немедленной пересборкой итоговой политики -->
<!-- MODEL: симулятор LSDOU — пользователь выставляет 3–4 политики на разных уровнях (Local/Site/Domain/OU) и видит, какая настройка победит для конкретного компьютера -->
<!-- MODEL: мини-квиз «почему GPO не применилась» — 5 ситуаций с вариантами (не тот уровень, фильтр безопасности, WMI-фильтр, отключена связь, blocked inheritance) -->
<!-- AI-IMAGE: схема «OU → GPO → Пользователь» с наследованием и принудительным применением, стрелки «Inherited»/«Enforced», русские подписи -->
<!-- TABLE-REF: таблица FSMO-ролей (см. ниже) с колонками «уровень» и «команда проверки» -->
<!-- CHECK: чек-лист аудита GPO: привязка на OU ✔; gpresult подтвердил ✔; наследование проверено ✔; фильтры задокументированы ✔ -->

<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: одна проверка в конце темы («Проверьте себя»), мини-игра на пары, «Объясните своими словами», возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- MODEL: OU-дерево + GPO inheritance — drag-and-drop политики на ОУ, стрелка наследования -->
<!-- TABLE --> FSMO-роли: Schema Master, Domain Naming Master, PDC Emulator, RID Master, Infrastructure Master — лес vs домен
<!-- AI-IMAGE: схема «OU → GPO → Пользователь» с наследованием/принуждением -->
<!-- CHECK: ОУ созданы ✔; GPO привязано ✔; inheritance проверено ✔; gppresult проверено ✔ -->

## Источники
1. [itfresh.ru — Active Directory administration guide 2026](https://itfresh.ru/articles/active-directory-administration-guide-2026.html)
2. [winitpro.ru — GPMC](https://winitpro.ru/index.php/2022/11/15/gpmc-upravlenie-gruppovymi-politikami-active-directory)
3. [winitpro.ru — передача FSMO-ролей](https://winitpro.ru/index.php/2012/03/06/peredacha-rolej-fsmo)
4. [sysadminhub.ru — проверка FSMO](https://sysadminhub.ru/produkty-microsoft/windows-server/check-fsmo-roles)
5. [Microsoft Learn — Active Directory Domain Services overview](https://learn.microsoft.com/ru-ru/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview)
6. [Microsoft Learn — Understanding FSMO roles](https://learn.microsoft.com/ru-ru/windows-server/identity/ad-ds/manage/understand-fsmo-roles)
7. [Microsoft Learn — gpresult](https://learn.microsoft.com/ru-ru/windows-server/administration/windows-commands/gpresult)
8. [Википедия — Active Directory](https://en.wikipedia.org/wiki/Active_Directory)

## Проверочная таблица
| Термин | Значение | Команда/проверка |
|---|---|---|
| OU | подразделение в домене | `New-ADOrganizationalUnit` |
| GPO | объект групповой политики | `Get-GPO -All`, `gpresult /r` |
| LSDOU | порядок применения политик | отчёты GPMC |
| FSMO | 5 ролей владения операциями | `netdom query fsmo` |
| Block/Enforced | блокировка наследования / принудительное применение | GPMC |
