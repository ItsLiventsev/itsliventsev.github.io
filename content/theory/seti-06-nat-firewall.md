# NAT и межсетевой экран

*Сетевая лаборатория · фаза 03 Проверить · 2 ч · 150 неткоинов*

## Зачем
Граница сети: один внешний адрес — много внутренних; правила доступа вместо ручной проверки.

## История и контекст
К концу 1980-х стало ясно, что 32-битного IPv4 не хватит растущему интернету, а переводить организации на IPv6 быстро не выйдет. В мае 1994 года Кьелль Эгеванг (Kjeld Egevang) и Пол Фрэнсис (Paul Francis) предложили NAT в RFC 1631: адрес внутренней сети подменяется на внешний при выходе и восстанавливается при возврате. В 1996-м RFC 1918 закрепил частные диапазоны, которыми можно пользоваться без согласования с IANA. Первая редакция описывала базовый NAT «один-к-одному»; массовым же стал NAPT — трансляция адреса и порта, когда десятки хостов делят один внешний IP (RFC 3022, «Traditional NAT», январь 2001; терминология — RFC 2663, 1999). Позже появились CGNAT для провайдеров (RFC 6598, 2012, диапазон 100.64.0.0/10), механизмы обхода NAT для приложений (STUN RFC 5389, ICE RFC 8445) и IPv6, где NAT в принципе не нужен.

Межсетевой экран (firewall) прошёл путь от «screening router» с фильтром пакетов (после червя Морриса 1988 года) до stateful-фаерволов 1990-х: Check Point (1993), Cisco PIX (1994). В Linux netfilter/iptables появились в ядре 2.4 (2001, Расти Расселл, проект netfilter с 1999), а nftables (Пабло Нейра Аюсо) вошли в ядро 3.13 (2014) и пришли на смену iptables. Границы: NAT — механизм трансляции адресов, он не является средством обеспечения безопасности; фильтрация — отдельная функция.

## Определение
NAT (Network Address Translation, RFC 3022) — трансляция IP адресов. MASQUERADE — динамическая трансляция (под DHCP): source IP записывается заново при каждом запросе. iptables — инструмент фильтрации и NAT в Linux (5 цепочек: PREROUTING, INPUT, FORWARD, OUTPUT, POSTROUTING).

Расшифруем термины: SNAT (Source NAT) — подмена адреса источника при выходе (обычно в POSTROUTING); DNAT (Destination NAT) — подмена адреса назначения при входе (PREROUTING), часто это проброс порта (port forwarding); MASQUERADE — разновидность SNAT для динамического внешнего адреса: берёт текущий IP интерфейса и не требует явного `--to-source`; NAPT/PAT (Network Address and Port Translation) — трансляция пары «адрес + порт», позволяющая многим частным хостам выходить через один публичный адрес (именно это в быту зовут NAT). Таблицы iptables: filter (INPUT/FORWARD/OUTPUT — фильтрация), nat (PREROUTING/POSTROUTING/OUTPUT — трансляция), mangle (маркировка), raw (до conntrack), security. Правила просматриваются сверху вниз, срабатывает первое совпавшее.

Уточнение к «5 цепочкам»: пять встроенных цепочек (PREROUTING, INPUT, FORWARD, OUTPUT, POSTROUTING) — верно; таблиц тоже пять (raw, mangle, nat, filter, security). Пакет проходит цепочки в разном порядке в зависимости от направления: входящий транзитный — PREROUTING → FORWARD → POSTROUTING; локальный — PREROUTING → INPUT; исходящий — OUTPUT → POSTROUTING. Трансляция адресов невозможна без включённой маршрутизации: `net.ipv4.ip_forward = 1`.

## Ключевые люди / технологии
- RFC 1631 (1994) — первое описание NAT (Egevang, Francis); RFC 3022 (2001) — Traditional NAT; RFC 2663 (1999) — терминология и архитектура
- RFC 1918 (1996) — частные адреса; RFC 6598 (2012) — CGNAT 100.64.0.0/10
- netfilter/iptables — Расти Расселл (Rusty Russell), Linux 2.4 (2001); nftables — Linux 3.13 (2014)
- conntrack — подсистема отслеживания соединений, состояние NEW/ESTABLISHED/RELATED/INVALID
- Cisco PIX (1994), Check Point (1993) — первые массовые stateful-фаерволы
- STUN (RFC 5389, 2008), ICE (RFC 8445, 2018) — обход NAT для P2P-приложений

## Как работает
1. Пакет входит на маршрутизатор → PREROUTING (NAT dest)
2. PREROUTING → FORWARD (проверка INPUT/FORWARD правил)
3. POSTROUTING → исходящий интерфейс (NAT source — MASQUERADE для DHCP)
4. iptables-правил: `-t nat -A POSTROUTING -s 10.0.0.0/24 -o eth0 -j MASQUERADE`

**Почему именно так.** В таблице nat трансляция назначения должна случиться до решения о маршрутизации (иначе маршрутизатор не поймёт, что DNAT-адрес — локальный), поэтому DNAT помещают в PREROUTING. Трансляция источника — наоборот, в POSTROUTING, когда уже известен выходной интерфейс: тогда можно подставить его адрес (это и делает MASQUERADE). Для каждого соединения ядро заводит запись в conntrack: (источник, порт, назначение, порт, протокол) → трансляция. Обратный пакет автоматически раскручивается по этой записи — поэтому входящему ответу не нужны отдельные разрешающие правила, достаточно `-m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT`. Состояния: NEW (первый пакет соединения), ESTABLISHED (пакет соединения, виденного в обе стороны), RELATED (связанное, например FTP-данные или ICMP-ошибка), INVALID (не распознано).

**Порядок прохождения пакета.** Входящий на LAN-интерфейсе клиент 10.0.0.5 шлёт пакет на 8.8.8.8.

1. PREROUTING: правил DNAT нет — адрес не меняется.
2. Маршрутизация: 8.8.8.8 не локальная сеть → пакет идёт в цепочку FORWARD (не INPUT).
3. FORWARD: политика DROP, но есть разрешение для LAN → OK.
4. POSTROUTING: MASQUERADE меняет 10.0.0.5:51234 на 192.168.0.10:40001 и запоминает это в conntrack.
5. Ответ 8.8.8.8:80 на 192.168.0.10:40001 попадает в PREROUTING, по записи conntrack обратно превращается в 10.0.0.5:51234 и уходит в LAN.

Если `ip_forward=0`, шаг FORWARD не выполнится и пакет будет отброшен. Если правило MASQUERADE добавить в FORWARD/INPUT, а не POSTROUTING, оно не сработает — не та цепочка.

**Проброс порта (DNAT).** Веб-сервер 10.0.0.10:80 за NAT: `-t nat -A PREROUTING -i eth0 -p tcp --dport 8080 -j DNAT --to-destination 10.0.0.10:80`, плюс разрешить FORWARD `-p tcp -d 10.0.0.10 --dport 80 -j ACCEPT`. Если клиент из той же LAN обращается к внешнему IP:8080, нужен ещё hairpin (SNAT для внутренних источников), иначе ответ пойдёт напрямую в LAN и соединение не сойдётся. Почему NAT не равен фаерволу: NAT лишь переписывает заголовки, но не регулирует, кому можно; без политик filter трафик пройдёт. MASQUERADE дороже SNAT (подстановка адреса на каждый пакет), поэтому для статического внешнего адреса предпочтительнее `-j SNAT --to-source 203.0.113.5`. Правила iptables не сохраняются между перезагрузками сами — их сохраняют (`iptables-save > /etc/sysconfig/iptables` в RHEL/Alterator, `netfilter-persistent save` в Debian) или ведут в nftables-конфиге. В ALT Linux используют iptables или nftables (современные версии — nftables) через системные службы; проверять активные правила: `nft list ruleset`, `iptables -t nat -L -v -n`.

**nftables.** Тот же смысл, другой синтаксис: `nft add rule ip nat postrouting ip saddr 10.0.0.0/24 oifname "eth0" masquerade`. Плюсы: один инструмент вместо iptables/ip6tables/arptables, атомарные наборы правил, быстрее при больших списках; `iptables-nft` транслирует старые команды в nftables.

## Формулы / числа
- `-t nat -A POSTROUTING -s 10.0.0.0/24 -o eth0 -j MASQUERADE`
- Портовая часть TCP/UDP — 16 бит: до 65 535 портов; при один-к-одному NAPT один внешний IP обслуживает ~65 тыс. одновременных соединений на протокол
- Запись conntrack: (src IP, src port, dst IP, dst port, proto) + трансляция; тайм-ауты по умолчанию: TCP ESTABLISHED — до 5 суток (432 000 с), UDP — 30 с
- ip_forward: `sysctl net.ipv4.ip_forward=1` (или `/etc/sysctl.conf`)
- Порты 1024–65535 — динамические порты источника

## Частые ошибки
1. Правило в POSTROUTING без DNAT — пакет не дойдёт
2. Забыть перенаправление порта — клиенты не видят сервер
3. Забыть фиксацию правила — если перестартовать iptables, всё исчезнет
4. Использовать NAT вместо firewall — NAT не закрывает, только трансляции
5. Не включён `ip_forward` — маршрутизатор молча отбрасывает транзитные пакеты
6. Политика FORWARD DROP без разрешения LAN/ESTABLISHED — NAT-пакеты не проходят
7. Забыть `-o eth0` в MASQUERADE — правило сработает и на внутренний интерфейс

## Worked example
Внутренняя сеть 10.0.0.0/24 → внешний адрес 192.168.0.10. Правило:
`-t nat -A POSTROUTING -s 10.0.0.0/24 -o eth0 -j MASQUERADE`
Клиент с 10.0.0.5 → `ping 8.8.8.8` → теряет внутренний IP, получает 192.168.0.10.

Расширение кейса: клиент 10.0.0.5:51234 открывает HTTPS к 93.184.216.34:443.
- conntrack: entry [NEW] src=10.0.0.5 dst=93.184.216.34 sport=51234 dport=443 → src=192.168.0.10 sport=40001;
- ответ: src=93.184.216.34 → dst=192.168.0.10:40001 превращается в dst=10.0.0.5:51234 (ESTABLISHED);
- полная конфигурация: `sysctl -w net.ipv4.ip_forward=1`; `iptables -A FORWARD -i lan0 -o eth0 -j ACCEPT`; `iptables -A FORWARD -i eth0 -o lan0 -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT`; `iptables -P FORWARD DROP`; `iptables -t nat -A POSTROUTING -s 10.0.0.0/24 -o eth0 -j MASQUERADE`.

<!-- TABLE --> типы NAT: SNAT / DNAT / MASQUERADE / NAPT — что меняет, таблица/цепочка, когда применять

## Хотелки (реализация)
<!-- MODEL: интерактивная «карта PATH» пакета по iptables — перетаскивайте пакет через PREROUTING → решение маршрутизации → INPUT/FORWARD → POSTROUTING, видите src/dst до и после трансляции и запись conntrack -->
<!-- MODEL: конструктор правил — выбираешь таблицу, цепочку, интерфейс, адрес/порт, target (ACCEPT/DROP/MASQUERADE/DNAT/SNAT), получаешь готовую команду iptables и nft, проверка порядка правил -->
<!-- MODEL: симулятор «проброс порта»: корпоративная LAN, сервер 10.0.0.10:80, внешний клиент и внутренний (hairpin) — тумблеры DNAT/SNAT/FORWARD -->
<!-- MODEL: сравнение do/don't — галочки «NAT ≠ firewall», «правила не сохраняются сами», «ip_forward» с подсветкой ошибок -->
<!-- AI-IMAGE: схема «клиент → маршрутизатор → интернет» с NAT и записью conntrack -->
<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: одна проверка в конце темы («Проверьте себя»), мини-игра на пары, «Объясните своими словами», возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- IMG: NAT table routing diagram -->
<!-- AI-IMAGE: схема «клиент → маршрутизатор → интернет» с NAT -->
<!-- TABLE --> типы NAT: SNAT / DNAT / MASQUERADE
<!-- FORMULA: -t nat -A POSTROUTING -s 10.0.0.0/24 -o eth0 -j MASQUERADE -->
<!-- CHECK: правило ✔; внешний IP виден ✔; клиент не видит внутреннюю инфраструктуру ✔ -->

## Источники
1. [RFC 1631 — The IP Network Address Translator (NAT)](https://www.rfc-editor.org/rfc/rfc1631)
2. [RFC 3022 — Traditional IP Network Address Translator (Traditional NAT)](https://www.rfc-editor.org/rfc/rfc3022)
3. [RFC 2663 — IP Networking Address Translation (NAT) Terminology and Considerations](https://www.rfc-editor.org/rfc/rfc2663)
4. [RFC 1918 — Address Allocation for Private Internets](https://www.rfc-editor.org/rfc/rfc1918)
5. [RFC 6598 — IANA-Reserved IPv4 Prefix for Shared Address Space](https://www.rfc-editor.org/rfc/rfc6598)
6. [netfilter.org — документация](https://www.netfilter.org/documentation/)
7. [nftables wiki](https://wiki.nftables.org/wiki-nftables/index.php/Main_Page)
8. [man iptables(8)](https://man7.org/linux/man-pages/man8/iptables.8.html)

## Проверочная таблица
| Термин | Значение |
|---|---|
| SNAT | подмена адреса источника, POSTROUTING |
| DNAT | подмена адреса назначения, PREROUTING (проброс порта) |
| MASQUERADE | SNAT с динамическим внешним IP (берёт адрес интерфейса) |
| conntrack | таблица соединений; ESTABLISHED/RELATED пропускают ответный трафик |
| PREROUTING | первая цепочка для входящего пакета, место DNAT |
| nftables | современная подсистема фильтрации Linux, ядро 3.13 (2014) |
