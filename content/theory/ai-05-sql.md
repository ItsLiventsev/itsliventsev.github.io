# База знаний и SQL-практика

*ИИ-лаборатория · ПМ.02 · трек 5 из 8 · 108 ч по программе · 2–3 ч на прохождение*

## Зачем
Чтобы ИИ-помощник отвечал по твоим данным, их нужно достать из базы, очистить и защитить. Пишем SQL-запросы, готовим датасет для обучения и учимся не пропускать чужие команды в запросы.

## История и контекст
SQL появился в IBM System R в 1970-х: Дональд Чемберлен и Рэймонд Бойс в 1974 году описали язык SEQUEL, позже переименованный в SQL. Стандарт ANSI вышел в 1986 году, ISO — в 1987-м; современные редакции — SQL:2016, SQL:2023. SQL-инъекции получили публичную известность в 1998 году: Rain Forest Puppy опубликовал материал в Phrack №54; OWASP включил их в Top 10 с первого выпуска (2003). Основная защита — параметризованные запросы (prepared statements) — описана в SQL-92.

## Определение
**DDL** — CREATE TABLE, ALTER TABLE, DROP TABLE; **DML** — INSERT, SELECT, UPDATE, DELETE. **Индекс** — структура (обычно B-tree), ускоряющая поиск по столбцу. **Нормализация** — 1НФ/2НФ/3НФ (см. трек 2.1). **SQL-инъекция** — OWASP: «уязвимость, в которой приложение строит SQL-запросы, используя невалидированный пользовательский ввод». **Параметризация** — запрос с привязанными параметрами (prepared statements), а не склейка строк.

## Ключевые люди / технологии
- Дональд Чемберлен, Рэймонд Бойс — SEQUEL/SQL (1974)
- ANSI X3.135-1986, ISO/IEC 9075 — стандарты SQL
- OWASP — Query Parameterization Cheat Sheet, Top 10

## Как работает
1. **Создание таблиц**: `CREATE TABLE students (id SERIAL PRIMARY KEY, fullname TEXT, email TEXT UNIQUE);`
2. **Заполнение**: `INSERT INTO students (fullname, email) VALUES ('Иванов Иван', 'ivanov@example.com');`
3. **Выборка**: `SELECT * FROM students WHERE email LIKE '%@example.com';`
4. **Чистка**: дубликаты — `GROUP BY ... HAVING COUNT(*) > 1`; пропуски — `IS NULL`; форматы — `CAST`/`TO_DATE`.
5. **Защита**: параметризация — `SELECT ... WHERE id = $1`; конкатенация строк с вводом запрещена.

Почему так: запрос проходит разбор, построение плана и выполнение; без индекса поиск идёт полным сканом, а пользовательская строка, склеенная с SQL, меняет синтаксис запроса — так рождается инъекция.

## Формулы / числа
- Дубликаты: `SELECT email, COUNT(*) FROM students GROUP BY email HAVING COUNT(*) > 1;`
- Пропуски: `SELECT email FROM students WHERE email IS NULL;`
- Уязвимый запрос: `SELECT * FROM users WHERE id = 'admin' OR '1'='1'`
- Защищённый: `SELECT * FROM users WHERE id = $1` (параметр передаётся отдельно)

## Частые ошибки
1. Конкатенация строк в запросе — SQL-инъекция
2. Нет индекса на foreign key — медленный поиск
3. DISTINCT без COUNT — не видно, сколько дубликатов
4. `IS NULL` не ловит пустые строки `''` — нужен `OR email = ''`
5. Выдача `SELECT *` в API — лишние поля утекают наружу

## Worked example
Найти дубликаты email и пустые значения в `students`:
```sql
SELECT email, COUNT(*) FROM students GROUP BY email HAVING COUNT(*) > 1;
SELECT email FROM students WHERE email IS NULL OR email = '';
```
Из 120 строк найдено 8 дублей (6 пар) и 3 пустых email.

## Хотелки (реализация)
<!-- MODEL: SQL-песочница — ввод запроса, мгновенный результат и объяснение ошибки -->
<!-- MODEL: демонстрация инъекции → защита: переключатель «конкатенация / параметр» -->
<!-- CHECK: мини-квиз «какой запрос уязвим?» -->
<!-- AI-IMAGE: схема «параметризация отделяет код от данных» -->
<!-- QUICK REF: шпаргалка «DDL/DML и три правила безопасности» -->

<!-- HIGHLIGHT: важные имена, годы, стандарты (RFC/IEEE) и числа — визуально выделять в тексте (чип года, подчёркивание имени, тултип с источником); конкретный дизайн — на усмотрение сборщика -->
<!-- LEARN: одна проверка в конце темы («Проверьте себя»), мини-игра на пары, «Объясните своими словами», возврат к понятиям через 1/3/7 дней (spaced repetition) — см. README, «Паттерны обучения» -->
<!-- GAME: мини-игра на тему — «найди ошибку» / «сопоставь пары» / «расположи шаги» (выбор — на усмотрение сборщика) -->

## Ed-форматы / маркеры
<!-- IMG: SQL query flowchart -->
<!-- TABLE --> DDL/DML команды: CREATE/INSERT/SELECT/UPDATE/DELETE
<!-- CHECK: DDL ✔; DML ✔; индекс ✔; защита ✔ -->

## Источники
1. [ru.wikipedia.org/wiki/SQL](https://ru.wikipedia.org/wiki/SQL)
2. [OWASP — Query Parameterization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html)
3. [en.wikipedia.org/wiki/SQL_injection](https://en.wikipedia.org/wiki/SQL_injection)
4. [PostgreSQL docs — CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html)
5. [ISO/IEC 9075 — Wikipedia](https://en.wikipedia.org/wiki/ISO/IEC_9075)

## Проверочная таблица
| Термин | Значение |
|---|---|
| DDL / DML | CREATE/ALTER vs INSERT/SELECT |
| Индекс | ускоряет поиск (B-tree) |
| SQL-инъекция | ввод меняет синтаксис запроса |
| Параметризация | prepared statements: код ≠ данные |
| GROUP BY + HAVING | поиск дубликатов |
