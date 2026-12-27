# Мониторинг, алерты и логи

*Серверная лаборатория · фаза 03 Проверить · 2 ч · 150 неткоинов*

## Зачем
Видеть отказ до пользователя — оповещать, когда что-то упало.

## История и контекст
Мониторинг инфраструктуры прошёл путь от «позвонить админу» до систем с миллионами метрик. В 1999 году Итан Галстад (Ethan Galstad) выпустил **Nagios** — первый массовый open-source инструмент проверок доступности и алертов; в 2005 году Алексей Владишев (Alexei Vladishev) создал **Zabbix**, добавивший агентский сбор метрик и базы данных. В 2006-м появился Graphite для временных рядов (TSDB). Все они хорошо отвечали на вопрос «жив ли сервер», но плохо хранили тысячи измерений с разными метками.

Ответ на это дал **Prometheus**: его в 2012 году начали делать в SoundCloud инженеры Юлиус Вольц (Julius Volz) и Бьёрн Рабенштайн (Björn Rabenstein), вдохновлённые системой Borgmon из Google. Prometheus предложил pull-модель (сервер сам опрашивает цели), многомерные метки (labels) и язык запросов PromQL. В 2015 году проект открыли, в 2016-м он стал вторым проектом CNCF (после Kubernetes), а в августе 2018 года — «выпускником» CNCF. Рядом выросли **Alertmanager** (маршрутизация и группировка алертов) и **Node Exporter** (системные метрики Linux). **Grafana** (Торкель Эдегор, Torkel Ödegaard, 2014) стала стандартом визуализации. Тогда же, в книге Google SRE (2016), закрепились понятия SLI/SLO и «золотые сигналы» (задержка, трафик, ошибки, насыщение).

Проблема, которую решает мониторинг в Серверной лаборатории: обнаружить проблему раньше пользователя. Если диск заполнен на 95% или сервис не отвечает, нужно не «когда-нибудь», а за минуты получить алерт с понятным контекстом — и не утонуть в спаме ложных срабатываний.

## Определение
Prometheus — pull-модель метрик; Node Exporter — системные метрики (CPU, RAM, диск, сеть, systemd); Grafana — дашборд; Alertmanager — dedup/группировка/routing → Telegram/email. Alerting rules — firing alerts → Alertmanager → receiver → notification. SLA uptime 99.9% = 8 ч 45 мин 57 с/год (43 мин 50 с/месяц).

Разберём механику. **Метрика** — числовой показатель с именем и набором меток: например, `node_cpu_seconds_total{mode="idle",instance="srv-01:9100"}`. **Pull-модель** означает, что Prometheus сам ходит по списку целей (targets) на HTTP-эндпоинт `/metrics` каждые `scrape_interval`; если цель не отвечает, метрика `up == 0`. Это удобнее push: сервер знает о всех целях, а сеть в закрытом контуре не требует входящих соединений к экспортёрам. **Exporter** — агент, переводящий внутренние метрики (ядро Linux, nginx, PostgreSQL) в формат Prometheus; **Node Exporter** слушает порт 9100. **TSDB** (time series database) хранит семплы; по умолчанию retention 15 дней (`--storage.tsdb.retention.time=15d`). **PromQL** — язык запросов: `rate(node_cpu_seconds_total{mode="idle"}[5m])` даёт среднюю загрузку CPU, `node_filesystem_avail_bytes` — свободное место.

**Alerting** устроен в два этапа: правило (alerting rule) в Prometheus вычисляется периодически (`evaluation_interval`, обычно 15 с) и, если условие держится дольше `for`, переходит из pending в firing; затем алерт уходит в Alertmanager. Alertmanager группирует однотипные алерты (`group_by`), подавляет дубли (`repeat_interval`), подавляет зависимые (`inhibition`, например, если упал весь узел — молчат алерты по его сервисам), поддерживает «тишину» (`silence`) и маршрутизирует по приоритету: critical → пейджер/телефон, warning → Telegram/почта.

Отдельно — **SLA/SLO/SLI**: SLI — измеряемый показатель (доля успешных запросов), SLO — цель (99.9%), SLA — обещание с последствиями. Uptime-математика: 99.9% в среднем месяце (730.5 ч) = 43 мин 50 с простоя, в году (365.25 сут) — 8 ч 45 мин 57 с.

## Ключевые люди / стандарты
- Итан Галстад — Nagios (1999); Алексей Владишев — Zabbix (2005); Graphite (2006, Крис Дэвис).
- Юлиус Вольц и Бьёрн Рабенштайн — Prometheus (2012, SoundCloud; открыт в 2015; CNCF с 2016, graduated 2018); Alertmanager и Node Exporter — часть экосистемы Prometheus.
- Торкель Эдегор — Grafana (2014); Google SRE (2016) — SLO, «золотые сигналы»; OpenMetrics (2018) — стандартизация формата метрик.

## Как работает
1. **Установить Node Exporter на все серверы (port 9100)**: скачать бинарник или `apt install prometheus-node-exporter`; служба systemd, проверка `curl -s localhost:9100/metrics | head`, `ss -tlnp | grep 9100`.
2. **Prometheus — scrape interval 15s, retention 15 дней**. Конфиг `prometheus.yml`:
```
global: { scrape_interval: 15s, evaluation_interval: 15s }
scrape_configs:
  - job_name: node
    static_configs:
      - targets: ['srv-01:9100', 'srv-02:9100']
rule_files: ['alerts.yml']
```
Запуск: `prometheus --config.file=prometheus.yml --storage.tsdb.retention.time=15d`; проверка синтаксиса — `promtool check config prometheus.yml` и `promtool check rules alerts.yml`. Почему 15 с: компромисс между детализацией (минута сглаживает пики) и объёмом: 15 с — 4 семпла в минуту на серию; 20 серверов × ~500 серий ≈ 10 000 серий → ~40 000 семплов/мин (~2–5 КБ на 1000 семплов в сжатом виде).
3. **Grafana — 12 дашбордов** (CPU, RAM, диск, сеть, systemd, etc.): добавить Prometheus как источник (URL `http://prometheus:9090`), импортировать дашборд Node Exporter Full (id 1860) или собрать свои панели с PromQL-запросами.
4. **Alertmanager — routing: critical → pager, warning → email; inhibition + grouping**. Пример правила в `alerts.yml`: `alert: HostDown`, `expr: up == 0`, `for: 1m`, `labels: {severity: critical}`. В Alertmanager: `route: {group_by: [alertname], group_wait: 30s, group_interval: 5m, repeat_interval: 4h, receiver: telegram, routes: [{matchers: [severity="critical"], receiver: pager}]}`; проверка конфига `amtool check-config alertmanager.yml`.
5. **Проверка — тестовый алерт, ack, resolve**: временно погасите цель или выставьте `expr: vector(1)`; убедитесь, что уведомление пришло в нужный канал, что алерт можно «замолчать» (`silence`) и что после устранения он уходит в resolved.

Поясняющий пример: если алерт «диск заполнен» приходит каждые 5 минут — уменьшите частоту через `repeat_interval: 4h`; если при падении сервера приходит 30 алертов (по каждому сервису) — настройте `inhibition`: при `up == 0` подавлять алерты этого instance. Это отличает зрелый мониторинг от «спама».

## Формулы / числа
- 99.9% uptime = 0.001 × 8760 h = 8.76 h = 8 ч 45 мин 57 с/год
- 99.99% uptime = 52 мин 36 с/год (4 мин 23 с/месяц)
- Scrape interval: `scrape_interval: 15s`
- Семплов в минуту на серию: 60 / 15 = 4; retention 15 дней ≈ 21 600 семплов на серию
- `group_wait` 30 с — первая задержка перед отправкой; `group_interval` 5 мин — интервал досылки изменений; `repeat_interval` 4 ч — напоминание

## Частые ошибки
1. Только ping — разрыв невидим
2. Алерты без ack — спам
3. Метрики не верифицированы (нет test-alert)
4. Retention too short — история <7 дней
5. Нет проверки Alertmanager routing

Дополнение: 6. мониторинг без алертов на диск/сертификат (диск кончится ночью, а узнаем утром); 7. `for: 0s` на критичных правилах — ложные срабатывания при кратковременных всплесках.

## Worked example
20 серверов. Scrape 15s. 14 алертов firing, routing: 3 critical (P1) → pager, 11 warning → Telegram. Ack через 12 мин. Результат: 100% uptime подтверждён за 30 дней, 0 false-positive за неделю.

## Хотелки (реализация)
> Пожелания к сайту; реализуются на этапе сборки.

<!-- MODEL: monitoring pipeline: сервер → Node Exporter → Prometheus → Alertmanager → Grafana → Telegram; клик по узлу показывает метрику, запрос PromQL и команду проверки -->
<!-- MODEL: конструктор alerting rule — выбираешь метрику (`up`, диск, CPU), условие и `for`, получаешь YAML и симуляцию «pending → firing → resolved» -->
<!-- MODEL: тренажёр Alertmanager routing — задаёшь severity, видишь, куда уйдёт уведомление (pager/email/Telegram), и почему при `inhibition` оно подавлено -->
<!-- AI-IMAGE: схема Prometheus → Alertmanager → Grafana: pull-стрелки от серверов к Prometheus, подписи портов (9100, 9090), русские подписи -->
<!-- MODEL: калькулятор uptime — ползунок SLA и период (месяц/год), показывает допустимый простой; сосед — «бюджет ошибок SLO» -->
<!-- CHECK: чек-лист мониторинга: 20 серверов scrape ✔; 12 дашбордов ✔; тестовый алерт ✔; retention ≥15d ✔; маршрутизация проверена ✔ -->

<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: микропроверка после блока (1–2 вопроса), «объясни своими словами» в конце темы, возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- MODEL: monitoring pipeline: сервер → Node Exporter → Prometheus → Alertmanager → Grafana → Telegram -->
<!-- TABLE --> uptime math: 99 / 99.9 / 99.99 / 99.999 — простои за месяц/год
<!-- AI-IMAGE: схема Prometheus→Alertmanager→Grafana -->
<!-- CHECK: 20 серверов scraпаем ✔; 12 дашбордов ✔; тестовый алерт ✔; retention ≥15d ✔ -->

## Источники
1. [prometheus.io — Alertmanager](https://prometheus.io/docs/alerting/latest/alertmanager)
2. [andko.ru — Node Exporter + Grafana](https://andko.ru/monitoring-metrik-linux-serverov-s-pomoshhyu-prometheus-and-grafana)
3. [selectel — мониторинг с Prometheus](https://habr.com/ru/companies/selectel/articles/275803)
4. [shootnick.ru/uptime — uptime math](https://shootnick.ru/uptime)
5. [prometheus.io — Overview](https://prometheus.io/docs/introduction/overview/)
6. [github.com/prometheus/node_exporter](https://github.com/prometheus/node_exporter)
7. [grafana.com — документация Grafana](https://grafana.com/docs/grafana/latest/)
8. [Википедия — Prometheus (software)](https://en.wikipedia.org/wiki/Prometheus_(software))

## Проверочная таблица
| Термин | Значение | Проверка |
|---|---|---|
| Node Exporter | метрики Linux, порт 9100 | `curl localhost:9100/metrics` |
| Prometheus | pull-сбор метрик, порт 9090 | `promtool check config` |
| PromQL | язык запросов | `up`, `rate(...[5m])` |
| Alertmanager | маршрутизация алертов, порт 9093 | `amtool check-config` |
| SLA 99.9% | простой | 43 мин 50 с/мес, 8 ч 45 мин 57 с/год |
