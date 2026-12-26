/* ==========================================================================
   ИИ-лаборатория — интерактивные стенды треков и хаба
   Терминалы-эмуляторы, доска команды, схемы пайплайнов, матрица прав,
   графики обучения, сравнение промптов. Ноль зависимостей, состояние —
   в localStorage (ключи ai-v1:stand:*). Без JS остаётся статический фолбэк.
   ========================================================================== */
(function () {
  'use strict';

  var STORE = 'ai-v1:stand:';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function read(key, fb) {
    try { var raw = localStorage.getItem(STORE + key); return raw ? JSON.parse(raw) : fb; }
    catch (e) { return fb; }
  }
  function write(key, val) {
    try { localStorage.setItem(STORE + key, JSON.stringify(val)); } catch (e) { /* приватный режим */ }
  }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ======================================================================
     1. ТЕРМИНАЛЫ-ЭМУЛЯТОРЫ
     ====================================================================== */

  function line(text, cls) {
    return { t: text, c: cls || '' };
  }

  var TERMS = {
    hub: {
      prompt: 'student@lab:~/ai-lab$ ',
      intro: [
        ['# Учебный терминал ИИ-лаборатории. Введи help — покажу, что умеет проект.', 'm'],
        ['student@lab:~/ai-lab$ ls', 'p'],
        ['README.md  app.py  data/  prompts/  tests/', '']
      ],
      help: [
        'Доступные команды:',
        '  ls                     — файлы учебного проекта',
        '  cat README.md          — краткое описание проекта',
        '  python quickstart.py   — первый запрос к заглушке модели',
        '  pytest -q              — запустить проверки',
        '  clear                  — очистить экран'
      ],
      cmds: {
        ls: function () { return ['README.md  app.py  data/  prompts/  tests/']; },
        'cat README.md': function () {
          return [
            '# ИИ-лаборатория — учебный проект',
            '',
            'Курс из 8 треков: код для ИИ, данные и БД, модели и промпты.',
            'Запуск: python quickstart.py',
            'Проверки: pytest -q (4 теста)',
            ''
          ];
        },
        'python quickstart.py': function () {
          return [
            '+ → запрос: «Как работает маска подсети?»',
            '  · проверка входа: ok',
            '  … обращение к заглушке модели: 0.84 с',
            '← ответ: «Маска подсети делит IP-адрес на адрес сети и адрес узла.»',
            '+ ✓ JSON сохранён в answer.json · 184 символа'
          ];
        },
        'pytest -q': function () {
          return [
            '....                                                                     [100%]',
            '+ 4 passed in 0.42s'
          ];
        }
      }
    },

    'm01-01': {
      prompt: 'student@lab:~/call_model$ ',
      intro: [
        ['# Проект трека 1.1 — модуль call_model. Попробуй: ls, cat call_model.py, python demo.py', 'm'],
        ['student@lab:~/call_model$ ls', 'p'],
        ['README.md  call_model.py  demo.py  tests/test_call_model.py', '']
      ],
      help: [
        'Команды стенда:',
        '  ls                          — файлы проекта',
        '  cat call_model.py           — исходник модуля',
        '  python demo.py              — обычный запрос',
        '  python demo.py --empty      — пустой запрос и ошибка',
        '  python -m unittest -v      — тесты модуля',
        '  clear                       — очистить экран'
      ],
      cmds: {
        ls: function () { return ['README.md  call_model.py  demo.py  tests/test_call_model.py']; },
        'cat call_model.py': function () {
          return [
            'import json',
            'from unittest.mock import Mock',
            '',
            'def call_model(query):',
            '    if not query or not query.strip():',
            '        raise ValueError("запрос пустой")',
            '    model = Mock(return_value={"answer": "Маска делит адрес на сеть и узел."})',
            '    return json.dumps({"query": query, "answer": model.return_value["answer"]})'
          ];
        },
        'python demo.py': function () {
          return [
            '→ query: «Что такое маска подсети?»',
            '+ ← {"query": "Что такое маска подсети?", "answer": "Маска делит адрес на сеть и узел."}',
            '+ exit code 0'
          ];
        },
        'python demo.py --empty': function () {
          return [
            '! Traceback (most recent call last):',
            '!   File "demo.py", line 6, in <module>',
            '!     print(call_model(""))',
            '!   File "call_model.py", line 5, in call_model',
            '!     raise ValueError("запрос пустой")',
            '! ValueError: запрос пустой',
            '# Ошибка ожидаемая: валидация сработала до вызова модели.'
          ];
        },
        'python -m unittest -v': function () {
          return [
            'test_empty_query (tests.test_call_model.TestCallModel) ... ok',
            'test_normal_query (tests.test_call_model.TestCallModel) ... ok',
            'test_returns_json (tests.test_call_model.TestCallModel) ... ok',
            '----------------------------------------------------------------------',
            'Ran 3 tests in 0.004s',
            '+ OK'
          ];
        }
      }
    },

    'm01-03': {
      prompt: 'student@lab:~/call_model$ ',
      intro: [
        ['# Проверяем модуль тестами. Начни с pytest -v — один тест упадёт.', 'm'],
        ['student@lab:~/call_model$ pytest -v', 'p']
      ],
      help: [
        'Команды стенда:',
        '  pytest -v              — все тесты подробно',
        '  pytest --cov=call_model — покрытие кода',
        '  pytest -k long -q      — только упавший тест',
        '  cat tests/test_call_model.py — исходник тестов',
        '  clear                  — очистить экран'
      ],
      cmds: {
        'pytest -v': function () {
          return [
            '============================= test session starts =============================',
            'tests/test_call_model.py::test_normal_response PASSED                    [ 25%]',
            'tests/test_call_model.py::test_empty_query PASSED                        [ 50%]',
            'tests/test_call_model.py::test_network_error PASSED                      [ 75%]',
            '! tests/test_call_model.py::test_long_query FAILED                       [100%]',
            '! E   AssertionError: запрос длиннее 1000 символов должен отклоняться',
            '! tests/test_call_model.py:31: AssertionError',
            '========================= 1 failed, 3 passed in 0.12s =========================',
            '# Причина: в call_model нет проверки максимальной длины запроса.'
          ];
        },
        'pytest --cov=call_model': function () {
          return [
            'Name             Stmts   Miss  Cover   Missing',
            '----------------------------------------------',
            'call_model.py       18      3    83%   14-16',
            '----------------------------------------------',
            'TOTAL               18      3    83%'
          ];
        },
        'pytest -k long -q': function () {
          return [
            'F                                                                        [100%]',
            '! FAILED tests/test_call_model.py::test_long_query - AssertionError',
            '1 failed in 0.05s'
          ];
        },
        'cat tests/test_call_model.py': function () {
          return [
            'def test_long_query():',
            '    with pytest.raises(ValueError):',
            '        call_model("а" * 1500)',
            '',
            'def test_empty_query():',
            '    with pytest.raises(ValueError):',
            '        call_model("")'
          ];
        }
      }
    },

    'm02-01': {
      prompt: 'student@lab:~$ ',
      intro: [
        ['# Подключись к учебной базе college под ролью analyst: psql -U analyst -d college', 'm'],
        ['student@lab:~$ psql -U analyst -d college', 'p'],
        ['psql (16.2)', 'Подключение к базе college как analyst…', '+ Подключено. Доступны только разрешённые таблицы.']
      ],
      help: [
        'Команды стенда:',
        '  psql -U analyst -d college   — войти как analyst',
        '  psql -U admin -d college     — войти как admin',
        '  \\dt                          — список таблиц',
        '  \\du                          — список ролей',
        '  SELECT id, name FROM students LIMIT 3;',
        '  SELECT * FROM kb_chunks LIMIT 2;',
        '  GRANT SELECT ON kb_chunks TO analyst;',
        '  REVOKE SELECT ON kb_chunks FROM analyst;',
        '  clear                        — очистить экран'
      ],
      connect: function (user) {
        if (user === 'admin') {
          return {
            prompt: 'college=# ',
            lines: [
              'psql (16.2)',
              'Подключение к базе college как admin…',
              '+ Подключено. Роль admin может выдавать права.'
            ]
          };
        }
        return {
          prompt: 'college=> ',
          lines: ['psql (16.2)', 'Подключение к базе college как analyst…', '+ Подключено. Доступны только разрешённые таблицы.']
        };
      },
      handler: function (raw, st) {
        var cmd = raw.replace(/\s+/g, ' ').trim();
        var low = cmd.toLowerCase();
        var m = low.match(/^psql -u (\w+) -d college$/);
        if (m) {
          var res = TERMS['m02-01'].connect(m[1]);
          st.prompt = res.prompt;
          st.user = m[1];
          return { lines: res.lines };
        }
        if (cmd === '\\dt') {
          return { lines: [
            '              List of relations',
            ' Schema |   Name    | Type  |  Owner',
            '--------+-----------+-------+---------',
            ' public | students  | table | postgres',
            ' public | kb_chunks | table | postgres',
            ' public | models    | table | postgres',
            ' public | audit_log | table | postgres'
          ] };
        }
        if (cmd === '\\du') {
          return { lines: [
            '                             List of roles',
            ' Role name  | Attributes',
            '------------+------------',
            ' analyst    |',
            ' ml_engineer|',
            ' admin      | Superuser'
          ] };
        }
        if (/^select id, name/i.test(cmd) && /from students/i.test(low)) {
          return { lines: [
            ' id | name          | group_name',
            '----+---------------+------------',
            '  1 | Анна Орлова   | ИС-21',
            '  2 | Иван Соколов  | ИС-22',
            '  3 | Мария Лебедева| ИС-21',
            '(3 rows)'
          ] };
        }
        if (/^select .* from kb_chunks/i.test(low)) {
          var key = 'analyst|kb_chunks|SELECT';
          if (isGranted('analyst', 'kb_chunks', 'SELECT')) {
            return { lines: [
              ' id | chunk_text                          | topic',
              '----+-------------------------------------+------',
              '  1 | Маска подсети делит IP-адрес…       | сети',
              '  2 | Префикс /24 оставляет 254 адреса…   | сети',
              '(2 rows)'
            ] };
          }
          return { lines: ['! ERROR: permission denied for table kb_chunks', '# Роль analyst не имеет права SELECT на kb_chunks.'] };
        }
        if (/^grant select on kb_chunks to analyst;?$/i.test(cmd)) {
          if (st.user !== 'admin') {
            return { lines: ['! ERROR: must be owner of table kb_chunks', '# Войди как admin: psql -U admin -d college'] };
          }
          grantMatrix('analyst', 'kb_chunks', 'SELECT', true);
          return { lines: ['GRANT', '+ Право SELECT на kb_chunks выдано роли analyst. Матрица обновилась.'] };
        }
        if (/^revoke select on kb_chunks from analyst;?$/i.test(cmd)) {
          if (st.user !== 'admin') {
            return { lines: ['! ERROR: must be owner of table kb_chunks', '# Войди как admin: psql -U admin -d college'] };
          }
          grantMatrix('analyst', 'kb_chunks', 'SELECT', false);
          return { lines: ['REVOKE', '+ Право SELECT на kb_chunks отозвано у роли analyst.'] };
        }
        return { fallback: true };
      }
    },

    'm02-02': {
      prompt: 'sql> ',
      intro: [
        ['# Песочница базы знаний kb (42 документа). Попробуй: SELECT COUNT(*) AS docs FROM kb;', 'm'],
        ['# Или поиск по базе знаний: python search.py "маска подсети"', 'm']
      ],
      help: [
        'Команды стенда:',
        '  SELECT COUNT(*) AS docs FROM kb;',
        '  SELECT id, title, topic FROM kb WHERE topic = \'sql\' LIMIT 3;',
        '  SELECT title FROM kb ORDER BY updated_at DESC LIMIT 3;',
        '  SELECT id, title FROM kb WHERE title LIKE \'%RAG%\';',
        '  python search.py "маска подсети"   — поиск top-k для RAG',
        '  clear                              — очистить экран'
      ],
      cmds: {
        'SELECT COUNT(*) AS docs FROM kb;': function () {
          return [' docs', '------', '   42', '(1 row)'];
        },
        "SELECT id, title, topic FROM kb WHERE topic = 'sql' LIMIT 3;": function () {
          return [
            ' id | title                          | topic',
            '----+--------------------------------+------',
            '  3 | Маска подсети и адресация      | sql',
            '  7 | JOIN: как соединять таблицы    | sql',
            ' 12 | Агрегаты: COUNT, SUM, AVG      | sql',
            '(3 rows)'
          ];
        },
        'SELECT title FROM kb ORDER BY updated_at DESC LIMIT 3;': function () {
          return [
            ' title',
            '---------------------------------',
            ' Промпты: роль, контекст, формат',
            ' RAG: зачем нужны чанки',
            ' Резервное копирование базы',
            '(3 rows)'
          ];
        },
        "SELECT id, title FROM kb WHERE title LIKE '%RAG%';": function () {
          return [
            ' id | title',
            '----+-----------------------------',
            '  8 | RAG: зачем нужны чанки',
            ' 21 | Векторный поиск без магии',
            '(2 rows)'
          ];
        },
        'python search.py "маска подсети"': function () {
          return [
            '· запрос: «маска подсети»',
            '→ vector search: top-3 из 42 документов',
            '  1. Маска подсети и адресация        0.91',
            '  2. CIDR и префикс /24               0.84',
            '  3. Таблица маршрутизации            0.62',
            '+ ✓ ответ собран из чанков 1–2 (демо, без вызова модели)'
          ];
        }
      }
    },

    'm03-02': {
      prompt: 'student@lab:~/api$ ',
      intro: [
        ['# Проверяем API модели. Скопируй команду из подсказки или введи её сам.', 'm'],
        ['student@lab:~/api$ help', 'p'],
        ['help — список команд стенда', '']
      ],
      help: [
        'Команды стенда:',
        '  curl -X POST https://api.lab.local/v1/chat -H "Content-Type: application/json" -d \'{"prompt":"Привет"}\'',
        '  curl -i -X POST https://api.lab.local/v1/chat -H "Content-Type: application/json" -d \'{"prompt":""}\'',
        '  curl -i -X POST https://api.lab.local/v1/chat -H "Content-Type: application/json" -d \'{"prompt":"rate limit"}\'',
        '  curl --retry 2 -X POST https://api.lab.local/v1/chat -H "Content-Type: application/json" -d \'{"prompt":"Привет"}\'',
        '  clear — очистить экран'
      ],
      handler: function (raw, st) {
        var cmd = raw.replace(/\s+/g, ' ').trim();
        if (!/^curl\b/i.test(cmd)) return { fallback: true };
        var data = cmd.match(/-d\s+'([^']*)'/);
        var body = '';
        try { body = data ? JSON.parse(data[1]).prompt : ''; } catch (e) { body = ''; }
        if (data && (body === '' || body == null)) {
          return { lines: [
            'HTTP/1.1 422 Unprocessable Entity',
            'content-type: application/json',
            '',
            '{',
            '  "error": "prompt is required",',
            '  "hint": "передай непустое поле prompt"',
            '}'
          ] };
        }
        if (/rate limit/i.test(body)) {
          return { lines: [
            'HTTP/1.1 429 Too Many Requests',
            'retry-after: 2',
            'content-type: application/json',
            '',
            '{ "error": "rate_limit_exceeded", "limit": 20 }',
            '# Клиент ждёт 2 с и повторяет с Idempotency-Key.'
          ] };
        }
        var retry = /--retry\s+2/.test(cmd);
        st.calls = (st.calls || 0);
        var hit = retry ? true : st.calls > 0;
        st.calls += 1;
        if (hit) {
          return { lines: [
            'HTTP/1.1 200 OK',
            'content-type: application/json',
            'x-cache: HIT',
            'server-timing: cache;dur=4',
            '',
            '{',
            '  "id": "chatcmpl_7f3a",',
            '  "model": "lab-small-1",',
            '  "answer": "Здравствуйте! Чем помочь?",',
            '  "usage": {"prompt_tokens": 12, "completion_tokens": 9},',
            '  "latency_ms": 72',
            '}',
            '+ ✓ ответ из кэша · 72 мс'
          ] };
        }
        return { lines: [
          'HTTP/1.1 200 OK',
          'content-type: application/json',
          'x-cache: MISS',
          'server-timing: model;dur=780',
          '',
          '{',
          '  "id": "chatcmpl_7f3a",',
          '  "model": "lab-small-1",',
          '  "answer": "Здравствуйте! Чем помочь?",',
          '  "usage": {"prompt_tokens": 12, "completion_tokens": 9},',
          '  "latency_ms": 840',
          '}',
          '+ ✓ ответ модели · 840 мс · теперь ответ сохранён в кэше'
        ] };
      }
    },

    'm03-03': {
      prompt: 'student@lab:~/prompts$ ',
      intro: [
        ['# Оценка двух версий промпта по рубрике. Попробуй: python eval.py --prompt A', 'm'],
        ['student@lab:~/prompts$ help', 'p'],
        ['help — список команд стенда', '']
      ],
      help: [
        'Команды стенда:',
        '  python eval.py --prompt A   — короткий промпт одной фразой',
        '  python eval.py --prompt B   — структурированный промпт',
        '  python eval.py --diff       — сравнение версий A и B',
        '  clear                       — очистить экран'
      ],
      cmds: {
        'python eval.py --prompt A': function () {
          return [
            'Вариант A: «Объясни маску подсети»',
            '  полнота      40/100   нет контекста и формата',
            '  точность     55/100   формулировка размытая',
            '  формат       45/100   формат не задан',
            '  понятность   60/100   аудитория не указана',
            '  ИТОГО        50/100'
          ];
        },
        'python eval.py --prompt B': function () {
          return [
            'Вариант B: роль + контекст + задача + ограничения + формат + пример',
            '  полнота      88/100   все шесть блоков на месте',
            '  точность     92/100   есть критерий проверки факта',
            '  формат       90/100   названы пункты и пример',
            '  понятность   86/100   указана аудитория',
            '+ ИТОГО        89/100'
          ];
        },
        'python eval.py --diff': function () {
          return [
            'A → B: добавлены роль, контекст, ограничения, формат и пример',
            'Рубрика: 50 → 89 (+39)',
            '+ Вывод: ответ стал короче на 34% и точнее по фактам.'
          ];
        }
      }
    }
  };

  function renderTermLine(text, cls) {
    var p = el('p', 'ai-term-line' + (cls ? ' ' + cls : ''));
    p.textContent = text;
    return p;
  }

  function initTerminal(root) {
    var id = root.getAttribute('data-ai-term');
    var cfg = TERMS[id];
    if (!cfg) return;
    var out = qs('[data-ai-term-out]', root);
    var form = qs('[data-ai-term-form]', root);
    var input = qs('[data-ai-term-input]', root);
    var reset = qs('[data-ai-term-reset]', root);
    if (!out || !form || !input) return;

    var state = { prompt: cfg.prompt, user: 'analyst', calls: 0, history: [], hpos: -1 };

    function scrollEnd() { out.scrollTop = out.scrollHeight; }
    function append(text, cls) {
      out.appendChild(renderTermLine(text, cls));
      scrollEnd();
    }
    function appendPrompt(cmd) {
      var p = el('p', 'ai-term-line ai-term-cmd');
      p.appendChild(el('span', 'ai-term-ps1-inline', state.prompt));
      p.appendChild(document.createTextNode(cmd));
      out.appendChild(p);
      scrollEnd();
    }
    function appendLines(lines) {
      (lines || []).forEach(function (item) {
        var text = item;
        var cls = '';
        if (typeof item === 'string') {
          if (item.indexOf('! ') === 0) { cls = 'is-err'; text = item.slice(2); }
          else if (item.indexOf('+ ') === 0) { cls = 'is-ok'; text = item.slice(2); }
          else if (item.indexOf('# ') === 0) { cls = 'is-mut'; text = item.slice(2); }
        }
        append(text, cls);
      });
    }
    function run(raw) {
      var cmd = String(raw || '').trim();
      if (!cmd) return;
      state.history.push(cmd); state.hpos = state.history.length;
      appendPrompt(cmd);
      if (cmd === 'clear') { out.innerHTML = ''; return; }
      if (cmd === 'help') { appendLines(cfg.help || ['Нет подсказки.']); return; }
      var res = null;
      if (typeof cfg.handler === 'function') res = cfg.handler(cmd, state);
      if (!res || res.fallback) {
        var fn = cfg.cmds && cfg.cmds[cmd];
        if (fn) res = { lines: fn(cmd, state) };
      }
      if (!res) {
        append('! Команда не найдена: ' + cmd + '. Введи help — покажу доступные.', 'is-err');
        return;
      }
      if (res.prompt) state.prompt = res.prompt;
      appendLines(res.lines || []);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value;
      input.value = '';
      run(v);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp') {
        if (state.hpos > 0) { state.hpos -= 1; input.value = state.history[state.hpos] || ''; }
        e.preventDefault();
      } else if (e.key === 'ArrowDown') {
        if (state.hpos < state.history.length - 1) { state.hpos += 1; input.value = state.history[state.hpos] || ''; }
        else { state.hpos = state.history.length; input.value = ''; }
        e.preventDefault();
      }
    });
    qsa('[data-ai-cmd]', root).forEach(function (chip) {
      chip.addEventListener('click', function () {
        var cmd = chip.getAttribute('data-ai-cmd');
        if (input) input.focus({ preventScroll: true });
        run(cmd);
      });
    });
    if (reset) {
      reset.addEventListener('click', function () {
        out.innerHTML = '';
        (cfg.intro || []).forEach(function (row) {
          out.appendChild(renderTermLine(row[0], row[1] === 'm' ? 'is-mut' : row[1] === 'p' ? 'ai-term-cmd' : ''));
        });
        state.prompt = cfg.prompt;
        state.user = 'analyst';
        state.calls = 0;
        state.history = [];
        out.scrollTop = 0;
        input.focus({ preventScroll: true });
      });
    }
  }

  /* ======================================================================
     2. МАТРИЦА ПРАВ (трек 2.1)
     ====================================================================== */
  var BASE_MATRIX = {
    analyst: { students: ['SELECT'], kb_chunks: [], models: [] },
    ml_engineer: { students: ['SELECT'], kb_chunks: ['SELECT', 'INSERT'], models: ['SELECT', 'UPDATE'] },
    admin: {
      students: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'],
      kb_chunks: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'],
      models: ['SELECT', 'INSERT', 'UPDATE', 'DELETE']
    }
  };
  var ROLE_NOTES = {
    analyst: 'analyst — роль для аналитика: видит только таблицу students и не может менять данные. Минимально необходимые права.',
    ml_engineer: 'ml_engineer — читает и пополняет kb_chunks, обновляет models. Нет права DELETE: модель нельзя удалить случайно.',
    admin: 'admin — суперпользователь: полный доступ ко всем таблицам и выдача прав другим ролям.'
  };
  var PERM_ORDER = ['SELECT', 'INSERT', 'UPDATE', 'DELETE'];
  var matrixState = null;

  function loadMatrix() {
    if (!matrixState) matrixState = read('matrix', { grants: {} });
    if (!matrixState.grants) matrixState.grants = {};
    return matrixState;
  }
  function isGranted(role, table, perm) {
    var st = loadMatrix();
    if (st.grants[role + '|' + table + '|' + perm]) return true;
    return (BASE_MATRIX[role] && BASE_MATRIX[role][table] || []).indexOf(perm) !== -1;
  }
  function grantMatrix(role, table, perm, on) {
    var st = loadMatrix();
    var key = role + '|' + table + '|' + perm;
    if (on) st.grants[key] = true; else delete st.grants[key];
    write('matrix', st);
    qsa('[data-ai-widget="role-matrix"]').forEach(renderMatrix);
  }
  function renderMatrix(root) {
    var active = root.getAttribute('data-ai-active-role') || 'analyst';
    qsa('[data-ai-role-btn]', root).forEach(function (btn) {
      var on = btn.getAttribute('data-ai-role-btn') === active;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    var name = qs('[data-ai-role-name]', root);
    if (name) name.textContent = active;
    var note = qs('[data-ai-role-note]', root);
    if (note) note.textContent = ROLE_NOTES[active] || '';
    qsa('[data-ai-tbl]', root).forEach(function (row) {
      var table = row.getAttribute('data-ai-tbl');
      qsa('[data-ai-perm]', row).forEach(function (cell) {
        var perm = cell.getAttribute('data-ai-perm');
        var ok = isGranted(active, table, perm);
        cell.textContent = ok ? '✓' : '—';
        cell.classList.toggle('is-yes', ok);
        cell.classList.toggle('is-no', !ok);
        cell.setAttribute('title', ok ? 'разрешено' : 'запрещено');
      });
    });
  }
  function initRoleMatrix(root) {
    var saved = read('matrix-role', 'analyst');
    root.setAttribute('data-ai-active-role', BASE_MATRIX[saved] ? saved : 'analyst');
    qsa('[data-ai-role-btn]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var role = btn.getAttribute('data-ai-role-btn');
        root.setAttribute('data-ai-active-role', role);
        write('matrix-role', role);
        renderMatrix(root);
      });
    });
    renderMatrix(root);
  }

  /* ======================================================================
     3. UI-ДЕМО ЭКРАНА ПРИЛОЖЕНИЯ (трек 1.2)
     ====================================================================== */
  function initUiDemo(root) {
    var body = qs('[data-ai-mock-body]', root);
    var buttons = qsa('[data-ai-mock-run]', root);
    if (!body || !buttons.length) return;
    var timers = [];
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function setBusy(busy) { buttons.forEach(function (b) { b.disabled = busy; }); }
    function finish(kind) {
      clearTimers(); setBusy(false);
      while (body.firstChild) body.removeChild(body.firstChild);
      if (kind === 'fail') {
        var err = el('div', 'ai-mock-error');
        err.setAttribute('role', 'alert');
        err.appendChild(el('strong', '', 'Не удалось получить ответ'));
        err.appendChild(el('p', '', 'Сервер не ответил за 5 с. Черновик запроса сохранился — проверь соединение и попробуй ещё раз.'));
        var again = el('button', 'hn-btn hn-btn--ghost hn-btn--sm', 'Повторить');
        again.type = 'button';
        again.addEventListener('click', function () { run('ok'); });
        err.appendChild(again);
        body.appendChild(err);
        return;
      }
      var ok = el('div', 'ai-mock-answer');
      var head = el('p', 'ai-mock-q2', 'Вопрос: «Что такое маска подсети?»');
      ok.appendChild(head);
      var badge = el('p', 'ai-mock-badge', 'ИИ-ответ · демо');
      ok.appendChild(badge);
      ok.appendChild(el('p', 'ai-mock-text', 'Маска подсети — число, которое показывает, где в IP-адресе заканчивается адрес сети и начинается адрес устройства. Например, маска 255.255.255.0 (префикс /24) оставляет 254 адреса для устройств.'));
      ok.appendChild(el('p', 'ai-mock-meta', kind === 'slow' ? 'Заглушка модели · 2,6 с · медленная сеть' : 'Заглушка модели · 0,9 с · 1 запрос'));
      body.appendChild(ok);
    }
    function run(kind) {
      clearTimers(); setBusy(true);
      while (body.firstChild) body.removeChild(body.firstChild);
      body.appendChild(el('p', 'ai-mock-status', kind === 'slow' ? 'Отправляем запрос… сеть отвечает медленно' : 'Отправляем запрос…'));
      var sk = el('div', 'ai-mock-skeleton');
      sk.setAttribute('aria-hidden', 'true');
      sk.appendChild(el('i', '')); sk.appendChild(el('i', '')); sk.appendChild(el('i', ''));
      body.appendChild(sk);
      if (reduceMotion) { finish(kind); return; }
      var delay = kind === 'slow' ? 2200 : (kind === 'fail' ? 1200 : 900);
      timers.push(setTimeout(function () { finish(kind); }, delay));
    }
    buttons.forEach(function (b) {
      b.addEventListener('click', function () { run(b.getAttribute('data-ai-mock-run')); });
    });
    var scope = root.closest ? (root.closest('.ai-stand-main') || root) : root;
    qsa('[data-ai-t]', scope).forEach(function (bar) {
      var v = parseInt(bar.getAttribute('data-ai-t'), 10) || 0;
      bar.style.setProperty('--v', Math.max(4, Math.round(v / 10)) + '%');
    });
  }

  /* ======================================================================
     4. МАТРИЦА ТЕСТОВ (трек 1.3)
     ====================================================================== */
  function initEdge(root) {
    var btn = qs('[data-ai-fix-edge]', root);
    var out = qs('[data-ai-edge-out]', root);
    var item = qs('[data-ai-edge]', root);
    if (!btn || !out) return;
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      var open = out.hidden;
      out.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Скрыть причину' : 'Показать причину';
      if (item) item.classList.toggle('is-open', open);
    });
    var scope = root.closest ? (root.closest('.ai-stand-main') || root) : root;
    qsa('[data-ai-cov]', scope).forEach(function (bar) {
      bar.style.setProperty('--v', bar.getAttribute('data-ai-cov') + '%');
    });
  }

  /* ======================================================================
     5. ПАЙПЛАЙН RAG (трек 2.2)
     ====================================================================== */
  var RAG_STEPS = [
    { title: 'Документы', text: 'База знаний колледжа: 42 статьи и инструкции. Сырой текст хранится в таблице kb: id, title, topic, body.' },
    { title: 'Чанки', text: 'Длинные документы режутся на фрагменты по 400–800 знаков с перекрытием. У чанка есть id, текст, тема и ссылка на источник.' },
    { title: 'Эмбеддинги', text: 'Каждый чанк превращается в вектор чисел (например, 384 координаты). Похожие по смыслу тексты оказываются рядом в векторном пространстве.' },
    { title: 'Поиск top-k', text: 'Запрос пользователя тоже превращается в вектор, и база возвращает 3–5 ближайших чанков. В демо: «маска подсети» → 0.91, 0.84, 0.62.' },
    { title: 'Ответ', text: 'Найденные чанки вставляются в промпт как контекст. Модель отвечает по источнику — а если факта в чанках нет, должна честно сказать об этом.' }
  ];
  function initRagFlow(root) {
    var items = qsa('[data-ai-flow-step]', root);
    var out = qs('[data-ai-flow-out]', root);
    var runBtn = qs('[data-ai-flow-run]', root);
    if (!items.length || !out) return;
    var timers = [];
    function show(i, focus) {
      i = Math.max(0, Math.min(RAG_STEPS.length - 1, i));
      items.forEach(function (li, k) {
        li.classList.toggle('is-on', k === i);
        li.classList.toggle('is-past', k < i);
        if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      out.textContent = RAG_STEPS[i].title + '. ' + RAG_STEPS[i].text;
      if (focus) {
        var b = qs('[data-ai-flow-go]', items[i]);
        if (b) b.focus({ preventScroll: true });
      }
    }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    items.forEach(function (li, i) {
      var b = qs('[data-ai-flow-go]', li);
      if (b) b.addEventListener('click', function () { clearTimers(); show(i); });
    });
    if (runBtn) {
      runBtn.addEventListener('click', function () {
        clearTimers();
        if (reduceMotion) { show(RAG_STEPS.length - 1); return; }
        var i = 0;
        var tick = function () {
          show(i);
          i += 1;
          if (i < RAG_STEPS.length) timers.push(setTimeout(tick, 700));
        };
        tick();
      });
    }
    show(0);
  }

  /* ======================================================================
     6. ПОРОГ И МЕТРИКИ (трек 3.1)
     ====================================================================== */
  var SCORES = [
    [0.92, 1], [0.88, 1], [0.81, 1], [0.76, 1], [0.71, 1], [0.64, 1], [0.58, 1], [0.47, 1], [0.39, 1], [0.28, 1],
    [0.66, 0], [0.55, 0], [0.42, 0], [0.35, 0], [0.31, 0], [0.22, 0], [0.18, 0], [0.12, 0], [0.08, 0], [0.04, 0]
  ];
  function initThreshold(root) {
    var range = qs('[data-ai-thr]', root);
    var out = qs('[data-ai-thr-out]', root);
    if (!range || !out) return;
    var saved = read('thr', null);
    if (saved != null && !isNaN(saved)) range.value = saved;
    function update() {
      var thr = parseInt(range.value, 10) / 100;
      out.textContent = thr.toFixed(2);
      var tp = 0, fp = 0, tn = 0, fn = 0;
      SCORES.forEach(function (row) {
        var predicted = row[0] >= thr ? 1 : 0;
        if (predicted === 1 && row[1] === 1) tp += 1;
        else if (predicted === 1 && row[1] === 0) fp += 1;
        else if (predicted === 0 && row[1] === 0) tn += 1;
        else fn += 1;
      });
      var precision = tp + fp ? tp / (tp + fp) : 0;
      var recall = tp + fn ? tp / (tp + fn) : 0;
      var f1 = precision + recall ? 2 * precision * recall / (precision + recall) : 0;
      set('[data-ai-c="tp"]', tp); set('[data-ai-c="fn"]', fn);
      set('[data-ai-c="fp"]', fp); set('[data-ai-c="tn"]', tn);
      set('[data-ai-m="precision"]', precision.toFixed(2));
      set('[data-ai-m="recall"]', recall.toFixed(2));
      set('[data-ai-m="f1"]', f1.toFixed(2));
    }
    function set(sel, val) {
      var node = qs(sel, root);
      if (node) node.textContent = String(val);
    }
    range.addEventListener('input', function () { update(); write('thr', range.value); });
    update();
  }

  /* ======================================================================
     7. API-ПОТОК И КЭШ (трек 3.2)
     ====================================================================== */
  function initApiFlow(root) {
    var btns = qsa('[data-ai-cache-btn]', root);
    if (!btns.length) return;
    function apply(mode) {
      btns.forEach(function (b) {
        var on = b.getAttribute('data-ai-cache-btn') === mode;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      root.setAttribute('data-ai-cache', mode);
      qsa('[data-ai-arch-step]', root).forEach(function (li) {
        var step = li.getAttribute('data-ai-arch-step');
        var hot = mode === 'on' ? ['client', 'gateway', 'cache'] : ['client', 'gateway', 'model'];
        li.classList.toggle('is-hot', hot.indexOf(step) !== -1);
        li.classList.toggle('is-skip', step === 'model' && mode === 'on');
      });
      qsa('[data-ai-bar]', root).forEach(function (bar) {
        bar.parentElement.classList.toggle('is-dim', bar.getAttribute('data-ai-bar-mode') !== mode);
      });
      var note = qs('[data-ai-cache-note]', root);
      if (note) {
        note.textContent = mode === 'on'
          ? 'Повторный запрос: шлюз находит ответ в кэше и не обращается к модели — 72 мс вместо 840 мс (демо).'
          : 'Первый запрос: шлюз валидирует JSON, вызывает модель и сохраняет ответ в кэш — 840 мс (демо).';
      }
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-ai-cache-btn')); });
    });
    apply('off');
    qsa('[data-ai-bar]', root).forEach(function (bar) {
      var v = parseInt(bar.getAttribute('data-ai-bar'), 10) || 0;
      bar.style.setProperty('--v', Math.max(6, Math.round(v / 900 * 100)) + '%');
    });
  }

  /* ======================================================================
     8. СРАВНЕНИЕ ПРОМПТОВ (трек 3.3)
     ====================================================================== */
  var PROMPT_BLOCKS = {
    role: {
      label: 'Роль', text: 'Ты — наставник по компьютерным сетям.',
      s: { completeness: 10, accuracy: 12, format: 8, clarity: 12 }
    },
    context: {
      label: 'Контекст', text: 'Контекст: первокурсник колледжа, только начал изучать сети.',
      s: { completeness: 20, accuracy: 20, format: 12, clarity: 20 }
    },
    task: {
      label: 'Задача', text: 'Задача: объясни, как работает маска подсети, и приведи один пример.',
      s: { completeness: 30, accuracy: 30, format: 10, clarity: 15 }
    },
    limits: {
      label: 'Ограничения', text: 'Ограничения: без сложных формул, не больше 150 слов.',
      s: { completeness: 15, accuracy: 18, format: 15, clarity: 15 }
    },
    format: {
      label: 'Формат', text: 'Формат: пять коротких пунктов и один пример.',
      s: { completeness: 15, accuracy: 8, format: 40, clarity: 18 }
    },
    example: {
      label: 'Пример', text: 'Пример тона: «Представь, что IP-адрес — это номер квартиры…»',
      s: { completeness: 10, accuracy: 12, format: 15, clarity: 20 }
    }
  };
  var PROMPT_ORDER = ['role', 'context', 'task', 'limits', 'format', 'example'];
  function initPromptCompare(root) {
    var boxes = qsa('[data-ai-pblock]', root);
    var out = qs('[data-ai-prompt-out]', root);
    if (!boxes.length || !out) return;
    var saved = read('prompt-blocks', ['role', 'task', 'context', 'format']);
    boxes.forEach(function (b) {
      b.checked = false;
    });
    saved.forEach(function (id) {
      var b = qs('[data-ai-pblock="' + id + '"]', root);
      if (b) b.checked = true;
    });
    function render() {
      var chosen = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.getAttribute('data-ai-pblock'); });
      var lines = [];
      PROMPT_ORDER.forEach(function (id) {
        if (chosen.indexOf(id) !== -1) lines.push(PROMPT_BLOCKS[id].text);
      });
      out.textContent = lines.length ? lines.join('\n') : 'Промпт пуст: выбери хотя бы один блок.';
      var sums = { completeness: 0, accuracy: 0, format: 0, clarity: 0 };
      chosen.forEach(function (id) {
        PROMPT_ORDER && Object.keys(sums).forEach(function (k) { sums[k] += PROMPT_BLOCKS[id].s[k]; });
      });
      var total = chosen.length ? Math.round((sums.completeness + sums.accuracy + sums.format + sums.clarity) / 4) : 0;
      Object.keys(sums).forEach(function (k) {
        var bar = qs('[data-ai-r="' + k + '"]', root);
        if (bar) {
          bar.style.setProperty('--v', sums[k] + '%');
          bar.classList.toggle('is-weak', sums[k] < 55);
          var val = bar.parentElement.querySelector('b');
          if (val) val.textContent = sums[k] + '%';
        }
      });
      var tot = qs('[data-ai-r="total"]', root);
      if (tot) tot.textContent = total + '%';
      write('prompt-blocks', chosen);
    }
    boxes.forEach(function (b) { b.addEventListener('change', render); });
    var allBtn = qs('[data-ai-p-all]', root);
    if (allBtn) allBtn.addEventListener('click', function () {
      boxes.forEach(function (b) { b.checked = true; });
      render();
    });
    var minBtn = qs('[data-ai-p-min]', root);
    if (minBtn) minBtn.addEventListener('click', function () {
      boxes.forEach(function (b) { b.checked = b.getAttribute('data-ai-pblock') === 'task'; });
      render();
    });
    render();
  }

  /* ======================================================================
     9. КАНБАН КОМАНДЫ (хаб)
     ====================================================================== */
  var KB_COLS = [
    { id: 'backlog', title: 'Бэклог' },
    { id: 'wip', title: 'В работе' },
    { id: 'review', title: 'Ревью' },
    { id: 'done', title: 'Готово' }
  ];
  function initKanban(root) {
    var cards = qsa('[data-ai-card]', root);
    var lists = qsa('[data-ai-kb-list]', root);
    var live = qs('[data-ai-kb-live]', root);
    if (!cards.length || !lists.length) return;
    var defaults = {};
    cards.forEach(function (c) {
      var col = c.getAttribute('data-ai-col');
      defaults[c.getAttribute('data-ai-card')] = col;
      if (col) {
        var list = qs('[data-ai-kb-list][data-ai-kb-col="' + col + '"]', root);
        if (list) list.appendChild(c);
      }
    });
    var saved = read('kanban', null);
    if (saved) {
      cards.forEach(function (c) {
        var col = saved[c.getAttribute('data-ai-card')];
        var list = col && qs('[data-ai-kb-list][data-ai-kb-col="' + col + '"]', root);
        if (list) list.appendChild(c);
      });
    }
    function currentCol(card) {
      var list = card.parentElement;
      return list ? list.getAttribute('data-ai-kb-col') : 'backlog';
    }
    function save() {
      var st = {};
      cards.forEach(function (c) { st[c.getAttribute('data-ai-card')] = currentCol(c); });
      write('kanban', st);
    }
    function refresh(announce) {
      var done = 0;
      KB_COLS.forEach(function (col) {
        var list = qs('[data-ai-kb-list][data-ai-kb-col="' + col.id + '"]', root);
        var colEl = qs('[data-ai-kb-col="' + col.id + '"]', root);
        if (!list || !colEl) return;
        var n = list.querySelectorAll('[data-ai-card]').length;
        if (col.id === 'done') done = n;
        var badge = qs('[data-ai-kb-n]', colEl);
        if (badge) badge.textContent = String(n);
        list.setAttribute('data-empty', n === 0 ? 'true' : 'false');
      });
      var fill = qs('[data-ai-kb-fill]', root);
      if (fill) fill.style.setProperty('--v', Math.round(done / cards.length * 100) + '%');
      var count = qs('[data-ai-kb-count]', root);
      if (count) count.textContent = done + ' из ' + cards.length + ' готово';
      cards.forEach(function (card) {
        var cur = KB_COLS.map(function (c) { return c.id; }).indexOf(currentCol(card));
        qsa('[data-ai-kb-move]', card).forEach(function (btn) {
          var dir = parseInt(btn.getAttribute('data-ai-kb-move'), 10);
          btn.disabled = cur + dir < 0 || cur + dir >= KB_COLS.length;
        });
      });
      if (announce && live) live.textContent = announce;
    }
    function move(card, targetList) {
      if (!targetList || targetList === card.parentElement) return;
      targetList.appendChild(card);
      save();
      refresh('Карточка «' + (qs('strong', card) ? qs('strong', card).textContent : '') + '» перемещена в колонку «' + (qs('h3', targetList.closest('[data-ai-kb-col]')) ? qs('h3', targetList.closest('[data-ai-kb-col]')).textContent.trim() : '') + '».');
    }
    cards.forEach(function (card) {
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', function (e) {
        card.classList.add('is-drag');
        if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', card.getAttribute('data-ai-card')); } catch (err) {} }
      });
      card.addEventListener('dragend', function () {
        card.classList.remove('is-drag');
        lists.forEach(function (l) { l.parentElement.classList.remove('is-over'); });
      });
      qsa('[data-ai-kb-move]', card).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var dir = parseInt(btn.getAttribute('data-ai-kb-move'), 10);
          var cur = currentCol(card);
          var idx = KB_COLS.map(function (c) { return c.id; }).indexOf(cur);
          var next = KB_COLS[idx + dir];
          if (!next) return;
          var list = qs('[data-ai-kb-list][data-ai-kb-col="' + next.id + '"]', root);
          move(card, list);
          btn.focus({ preventScroll: true });
        });
      });
    });
    lists.forEach(function (list) {
      var colEl = list.parentElement;
      list.addEventListener('dragover', function (e) {
        if (e.dataTransfer) { e.dataTransfer.dropEffect = 'move'; }
        e.preventDefault();
        colEl.classList.add('is-over');
      });
      list.addEventListener('dragleave', function (e) {
        if (!list.contains(e.relatedTarget)) colEl.classList.remove('is-over');
      });
      list.addEventListener('drop', function (e) {
        e.preventDefault();
        colEl.classList.remove('is-over');
        var id = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
        var card = qs('[data-ai-card="' + id + '"]', root);
        if (card) move(card, list);
      });
    });
    refresh('');
  }

  /* ======================================================================
     10. КАРТА ИИ-ПРОЕКТА (хаб)
     ====================================================================== */
  var PIPE = {
    data: {
      title: '01 · Данные',
      text: 'Сначала собрать и разметить данные: база знаний, таблицы, права доступа и резервные копии. Без чистых данных модель учится на шуме.',
      link: 'm02-01.html', linkText: 'ПМ.02 · Данные и БД'
    },
    model: {
      title: '02 · Модель',
      text: 'Модель обучают и оценивают: ошибка на обучении и на проверке, матрица ошибок, порог решения. Важен не «умный» ответ, а предсказуемое качество.',
      link: 'm03-01.html', linkText: 'Трек 3.1 · Обучение и оценка модели'
    },
    prompt: {
      title: '03 · Промпт',
      text: 'Промпт — короткое ТЗ: роль, контекст, задача, ограничения, формат и пример. Версии сравнивают по рубрике и проверяют факты.',
      link: 'm03-03.html', linkText: 'Трек 3.3 · Промпты и визуализация'
    },
    product: {
      title: '04 · Продукт',
      text: 'Модуль вызова модели, экран с ИИ-подсказкой и API с кэшем и обработкой ошибок. Продукт держит пользовательский сценарий целиком.',
      link: 'm01-02.html', linkText: 'Треки ПМ.01 · Код для ИИ'
    },
    eval: {
      title: '05 · Оценка',
      text: 'Тесты модуля, метрики качества, чек-лист сдачи и разбор ошибок. Готовность подтверждают проверки, а не обещание участника.',
      link: 'm01-03.html', linkText: 'Трек 1.3 · Тестирование ИИ-модуля'
    }
  };
  function initPipeline(root) {
    var btns = qsa('[data-ai-pipe-btn]', root);
    if (!btns.length) return;
    var title = qs('[data-ai-pipe-title]', root);
    var text = qs('[data-ai-pipe-text]', root);
    var link = qs('[data-ai-pipe-link]', root);
    function show(key) {
      var d = PIPE[key];
      if (!d) return;
      btns.forEach(function (b) {
        var on = b.getAttribute('data-ai-pipe-btn') === key;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-current', on ? 'step' : 'false');
      });
      if (title) title.textContent = d.title;
      if (text) text.textContent = d.text;
      if (link) { link.setAttribute('href', d.link); link.textContent = d.linkText; }
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { show(b.getAttribute('data-ai-pipe-btn')); });
    });
    var first = btns.filter(function (b) { return b.classList.contains('is-on'); })[0] || btns[0];
    show(first.getAttribute('data-ai-pipe-btn'));
  }

  /* ======================================================================
     ИНИЦИАЛИЗАЦИЯ
     ====================================================================== */
  function init() {
    qsa('[data-ai-term]').forEach(initTerminal);
    qsa('[data-ai-widget="role-matrix"]').forEach(initRoleMatrix);
    qsa('[data-ai-widget="ui-demo"]').forEach(initUiDemo);
    qsa('[data-ai-widget="tests-matrix"]').forEach(initEdge);
    qsa('[data-ai-widget="rag-flow"]').forEach(initRagFlow);
    qsa('[data-ai-widget="threshold"]').forEach(initThreshold);
    qsa('[data-ai-widget="api-flow"]').forEach(initApiFlow);
    qsa('[data-ai-widget="prompt-compare"]').forEach(initPromptCompare);
    qsa('[data-ai-widget="kanban"]').forEach(initKanban);
    qsa('[data-ai-widget="pipeline"]').forEach(initPipeline);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
