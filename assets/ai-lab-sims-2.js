/* ==========================================================================
   AI Labs — симуляторы (тяжёлые): sql, train, contract, prompt
   Регистрируются в window.AI_LAB_SIMS. Движок (ai-lab.js) вызывает по типу.
   ========================================================================== */
(function () {
  'use strict';

  var SIMS = window.AI_LAB_SIMS = window.AI_LAB_SIMS || {};

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function clearEl(parent) { while (parent.firstChild) parent.removeChild(parent.firstChild); }
  function uniqueId() { return 'ai-lab-' + Math.random().toString(36).slice(2, 10); }

  function readSimState(state, kind) {
    state.sim = state.sim || {};
    state.sim[kind] = state.sim[kind] || {};
    return state.sim[kind];
  }

  /* ----- SQL: тренажёр с мини-движком (CREATE TABLE / INSERT / SELECT) ----- */
  SIMS.sql = function (root, sim, state, trackId, refresh) {
    clearEl(root);
    var scenarioList = (sim.scenarios || []);
    var currentIndex = (state.sim && state.sim.sql && state.sim.sql.i != null) ? state.sim.sql.i : 0;
    var simSql = (state.sim && state.sim.sql) || { i: currentIndex, draft: '' };
    var db = (simSql.db && simSql.db.tables) ? deepCopy(simSql.db) : ensureEmptyDb();

    root.appendChild(el('h4', 'a-sim-title', sim.title || 'SQL-тренажёр'));
    if (sim.intro) root.appendChild(el('p', 'a-sim-intro', sim.intro));

    var logArea = el('div', 'a-sim-log');
    root.appendChild(logArea);

    // панель сценариев
    var stepList = el('ol', 'a-prac-how');
    scenarioList.forEach(function (scn, i) {
      var li = el('li', '');
      var head = el('span', 'a-prac-sec-title', 'Шаг ' + (i + 1) + ' · ' + scn.label);
      var statusTxt = state.sim && state.sim.sql && state.sim.sql.logged && state.sim.sql.logged[scn.id] ? ' ✓ пройдено' : '';
      li.appendChild(head);
      li.appendChild(el('span', 'a-prac-note', (scn.hint ? 'Подсказка: ' + scn.hint : '') + statusTxt));
      stepList.appendChild(li);
    });
    root.appendChild(stepList);

    var textarea = el('textarea', 'a-prac-code');
    textarea.setAttribute('aria-label', 'SQL-запрос');
    textarea.rows = 5;
    textarea.spellcheck = false;
    var scn = scenarioList[currentIndex] || scenarioList[0];
    textarea.value = (state.sim && state.sim.sql && state.sim.sql.draft != null) ? state.sim.sql.draft : (scn.starter ? scn.starter : '-- введите SQL');
    textarea.setAttribute('placeholder', scn.hint || 'Введите SQL');
    root.appendChild(textarea);

    var actions = el('div', 'a-prac-actions');
    var runBtn = el('button', 'a-prac-btn', 'Выполнить');
    var resetBtn = el('button', 'a-prac-btn a-prac-btn--ghost', 'Сбросить базу');
    actions.appendChild(runBtn); actions.appendChild(resetBtn);
    root.appendChild(actions);

    var resultArea = el('div', 'a-sim-out');
    resultArea.hidden = true;
    root.appendChild(resultArea);

    textarea.addEventListener('input', function () {
      state.sim = state.sim || {};
      state.sim.sql = state.sim.sql || { i: currentIndex, draft: '' };
      state.sim.sql.draft = textarea.value;
      refresh();
    });

    runBtn.addEventListener('click', function () {
      var text = textarea.value;
      state.sim = state.sim || {};
      state.sim.sql = state.sim.sql || { i: currentIndex, draft: '' };
      state.sim.sql.draft = text;

      resultArea.hidden = false;
      resultArea.innerHTML = '';
      var result = null;
      try {
        result = runSQL(db, text);
        state.sim.sql.i = currentIndex;
      } catch (error) {
        logLine(logArea, '✕ SQL ошибка: ' + error.message);
        resultArea.textContent = 'Ошибка: ' + error.message;
        refresh();
        return;
      }
      logLine(logArea, '▸ ' + text.replace(/\s+/g, ' ').trim().slice(0, 140));
      showSQLResult(resultArea, result);

      // проверка сценария
      var passed = false;
      try {
        passed = checkScenario(scn, result, db);
      } catch (e) { passed = false; }
      state.sim.sql.db = JSON.parse(JSON.stringify(db));
      if (passed) {
        state.sim.sql.logged = state.sim.sql.logged || {};
        state.sim.sql.logged[scn.id] = true;
        var next = currentIndex + 1;
        if (next < scenarioList.length) {
          state.sim.sql.i = next;
          logLine(logArea, '✓ Сценарий «' + scn.label + '» пройден. Переход к следующему.');
          setTimeout(function () { writeRefresh(); }, 350);
        } else {
          logLine(logArea, '✓ Все сценарии пройдены. БД создана и проверена.');
          state.sim.sql.done = true;
        }
      } else {
        logLine(logArea, '✕ Сценарий «' + scn.label + '» не пройден. Проверь результат и запрос.');
      }
      refresh();
    });

    resetBtn.addEventListener('click', function () {
      if (typeof window.confirm === 'function' && !window.confirm('Сбросить базу данных и прогресс SQL-тренажёра?')) return;
      // сохраняем лога: сбрасываем базу и сценарии
      state.sim = state.sim || {};
      state.sim.sql = { i: 0, draft: '', logged: {}, db: null };
      refresh();
      SIMS.sql(root, sim, state, trackId, refresh);
    });

    function writeRefresh() {
      refresh();
      // перерисовать панель сценариев без перезагрузки страницы
      var i = state.sim && state.sim.sql && state.sim.sql.i;
      if (i != null && i !== currentIndex) {
        var newScn = scenarioList[i] || scenarioList[0];
        textarea.value = (state.sim.sql && state.sim.sql.draft != null) ? state.sim.sql.draft : (newScn.starter || '');
        textarea.setAttribute('placeholder', newScn.hint || 'Введите SQL');
      }
    }
  };

  function deepCopy(obj) { return JSON.parse(JSON.stringify(obj)); }

  function ensureEmptyDb() {
    return { tables: {} };
  }

  function logLine(area, text) {
    var li = el('span', '', text);
    li.className = 'a-sim-log';
    area.appendChild(li);
    area.scrollTop = area.scrollHeight;
  }

  function showSQLResult(area, result) {
    if (!result) return;
    var title = el('div', 'a-prac-note', result.kind === 'create' ? 'Создана таблица «' + result.table + '» (' + (result.columns || []).length + ' кол.)' : (result.kind === 'insert' ? 'Вставлено строк: ' + result.rows + ' (таблица «' + result.table + '»)' : 'Получено строк: ' + result.rows.length));
    area.appendChild(title);
    if (result.kind === 'select' && result.rows && result.rows.length) {
      var table = el('table', 'a-sql-table');
      var thead = el('thead');
      var trh = el('tr');
      var cols = result.columns;
      cols.forEach(function (c) { trh.appendChild(el('th', '', c)); });
      thead.appendChild(trh);
      table.appendChild(thead);
      var tbody = el('tbody');
      result.rows.forEach(function (row) {
        var tr = el('tr');
        cols.forEach(function (c) { tr.appendChild(el('td', '', row[c] == null ? '' : String(row[c]))); });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      area.appendChild(table);
    } else if (result.kind === 'select') {
      area.appendChild(el('p', 'a-prac-note', '(0 строк)'));
    }
  }

  function checkScenario(scn, result, db) {
    if (scn.expect && scn.expect.type === 'create') {
      return !!(db.tables && scn.expect.table && db.tables[scn.expect.table]);
    }
    if (scn.expect && scn.expect.type === 'count') {
      if (result && result.kind === 'insert') {
        return result.rows === scn.expect.value;
      }
      if (result && result.kind === 'select') {
        // фильтровать только нужные строки
        return result.rows.length === scn.expect.value;
      }
      if (scn.expect.table && db.tables[scn.expect.table]) {
        return db.tables[scn.expect.table].length === scn.expect.value;
      }
      return false;
    }
    if (scn.expect && scn.expect.type === 'rows') {
      if (result && result.kind === 'select') {
        return result.rows.length === scn.expect.value.length;
      }
      return false;
    }
    return false;
  }

  /* ----- mini-SQL ----- */
  function runSQL(db, text) {
    var sql = String(text || '').trim();
    if (!sql) throw new Error('пустой запрос');
    if (sql.slice(-1) === ';') sql = sql.slice(0, -1).trim();

    var createMatch = sql.match(/^CREATE\s+TABLE\s+(\w+)\s*\(([\s\S]*)\)$/i);
    if (createMatch) {
      var tableName = createMatch[1].toLowerCase();
      var colsRaw = createMatch[2];
      var cols = parseColumnDefs(colsRaw);
      if (!cols.length) throw new Error('не удалось разобрать колонки таблицы');
      if (db.tables[tableName]) throw new Error('таблица «' + tableName + '» уже существует');
      db.tables[tableName] = [];
      db._schema = db._schema || {};
      db._schema[tableName] = cols;
      return { kind: 'create', table: tableName, columns: cols.map(function (c) { return c.name; }) };
    }

    var insertMatch = sql.match(/^INSERT\s+INTO\s+(\w+)(\s*\(([^)]+)\))?\s*VALUES\s*([\s\S]*)$/i);
    if (insertMatch) {
      var tableName2 = insertMatch[1].toLowerCase();
      if (!db.tables[tableName2]) throw new Error('таблица «' + tableName2 + '» не существует — сначала CREATE TABLE');
      var colList = insertMatch[3] ? parseColumnList(insertMatch[3]) : (db._schema && db._schema[tableName2] ? db._schema[tableName2].map(function (c) { return c.name; }) : []);
      var valuesRaw = insertMatch[4].trim();
      var rows = parseValueTuples(valuesRaw);
      if (!rows.length) throw new Error('нет строк-значений');
      var inserted = 0;
      rows.forEach(function (row) {
        if (row.length !== colList.length) throw new Error('в строке «' + row.join(',') + '» — ' + row.length + ' значений, а в схеме — ' + colList.length);
        var rec = {};
        colList.forEach(function (col, i) { rec[col] = row[i]; });
        db.tables[tableName2].push(rec);
        inserted++;
      });
      return { kind: 'insert', table: tableName2, rows: inserted };
    }

    var selectMatch = sql.match(/^SELECT\s+([\s\S]+?)\s+FROM\s+(\w+)([\s\S]*)$/i);
    if (selectMatch) {
      var colsRaw2 = selectMatch[1].trim();
      var tableName3 = selectMatch[2].toLowerCase();
      var rest = (selectMatch[3] || '').trim();
      if (!db.tables[tableName3]) throw new Error('таблица «' + tableName3 + '» не существует — сначала CREATE TABLE и INSERT');

      var table = db.tables[tableName3];
      var parsed = parseSelect(colsRaw2, rest, table);
      return { kind: 'select', table: tableName3, rows: parsed.rows, columns: parsed.columns };
    }

    throw new Error('неподдерживаемая команда: ' + sql.split(/\s+/)[0].toUpperCase());
  }

  function parseColumnDefs(raw) {
    var parts = splitTop(raw, ',');
    var cols = [];
    parts.forEach(function (p) {
      p = p.trim();
      if (!p) return;
      var m = p.match(/^(\w+)\s+(\w+)/i);
      if (m) cols.push({ name: m[1].toLowerCase(), type: m[2].toUpperCase() });
    });
    return cols;
  }

  function parseColumnList(raw) {
    return raw.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
  }

  function parseValueTuples(raw) {
    // Parses "(1,'Иван',...),(2,'Анна',...)" into [ [..], [..] ].
    // SQL escape: doubled single-quote inside a string literal means one literal quote.
    var tuples = [];
    var i = 0;
    var n = raw.length;
    while (i < n) {
      while (i < n && /[\s,]/.test(raw[i])) i++;
      if (i >= n) break;
      if (raw[i] !== '(') throw new Error('expected ( at position ' + i + ': ' + raw.slice(i, i + 24));
      var values = [];
      var cur = '';
      var inStr = false;
      var depth = 0;
      i++;
      while (i < n) {
        var c = raw[i];
        if (inStr) {
          if (c === "'") {
            if (raw[i + 1] === "'") { cur += "'"; i += 2; continue; }
            inStr = false; i++; continue;
          }
          cur += c; i++; continue;
        }
        if (c === "'") { inStr = true; i++; continue; }
        if (c === '(') { depth++; cur += c; i++; continue; }
        if (c === ')') {
          if (depth === 0) { values.push(parseScalar(cur)); i++; break; }
          depth--; cur += c; i++; continue;
        }
        if (c === ',' && depth === 0) { values.push(parseScalar(cur)); cur = ''; i++; continue; }
        cur += c; i++;
      }
      tuples.push(values);
    }
    return tuples;
  }

  function parseScalar(s) {
    var v = (s == null ? '' : String(s)).trim();
    if (v === '') return '';
    if (/^null$/i.test(v)) return null;
    if (/^-?\d+$/.test(v)) return parseInt(v, 10);
    if (/^-?\d+\.\d+$/.test(v)) return parseFloat(v);
    if (/^true$/i.test(v)) return true;
    if (/^false$/i.test(v)) return false;
    return v;
  }
  function splitTop(raw, delim) {
    var parts = [];
    var depth = 0;
    var cur = '';
    var inStr = false;
    for (var i = 0; i < raw.length; i++) {
      var c = raw[i];
      if (c === "'") inStr = !inStr;
      if (c === '(') depth++;
      if (c === ')') depth--;
      if (c === delim && depth === 0 && !inStr) { parts.push(cur); cur = ''; }
      else cur += c;
    }
    if (cur) parts.push(cur);
    return parts;
  }

  function parseSelect(colsRaw, rest, table) {
    // разбор: WHERE / GROUP BY / ORDER BY / LIMIT
    var work = rest;
    var whereMatch = work.match(/\bWHERE\s+([\s\S]+?)(?:\bGROUP\s+BY\b|\bORDER\s+BY\b|\bLIMIT\b|$)/i);
    var whereExpr = whereMatch ? whereMatch[1].trim() : null;
    var groupMatch = work.match(/\bGROUP\s+BY\s+([\w, ]+?)(?:\bORDER\s+BY\b|\bLIMIT\b|$)/i);
    var orderMatch = work.match(/\bORDER\s+BY\s+([\w]+)(?:\s+(ASC|DESC))?/i);
    var limitMatch = work.match(/\bLIMIT\s+(\d+)/i);

    var groupBy = groupMatch ? groupMatch[1].split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean) : [];
    var orderCol = orderMatch ? orderMatch[1].toLowerCase() : null;
    var orderDir = orderMatch && orderMatch[2] ? orderMatch[2].toUpperCase() : 'ASC';
    var limit = limitMatch ? parseInt(limitMatch[1], 10) : null;

    // разбираем колонки
    var columnsRaw = colsRaw.trim();
    var aggregates = [];
    var plainCols = [];
    var isStar = columnsRaw === '*';

    if (isStar) {
      plainCols = Object.keys(table[0] || {});
      aggregates = [];
    } else {
      // split top-level commas
      var colParts = splitTop(columnsRaw, ',');
      colParts.forEach(function (p) {
        p = p.trim();
        if (!p) return;
        var m = p.match(/^(COUNT|SUM|AVG|MIN|MAX)\s*\(\s*(\*|[\w]+)\s*\)(?:\s+AS\s+(\w+))?$/i);
        if (m) {
          aggregates.push({ fn: m[1].toUpperCase(), col: m[2].toLowerCase(), alias: m[3] ? m[3].toLowerCase() : null });
        } else {
          var m2 = p.match(/^([\w]+)(?:\s+AS\s+(\w+))?$/i);
          if (m2) plainCols.push({ name: m2[1].toLowerCase(), alias: m2[2] ? m2[2].toLowerCase() : null });
        }
      });
    }

    // фильтр WHERE
    var filtered = table.slice();
    if (whereExpr) filtered = filtered.filter(function (row) { return evalWhere(whereExpr, row); });

    // GROUP BY
    var rows;
    if (groupBy.length) {
      var groups = {};
      filtered.forEach(function (row) {
        var key = groupBy.map(function (g) { return String(row[g] == null ? '' : row[g]); }).join('|');
        if (!groups[key]) groups[key] = [];
        groups[key].push(row);
      });
      rows = Object.keys(groups).map(function (key) {
        var members = groups[key];
        var out = {};
        groupBy.forEach(function (g, gi) {
          var parts = key.split('|');
          out[g] = parts[gi];
        });
        aggregates.forEach(function (agg) {
          if (agg.fn === 'COUNT') {
            out[agg.alias || ('count(' + agg.col + ')')] = agg.col === '*' ? members.length : members.filter(function (r) { return r[agg.col] != null; }).length;
          } else if (agg.col === '*') {
            out[agg.alias || agg.fn] = members.length;
          } else {
            var vals = members.map(function (r) { return r[agg.col]; }).filter(function (v) { return v != null && !isNaN(Number(v)); }).map(Number);
            if (agg.fn === 'AVG') out[agg.alias || ('avg(' + agg.col + ')')] = vals.length ? Math.round((vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) * 100) / 100 : null;
            else if (agg.fn === 'SUM') out[agg.alias || ('sum(' + agg.col + ')')] = vals.reduce(function (a, b) { return a + b; }, 0);
            else if (agg.fn === 'MIN') out[agg.alias || ('min(' + agg.col + ')')] = vals.length ? Math.min.apply(null, vals) : null;
            else if (agg.fn === 'MAX') out[agg.alias || ('max(' + agg.col + ')')] = vals.length ? Math.max.apply(null, vals) : null;
          }
        });
        // plain columns are ignored in GROUP BY (we return group keys)
        plainCols.forEach(function (pc) {
          if (groupBy.indexOf(pc.name) !== -1) out[pc.alias || pc.name] = out[pc.name];
        });
        return out;
      });
    } else {
      rows = filtered.map(function (row) {
        var out = {};
        if (isStar) plainCols.forEach(function (c) { if (typeof c === 'string') out[c] = row[c]; });
        plainCols.forEach(function (pc) { if (pc && pc.name) out[pc.alias || pc.name] = row[pc.name] == null ? '' : row[pc.name]; });
        aggregates.forEach(function (agg) {
          var alias = agg.alias || (agg.fn + '(' + agg.col + ')');
          if (agg.fn === 'COUNT') out[alias] = agg.col === '*' ? 1 : 1; // single row here; GROUP handles correctly
        });
        return out;
      });
    }

    // ORDER BY / LIMIT (для не-GROUP BY)
    if (!groupBy.length && orderCol && limit != null) {
      // сортировка rows
      rows.sort(function (a, b) {
        var va = a[orderCol]; var vb = b[orderCol];
        if (va == null) return 1;
        if (vb == null) return -1;
        var na = Number(va); var nb = Number(vb);
        if (!isNaN(na) && !isNaN(nb)) return orderDir === 'DESC' ? nb - na : na - nb;
        return orderDir === 'DESC' ? String(vb).localeCompare(String(va)) : String(va).localeCompare(String(vb));
      });
      if (limit != null) rows = rows.slice(0, limit);
    }

    var columns = [];
    if (groupBy.length) {
      columns = Object.keys(rows[0] || {});
    } else if (isStar) {
      columns = Object.keys(rows[0] || {});
    } else {
      columns = plainCols.map(function (pc) { return pc.alias || pc.name; }).concat(aggregates.map(function (a) { return a.alias || (a.fn + '(' + a.col + ')'); }));
    }

    return { columns: columns, rows: rows };
  }

  function evalWhere(expr, row) {
    // поддерживаем кол = literal, кол != literal, кол LIKE 'pattern', AND
    var conditions = String(expr).split(/\bAND\b/i).map(function (s) { return s.trim(); }).filter(Boolean);
    return conditions.every(function (cond) {
      var m = cond.match(/^(\w+)\s*(=|!=|<>|>=|<=|>|<|LIKE)\s*(.+)$/i);
      if (!m) return true; // неподдерживаемое условие — пропускаем
      var col = m[1].toLowerCase();
      var op = m[2].toUpperCase();
      var rhs = m[3].trim();
      var rawVal = row[col];
      // убираем внешние кавычки
      var lit = rhs;
      var litS = null;
      if (lit.charAt(0) === "'") { var end = lit.lastIndexOf("'"); litS = lit.slice(1, end).replace(/''/g, "'"); }
      else if (/^-?\d+(\.\d+)?$/.test(lit)) litS = parseFloat(lit);
      else if (/^TRUE$/i.test(lit)) litS = true;
      else if (/^FALSE$/i.test(lit)) litS = false;
      else litS = lit;
      var isNum = !isNaN(Number(rawVal)) && !isNaN(Number(litS));
      var v1 = isNum ? Number(rawVal) : String(rawVal == null ? '' : rawVal).toLowerCase();
      var v2 = isNum ? Number(litS) : String(litS == null ? '' : litS).toLowerCase();

      if (op === 'LIKE') {
        var pattern = String(litS).toLowerCase().replace(/%/g, '.*').replace(/_/g, '.');
        return new RegExp('^' + pattern + '$', 'i').test(String(rawVal == null ? '' : rawVal).toLowerCase());
      }
      switch (op) {
        case '=': return v1 === v2;
        case '!=': case '<>': return v1 !== v2;
        case '>': return v1 > v2;
        case '<': return v1 < v2;
        case '>=': return v1 >= v2;
        case '<=': return v1 <= v2;
      }
      return true;
    });
  }

  /* ----- train: сценарий обучения ----- */
  SIMS.train = function (root, sim, state, trackId, refresh) {
    clearEl(root);
    var st = readSimState(state, 'train');
    if (st.epochs == null) st.epochs = sim.defaultEpochs || 25;
    if (st.lr == null) st.lr = sim.defaultLr || 0.2;
    if (st.share == null) st.share = sim.defaultShare || 1.0;

    root.appendChild(el('h4', 'a-sim-title', sim.title || 'Сценарий обучения модели'));
    if (sim.intro) root.appendChild(el('p', 'a-sim-intro', sim.intro));

    var controls = el('div', 'a-sim-controls');

    var rowEpochs = el('div', 'a-sim-row');
    var epochsId = uniqueId();
    var labelEpochs = el('label', '', 'Эпохи: ');
    labelEpochs.setAttribute('for', epochsId);
    var range = el('input');
    range.type = 'range';
    range.min = String(sim.epochsMin || 1);
    range.max = String(sim.epochsMax || 60);
    range.value = String(st.epochs);
    range.setAttribute('id', epochsId);
    var outVal = el('span', 'a-prac-note', String(st.epochs));
    range.setAttribute('data-val', String(st.epochs));
    rowEpochs.appendChild(labelEpochs); rowEpochs.appendChild(range); rowEpochs.appendChild(outVal);
    controls.appendChild(rowEpochs);

    var rowLr = el('div', 'a-sim-row');
    var lrId = uniqueId();
    var lrLabel = el('label', '', 'Шаг обучения: ');
    lrLabel.setAttribute('for', lrId);
    rowLr.appendChild(lrLabel);
    var lrSel = el('select');
    lrSel.setAttribute('id', lrId);
    (sim.lrChoices || [0.05, 0.2, 0.5, 1.0]).forEach(function (v) {
      var opt = el('option', '', String(v));
      opt.value = String(v);
      if (Math.abs(v - st.lr) < 1e-9) opt.selected = true;
      lrSel.appendChild(opt);
    });
    rowLr.appendChild(lrSel);
    controls.appendChild(rowLr);

    var rowShare = el('div', 'a-sim-row');
    var shareId = uniqueId();
    var shareLabel = el('label', '', 'Доля данных: ');
    shareLabel.setAttribute('for', shareId);
    rowShare.appendChild(shareLabel);
    var shareSel = el('select');
    shareSel.setAttribute('id', shareId);
    (sim.shareChoices || [0.3, 0.6, 1.0]).forEach(function (v) {
      var opt = el('option', '', Math.round(v * 100) + '%');
      opt.value = String(v);
      if (Math.abs(v - st.share) < 1e-9) opt.selected = true;
      shareSel.appendChild(opt);
    });
    rowShare.appendChild(shareSel);
    controls.appendChild(rowShare);

    root.appendChild(controls);

    var chart = el('div', 'a-train-svg-wrap');
    chart.innerHTML = '';
    root.appendChild(chart);

    var verdict = el('div', 'a-train-verdict');
    root.appendChild(verdict);

    function speed(lr, share) { return lr * (0.6 + 0.4 * share); }
    function trainAcc(e, lr, share) {
      var s = speed(lr, share);
      return 0.55 + 0.45 * (1 - Math.exp(-e * s / 8));
    }
    function gap(e, lr, share) {
      var g = 0;
      if (e > 30) g += (e - 30) * 0.006;
      if (share < 0.7) g += 0.07; else g += 0.02;
      if (lr > 0.4) g += 0.09; else g += 0.01;
      return g;
    }

    function update() {
      st.epochs = parseInt(range.value, 10) || st.epochs;
      st.lr = parseFloat(lrSel.value) || st.lr;
      st.share = parseFloat(shareSel.value) || st.share;
      outVal.textContent = String(st.epochs);
      var acc = trainAcc(st.epochs, st.lr, st.share);
      var gp = gap(st.epochs, st.lr, st.share);
      var test = Math.max(0.3, acc - gp);
      var target = sim.targetAcc != null ? sim.targetAcc : 0.85;
      var maxG = sim.maxGap != null ? sim.maxGap : 0.08;
      var pass = test >= target && gp <= maxG;
      verdict.className = 'a-train-verdict' + (pass ? ' ok' : '');
      verdict.textContent = pass
        ? '✓ Цель достигнута: test ' + test.toFixed(2) + ' ≥ ' + target.toFixed(2) + ', разрыв ' + gp.toFixed(3) + ' ≤ ' + maxG.toFixed(2) + '.'
        : '✕ Цель не достигнута: test ' + test.toFixed(2) + ' (нужно ≥ ' + target.toFixed(2) + '), разрыв ' + gp.toFixed(3) + ' (нужно ≤ ' + maxG.toFixed(2) + ').';

      // график: train/test для 1..epochs
      var ns = 'http://www.w3.org/2000/svg';
      clearEl(chart);
      var W = 560; var H = 200; var padL = 32; var padR = 14; var padT = 10; var padB = 28;
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'a-train-svg');
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'График обучения: train и test точность по эпохам');

      function yFor(v) { return padT + (1 - v) * (H - padT - padB); }
      function xFor(e) {
        var range_ = Math.max(st.epochs, 2);
        return padL + ((e - 1) / (range_ - 1)) * (W - padL - padR);
      }

      // сетка
      for (var g = 0; g <= 1.0001; g += 0.25) {
        var yy = yFor(g);
        var ln = document.createElementNS(ns, 'line');
        ln.setAttribute('x1', padL); ln.setAttribute('y1', yy);
        ln.setAttribute('x2', W - padR); ln.setAttribute('y2', yy);
        ln.setAttribute('stroke', '#ffffff');
        ln.setAttribute('stroke-opacity', '0.08');
        ln.setAttribute('stroke-width', '1');
        svg.appendChild(ln);
        var lbl = document.createElementNS(ns, 'text');
        lbl.setAttribute('x', 2); lbl.setAttribute('y', yy + 4);
        lbl.setAttribute('fill', '#e8ecf8'); lbl.setAttribute('fill-opacity', '0.55');
        lbl.setAttribute('font-size', '11');
        lbl.setAttribute('font-family', 'var(--font-mono)');
        lbl.textContent = Math.round(g * 100) + '%';
        svg.appendChild(lbl);
      }

      // линия цели
      var targetY = yFor(target);
      var tl = document.createElementNS(ns, 'line');
      tl.setAttribute('x1', padL); tl.setAttribute('y1', targetY);
      tl.setAttribute('x2', W - padR); tl.setAttribute('y2', targetY);
      tl.setAttribute('stroke', '#a3e3a3'); tl.setAttribute('stroke-opacity', '0.5');
      tl.setAttribute('stroke-width', '1.5'); tl.setAttribute('stroke-dasharray', '6 5');
      svg.appendChild(tl);

      // train и test полигоны
      var epochMax = Math.max(st.epochs, 5);
      var trainPts = [], testPts = [];
      for (var e = 1; e <= epochMax; e++) {
        var t = trainAcc(e, st.lr, st.share);
        var g2 = gap(e, st.lr, st.share);
        var te = Math.max(0.3, t - g2);
        trainPts.push(xFor(e).toFixed(1) + ',' + yFor(t).toFixed(1));
        testPts.push(xFor(e).toFixed(1) + ',' + yFor(te).toFixed(1));
      }
      var pl1 = document.createElementNS(ns, 'polyline');
      pl1.setAttribute('points', trainPts.join(' '));
      pl1.setAttribute('fill', 'none'); pl1.setAttribute('stroke', '#7dd3fc');
      pl1.setAttribute('stroke-width', '2.2'); pl1.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(pl1);

      var pl2 = document.createElementNS(ns, 'polyline');
      pl2.setAttribute('points', testPts.join(' '));
      pl2.setAttribute('fill', 'none'); pl2.setAttribute('stroke', '#fbbf24');
      pl2.setAttribute('stroke-width', '2.2'); pl2.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(pl2);

      // маркеры на текущей эпохе
      var curAcc = trainAcc(st.epochs, st.lr, st.share);
      var curGap = gap(st.epochs, st.lr, st.share);
      var curTest = Math.max(0.3, curAcc - curGap);
      var mx = xFor(st.epochs);
      var mt = document.createElementNS(ns, 'circle');
      mt.setAttribute('cx', mx); mt.setAttribute('cy', yFor(curAcc)); mt.setAttribute('r', '4.2'); mt.setAttribute('fill', '#7dd3fc');
      svg.appendChild(mt);
      var mk = document.createElementNS(ns, 'circle');
      mk.setAttribute('cx', mx); mk.setAttribute('cy', yFor(curTest)); mk.setAttribute('r', '4.2'); mk.setAttribute('fill', '#fbbf24');
      svg.appendChild(mk);

      var xl = document.createElementNS(ns, 'text');
      xl.setAttribute('x', W - padR); xl.setAttribute('y', H - 6);
      xl.setAttribute('text-anchor', 'end'); xl.setAttribute('fill', '#e8ecf8'); xl.setAttribute('fill-opacity', '0.6');
      xl.setAttribute('font-size', '11'); xl.setAttribute('font-family', 'JetBrains Mono, monospace');
      xl.textContent = 'эпоха ' + st.epochs;
      svg.appendChild(xl);

      chart.appendChild(svg);
      refresh();
    }

    range.addEventListener('input', update);
    lrSel.addEventListener('change', update);
    shareSel.addEventListener('change', update);
    update();
  };

  /* ----- contract: JSON-контракт ----- */
  SIMS.contract = function (root, sim, state, trackId, refresh) {
    clearEl(root);
    var st = readSimState(state, 'contract');

    root.appendChild(el('h4', 'a-sim-title', sim.title || 'JSON-контракт сервиса'));
    if (sim.intro) root.appendChild(el('p', 'a-sim-intro', sim.intro));
    if (sim.schemaDoc) root.appendChild(el('p', 'a-prac-note', sim.schemaDoc));

    var starter = sim.starter || '{\n  "query": "",\n  "context": "",\n  "constraints": ""\n}';
    var textarea = el('textarea', 'a-prac-code');
    textarea.setAttribute('aria-label', sim.title || 'JSON-контракт сервиса');
    textarea.rows = 8;
    textarea.spellcheck = false;
    textarea.value = st.draft != null ? st.draft : starter;
    root.appendChild(textarea);

    var actions = el('div', 'a-prac-actions');
    var sendBtn = el('button', 'a-prac-btn', 'Отправить');
    var clearBtn = el('button', 'a-prac-btn a-prac-btn--ghost', 'Очистить');
    actions.appendChild(sendBtn); actions.appendChild(clearBtn);
    root.appendChild(actions);

    var resp = el('pre', 'a-contract-resp');
    resp.hidden = true;
    root.appendChild(resp);

    textarea.addEventListener('input', function () {
      st.draft = textarea.value;
      refresh();
    });

    sendBtn.addEventListener('click', function () {
      resp.hidden = false;
      var text = textarea.value;
      st.draft = text;
      var parsed = null; var errors = [];
      try {
        parsed = JSON.parse(text);
      } catch (error) {
        errors.push('JSON: ' + error.message);
      }
      if (parsed && typeof parsed !== 'object') { parsed = null; errors.push('корень должен быть объектом'); }
      if (parsed) {
        var required = (sim.required && sim.required.length) ? sim.required : ['query', 'context', 'constraints'];
        required.forEach(function (key) {
          var v = parsed[key];
          var ok = v != null && String(v).trim() !== '';
          if (!ok) errors.push('поле «' + key + '» обязательно и не должно быть пустым');
        });
        var nested = sim.nested || {};
        Object.keys(nested).forEach(function (key) {
          var v = parsed[key];
          if (v == null || typeof v !== 'object') { errors.push('объект «' + key + '» должен быть объектом'); return; }
          (nested[key] || []).forEach(function (sub) {
            var sv = v[sub];
            if (sv == null || String(sv).trim() === '') errors.push('«' + key + '»: обязательное поле «' + sub + '»');
          });
        });
      }

      if (errors.length === 0) {
        var body = {
          status: 'ok',
          result_id: 'req-' + Math.floor(Math.random() * 100000),
          meta: { latency_ms: 180 + Math.floor(Math.random() * 400), version: '1.0.0', confidence: 0.84 }
        };
        resp.textContent = 'HTTP 200 · OK\n' + JSON.stringify(body, null, 2);
        st.status = 200;
        state.done = state.done || {};
        state.done.contract = true;
      } else {
        resp.textContent = 'HTTP 400 · BAD REQUEST\n' + errors.map(function (e) { return '— ' + e; }).join('\n');
        st.status = 400;
      }
      state.sim = state.sim || {};
      state.sim.contract = st;
      refresh();
    });

    clearBtn.addEventListener('click', function () {
      st.draft = starter;
      textarea.value = starter;
      resp.hidden = true;
      refresh();
    });
  };

  /* ----- prompt: оценить промпт ----- */
  SIMS.prompt = function (root, sim, state, trackId, refresh) {
    clearEl(root);
    var st = readSimState(state, 'prompt');
    var criteria = sim.criteria || [];
    var minLength = sim.minLength || 120;
    var minScore = sim.minScore || 80;

    root.appendChild(el('h4', 'a-sim-title', sim.title || 'Промпт-лаборатория'));
    if (sim.intro) root.appendChild(el('p', 'a-sim-intro', sim.intro));

    var textarea = el('textarea', 'a-prac-code');
    textarea.setAttribute('aria-label', 'Текст промпта');
    textarea.rows = 7;
    textarea.spellcheck = false;
    textarea.value = st.draft != null ? st.draft : '';
    textarea.placeholder = 'Ты — аналитик данных. Контекст: ...\nЗадача: ...\nОграничения: ...\nФормат: ...';
    root.appendChild(textarea);

    var actions = el('div', 'a-prac-actions');
    var evalBtn = el('button', 'a-prac-btn', 'Оценить промпт');
    var resetBtn = el('button', 'a-prac-btn a-prac-btn--ghost', 'Очистить');
    actions.appendChild(evalBtn); actions.appendChild(resetBtn);
    root.appendChild(actions);

    var meterWrap = el('div', 'a-prompt-meter');
    var meterFill = el('i');
    meterWrap.appendChild(meterFill);
    root.appendChild(meterWrap);

    var scoreLabel = el('p', 'a-prac-note');
    root.appendChild(scoreLabel);

    var list = el('div', 'a-prompt-criteria');
    root.appendChild(list);

    textarea.addEventListener('input', function () {
      st.draft = textarea.value;
      refresh();
    });

    function paint() {
      var text = textarea.value;
      var matched = 0;
      clearEl(list);
      criteria.forEach(function (crit) {
        var pass = false;
        try {
          var re = crit.re instanceof RegExp ? crit.re : new RegExp(String(crit.re).replace(/^\/(.*)\/i?$/, '$1'), 'i');
          pass = re.test(text);
        } catch (e) { pass = false; }
        if (pass) matched++;
        var row = el('div', 'a-criterion-row ' + (pass ? 'ok' : 'fail'));
        var mark = el('span', 'mark', pass ? '✓' : '✕');
        row.appendChild(mark);
        row.appendChild(el('span', '', crit.label + (pass ? '' : ' — добавь')));
        list.appendChild(row);
      });

      var len = text.trim().length;
      var score = Math.round((matched / criteria.length) * 100);
      if (len < minLength) score = Math.min(score, 60);
      var pass = score >= minScore && len >= minLength;
      meterFill.style.width = score + '%';
      scoreLabel.textContent = pass
        ? '✓ Хороший промпт — оценка ' + score + '/' + 100 + ' · длина ' + len + ' символов'
        : 'Оценка ' + score + '/' + 100 + ' · длина ' + len + ' символов (цель ' + minLength + '+, оценка ≥ ' + minScore + ')';
      st.best = Math.max(st.best || 0, score);
      state.sim = state.sim || {};
      state.sim.prompt = st;
      refresh();
      if (pass) { state.done = state.done || {}; state.done.prompt = true; }
    }

    evalBtn.addEventListener('click', paint);
    resetBtn.addEventListener('click', function () {
      st.draft = '';
      textarea.value = '';
      clearEl(list);
      meterFill.style.width = '0%';
      scoreLabel.textContent = '';
      refresh();
    });
    if (st.draft) paint();
  };
})();
