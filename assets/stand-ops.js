/* ==========================================================================
   MASCOTS · инлайн-SVG маскоты учебного направления «Сетевая лаборатория»
   Плоская геометрия под дизайн стендов (1px линии, без теней и градиентов),
   читаются и в тёмной, и в светлой теме. Анимации — только CSS-классами:
   .mc-float (покачивание), .mc-eye (моргание), .mc-wave (приветствие).
   UMD: window.MASCOTS в браузере, module.exports в Node (тесты).
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.MASCOTS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var INK = '#1d242e';      // тёмные детали (нос, зрачки)
  var LIGHT = '#f5f7fa';    // светлые части (щёки, живот)
  var LINE = 'var(--u-line-strong)';

  /* Общие глаза: моргание делает CSS через transform-scaleY */
  function eyes(cx1, cx2, cy, r, big) {
    r = r || 4;
    var pr = big ? r * 0.55 : r * 0.5;
    function one(cx) {
      return '<g class="mc-eye">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + LIGHT + '" stroke="' + LINE + '" stroke-width="1.2"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + pr + '" fill="' + INK + '"/>' +
        '<circle cx="' + (cx - pr * 0.35) + '" cy="' + (cy - pr * 0.4) + '" r="' + (pr * 0.32) + '" fill="#fff"/>' +
        '</g>';
    }
    return one(cx1) + one(cx2);
  }
  function smile(d) {
    return '<path d="' + (d || 'M26 44 Q32 49 38 44') + '" fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>';
  }
  function nose(cx, cy, r) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (r || 2.6) + '" ry="' + ((r || 2.6) * 0.8) + '" fill="' + INK + '"/>';
  }

  var ART = {
    raccoon: function (c) {
      return '<path d="M16 14 L24 26 L12 25 Z" fill="' + shade(c) + '"/>' +
        '<path d="M48 14 L40 26 L52 25 Z" fill="' + shade(c) + '"/>' +
        '<circle cx="32" cy="35" r="21" fill="' + c + '" stroke="' + LINE + '" stroke-width="1.4"/>' +
        '<path d="M16 31 Q22 26 28 31 Q27 38 22 38 Q16 37 16 31 Z" fill="' + INK + '"/>' +
        '<path d="M48 31 Q42 26 36 31 Q37 38 42 38 Q48 37 48 31 Z" fill="' + INK + '"/>' +
        eyes(22, 42, 33, 4.2) +
        nose(32, 41) + smile('M27 45 Q32 49 37 45') +
        '<path d="M22 50 Q32 55 42 50" fill="none" stroke="' + shade(c) + '" stroke-width="2" stroke-linecap="round"/>';
    },
    fox: function (c) {
      return '<path d="M14 10 L26 24 L10 26 Z" fill="' + c + '"/><path d="M17 14 L22 22 L13 22 Z" fill="' + INK + '"/>' +
        '<path d="M50 10 L38 24 L54 26 Z" fill="' + c + '"/><path d="M47 14 L42 22 L51 22 Z" fill="' + INK + '"/>' +
        '<path d="M32 12 L50 30 Q48 52 32 56 Q16 52 14 30 Z" fill="' + c + '" stroke="' + LINE + '" stroke-width="1.4"/>' +
        '<path d="M20 38 Q32 50 44 38 Q42 52 32 55 Q22 52 20 38 Z" fill="' + LIGHT + '"/>' +
        eyes(24, 40, 33, 4) + nose(32, 42, 2.8) +
        '<path d="M28 46 Q32 49 36 46" fill="none" stroke="' + INK + '" stroke-width="1.5" stroke-linecap="round"/>';
    },
    crab: function (c) {
      var legs = '';
      for (var i = 0; i < 3; i++) {
        var y = 40 + i * 5;
        legs += '<path d="M14 ' + y + ' L7 ' + (y + 3) + '" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>' +
                '<path d="M50 ' + y + ' L57 ' + (y + 3) + '" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>';
      }
      return legs +
        '<g class="mc-wave"><path d="M16 34 Q7 32 8 24 Q13 20 17 25" fill="none" stroke="' + c + '" stroke-width="3.4" stroke-linecap="round"/></g>' +
        '<path d="M48 34 Q57 32 56 24 Q51 20 47 25" fill="none" stroke="' + c + '" stroke-width="3.4" stroke-linecap="round"/>' +
        '<circle cx="9" cy="23" r="3.4" fill="' + c + '"/><circle cx="55" cy="23" r="3.4" fill="' + c + '"/>' +
        '<line x1="25" y1="27" x2="24" y2="20" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>' +
        '<line x1="39" y1="27" x2="40" y2="20" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>' +
        eyes(24, 40, 18, 3.4) +
        '<ellipse cx="32" cy="40" rx="19" ry="14" fill="' + c + '" stroke="' + LINE + '" stroke-width="1.4"/>' +
        smile('M27 43 Q32 47 37 43');
    },
    owl: function (c) {
      return '<path d="M18 12 L24 24 L14 22 Z" fill="' + shade(c) + '"/><path d="M46 12 L40 24 L50 22 Z" fill="' + shade(c) + '"/>' +
        '<ellipse cx="32" cy="35" rx="20" ry="22" fill="' + c + '" stroke="' + LINE + '" stroke-width="1.4"/>' +
        '<ellipse cx="32" cy="44" rx="12" ry="11" fill="' + LIGHT + '"/>' +
        eyes(24, 40, 31, 6.5, true) +
        '<path d="M32 36 L28.5 41 L35.5 41 Z" fill="' + INK + '"/>' +
        '<path d="M26 50 Q32 53 38 50" fill="none" stroke="' + shade(c) + '" stroke-width="1.8" stroke-linecap="round"/>';
    },
    cat: function (c) {
      return '<path d="M15 16 L24 27 L11 28 Z" fill="' + c + '"/><path d="M49 16 L40 27 L53 28 Z" fill="' + c + '"/>' +
        '<path d="M18 20 L22 26 L15 26 Z" fill="#f2a7b8"/><path d="M46 20 L42 26 L49 26 Z" fill="#f2a7b8"/>' +
        '<circle cx="32" cy="36" r="20" fill="' + c + '" stroke="' + LINE + '" stroke-width="1.4"/>' +
        eyes(24, 40, 34, 4) + nose(32, 41, 2.2) +
        '<line x1="12" y1="40" x2="22" y2="41" stroke="' + INK + '" stroke-width="1.2" stroke-linecap="round"/>' +
        '<line x1="12" y1="44" x2="22" y2="43" stroke="' + INK + '" stroke-width="1.2" stroke-linecap="round"/>' +
        '<line x1="52" y1="40" x2="42" y2="41" stroke="' + INK + '" stroke-width="1.2" stroke-linecap="round"/>' +
        '<line x1="52" y1="44" x2="42" y2="43" stroke="' + INK + '" stroke-width="1.2" stroke-linecap="round"/>' +
        smile('M28 45 Q32 48 36 45');
    },
    wolf: function (c) {
      return '<path d="M13 11 L25 25 L9 27 Z" fill="' + c + '"/><path d="M51 11 L39 25 L55 27 Z" fill="' + c + '"/>' +
        '<path d="M32 13 L49 29 Q47 51 32 56 Q17 51 15 29 Z" fill="' + c + '" stroke="' + LINE + '" stroke-width="1.4"/>' +
        '<path d="M24 40 L32 52 L40 40 Q36 45 32 45 Q28 45 24 40 Z" fill="' + LIGHT + '"/>' +
        eyes(24, 40, 33, 3.8) + nose(32, 43, 2.6) +
        '<path d="M28 47 Q32 50 36 47" fill="none" stroke="' + INK + '" stroke-width="1.5" stroke-linecap="round"/>';
    },
    otter: function (c) {
      return '<circle cx="17" cy="22" r="5" fill="' + c + '"/><circle cx="47" cy="22" r="5" fill="' + c + '"/>' +
        '<circle cx="32" cy="36" r="21" fill="' + c + '" stroke="' + LINE + '" stroke-width="1.4"/>' +
        '<ellipse cx="32" cy="43" rx="13" ry="10" fill="' + LIGHT + '"/>' +
        eyes(24, 40, 33, 4) + nose(32, 41, 2.6) +
        '<line x1="13" y1="41" x2="22" y2="42" stroke="' + INK + '" stroke-width="1.2" stroke-linecap="round"/>' +
        '<line x1="51" y1="41" x2="42" y2="42" stroke="' + INK + '" stroke-width="1.2" stroke-linecap="round"/>' +
        smile('M27 46 Q32 49 37 46');
    },
    hedgehog: function (c) {
      var spikes = '';
      for (var a = 200; a <= 340; a += 20) {
        var rad = (a * Math.PI) / 180;
        var x1 = 32 + 18 * Math.cos(rad), y1 = 37 + 18 * Math.sin(rad);
        var x2 = 32 + 25 * Math.cos(rad), y2 = 37 + 25 * Math.sin(rad);
        spikes += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>';
      }
      return spikes +
        '<circle cx="32" cy="37" r="19" fill="' + c + '" stroke="' + LINE + '" stroke-width="1.4"/>' +
        '<ellipse cx="32" cy="42" rx="12" ry="10" fill="' + LIGHT + '"/>' +
        eyes(26, 38, 34, 3.6) + nose(32, 43, 2.4) +
        '<path d="M29 47 Q32 49 35 47" fill="none" stroke="' + INK + '" stroke-width="1.4" stroke-linecap="round"/>';
    }
  };

  /* Затемнение на тон для ушей/вставок (без зависимостей от цветовых функций) */
  function shade(hex) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, ((n >> 16) & 255) - 28), g = Math.max(0, ((n >> 8) & 255) - 28), b = Math.max(0, (n & 255) - 28);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  var COLORS = {
    raccoon: '#8b93a7', fox: '#e8843c', crab: '#ef5d5d', owl: '#9b7bd4',
    cat: '#5b9dff', wolf: '#7d8fa3', otter: '#3aa6a0', hedgehog: '#b0794a'
  };

  function svg(id, opts) {
    opts = opts || {};
    var art = ART[id] ? id : 'raccoon';
    var size = opts.size || 56;
    var cls = 'mc-svg' + (opts.floating === false ? '' : ' mc-float') + (opts.cls ? ' ' + opts.cls : '');
    return '<svg class="' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" role="img" ' +
      'aria-label="' + art + '" xmlns="http://www.w3.org/2000/svg">' + ART[art](COLORS[art]) + '</svg>';
  }

  /* Карточка-реплика маскота: svg + облачко речи. who — имя персонажа */
  function speech(id, who, text, opts) {
    opts = opts || {};
    return '<div class="mc-speech ' + (opts.align === 'right' ? 'is-right' : '') + '">' +
      '<div class="mc-speech-avatar">' + svg(id, { size: opts.size || 64 }) + '</div>' +
      '<div class="mc-bubble"><p class="mc-who">' + who + '</p><p class="mc-text">' + text + '</p></div></div>';
  }

  /* Автозаполнение пустых узлов [data-mascot]: раньше это делал инлайн-скрипт на стенде. */
  function autoInitMascots() {
    var nodes = document.querySelectorAll('[data-mascot]');
    Array.prototype.forEach.call(nodes, function (node) {
      if (node.firstChild) return;
      var id = node.getAttribute('data-mascot');
      if (!id || !ART[id]) id = 'raccoon';
      node.innerHTML = svg(id, { size: 72 });
    });
  }
  /* data-mascot-auto: маркер, что автозаполнение уже встроено в модуль */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoInitMascots); else autoInitMascots();

  return {
    IDS: Object.keys(ART),
    COLORS: COLORS,
    svg: svg,
    speech: speech
  };
});
;
/* ==========================================================================
   OPS ENGINE · учебный раздел «Серверная лаборатория» (эксплуатация и администрирование)
   Самостоятельный модуль, НЕ пересекается с лигой Сетевой лаборатории: все ключи
   localStorage с префиксом ops-. Заявки/инциденты/изменения, SLA, дежурные
   роли, runbook и blameless postmortem, неткоины и PRP (та же терминология,
   отдельный баланс). Обмен без сервера — коды ITS-SD1/INC1/CHG1/RCA1/RUN1.
   UMD: браузер и Node.
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.OPS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var KEYS = {
    profile: 'ops-profile',
    ledger: 'ops-ledger',
    submissions: 'ops-submissions',
    presence: 'ops-presence',
    prp: 'ops-prp',
    tickets: 'ops-tickets',
    runbooks: 'ops-runbooks',
    postmortems: 'ops-postmortems',
    role: 'ops-role',
    crewOps: 'ops-crew-ops',
    crewPoints: 'ops-crew-points',
    claims: 'ops-claims'
  };

  var memory = {};
  var storage = (typeof localStorage !== 'undefined') ? localStorage : {
    getItem: function (k) { return k in memory ? memory[k] : null; },
    setItem: function (k, v) { memory[k] = String(v); },
    removeItem: function (k) { delete memory[k]; }
  };
  function read(k, fallback) {
    try { var v = JSON.parse(storage.getItem(k)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function write(k, v) { storage.setItem(k, JSON.stringify(v)); }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function hash(s) {
    var h = 0; s = String(s);
    for (var i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
    return Math.abs(h);
  }
  function nowISO() { return new Date().toISOString(); }

  /* Демо-записи разработки в боевой направления не принимаем */
  function isDemoRecord(x) {
    if (!x || typeof x !== 'object') return false;
    if (x.demo === true) return true;
    var ids = [x.id, x.student && x.student.id, x.assignee && x.assignee.id, x.author && x.author.id].filter(Boolean);
    return ids.some(function (v) { return /^demo(-|_)/i.test(String(v)); });
  }

  /* ----------------------------- Команды (экипажи) и роли ----------------------------- */
  var CREWS = [
    { id: 'crew-noc', name: 'Экипаж «Аванпост»', glyph: 'NOC', color: '#38bdf8',
      focus: 'мониторинг и дежурство: алерты, доступность, реакция на сбои' },
    { id: 'crew-desk', name: 'Экипаж «Приёмная»', glyph: 'SD', color: '#34d399',
      focus: 'Service Desk: заявки пользователей, маршрутизация, обратная связь' },
    { id: 'crew-sec', name: 'Экипаж «Бастион»', glyph: 'SOC', color: '#f87171',
      focus: 'безопасность: доступы, firewall, разбор подозрительной активности' },
    { id: 'crew-rel', name: 'Экипаж «Релиз»', glyph: 'REL', color: '#fbbf24',
      focus: 'изменения и релизы: план отката, приёмка, запуск сервисов' }
  ];
  function crewFor(group) { return CREWS[hash(group || 'ИС-21') % CREWS.length]; }

  /* ----------------------------- Командные операции экипажа -----------------------------
     Общая работа Серверной лаборатории: операции проходят несколько инженеров вместе,
     один закрыть не может — минимум minParticipants участников. */
  var CREW_OPS = [
    { id: 'crew-handover', minParticipants: 2,
      title: 'Смена дежурства NOC', points: 25,
      brief: 'Уходящий дежурный передаёт вахту заступающему: открытые инциденты, планы, доступы.',
      roles: ['уходящий дежурный', 'заступающий дежурный'],
      steps: ['Собрать открытые тикеты и инциденты за смену', 'Сверить мониторинг: что мигало и почему', 'Передать план смены и контакты дежурных', 'Обе стороны подтверждают передачу в чате экипажа'] },
    { id: 'crew-warroom', minParticipants: 3,
      title: 'War room по инциденту', points: 40,
      brief: 'Разбор живого инцидента втроём: кто связи, кто логи, кто пишет хронологию.',
      roles: ['координатор', 'дежурный инженер', 'хронолог'],
      steps: ['Объявить инцидент и роли в war room', 'Собрать факты: что сломалось и с какого времени', 'Применить план реагирования из runbook', 'Зафиксировать хронологию для postmortem'] },
    { id: 'crew-audit', minParticipants: 2,
      title: 'Аудит доступов Бастиона', points: 30,
      brief: 'Проверка учёток и прав: кто имеет доступ к сервисам и зачем.',
      roles: ['аудитор', 'владелец сервиса'],
      steps: ['Выгрузить список активных доступов сервиса', 'Сверить с матрицей прав: лишние отозвать', 'Оформить находки списком с приоритетами', 'Согласовать исправления с владельцем'] },
    { id: 'crew-rollback', minParticipants: 3,
      title: 'Репетиция отката релиза', points: 45,
      brief: 'Экипаж «Релиз» репетирует откат: план, команды, проверка сервиса после.',
      roles: ['release-инженер', 'наблюдатель', 'проверяющий'],
      steps: ['Прочитать план отката и озвучить критерии остановки', 'Прогнать команды отката на тестовом стенде', 'Проверить работоспособность сервиса после отката', 'Оформить выводы: сколько заняло, что улучшить'] },
    { id: 'crew-deskday', minParticipants: 2,
      title: 'День Service Desk парой', points: 20,
      brief: 'Приёмная работает в два голоса: один принимает заявки, второй маршрутизирует и учится.',
      roles: ['принимающий оператор', 'маршрутизатор'],
      steps: ['Принять и классифицировать заявки первой линии', 'Разобрать сложный кейс вместе с наставником', 'Проставить приоритеты по SLA', 'Итог смены: что перекинуть на вторую линию'] }
  ];

  function crewOpsCatalog() { return CREW_OPS; }
  function crewSteps() { return read(KEYS.crewOps, {}); }
  function setCrewStep(opId, stepIdx, on) {
    var m = crewSteps();
    var key = opId + '#' + stepIdx;
    if (on) m[key] = nowISO(); else delete m[key];
    write(KEYS.crewOps, m);
    return m;
  }
  function crewPointsMap() { return read(KEYS.crewPoints, {}); }
  function addCrewPoints(crewId, pts) {
    var m = crewPointsMap();
    m[crewId] = (m[crewId] || 0) + pts;
    write(KEYS.crewPoints, m);
    return m[crewId];
  }
  /* Проведение операции: шаги отмечают все участники в своих браузерах,
     закрытие — у того, кто вводил состав. Дедуп операция+неделя: регулярно
     повторяющиеся дежурства приносят награду раз в неделю. */
  function closeCrewOp(profile, opId, participants) {
    var op = null;
    CREW_OPS.forEach(function (o) { if (o.id === opId) op = o; });
    if (!op) throw new Error('неизвестная операция');
    var names = (participants || []).map(function (s) { return String(s).trim(); }).filter(Boolean);
    var uniq = []; names.forEach(function (n) { if (uniq.indexOf(n.toLowerCase()) < 0) uniq.push(n.toLowerCase()); });
    if (uniq.length < op.minParticipants) {
      throw new Error('нужно минимум ' + op.minParticipants + ' участника, указано ' + uniq.length);
    }
    var steps = crewSteps();
    for (var i = 0; i < op.steps.length; i++) {
      if (!steps[op.id + '#' + i]) throw new Error('не все шаги отмечены выполненными');
    }
    var week = (function () {
      var d = new Date(), onejan = new Date(d.getFullYear(), 0, 1);
      var w = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
      return d.getFullYear() + 'W' + w;
    })();
    var awardRes = award(profile.id, 'crewOp', 'crewop:' + op.id + ':' + week);
    if (awardRes.duplicated) {
      /* Повтор на той же неделе: без награды, очков экипажу и записи в журнал */
      return { award: awardRes, crewPoints: crewPointsMap()[profile.crewId] || 0, op: op, duplicated: true };
    }
    var crewPts = addCrewPoints(profile.crewId || crewFor(profile.group).id, op.points);
    var done = read(KEYS.crewOps + '-done', []);
    done.push({ id: uid('cop'), opId: op.id, crewId: profile.crewId, participants: uniq,
      points: op.points, week: week, at: nowISO() });
    write(KEYS.crewOps + '-done', done.slice(-100));
    return { award: awardRes, crewPoints: crewPts, op: op };
  }
  function crewOpsDone() { return read(KEYS.crewOps + '-done', []); }

  /* ----------------------------- Биржа привилегий Серверной лаборатории -----------------------------
     Неткоины эксплуатации тратятся на реальную поддержку: выбор заявки,
     подсказка наставника, выход из дежурства. «Журнальные» награды
     (точка, пересдача, балл) стоят столько же, сколько в Сетевой лаборатории —
     политика цен едина для направлений. Ордера едут преподавателю в ops-бандле. */
  var REWARDS_OPS = {
    'ticket-pick':   { coins: 20,  title: 'Первый выбор заявки',      note: 'на разборе выбираете кейс по вкусу' },
    'mentor-hint':   { coins: 25,  title: 'Подсказка наставника',    note: 'наводящая подсказка по инциденту до эскалации' },
    'deadline-plus': { coins: 30,  title: '+1 день на задачу проекта', note: 'перенос личного срока по задаче проекта' },
    'point-wipe':    { coins: 40,  title: 'Не ставить точку',        note: 'аннулирование одного замечания в журнале' },
    'standby-skip':  { coins: 45,  title: 'Выход из дежурства',      note: 'разовое освобождение от смены по графику' },
    'rescue':        { coins: 60,  title: 'Спасательная круглая',    note: 'пересдача двойки без журнальной записи' },
    'grade-plus':    { coins: 150, title: '+1 балл к четвертной',    note: 'прибавка один балл к оценке за период' }
  };
  function opsClaims() { return read(KEYS.claims, []); }
  function myOpsClaims(profileId) {
    return opsClaims().filter(function (c) { return c.profileId === profileId; });
  }
  function createOpsClaim(profileId, rewardId) {
    var reward = REWARDS_OPS[rewardId];
    if (!reward) throw new Error('неизвестная награда: ' + rewardId);
    var profile = getProfile();
    if (myOpsClaims(profileId).some(function (c) { return c.rewardId === rewardId && c.status === 'local'; })) {
      throw new Error('ордер на «' + reward.title + '» уже ждёт подтверждения');
    }
    var balance = totals(profileId).coins;
    if (balance < reward.coins) {
      throw new Error('не хватает неткоинов: нужно ' + reward.coins + ' ◈, на счету ' + balance + ' ◈');
    }
    var claim = {
      id: uid('ocl'), profileId: profileId, rewardId: rewardId,
      handle: handleFor(profile).text, status: 'local',
      at: nowISO()
    };
    write(KEYS.claims, opsClaims().concat([claim]));
    award(profileId, 'rewardSpend', null, {
      xp: 0, coins: -reward.coins,
      note: 'ордер №' + claim.id.slice(-4) + ': ' + reward.title
    });
    return claim;
  }
  /* Отмена до решения преподавателя: «передумал» — монеты возвращаются. */
  function cancelOpsClaim(claimId) {
    var list = opsClaims();
    var claim = null;
    list.forEach(function (c) { if (c.id === claimId) claim = c; });
    if (!claim) throw new Error('ордер не найден');
    if (claim.status !== 'local') throw new Error('отменить можно только ордер, который ещё ждёт подтверждения');
    var reward = REWARDS_OPS[claim.rewardId];
    claim.status = 'cancelled';
    write(KEYS.claims, list);
    award(claim.profileId, 'rewardRefund', null, {
      xp: 0, coins: reward ? reward.coins : 0,
      note: 'отмена ордера №' + claim.id.slice(-4)
    });
    return { refunded: true };
  }
  /* Возврат монет после отклонения преподавателем. */
  function refundOpsClaim(claimId) {
    var list = opsClaims();
    var claim = null;
    list.forEach(function (c) { if (c.id === claimId) claim = c; });
    if (!claim) throw new Error('ордер не найден');
    if (claim.status === 'refunded') return { duplicated: true };
    if (claim.status !== 'rejected') throw new Error('вернуть монеты можно только по отклонённому ордеру');
    var reward = REWARDS_OPS[claim.rewardId];
    claim.status = 'refunded';
    write(KEYS.claims, list);
    award(claim.profileId, 'rewardRefund', null, {
      xp: 0, coins: reward ? reward.coins : 0,
      note: 'возврат по ордеру №' + claim.id.slice(-4)
    });
    return { refunded: true };
  }
  function setOpsClaimStatus(claimId, status) {
    var list = opsClaims();
    var found = false;
    list.forEach(function (c) { if (c.id === claimId) { c.status = status; c.decidedAt = nowISO(); found = true; } });
    if (found) write(KEYS.claims, list);
    return found;
  }

  /* Роли ротационные: на одну итерацию/дежурство, не пожизненные */
  var ROLES = [
    { id: 'ic', name: 'Incident Commander', note: 'ведёт war room и принимает решение по инциденту' },
    { id: 'scribe', name: 'Scribe', note: 'фиксирует таймлайн и договорённости' },
    { id: 'duty', name: 'Дежурный инженер', note: 'исполняет восстановление под руководством IC' },
    { id: 'release', name: 'Release Manager', note: 'проверяет план отката и окно изменения' },
    { id: 'reviewer', name: 'Reviewer', note: 'проверяет runbook и конфигурацию по чек-листу' },
    { id: 'champion', name: 'Security Champion', note: 'контролирует доступы и политики безопасности' },
    { id: 'lead', name: 'Tech Lead', note: 'отвечает за архитектурную часть решения' },
    { id: 'po', name: 'Product Owner задачи', note: 'сверяет результат с потребностью заказчика' }
  ];

  var LEVELS = [
    { level: 1, title: 'Стажёр эксплуатации', need: 0 },
    { level: 2, title: 'Младший дежурный', need: 120 },
    { level: 3, title: 'Дежурный инженер', need: 300 },
    { level: 4, title: 'Инженер сервиса', need: 600 },
    { level: 5, title: 'NOC-инженер', need: 1000 },
    { level: 6, title: 'SRE-инженер', need: 1500 },
    { level: 7, title: 'Архитектор сервиса', need: 2200 }
  ];
  function levelOf(xp) {
    var cur = LEVELS[0];
    for (var i = 0; i < LEVELS.length; i++) { if (xp >= LEVELS[i].need) cur = LEVELS[i]; }
    var next = LEVELS[cur.level] || null;
    var span = next ? next.need - LEVELS[cur.level - 1].need : 0;
    var into = next ? xp - LEVELS[cur.level - 1].need : 0;
    return { level: cur.level, title: cur.title, next: next ? next.title : null,
      progress: next ? Math.min(100, Math.round(into / span * 100)) : 100, span: span, into: into };
  }

  var AWARDS = {
    login: { xp: 10, coins: 2, note: 'выход на смену' },
    submit: { xp: 40, coins: 8, note: 'сдача лабораторной' },
    standReady: { xp: 50, coins: 10, note: 'сервис сдан по DoD' },
    quizPerfect: { xp: 20, coins: 4, note: 'тест без ошибок' },
    review: { xp: 15, coins: 3, note: 'проверка runbook коллеги' },
    ticketClosed: { xp: 25, coins: 5, note: 'заявка закрыта' },
    incidentResolved: { xp: 45, coins: 9, note: 'инцидент устранён' },
    slaMet: { xp: 20, coins: 4, note: 'SLA выдержан' },
    runbookWritten: { xp: 30, coins: 6, note: 'написан runbook' },
    changeReleased: { xp: 40, coins: 8, note: 'изменение выпущено с откатом' },
    postmortem: { xp: 25, coins: 5, note: 'разбор инцидента без вины' },
    crewOp: { xp: 35, coins: 9, note: 'командная операция экипажа проведена' }
  };

  var PRP_CAP = 20, INITIAL_PRP = 5;

  /* ----------------------------- Профиль ----------------------------- */
  var MASCOT_POOL = ['wolf', 'cat', 'otter', 'raccoon', 'owl', 'fox', 'crab', 'hedgehog'];
  function getProfile() { return read(KEYS.profile, null); }
  function ensureProfile(name, group, mascotId) {
    var p = getProfile();
    if (p && p.name && p.group) return p;
    var id = uid('eng');
    p = {
      id: id, name: name, group: group,
      createdAt: nowISO(), savedAt: nowISO(),
      crewId: crewFor(group).id,
      mascotId: mascotId || MASCOT_POOL[hash(group || name || id) % MASCOT_POOL.length],
      handleNum: (hash(id) % 99) + 1
    };
    write(KEYS.profile, p);
    var prp = read(KEYS.prp, {}); prp[id] = INITIAL_PRP; write(KEYS.prp, prp);
    write(KEYS.role, { roleId: ROLES[hash(id) % ROLES.length].id, since: nowISO() });
    return p;
  }
  function updateProfile(patch) {
    var p = getProfile() || {};
    Object.assign(p, patch, { savedAt: nowISO() });
    if (patch.group) p.crewId = crewFor(patch.group).id;
    write(KEYS.profile, p); return p;
  }
  function setMascot(id) { var p = getProfile(); if (p) { p.mascotId = id; write(KEYS.profile, p); } return p; }
  function handleFor(p) {
    var names = { raccoon: 'енот', fox: 'лис', crab: 'краб', owl: 'сова', cat: 'кот', wolf: 'волк', otter: 'выдра', hedgehog: 'ёжик' };
    return { text: (names[(p && p.mascotId) || 'wolf'] || 'инженер') + ' #' + ((p && p.handleNum) || 1) };
  }
  function publicStudent(p) {
    return { id: p.id, name: p.name, group: p.group, crewId: p.crewId, mascotId: p.mascotId, handle: handleFor(p).text };
  }

  /* ----------------------------- Журнал, XP, неткоины ----------------------------- */
  function ledger() { return read(KEYS.ledger, []); }
  function award(profileId, type, dedupKey, extra) {
    /* Произвольные coins в extra (траты/возвраты биржи) переопределяют каталог:
       списания остаются в общем журнале опыта. */
    var spec = (extra && typeof extra.coins === 'number')
      ? { xp: extra.xp || 0, coins: extra.coins, note: extra.note || 'начисление' }
      : AWARDS[type];
    if (!spec) throw new Error('неизвестная награда ' + type);
    var log = ledger();
    if (dedupKey && log.some(function (e) { return e.profileId === profileId && e.dedupKey === dedupKey; })) {
      return { duplicated: true };
    }
    var event = Object.assign({
      id: uid('xp'), profileId: profileId, at: nowISO(),
      type: type, xp: spec.xp, coins: spec.coins, note: spec.note, dedupKey: dedupKey || null
    }, extra || {});
    log.push(event); write(KEYS.ledger, log); return { duplicated: false, event: event };
  }
  function totals(profileId) {
    var xp = 0, coins = 0;
    ledger().forEach(function (e) { if (e.profileId === profileId) { xp += e.xp || 0; coins += e.coins || 0; } });
    return { xp: xp, coins: coins, level: levelOf(xp) };
  }
  var _lastLogin = {};
  /* Серия входов (streak): подряд идущие дни с наградой login.
     Если сегодня входа ещё нет, серия считается со вчера — вечерняя
     смена не рвёт серию. */
  function loginStreak(profileId) {
    var days = {};
    ledger().forEach(function (e) {
      if (e.profileId === profileId && e.type === 'login' && e.at) days[e.at.slice(0, 10)] = true;
    });
    function fmt(d) { return d.toISOString().slice(0, 10); }
    var streak = 0;
    var d = new Date();
    if (!days[fmt(d)]) d.setDate(d.getDate() - 1);
    while (days[fmt(d)]) { streak++; d.setDate(d.getDate() - 1); }
    return streak;
  }
  function dailyLogin(profileId) {
    var day = new Date().toISOString().slice(0, 10);
    if (_lastLogin[profileId] === day) return { duplicated: true };
    var log = ledger();
    if (log.some(function (e) { return e.profileId === profileId && e.type === 'login' && String(e.at).slice(0, 10) === day; })) {
      _lastLogin[profileId] = day; return { duplicated: true };
    }
    _lastLogin[profileId] = day;
    return award(profileId, 'login', 'login:' + day);
  }

  /* ----------------------------- PRP (репутация проверок) ----------------------------- */
  function prpMap() { return read(KEYS.prp, {}); }
  function prpBalance(id) { var m = prpMap(); return typeof m[id] === 'number' ? m[id] : 0; }
  function earnPrp(id) { var m = prpMap(); m[id] = Math.min(PRP_CAP, (m[id] || 0) + 1); write(KEYS.prp, m); return { balance: m[id] }; }
  function spendPrp(id, reason) {
    var m = prpMap(), before = m[id] || 0;
    m[id] = Math.max(0, before - 1); write(KEYS.prp, m);
    return { balance: m[id], charged: before > 0, reason: reason || 'работа выставлена на проверку' };
  }

  /* ----------------------------- Сабмишены лабораторных ----------------------------- */
  function submissions() { return read(KEYS.submissions, []).filter(function (s) { return !isDemoRecord(s); }); }
  function addSubmission(s) {
    if (isDemoRecord(s)) return submissions();
    var list = read(KEYS.submissions, []);
    if (list.some(function (x) { return x.id === s.id; })) return list;
    list.push(s); write(KEYS.submissions, list); return list;
  }
  function bestSubmission(profileId, labId) {
    var best = null;
    submissions().forEach(function (s) {
      if (s.student.id === profileId && s.standId === labId && (!best || (s.result.score || 0) > (best.result.score || 0))) best = s;
    });
    return best;
  }

  /* ----------------------------- Тикеты: заявки, инциденты, изменения ----------------------------- */
  var SLA_MIN = { P1: 30, P2: 60, P3: 240, P4: 1440 };
  var TICKET_TYPES = {
    request: { code: 'SD', label: 'заявка Service Desk', prefix: 'ITS-SD1' },
    incident: { code: 'INC', label: 'инцидент', prefix: 'ITS-INC1' },
    change: { code: 'CHG', label: 'изменение', prefix: 'ITS-CHG1' }
  };
  function tickets() { return read(KEYS.tickets, []).filter(function (t) { return !isDemoRecord(t); }); }
  function createTicket(input) {
    var type = TICKET_TYPES[input.type] ? input.type : 'request';
    var priority = SLA_MIN[input.priority] ? input.priority : 'P3';
    var t = {
      id: uid(TICKET_TYPES[type].code.toLowerCase()),
      schema: 'ops-ticket/1',
      type: type, priority: priority,
      title: String(input.title || '').slice(0, 160),
      description: String(input.description || '').slice(0, 2000),
      status: 'open',
      labId: input.labId || null,
      crewId: input.crewId || null,
      author: input.author || null,
      assignee: null,
      rollbackPlan: input.rollbackPlan || null,
      openedAt: nowISO(), ackedAt: null, resolvedAt: null,
      slaMinutes: SLA_MIN[priority], slaMet: null, breached: false
    };
    var list = read(KEYS.tickets, []); list.push(t); write(KEYS.tickets, list); return t;
  }
  function getTicket(id) { return tickets().filter(function (t) { return t.id === id; })[0] || null; }
  function updateTicket(id, patch) {
    var list = read(KEYS.tickets, []);
    var t = null;
    list.forEach(function (x) { if (x.id === id) t = x; });
    if (!t) return null;
    if (patch.assignee && !t.ackedAt) { t.ackedAt = nowISO(); t.assignee = patch.assignee; t.status = 'in_progress'; }
    if (patch.status === 'resolved' || patch.status === 'closed') {
      t.status = patch.status; t.resolvedAt = nowISO();
      var elapsed = (new Date(t.resolvedAt) - new Date(t.openedAt)) / 60000;
      t.slaMet = patch.forceBreach ? false : elapsed <= t.slaMinutes;
      t.breached = !t.slaMet;
      t.resolution = String(patch.resolution || '').slice(0, 2000);
    } else if (patch.status) {
      t.status = patch.status;
    }
    write(KEYS.tickets, list); return t;
  }
  function ticketMetrics() {
    var ts = tickets(), closed = ts.filter(function (t) { return t.resolvedAt; });
    var inSla = closed.filter(function (t) { return t.slaMet; }).length;
    var reaction = closed.filter(function (t) { return t.ackedAt; }).map(function (t) {
      return (new Date(t.ackedAt) - new Date(t.openedAt)) / 60000;
    });
    var resolution = closed.map(function (t) { return (new Date(t.resolvedAt) - new Date(t.openedAt)) / 60000; });
    function avg(a) { return a.length ? Math.round(a.reduce(function (s, v) { return s + v; }, 0) / a.length) : 0; }
    return {
      total: ts.length, open: ts.filter(function (t) { return !t.resolvedAt; }).length, closed: closed.length,
      slaPct: closed.length ? Math.round(inSla / closed.length * 100) : 100,
      avgReactionMin: avg(reaction), avgResolutionMin: avg(resolution),
      incidents: ts.filter(function (t) { return t.type === 'incident'; }).length,
      changes: ts.filter(function (t) { return t.type === 'change'; }).length
    };
  }

  /* ----------------------------- Runbook и postmortem ----------------------------- */
  function runbooks() { return read(KEYS.runbooks, []).filter(function (r) { return !isDemoRecord(r); }); }
  function addRunbook(rb) {
    if (isDemoRecord(rb)) return runbooks();
    var list = read(KEYS.runbooks, []);
    rb.id = rb.id || uid('run'); rb.schema = 'ops-runbook/1'; rb.createdAt = rb.createdAt || nowISO();
    list.push(rb); write(KEYS.runbooks, list); return rb;
  }
  function postmortems() { return read(KEYS.postmortems, []).filter(function (r) { return !isDemoRecord(r); }); }
  function addPostmortem(pm) {
    if (isDemoRecord(pm)) return postmortems();
    var list = read(KEYS.postmortems, []);
    pm.id = pm.id || uid('rca'); pm.schema = 'ops-rca/1'; pm.blameless = true; pm.createdAt = pm.createdAt || nowISO();
    list.push(pm); write(KEYS.postmortems, list); return pm;
  }

  /* ----------------------------- Ротация ролей ----------------------------- */
  function currentRole() {
    var r = read(KEYS.role, null);
    var found = r ? ROLES.filter(function (x) { return x.id === r.roleId; })[0] : null;
    if (found) return found;
    /* Профиль мог прийти из бандла или из старой версии без роли: без неё
       кабинет падал на role.name и оставался пустым. Назначаем роль сами. */
    var p = getProfile();
    var seed = ROLES[hash((p && p.id) || 'service') % ROLES.length];
    write(KEYS.role, { roleId: seed.id, since: nowISO() });
    return seed;
  }
  function rotateRole() {
    var cur = currentRole();
    var idx = cur ? ROLES.findIndex(function (x) { return x.id === cur.id; }) : -1;
    var next = ROLES[(idx + 1) % ROLES.length];
    write(KEYS.role, { roleId: next.id, since: nowISO() }); return next;
  }

  /* ----------------------------- Присутствие (presence) ----------------------------- */
  function presence() { return read(KEYS.presence, {}); }
  function heartbeat(profile, labId) {
    var map = presence();
    map[profile.id] = {
      id: profile.id, name: profile.name, group: profile.group, crewId: profile.crewId,
      mascotId: profile.mascotId || 'wolf', handle: handleFor(profile).text,
      labId: labId || null, role: (currentRole() || {}).name || null, lastSeen: nowISO()
    };
    var cutoff = Date.now() - 7 * 864e5;
    Object.keys(map).forEach(function (id) { if (new Date(map[id].lastSeen).getTime() < cutoff) delete map[id]; });
    write(KEYS.presence, map); return map;
  }
  function listPresence(onlineWindowMs) {
    var now = Date.now(), win = onlineWindowMs || 45000;
    return Object.keys(presence()).map(function (id) {
      var p = presence()[id];
      return Object.assign({}, p, { online: now - new Date(p.lastSeen).getTime() <= win });
    }).filter(function (p) { return !isDemoRecord(p); })
      .sort(function (a, b) { return new Date(b.lastSeen) - new Date(a.lastSeen); });
  }

  /* ----------------------------- Репутация экипажа (только позитивно) ----------------------------- */
  function crewReputation() {
    var m = ticketMetrics(), rb = runbooks().length, pm = postmortems().length;
    /* без штрафов: признаём SLA, документацию и культуру разбора */
    return {
      slaScore: m.slaPct,
      runbooks: rb,
      postmortems: pm,
      index: Math.round(m.slaPct * 0.6 + Math.min(25, rb * 3) + Math.min(15, pm * 5))
    };
  }

  /* ----------------------------- Коды обмена без сервера ----------------------------- */
  function b64enc(str) {
    return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64dec(str) {
    str = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return decodeURIComponent(escape(atob(str)));
  }
  var CODE_PREFIX = {
    'ops-ticket/1': { request: 'ITS-SD1', incident: 'ITS-INC1', change: 'ITS-CHG1' },
    'ops-rca/1': 'ITS-RCA1',
    'ops-runbook/1': 'ITS-RUN1'
  };
  function encodeArtifact(obj) {
    var pre;
    if (obj.schema === 'ops-ticket/1') pre = CODE_PREFIX['ops-ticket/1'][obj.type] || 'ITS-SD1';
    else pre = CODE_PREFIX[obj.schema] || 'ITS-OPS1';
    return pre + '.' + b64enc(JSON.stringify(obj));
  }
  function decodeArtifact(code) {
    if (!code || typeof code !== 'string' || code.indexOf('.') < 0) throw new Error('неверный код');
    var payload = code.slice(code.indexOf('.') + 1);
    var obj = JSON.parse(b64dec(payload));
    if (isDemoRecord(obj)) throw new Error('демо-запись отклонена');
    return obj;
  }
  function importArtifact(code) {
    var obj = decodeArtifact(code);
    if (obj.schema === 'ops-ticket/1') { updateTicket(obj.id, obj) || write(KEYS.tickets, read(KEYS.tickets, []).concat([obj])); return { kind: 'ticket', obj: obj }; }
    if (obj.schema === 'ops-runbook/1') { addRunbook(obj); return { kind: 'runbook', obj: obj }; }
    if (obj.schema === 'ops-rca/1') { addPostmortem(obj); return { kind: 'postmortem', obj: obj }; }
    throw new Error('неизвестный артефакт');
  }

  /* ----------------------------- Бандлы и сброс ----------------------------- */
  function exportBundle(profile) {
    return {
      schema: 'ops-bundle/3', exportedAt: nowISO(), student: publicStudent(profile),
      profile: getProfile(), ledger: ledger(), submissions: submissions(),
      tickets: tickets(), runbooks: runbooks(), postmortems: postmortems(),
      crewOpsDone: crewOpsDone(), crewPoints: crewPointsMap(), claims: opsClaims()
    };
  }
  /* Перенос прогресса Серверной лаборатории на другое устройство / к преподавателю.
     Слияние по id; события журнала дополнительно дедупятся по
     (profileId, dedupKey) — входы/награды с двух устройств не задваиваются. */
  function importBundle(bundle) {
    if (!bundle || !/^ops-bundle\/[123]$/.test(bundle.schema)) {
      throw new Error('ожидался ops-bundle/1, /2 или /3');
    }
    var report = { ledger: 0, submissions: 0, tickets: 0, runbooks: 0, postmortems: 0, crewOpsDone: 0, claims: 0 };

    /* Перенос тем же человеком (id на устройствах различается, ФИО совпадает):
       события перепривязываются к текущему профилю, иначе баланс не «переедет».
       Бандлы других студентов ложатся со своими id — их totals не смешиваются. */
    var me = getProfile();
    var migrating = !!(me && bundle.profile && bundle.profile.name === me.name && bundle.profile.id !== me.id);

    var log = ledger();
    (bundle.ledger || []).forEach(function (e) {
      if (!e || !e.id || isDemoRecord(e)) return;
      var ev = Object.assign({}, e);
      if (migrating) ev.profileId = me.id;
      var dup = log.some(function (x) {
        return x.id === ev.id ||
          (ev.dedupKey && x.profileId === ev.profileId && x.dedupKey === ev.dedupKey) ||
          (ev.type === 'login' && x.type === 'login' && ev.at && x.at && ev.at.slice(0, 10) === x.at.slice(0, 10) && x.profileId === ev.profileId);
      });
      if (!dup) { log.push(ev); report.ledger++; }
    });
    write(KEYS.ledger, log);

    [['submissions', 'submissions'], ['tickets', 'tickets'], ['runbooks', 'runbooks'], ['postmortems', 'postmortems']]
      .forEach(function (pair) {
        var key = pair[0], store = pair[1];
        var list = read(KEYS[store], []);
        var added = 0;
        (bundle[key] || []).forEach(function (item) {
          if (!item || !item.id || isDemoRecord(item)) return;
          var known = list.some(function (x) { return x.id === item.id; });
          if (!known) { list.push(item); added++; }
        });
        if (added) write(KEYS[store], list);
        report[key] = added;
      });

    var opsLog = crewOpsDone();
    var opsAdded = 0;
    (bundle.crewOpsDone || []).forEach(function (d) {
      if (!d || !d.id || opsLog.some(function (x) { return x.id === d.id; })) return;
      opsLog.push(d); opsAdded++;
    });
    if (opsAdded) write(KEYS.crewOps + '-done', opsLog);
    report.crewOpsDone = opsAdded;

    /* Ордера: слияние по id (при миграции — перепривязка к текущему профилю),
       чужое решение старше локального «ждёт» */
    (bundle.claims || []).forEach(function (c) {
      if (!c || !c.id || !c.rewardId) return;
      var cl = Object.assign({}, c);
      if (migrating) cl.profileId = me.id;
      var list = opsClaims();
      var known = null;
      list.forEach(function (x) { if (x.id === cl.id) known = x; });
      if (!known) { list.push(cl); report.claims++; }
      else if ((cl.decidedAt || '') > (known.decidedAt || '') && known.status === 'local') {
        known.status = cl.status; known.decidedAt = cl.decidedAt || known.decidedAt;
      }
      write(KEYS.claims, list);
    });
    return report;
  }
  function resetAll() {
    Object.keys(KEYS).forEach(function (k) { storage.removeItem(KEYS[k]); });
    storage.removeItem(KEYS.crewOps + '-done');
  }

  /* Сводка экипажей Серверной лаборатории для общего стенда: очки команд и счётчики
     проведённых операций. Преподаватель собирает её из импортированных
     ops-бандлов так же, как стенд лиги Сетевой лаборатории. */
  function crewsSnapshot() {
    var crews = CREWS.map(function (c) {
      var pts = crewPointsMap()[c.id] || 0;
      return { id: c.id, name: c.name, points: pts };
    }).filter(function (c) { return c.points > 0; });
    var opsCount = {};
    crewOpsDone().forEach(function (d) { if (opsCount[d.opId]) opsCount[d.opId]++; else opsCount[d.opId] = 1; });
    var opsTitles = {};
    CREW_OPS.forEach(function (o) { opsTitles[o.id] = o.title; });
    var members = [];
    var p = getProfile();
    if (p && p.id) {
      var xp = 0;
      ledger().forEach(function (e) { if (e.profileId === p.id) xp += e.xp || 0; });
      members.push({ handle: handleFor(p).text, crewId: p.crewId, xp: xp });
    }
    var claims = opsClaims().filter(function (c) { return c.status !== 'cancelled'; })
      .map(function (c) { return { id: c.id, handle: c.handle, rewardId: c.rewardId, status: c.status, at: c.at }; });
    return { crews: crews, opsDone: opsCount, opsTitles: opsTitles, members: members, claims: claims };
  }

  return {
    KEYS: KEYS, CREWS: CREWS, ROLES: ROLES, LEVELS: LEVELS, AWARDS: AWARDS, CREW_OPS: CREW_OPS, REWARDS_OPS: REWARDS_OPS,
    SLA_MIN: SLA_MIN, TICKET_TYPES: TICKET_TYPES, PRP_CAP: PRP_CAP, INITIAL_PRP: INITIAL_PRP,
    crewFor: crewFor, levelOf: levelOf, handleFor: handleFor,
    getProfile: getProfile, ensureProfile: ensureProfile, updateProfile: updateProfile,
    setMascot: setMascot, publicStudent: publicStudent,
    ledger: ledger, award: award, totals: totals, dailyLogin: dailyLogin, loginStreak: loginStreak,
    prpBalance: prpBalance, earnPrp: earnPrp, spendPrp: spendPrp,
    submissions: submissions, addSubmission: addSubmission, bestSubmission: bestSubmission,
    tickets: tickets, createTicket: createTicket, getTicket: getTicket, updateTicket: updateTicket,
    ticketMetrics: ticketMetrics,
    runbooks: runbooks, addRunbook: addRunbook,
    postmortems: postmortems, addPostmortem: addPostmortem,
    currentRole: currentRole, rotateRole: rotateRole,
    heartbeat: heartbeat, listPresence: listPresence, crewReputation: crewReputation,
    encodeArtifact: encodeArtifact, decodeArtifact: decodeArtifact, importArtifact: importArtifact,
    exportBundle: exportBundle, resetAll: resetAll, isDemoRecord: isDemoRecord,
    crewOpsCatalog: crewOpsCatalog, crewSteps: crewSteps, setCrewStep: setCrewStep,
    crewPointsMap: crewPointsMap, addCrewPoints: addCrewPoints,
    closeCrewOp: closeCrewOp, crewOpsDone: crewOpsDone, crewsSnapshot: crewsSnapshot,
    opsClaims: opsClaims, myOpsClaims: myOpsClaims,
    createOpsClaim: createOpsClaim, cancelOpsClaim: cancelOpsClaim,
    refundOpsClaim: refundOpsClaim, setOpsClaimStatus: setOpsClaimStatus,
    importBundle: importBundle
  };
});
;
/* ==========================================================================
   DOM-KIT · общие мелочи движков учебных направлений.
   Раньше esc/$/setMsg копировались в каждый IIFE-движок; теперь — один
   источник правды. dom-kit.js подключается раньше движков на всех страницах
   stands/ и на admin.html (проверяется регрессионным харнессом).
   UMD: window.DOMKIT в браузере, module.exports в Node (тесты).
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.DOMKIT = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  /* Экранирование пользовательского контента перед вставкой в innerHTML */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Сообщение статуса формы: textContent (без HTML) + класс is-ok/is-bad/is-warn */
  function setMsg(el, text, state) {
    if (!el) return;
    el.textContent = text || '';
    el.classList.remove('is-ok', 'is-bad', 'is-warn');
    if (state) el.classList.add('is-' + state);
  }

  /* Декоративные виджеты не должны ронять основную механику страницы */
  function safeRun(name, fn) {
    try { fn(); } catch (err) { if (typeof window !== 'undefined' && window.console) console.warn('[' + name + ']', err); }
  }

  return { $: $, esc: esc, setMsg: setMsg, safeRun: safeRun };
});
;
/* ==========================================================================
   Виртуальные стенды · клиентское приложение (v3)
   Кабинет студента пространства «Сетевая лаборатория»: профиль с маскотом-хэндлом,
   квесты-стенды, обмен кодами ITS-LAB1/ITS-REV1 без сервера, взаимные проверки с
   PRP-очками, светлая/тёмная тема, онбординг, presence, автосейв ВМ.
   ========================================================================== */
(function () {
  'use strict';

  var PROFILE_KEY = 'stands-profile';
  var THEME_KEY = 'itsliventsev-theme';
  var TOUR_KEY = 'stands-tour-seen';
  var OLD_SUBMISSIONS_KEY = 'stands-submissions';

  function uid() { return 'sub-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function nowISO() { return new Date().toISOString(); }
  var $ = window.DOMKIT.$;  // общий хелпер: dom-kit.js
  var esc = window.DOMKIT.esc;  // единое экранирование: dom-kit.js
  var Store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { localStorage.removeItem(k); }
  };
  var progressKey = function (standId) { return 'stands-progress:' + standId; };
  /* Безопасный возврат после онбординга: только файл этого каталога,
     без протоколов, слэшей и обхода путей (защита от open redirect). */
  function returnTarget() {
    try {
      var p = new URLSearchParams(location.search).get('return');
      if (p && /^[\w.-]+\.html$/.test(p)) return p;
    } catch (e) {}
    return null;
  }
  var hasLeague = function () { return typeof window.LEAGUE !== 'undefined'; };
  var hasFgos = function () { return typeof window.FGOS !== 'undefined'; };
  var hasMascots = function () { return typeof window.MASCOTS !== 'undefined'; };

  /* Безопасный запуск подсистем: сбой декоративного/дочернего модуля не должен
     убивать терминал и остальные стенды. Ошибка показывается пользователю. */
  function showInitError(name, err) {
    if (window && window.console) console.error('[stands] ' + name + ':', err);
    var host = document.getElementById('main-content') || document.body;
    if (!host) return;
    var box = document.createElement('div');
    box.className = 'st-init-error';
    box.setAttribute('role', 'alert');
    box.innerHTML = '<strong>модуль «' + esc(name) + '» запустился с ошибкой.</strong>' +
      '<span>Терминал и сохранение работают; обновите страницу. Если повторяется — ' +
      'передайте текст из консоли (F12) преподавателю.</span>';
    host.insertBefore(box, host.firstChild);
  }
  function safeRun(name, fn) {
    try { fn(); } catch (err) { showInitError(name, err); }
  }
  /* Декоративные виджеты (XP-полоса, навыки, presence) изолированы:
     их сбой не прерывает привязку терминала и автосейв. */
  function safeWidget(name, fn) {
    try { fn(); } catch (err) { if (window && window.console) console.warn('[stands] widget ' + name + ':', err); }
  }
  function mascotSvg(id, size, floating) {
    if (hasMascots()) return window.MASCOTS.svg(id || 'raccoon', { size: size || 48, floating: floating !== false });
    return '';
  }
  /* Пустое состояние с маскотом-наставником; без mascots.js — обычный текст */
  function emptyHtml(text, id) {
    if (hasMascots()) {
      return '<div class="rv-empty rv-empty--mascot">' +
        window.MASCOTS.svg(id || 'raccoon', { size: 44, floating: true }) +
        '<span>' + text + '</span></div>';
    }
    return '<p class="rv-empty">' + text + '</p>';
  }

  /* Миграция работ схемы /1 в хранилище лиги */
  function migrateOldSubmissions() {
    if (!hasLeague()) return;
    var old = Store.get(OLD_SUBMISSIONS_KEY);
    if (!Array.isArray(old) || !old.length) return;
    old.forEach(function (s) { if (s && s.id) window.LEAGUE.addSubmission(s); });
    localStorage.removeItem(OLD_SUBMISSIONS_KEY);
  }

  /* ----------------------------- Тема (светлая/тёмная) ----------------------------- */
  function applyThemeChoice(theme) {
    if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
  }
  function systemPrefersDark() {
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function initTheme() {
    // Тема принадлежит общей оболочке: без сохранённого выбора следуем системе.
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* private mode */ }
    applyThemeChoice(saved === 'dark' || saved === 'light' ? saved : (systemPrefersDark() ? 'dark' : 'light'));
    window.addEventListener('storage', function (e) {
      if (e.key !== THEME_KEY) return;
      applyThemeChoice(e.newValue === 'dark' ? 'dark' : 'light');
    });
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onSystemTheme = function (event) {
        var current = null;
        try { current = localStorage.getItem(THEME_KEY); } catch (e) { /* private mode */ }
        if (current === 'dark' || current === 'light') return;
        applyThemeChoice(event.matches ? 'dark' : 'light');
      };
      if (mq.addEventListener) mq.addEventListener('change', onSystemTheme);
      else if (mq.addListener) mq.addListener(onSystemTheme);
    }
  }

  /* ----------------------------- Мини-тест ----------------------------- */
  function mountQuiz(box, quiz, saved, onchange) {
    if (!box || !quiz || !quiz.length) return null;
    var state = saved && saved.done != null
      ? { answers: saved.answers || {}, done: !!saved.done, correct: saved.correct || 0 }
      : { answers: {}, done: false, correct: 0 };

    function render() {
      box.innerHTML = quiz.map(function (item, qi) {
        var opts = item.options.map(function (opt, oi) {
          var cls = 'q-opt';
          if (state.done) {
            if (oi === item.answer) cls += ' is-ok';
            else if (state.answers[qi] === oi) cls += ' is-bad';
          }
          return '<label class="' + cls + '"><input type="radio" name="q' + qi + '" value="' + oi + '"' +
            (state.answers[qi] === oi ? ' checked' : '') + (state.done ? ' disabled' : '') + '>' +
            '<span>' + esc(opt) + '</span></label>';
        }).join('');
        var verdict = '';
        var explain = '';
        if (state.done) {
          var chosen = state.answers[qi];
          var answered = chosen != null;
          var isCorrect = answered && chosen === item.answer;
          var vCls = !answered ? 'is-warn' : isCorrect ? 'is-ok' : 'is-bad';
          var vText = !answered ? 'без ответа' : isCorrect ? 'верно' : 'неверно';
          verdict = '<p class="q-verdict ' + vCls + '"><span class="q-verdict-badge">' + vText + '</span>' +
            (isCorrect ? '' : ' правильный ответ: <strong>' + esc(item.options[item.answer]) + '</strong>') + '</p>';
          explain = '<p class="q-explain">' + esc(item.explain) + '</p>';
        }
        return '<div class="q-item" data-q="' + qi + '">' +
          '<p class="q-title"><span class="q-num">' + String(qi + 1).padStart(2, '0') + '</span>' + esc(item.q) + '</p>' +
          '<div class="q-opts">' + opts + '</div>' + verdict + explain + '</div>';
      }).join('') +
      '<div class="q-actions"><button class="btn btn--secondary btn--sm" type="button" id="quiz-check"' + (state.done ? ' hidden' : '') + '>проверить ответы</button>' +
      '<button class="btn btn--ghost btn--sm" type="button" id="quiz-reset"' + (state.done ? '' : ' hidden') + '>пройти заново</button>' +
      '<span class="q-score" id="quiz-score" role="status"></span></div>';

      box.querySelectorAll('input[type="radio"]').forEach(function (radio) {
        radio.addEventListener('change', function () {
          var qi = Number(radio.closest('.q-item').dataset.q);
          state.answers[qi] = Number(radio.value);
          emit();
        });
      });
      $('quiz-check').addEventListener('click', function () {
        var correct = 0;
        quiz.forEach(function (item, qi) { if (state.answers[qi] === item.answer) correct++; });
        state.correct = correct;
        state.done = true;
        render();
        setScore();
        emit();
      });
      $('quiz-reset').addEventListener('click', function () {
        state = { answers: {}, done: false, correct: 0 };
        render();
        emit();
      });
      setScore();
    }

    function setScore() {
      var el = $('quiz-score');
      if (!el) return;
      el.textContent = state.done
        ? 'результат: ' + state.correct + '/' + quiz.length + (state.correct === quiz.length ? ' · все верно' : '')
        : 'ответьте на все вопросы';
      el.className = 'q-score' + (state.done && state.correct === quiz.length ? ' is-ok' : state.done ? ' is-bad' : '');
    }

    function emit() { if (typeof onchange === 'function') onchange(state); }

    render();
    return { getState: function () { return state; }, isComplete: function () { return state.done; } };
  }

  /* ----------------------------- Терминал ----------------------------- */
  function makeTerminal(screenEl, inputEl, prompt, getHistory) {
    var termLog = [];
    var navIdx = -1;

    function print(line, out, isErr) {
      var row = document.createElement('div');
      row.className = 'lt-line';
      row.innerHTML = '<span class="lt-prompt">' + esc(prompt) + '</span><span>' + esc(line) + '</span>';
      screenEl.appendChild(row);
      if (out) {
        var pre = document.createElement('div');
        if (isErr) pre.className = 'lt-err';
        pre.textContent = out;
        screenEl.appendChild(pre);
      }
      screenEl.scrollTop = screenEl.scrollHeight;
    }

    inputEl.addEventListener('keydown', function (e) {
      var hist = getHistory ? getHistory() : [];
      if (e.key === 'ArrowUp') {
        if (!hist.length) return;
        e.preventDefault();
        navIdx = navIdx === -1 ? hist.length - 1 : Math.max(0, navIdx - 1);
        inputEl.value = hist[navIdx] || '';
      } else if (e.key === 'ArrowDown') {
        if (navIdx === -1) return;
        e.preventDefault();
        navIdx++;
        if (navIdx >= hist.length) { navIdx = -1; inputEl.value = ''; }
        else inputEl.value = hist[navIdx] || '';
      } else if (e.key === 'Enter') {
        navIdx = -1;
      }
    });

    return {
      log: termLog,
      print: print,
      restore: function (entries) { entries.forEach(function (h) { print(h.line, h.out, h.err); }); },
      bind: function (handler) {
        inputEl.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return;
          var line = inputEl.value.trim();
          inputEl.value = '';
          if (!line) return;
          if (handler(line) === false) return;
        });
      },
      clear: function () { screenEl.innerHTML = ''; termLog.length = 0; }
    };
  }

  /* ----------------------------- Presence ----------------------------- */
  var presenceTimer = null;
  function startPresence(standId) {
    if (!hasLeague()) return;
    var profile = window.LEAGUE.getProfile();
    if (!profile) return;
    var beat = function () { window.LEAGUE.heartbeat(profile, standId); };
    beat();
    clearInterval(presenceTimer);
    presenceTimer = setInterval(beat, 15000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) beat(); });
    window.addEventListener('beforeunload', beat);
  }

  /* ----------------------------- Общие виджеты ----------------------------- */
  function renderXpStrip(anchor) {
    if (!hasLeague() || !anchor) return;
    var profile = window.LEAGUE.getProfile();
    if (!profile) return;
    var t = window.LEAGUE.totals(profile.id);
    var tribe = window.LEAGUE.TRIBES.filter(function (x) { return x.id === profile.tribeId; })[0];
    var handle = window.LEAGUE.handleFor(profile).text;
    var strip = document.createElement('div');
    strip.className = 'xp-strip';
    strip.id = 'xp-strip';
    strip.innerHTML =
      '<span class="xp-handle" title="ваш хэндл во взаимных оценках">' + mascotSvg(profile.mascotId, 22, false) + ' ' + esc(handle) + '</span>' +
      '<span class="xp-level">ур. ' + t.level.level + ' · ' + esc(t.level.title) + '</span>' +
      '<div class="xp-bar" title="опыт до следующего уровня"><i data-ws-value="' + t.level.progress + '"></i></div>' +
      '<span class="xp-meta">' + t.xp + ' XP</span>' +
      '<span class="xp-meta xp-coins">◈ ' + t.coins + '</span>' +
      '<span class="prp-pill" title="PRP — очки взаимных проверок: сдача тратит 1, проверка коллеги даёт 1">PRP ' +
        window.LEAGUE.prpBalance(profile.id) + '</span>' +
      (tribe ? '<span class="xp-meta">' + esc(tribe.name) + '</span>' : '');
    anchor.parentNode.insertBefore(strip, anchor.nextSibling);
  }

  function refreshXpStrip() {
    safeWidget('xp-strip-refresh', function () {
      var old = $('xp-strip');
      if (old) old.remove();
      renderXpStrip($('lab-profile'));
    });
  }

  function renderSkills(standId) {
    var box = $('lab-skills');
    if (!box || !hasFgos()) return;
    var spec = window.FGOS.STANDS[standId];
    if (!spec) return;
    function cards(codes) {
      return '<div class="skill-grid">' + codes.map(function (code) {
        var c = window.FGOS.byCode(code);
        var task = c && c.title ? c.title : code;
        return '<div class="skill-card"><div class="skill-card-head">' +
          '<span class="skill-task">' + esc(task) + '</span>' +
          '<span class="skill-bubble">' + esc(code) + '</span></div></div>';
      }).join('') + '</div>';
    }
    box.innerHTML =
      '<div class="st-skill-group"><h3>профессиональные компетенции · ФГОС СПО ' + esc(window.FGOS.SPECIALTY.split(' ')[0]) + '</h3>' +
      cards(spec.pk) +
      '<ul class="st-practical">' + spec.skills.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="st-skill-group"><h3>общие компетенции</h3>' + cards(spec.ok) +
      '<p class="flat-caption flat-caption--mt">Мастерство по каждому коду растёт от результатов CI, автотестов и квиза — прогресс виден в личном кабинете.</p></div>';
  }

  function renderAutotests(report) {
    var box = $('lab-autotests'), badge = $('at-badge');
    if (!box) return;
    if (badge) {
      badge.textContent = report.passed + '/' + report.total;
      badge.className = 'flat-badge ' + (report.passed === report.total ? 'is-ready' : 'is-soon');
    }
    box.innerHTML = '<div class="at-summary"><span class="at-score">пройдено ' + report.passed + '/' + report.total +
      ' · ' + report.score + '%</span></div>' +
      report.results.map(function (r) {
        return '<div class="at-row ' + (r.ok ? 'is-ok' : 'is-bad') + '">' +
          '<div class="at-head"><span class="at-mark">' + (r.ok ? '✓' : '×') + '</span>' +
          '<span class="at-title">' + esc(r.title) + '</span></div>' +
          (r.ok ? '' : '<p class="at-detail">ожидалось: ' + esc(r.expected) + '<br>факт: ' + esc(r.actual) + '</p>') +
          '</div>';
      }).join('');
  }

  /* ----------------------------- Обмен кодами (ядро взаимных проверок без сервера) ----------------------------- */
  function processCodes(text) {
    var L = window.LEAGUE;
    var report = { subs: 0, reviews: 0, errors: [] };
    String(text || '').split(/[\r\n]+/).forEach(function (raw, i) {
      var code = raw.trim();
      if (!code) return;
      try {
        if (code.indexOf('ITS-LAB1.') === 0) {
          var sub = L.decodeSubmission(code);
          var before = L.submissions().length;
          L.addSubmission(sub);
          if (L.submissions().length > before) report.subs++;
        } else if (code.indexOf('ITS-REV1.') === 0) {
          var rv = L.decodeReview(code);
          var r = L.importReview(rv);
          if (!r.duplicated) report.reviews++;
        } else {
          report.errors.push('строка ' + (i + 1) + ': неизвестный код (ожидается ITS-LAB1… или ITS-REV1…)');
        }
      } catch (e) {
        report.errors.push('строка ' + (i + 1) + ': ' + e.message);
      }
    });
    return report;
  }

  function bindExchange(textareaId, btnId, msgId, onDone) {
    var btn = $(btnId), ta = $(textareaId), msg = $(msgId);
    if (!btn || !ta || btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', function () {
      if (!hasLeague()) { msg.className = 'exchange-msg is-bad'; msg.textContent = 'Модуль лиги не загружен'; return; }
      var r = processCodes(ta.value);
      if (!r.errors.length) ta.value = '';
      else {
        var m = /строка (\d+)/.exec(r.errors[0]);
        if (m && ta.setSelectionRange) {
          var lines = ta.value.split(/\r?\n/);
          var idx = Math.max(0, Math.min(lines.length - 1, Number(m[1]) - 1));
          var start = lines.slice(0, idx).join('\n').length + (idx ? 1 : 0);
          ta.focus(); ta.setSelectionRange(start, start + lines[idx].length);
        }
      }
      msg.className = 'exchange-msg ' + (r.errors.length && !r.subs && !r.reviews ? 'is-bad' : r.errors.length ? '' : 'is-ok');
      var parts = [];
      if (r.subs) parts.push('работ добавлено: ' + r.subs);
      if (r.reviews) parts.push('рецензий получено: ' + r.reviews);
      msg.textContent = parts.length ? parts.join(' · ') + (r.errors.length ? ' · ошибок: ' + r.errors.length : '')
        : (r.errors.join('; ') || 'новых данных нет: такие коды уже импортированы ранее');
      if (typeof onDone === 'function') onDone(r);
    });
  }

  /* Подтягивание работ и рецензий из публичной папки репозитория (без токена) */
  function pullFromRepo(btn, msgEl, onDone) {
    if (!hasLeague()) return;
    var cfg = window.LEAGUE.REPO_CONFIG;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = 'проверяю репозиторий…';
    var headers = { Accept: 'application/vnd.github+json' };
    function list(folder) {
      var url = 'https://api.github.com/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + folder + '?ref=' + cfg.branch;
      return fetch(url, { headers: headers }).then(function (r) {
        if (r.status === 404) return [];
        if (!r.ok) throw new Error('GitHub API: ' + r.status + (r.status === 403 ? ' (лимит запросов — попробуйте позже)' : ''));
        return r.json();
      }).then(function (files) {
        var jsons = files.filter(function (f) { return f.name && f.name.endsWith('.json'); });
        return Promise.all(jsons.map(function (f) { return fetch(f.download_url).then(function (r) { return r.json(); }); }));
      });
    }
    Promise.all([list(cfg.submissionsPath), list(cfg.reviewsPath)]).then(function (res) {
      var subList = res[0], revList = res[1], subs = 0, revs = 0;
      var L = window.LEAGUE;
      subList.forEach(function (s) {
        if ((s.schema === 'stands-submission/1' || s.schema === 'stands-submission/2') && s.student && s.id) {
          var before = L.submissions().length;
          L.addSubmission(s);
          if (L.submissions().length > before) subs++;
        }
      });
      var skippedReviews = 0;
      revList.forEach(function (r) {
        if (r.schema === 'league-review/1' && r.submissionId && r.reviewer) {
          try { if (!L.importReview(r).duplicated) revs++; }
          catch (e) { skippedReviews++; }
        }
      });
      msgEl.className = 'exchange-msg is-ok';
      msgEl.textContent = 'Из репозитория: новых работ ' + subs + ', рецензий ' + revs
        + (skippedReviews ? ' · пропущено рецензий с неполными оценками: ' + skippedReviews : '');
      if (onDone) onDone({ subs: subs, reviews: revs });
    }).catch(function (err) {
      msgEl.className = 'exchange-msg is-bad';
      msgEl.textContent = err.message;
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = old;
    });
  }

  /* ----------------------------- Взаимные оценки ----------------------------- */
  var RUBRIC = [
    { key: 'config', label: 'корректность конфигурации' },
    { key: 'completeness', label: 'полнота: цели, тест, автотесты' },
    { key: 'journal', label: 'качество журнала и аккуратность' },
    { key: 'communication', label: 'объяснения и комментарии' }
  ];

  function renderReviewArea(standId) {
    if (!hasLeague()) return;
    var profile = window.LEAGUE.getProfile();
    var poolBox = $('rv-pool'), badge = $('rv-pool-badge');
    if (!poolBox || !profile) return;

    var pool = window.LEAGUE.submissions().filter(function (s) {
      return s.standId === standId && s.student.id !== profile.id;
    });
    if (badge) badge.textContent = pool.length + ' работ';
    if (!pool.length) {
      poolBox.innerHTML =
        '<div class="helper-card"><p class="helper-lead">Пул пуст. Работы однокурсников приходят двумя путями:</p>' +
        '<p class="flat-caption">1. Вставьте код <code>ITS-LAB1…</code>, который прислал коллега, в блок «обмен кодами» ниже.</p>' +
        '<p class="flat-caption">2. Нажмите «подтянуть из репозитория» — преподаватель публикует там присланные работы.</p></div>';
    } else {
      poolBox.innerHTML = pool.slice(0, 6).map(function (s) {
        var reviewed = window.LEAGUE.reviewsFor(s.id).some(function (r) { return r.reviewer.id === profile.id; });
        var who = s.student.handle ? esc(s.student.handle) : esc(s.student.name);
        return '<div class="rv-card" data-sub="' + esc(s.id) + '">' +
          '<div class="rv-card-head"><div class="rv-who">' + who +
            '<small>' + esc(s.student.group || '—') + (s.student.name ? ' · ' + esc(s.student.name) : '') + '</small></div>' +
          '<span class="rv-score-pill ' + ((Number(s.result && s.result.score) || 0) >= 85 ? 'is-ok' : '') + '">CI ' + (s.result && Number.isFinite(Number(s.result.score)) ? esc(Number(s.result.score)) + '%' : '—') + '</span></div>' +
          (reviewed
            ? '<p class="rv-empty">вы уже проверили эту работу</p>'
            : '<button class="btn btn--ghost btn--sm rv-open" type="button" data-sub="' + esc(s.id) + '">оценить работу</button>') +
          '<div class="rv-form-holder"></div></div>';
      }).join('');

      poolBox.querySelectorAll('.rv-open').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var card = btn.closest('.rv-card');
          var holder = card.querySelector('.rv-form-holder');
          var sub = pool.filter(function (s) { return s.id === btn.dataset.sub; })[0];
          var scores = { config: 0, completeness: 0, journal: 0, communication: 0 };
          holder.innerHTML = '<div class="rv-form">' +
            '<div class="rv-criteria">' + RUBRIC.map(function (c) {
              return '<div class="rv-crit" data-crit="' + c.key + '"><label>' + esc(c.label) + '</label>' +
                '<div class="rv-stars">' + [1, 2, 3, 4, 5].map(function (n) {
                  return '<button type="button" data-n="' + n + '" aria-label="' + n + ' из 5">★</button>';
                }).join('') + '</div></div>';
            }).join('') + '</div>' +
            '<textarea class="flat-input rv-comment" placeholder="Доброжелательный конструктивный комментарий: что хорошо, что можно улучшить"></textarea>' +
            '<div class="flat-row">' +
            '<button class="btn btn--secondary btn--sm rv-save" type="button">отправить оценку</button>' +
            '<button class="btn btn--ghost btn--sm rv-cancel" type="button">отмена</button></div></div>';

          holder.querySelectorAll('.rv-crit').forEach(function (crit) {
            crit.addEventListener('click', function (e) {
              var star = e.target.closest('button');
              if (!star) return;
              var key = crit.dataset.crit, n = Number(star.dataset.n);
              scores[key] = n;
              crit.querySelectorAll('.rv-stars button').forEach(function (b, i) {
                b.classList.toggle('on', i < n);
              });
            });
          });
          holder.querySelector('.rv-cancel').addEventListener('click', function () { holder.innerHTML = ''; });
          holder.querySelector('.rv-save').addEventListener('click', function () {
            var filled = RUBRIC.every(function (c) { return scores[c.key] >= 1; });
            var comment = holder.querySelector('.rv-comment').value.trim();
            if (!filled) { alert('Поставьте оценку по каждому из четырёх критериев'); return; }
            if (comment.length < 15) { alert('Комментарий короче 15 символов — объясните, что именно хорошо и что улучшить'); return; }
            var review = {
              schema: 'league-review/1',
              kind: 'peer', standId: standId, submissionId: sub.id,
              reviewer: window.LEAGUE.publicStudent(profile),
              reviewee: { id: sub.student.id, name: sub.student.name, group: sub.student.group, handle: sub.student.handle },
              scores: scores, comment: comment
            };
            window.LEAGUE.addReview(review); // сам начислит +1 PRP
            window.LEAGUE.award(profile.id, 'review', 'review:' + sub.id, { standId: standId });
            showReviewCode(review);
            refreshXpStrip();
            renderReviewArea(standId);
            renderMyReviews(standId);
          });
        });
      });
    }

    renderMyReviews(standId);
  }

  /* Модалка с кодом рецензии: рецензент отправляет ITS-REV1 автору работы */
  function showReviewCode(review) {
    var modal = $('rev-code-modal');
    if (!modal) { window.LEAGUE && alert('Рецензия сохранена. Код: ' + window.LEAGUE.encodeReview(review)); return; }
    $('rev-code-text').value = window.LEAGUE.encodeReview(review);
    modal.hidden = false;
    $('rev-code-close').onclick = function () { modal.hidden = true; };
    modal.onclick = function (e) { if (e.target === modal) modal.hidden = true; };
    $('rev-code-copy').onclick = function () {
      var ta = $('rev-code-text');
      ta.select();
      var btn = this;
      var ok = function () { btn.textContent = 'скопировано ✓'; setTimeout(function () { btn.textContent = 'скопировать код'; }, 2000); };
      var manual = function () { btn.textContent = 'код выделен — нажмите Ctrl+C'; setTimeout(function () { btn.textContent = 'скопировать код'; }, 3000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, manual);
      else manual();
    };
  }

  function renderMyReviews(standId) {
    var box = $('rv-mine');
    if (!box || !hasLeague()) return;
    var profile = window.LEAGUE.getProfile();
    var mine = window.LEAGUE.reviews().filter(function (r) {
      return r.standId === standId && r.reviewee && (r.reviewee.id === profile.id || r.reviewee.name === profile.name);
    });
    if (!mine.length) {
      box.innerHTML = emptyHtml('здесь появятся рецензии на ваши работы: вставьте код ITS-REV1 от коллеги в блок обмена', 'fox');
      return;
    }
    box.innerHTML = mine.map(function (r) {
      var sc = r.scores || {};
      var vals = ['config', 'completeness', 'journal', 'communication'].map(function (k) { return Number(sc[k]); });
      var avg = vals.every(function (n) { return Number.isFinite(n); }) ? Math.round((vals.reduce(function (a, b) { return a + b; }, 0) / 4) * 10) / 10 : null;
      var who = r.reviewer.handle ? esc(r.reviewer.handle) : esc(r.reviewer.name);
      return '<div class="rv-review ' + (r.kind === 'expert' ? 'is-expert' : '') + '">' +
        '<p class="rv-review-meta">' + (r.kind === 'expert' ? '★ экспертная оценка' : 'взаимная оценка') + ' · ' +
        who + ' · средний балл ' + (avg != null ? avg + '/5' : '—') + '</p>' +
        '<p>' + esc(r.comment) + '</p></div>';
    }).join('');
  }

  /* ----------------------------- Сдача работы ----------------------------- */
  function openCodeModal(code) {
    var modal = $('sub-code-modal');
    if (!modal) return;
    $('sub-code-text').value = code;
    modal.hidden = false;
    $('sub-code-close').onclick = function () { modal.hidden = true; };
    modal.onclick = function (e) { if (e.target === modal) modal.hidden = true; };
    $('sub-code-copy').onclick = function () {
      var ta = $('sub-code-text');
      ta.select();
      var btn = this;
      var ok = function () { btn.textContent = 'скопировано ✓'; setTimeout(function () { btn.textContent = 'скопировать код'; }, 2000); };
      var manual = function () { btn.textContent = 'код выделен — нажмите Ctrl+C'; setTimeout(function () { btn.textContent = 'скопировать код'; }, 3000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, manual);
      else manual();
    };
  }

  function downloadJson(submission) {
    try {
      if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof Blob === 'undefined') return false;
      var profile = submission.student;
      var blob = new Blob([JSON.stringify(submission, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = submission.standId + '_' + String(profile.group || '').replace(/[^\wа-яё-]+/gi, '_') +
        '_' + String(profile.name || '').replace(/[^\wа-яё]+/gi, '_') + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      return true;
    } catch (e) {
      return false;
    }
  }

  function grantSubmitAwards(profile, standId, result, quizApi, autotests) {
    if (!hasLeague()) return;
    var L = window.LEAGUE;
    L.award(profile.id, 'submit', 'submit:' + standId + ':' + Date.now().toString(36), { standId: standId });
    if (result.ready) L.award(profile.id, 'standReady', 'ready:' + standId, { standId: standId });
    if (quizApi) {
      var q = quizApi.getState();
      if (q.done && q.correct === 5) L.award(profile.id, 'quizPerfect', 'quiz:' + standId, { standId: standId });
    }
    if (autotests && autotests.passed === autotests.total) {
      L.award(profile.id, 'autotests', 'at:' + standId, { standId: standId });
    }
  }

  /* ----------------------------- Кабинет (лендинг стендов) ----------------------------- */
  /* Единая история практики ПМ.01: четыре фазы цикла «Понять → Сделать → Проверить → Разобрать»,
     прежнее деление на пять спринтов схлопнуто в четыре фазы. Cisco-подобные и Linux-стенды
     чередуются ~50/50. URL и id работ не менялись. */
  var PHASE_STORY = {
    1: { title: 'Понять', note: 'коротко о сути работы и чек-лист: что должно получиться' },
    2: { title: 'Сделать', note: 'практика руками: конфиг, документ, сервис или заявка' },
    3: { title: 'Проверить', note: 'автотесты, тест и чек-лист видят результат, а не самооценку' },
    4: { title: 'Разобрать', note: 'честный разбор и рефлексия: что получилось, что нет, что повторить' }
  };
  /* Маппинг старых спринтов (1–5) на фазы (1–4): 1→1, 2→2, 3→2, 4→3, 5→4.
     Структура фаз в agent-kit.js совпадает с ним — чтобы кабинет и агент показывали одну картину. */
  var SPRINT_TO_PHASE = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
  function phaseOf(sprint) { return SPRINT_TO_PHASE[sprint] || 1; }
  var QUESTS = [
    { id: 'lab-ios-basics', sprint: 1, glyph: 'fox', href: 'lab-ios-basics.html', format: 'индивидуально',
      title: 'Cisco IOS · первая настройка', desc: 'Режимы CLI, hostname, интерфейсы и сохранение конфигурации' },
    { id: 'lab-alt-basics', sprint: 1, glyph: 'crab', href: 'lab-alt-basics.html', format: 'индивидуально',
      title: 'ALT Linux · базовая настройка', desc: 'Консоль, apt-get, systemd и сеть через /etc/net/ifaces' },
    { id: 'lab-ip-subnet', sprint: 1, glyph: 'owl', href: 'lab-ip-subnet.html', format: 'пара',
      title: 'IP-адресация и подсети', desc: 'Маски, VLSM и ручной расчёт с проверкой калькулятором' },
    { id: 'lab-cabling', sprint: 1, glyph: 'hedgehog', href: 'lab-cabling.html', format: 'бригада',
      title: 'Обжим и кабельный расчёт', desc: 'T568A/B, прямой и кросс-линк, розетки, формула средней длины' },
    { id: 'switch-ovs', sprint: 2, glyph: 'crab', href: 'switch-ovs.html', format: 'интерактивный стенд',
      title: 'Коммутация · Open vSwitch', desc: 'Два отдела, один Linux-коммутатор: VLAN access и trunk' },
    { id: 'lab-vlan-cisco', sprint: 2, glyph: 'wolf', href: 'lab-vlan-cisco.html', format: 'пара',
      title: 'Cisco · VLAN, STP, EtherChannel', desc: 'Access и trunk-порты, PortFast, rapid-pvst, агрегация' },
    { id: 'lab-intervlan', sprint: 2, glyph: 'otter', href: 'lab-intervlan.html', format: 'индивидуально',
      title: 'Маршрутизация между VLAN', desc: 'Подынтерфейсы 802.1Q на Cisco и VLAN-бридж на Linux' },
    { id: 'lab-static-cisco', sprint: 3, glyph: 'fox', href: 'lab-static-cisco.html', format: 'пара',
      title: 'Статическая маршрутизация', desc: 'ip route, маршрут по умолчанию и таблица сетей на троих роутерах' },
    { id: 'lab-frr', sprint: 3, glyph: 'owl', href: 'lab-frr.html', format: 'группа',
      title: 'FRR · RIP, OSPF, EIGRP', desc: 'Динамическая маршрутизация на ALT через vtysh, мозговой штурм' },
    { id: 'lab-nat-firewall', sprint: 3, glyph: 'cat', href: 'lab-nat-firewall.html', format: 'пара',
      title: 'NAT и firewall на iptables', desc: 'ip_forward, MASQUERADE, цепочки filter, DROP против REJECT' },
    { id: 'dhcp-alt', sprint: 4, glyph: 'fox', href: 'dhcp-alt.html', format: 'интерактивный стенд',
      title: 'DHCP на ALT Server', desc: 'Новый офис «Сетевой лаборатории»: 40 мест, принтер и гостиная сеть' },
    { id: 'lab-ssh-sudo', sprint: 4, glyph: 'raccoon', href: 'lab-ssh-sudo.html', format: 'индивидуально + 1:1',
      title: 'SSH, sudoers и AAA', desc: 'Ключи вместо паролей, минимальные привилегии, доступ на Cisco' },
    { id: 'lab-dns-bind', sprint: 4, glyph: 'owl', href: 'lab-dns-bind.html', format: 'пара + ревью',
      title: 'DNS на BIND · зоны и записи', desc: 'Прямая и обратная зона, A/CNAME/PTR/MX, диагностика dig и чек-лист приёмки' },
    { id: 'lab-netdoc', sprint: 5, glyph: 'otter', href: 'lab-netdoc.html', format: 'группа + ревью',
      title: 'Документирование сети', desc: 'Физ- и логсхемы, IP-план, ведомости и перекрёстное ревью' },
    { id: 'lab-final', sprint: 5, glyph: 'wolf', href: 'lab-final.html', format: 'командный проект',
      title: 'Комплексный проект ЛВС', desc: 'Бэклог, три фазы, защита и авария на время — сеть под ключ' }
  ];

  /* Паспорт работы: цель, время, инструменты и критерий сдачи — те же факты,
     что уже описаны в брифе и проверках стенда. Для статичных работ шапка
     приходит из разметки (.st-hero-meta), здесь заполняются интерактивные. */
  var PASSPORTS = {
    'dhcp-alt': {
      goal: 'Новый офис на 40 мест: DHCP-сервер раздаёт адреса, принтер получает .50 по MAC',
      time: '4 ч',
      tools: 'ALT Server + ALT Workstation, dhcpd.conf, dhclient',
      criterion: 'служба активна, клиент получает адрес, резерв принтера вне пула'
    },
    'switch-ovs': {
      goal: 'Два отдела в разных VLAN: access-порты 10 и 20, trunk-аплинк 10,20',
      time: '5 ч',
      tools: 'ALT Linux, Open vSwitch, br0, ovs-vsctl',
      criterion: 'мост активен, порты access/trunk настроены по заданию'
    }
  };
  function renderPassport(standId) {
    var hero = document.querySelector('.st-hero');
    if (!hero || hero.querySelector('.st-hero-meta')) return;
    var q = QUESTS.filter(function (item) { return item.id === standId; })[0];
    var p = PASSPORTS[standId];
    if (!q || !p) return;
    var meta = document.createElement('div');
    meta.className = 'st-hero-meta';
    meta.innerHTML =
      '<span>цель: <strong>' + esc(p.goal) + '</strong></span>' +
      '<span>примерно <strong>' + esc(p.time) + '</strong></span>' +
      '<span>инструменты: <strong>' + esc(p.tools) + '</strong></span>' +
      '<span>критерий: <strong>' + esc(p.criterion) + '</strong></span>';
    (hero.querySelector('div') || hero).append(meta);
  }

  function renderMascotPicker(selected) {
    if (!hasLeague()) return '';
    return '<div class="mascot-pick" id="mascot-pick">' + window.LEAGUE.MASCOTS.map(function (m) {
      return '<button type="button" data-mascot="' + m.id + '" class="' + (m.id === selected ? 'is-selected' : '') + '" ' +
        'title="' + m.animal + '" aria-label="маскот ' + m.animal + '">' + mascotSvg(m.id, 42, false) + '</button>';
    }).join('') + '</div>';
  }

  function initCabinet() {
    var form = $('profile-form');
    if (!form) return;
    migrateOldSubmissions();
    var nameInput = $('p-name'), groupInput = $('p-group'), msg = $('profile-msg');
    var gate = $('profile-gate'), dashboard = $('cab-dashboard');
    var pickerHost = $('mascot-picker-host');
    var pickedMascot = null;

    /* Кнопки «Получить пропуск» ведут к форме, пока профиля нет, и в кабинет,
       когда он уже создан: иначе ссылка бьёт в скрытый #profile-gate и клик
       выглядит как «ничего не произошло». */
    function syncCta(showDash) {
      var gateHref = '#profile-gate', dashHref = '#cab-dashboard';
      document.querySelectorAll('a[href="' + gateHref + '"], a[href="' + dashHref + '"]').forEach(function (a) {
        a.setAttribute('href', showDash ? dashHref : gateHref);
        if (a.classList.contains('hn-header-cta') || a.closest('.hn-mobile')) {
          if (!a.dataset.labelGate) a.dataset.labelGate = a.textContent.replace(/\s+/g, ' ').trim();
          a.textContent = showDash ? 'Мой кабинет' : a.dataset.labelGate;
        }
      });
    }
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href="#profile-gate"]') : null;
      if (!a) return;
      setTimeout(function () { var first = $('p-name'); if (first) first.focus({ preventScroll: true }); }, 80);
    });

    function mountPicker(current) {
      pickedMascot = current || (window.LEAGUE ? window.LEAGUE.MASCOTS[0].id : 'raccoon');
      pickerHost.innerHTML = renderMascotPicker(pickedMascot);
      pickerHost.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          pickedMascot = b.dataset.mascot;
          pickerHost.querySelectorAll('button').forEach(function (x) { x.classList.toggle('is-selected', x === b); });
          if (hasLeague()) window.LEAGUE.setMascot(pickedMascot);
        });
      });
    }

    function renderDashboard(profile) {
      gate.hidden = true;
      dashboard.hidden = false;
      syncCta(true);
      initGreeting(profile);
      var L = window.LEAGUE;
      L.dailyLogin(profile.id);
      var t = L.totals(profile.id);
      var handle = L.handleFor(profile);
      var tribe = L.TRIBES.filter(function (x) { return x.id === profile.tribeId; })[0];

      $('cab-id-card').innerHTML =
        '<div class="id-card-top">' + mascotSvg(profile.mascotId, 64) +
          '<div><p class="id-handle">' + esc(handle.text) + '</p>' +
          '<p class="id-name">' + esc(profile.name) + '</p>' +
          '<p class="id-group">' + esc(profile.group) + (tribe ? ' · ' + esc(tribe.name) : '') + '</p></div></div>' +
        '<div class="id-stats"><div class="id-collapse">' +
          '<div class="id-stat"><b>' + t.level.level + '</b><span>уровень</span></div>' +
          '<div class="id-stat"><b>' + t.coins + ' ◈</b><span>неткоины</span></div>' +
          '<div class="id-stat"><b>' + L.prpBalance(profile.id) + '</b><span>PRP</span></div>' +
        '</div></div>' +
        '<div class="id-level"><div class="id-collapse"><span class="xp-meta">' + esc(t.level.title) + ' · ' + t.xp + ' XP' +
          (t.level.next ? ' · до «' + esc(t.level.next) + '» ' + (t.level.span - t.level.into) + ' XP' : '') + '</span>' +
          '<div class="xp-bar"><i data-ws-value="' + t.level.progress + '"></i></div>' +
          '</div></div>';

      var metricsHost = $('cab-metrics');
      if (metricsHost) {
        var submitted = QUESTS.filter(function (q) { return L.bestSubmission(profile.id, q.id); }).length;
        var excellent = QUESTS.filter(function (q) { return L.standMastery(profile.id, q.id).percent >= 95; }).length;
        var masterySum = QUESTS.reduce(function (sum, q) { return sum + L.standMastery(profile.id, q.id).percent; }, 0);
        metricsHost.innerHTML = [
          ['работ открыто', QUESTS.length - submitted],
          ['работ сдано', submitted],
          ['на отлично (≥95%)', excellent],
          ['средний балл, %', Math.round(masterySum / QUESTS.length)],
          ['неткоинов', t.coins],
          ['опыт, XP', t.xp]
        ].map(function (m) {
          return '<div class="sla-stat"><b>' + m[1] + '</b><span>' + m[0] + '</span></div>';
        }).join('');
      }
      var cabDay = $('cab-day');
      if (cabDay) cabDay.textContent = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' });

      (function renderQuests() {
        var doneCount = 0;
        var cards = QUESTS.map(function (q) {
          var m = L.standMastery(profile.id, q.id);
          var best = L.bestSubmission(profile.id, q.id);
          if (best && m.percent >= 95) doneCount++;
          var state = !best ? { label: 'не начат', cls: 'is-soon' }
            : m.percent >= 95 ? { label: 'пройден ' + m.percent + '%', cls: 'is-ready' }
            : { label: 'в работе ' + m.percent + '%', cls: 'is-run' };
          return '<a class="quest-card" href="' + q.href + '">' +
            '<div class="quest-glyph">' + mascotSvg(q.glyph, 44) + '</div>' +
            '<div><h3>' + esc(q.title) + '</h3><p>' + esc(q.desc) + '</p>' +
            '<div class="quest-progress"><i data-ws-value="' + m.percent + '"></i></div></div>' +
            '<div class="quest-side"><span class="flat-badge ' + state.cls + '">' + state.label + '</span>' +
            '<span class="flat-badge">' + esc(q.format) + '</span></div></a>';
        });
        var overall = Math.round(doneCount / QUESTS.length * 100);
        var head = '<div class="roadmap-overview">' +
          '<div>' +
          '<p class="admin-hint">Четыре фазы ведут от базовых команд до проекта ЛВС под ключ: понять → сделать → проверить → разобрать. Порядок рекомендован, но не заперт: выбирайте свою траекторию.</p></div>' +
          '<div class="roadmap-meter"><span class="xp-meta">' + doneCount + ' из ' + QUESTS.length + ' работ · ' + overall + '%</span>' +
          '<div class="xp-bar"><i data-ws-value="' + overall + '"></i></div></div></div>';

        var lastEvent = L.ledger().filter(function (e) { return e.profileId === profile.id && e.standId; })
          .sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); })[0];
        var lastQuest = lastEvent ? QUESTS.filter(function (q) { return q.id === lastEvent.standId; })[0] : null;
        var continueCard = lastQuest ? '<div class="roadmap-overview quest-start"><div>' +
          '<p class="admin-hint"><strong>Продолжить:</strong> ' + esc(lastQuest.title) + ' — ' + esc(lastQuest.desc) + '</p>' +
          '<p><a class="btn btn--primary btn--sm" href="' + lastQuest.href + '">Продолжить работу →</a></p></div></div>' : '';
        var firstOpen = QUESTS.filter(function (q) { return !L.bestSubmission(profile.id, q.id); })[0];
        var startCard = firstOpen ? '<div class="roadmap-overview quest-start"><div>' +
          '<p class="admin-hint"><strong>Начните с этой работы:</strong> ' + esc(firstOpen.title) + ' — ' + esc(firstOpen.desc) + '</p>' +
          '<p><a class="btn btn--primary btn--sm" href="' + firstOpen.href + '">Открыть работу →</a></p></div></div>' : '';
        var groups = '';
        Object.keys(PHASE_STORY).map(Number).sort().forEach(function (ph) {
          var story = PHASE_STORY[ph];
          var rows = QUESTS.map(function (q, i) { return phaseOf(q.sprint) === ph ? cards[i] : null; }).filter(Boolean).join('');
          groups += '<div class="sprint-group">' +
            '<div class="sprint-head"><h3>фаза ' + ph + ' · ' + esc(story.title) + '</h3>' +
            '<span class="sprint-meta">' + esc(story.note) + '</span><span class="sprint-line"></span></div>' +
            rows + '</div>';
        });
        $('cab-quests').innerHTML = continueCard + startCard + head + groups;
      })();

      var events = L.ledger().filter(function (e) { return e.profileId === profile.id; })
        .sort(function (a, b) { return (b.at || '').localeCompare(a.at || ''); }).slice(0, 8);
      $('cab-feed').innerHTML = events.length ? '<ul class="feed-list">' + events.map(function (e) {
        var d = new Date(e.at);
        var work = e.standId ? QUESTS.filter(function (q) { return q.id === e.standId; })[0] : null;
        var when = isNaN(d.getTime()) ? '' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + ', ' +
          d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        return '<li class="feed-item">' +
          '<span class="feed-type">+' + (e.xp || 0) + ' XP</span>' +
          '<span class="feed-main"><span class="feed-note">' + esc(e.note || e.type || 'начисление') + '</span>' +
          (work ? '<span class="feed-work">' + esc(work.title) + '</span>' : '') + '</span>' +
          (when ? '<time class="feed-date" datetime="' + esc(e.at || '') + '">' + esc(when) + '</time>' : '') +
          '</li>';
      }).join('') + '</ul>' : emptyHtml('лента пуста: откройте первый квест', 'raccoon');

      bindExchange('cab-code-input', 'cab-code-go', 'cab-msg', function () { renderDashboard(profile); });
      var repoBtn = $('cab-repo');
      if (repoBtn) repoBtn.onclick = function () {
        pullFromRepo(repoBtn, $('cab-msg'), function () { renderDashboard(profile); });
      };
      var mc = $('cab-mascot-change');
      if (mc) mc.onclick = function () {
        dashboard.hidden = true; gate.hidden = false;
        syncCta(false);
        mountPicker(profile.mascotId);
        nameInput.value = profile.name; groupInput.value = profile.group;
      };
    }

    var existing = Store.get(PROFILE_KEY);
    if (hasLeague() && existing && existing.name && existing.group) {
      var p = window.LEAGUE.getProfile();
      if (p && p.name) {
        renderDashboard(p);
        /* С профилем кабинет виден сразу, без ручной прокрутки мимо героя;
           при открытии по якорю (#cab-quests) не мешаем. */
        if (!location.hash && dashboard && !dashboard.hidden && dashboard.scrollIntoView) {
          try { dashboard.scrollIntoView({ block: 'start' }); } catch (e) { dashboard.scrollIntoView(); }
        }
      }
    }

    mountPicker(existing && existing.mascotId);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = nameInput.value.trim().replace(/\s+/g, ' ');
      var group = groupInput.value.trim().replace(/\s+/g, ' ');
      if (name.length < 4) { msg.textContent = 'Укажите ФИО полностью (не короче 4 символов)'; return; }
      if (name.length > 120) { msg.textContent = 'ФИО слишком длинное — сократите до 120 символов'; return; }
      if (!group) { msg.textContent = 'Укажите учебную группу'; return; }
      if (group.length > 30) { msg.textContent = 'Название группы слишком длинное — сократите до 30 символов'; return; }
      var profile;
      try {
        if (hasLeague()) {
          var old = window.LEAGUE.getProfile();
          profile = old ? window.LEAGUE.updateProfile({ name: name, group: group }) : window.LEAGUE.ensureProfile(name, group);
          if (pickedMascot) profile = window.LEAGUE.setMascot(pickedMascot);
        } else {
          profile = { name: name, group: group, mascotId: pickedMascot, savedAt: nowISO() };
          if (!Store.set(PROFILE_KEY, profile)) throw new Error('хранилище недоступно');
        }
      } catch (e) {
        msg.textContent = 'Не удалось сохранить профиль: хранилище браузера недоступно (приватный режим или переполнено).';
        return;
      }
      msg.textContent = '';
      var back = returnTarget();
      if (back) { location.href = back; return; }
      renderDashboard(profile);
      startTour(true);
    });

    var changeBtn = $('profile-change');
    if (changeBtn) changeBtn.addEventListener('click', function () {
      var p = Store.get(PROFILE_KEY) || {};
      nameInput.value = p.name || '';
      groupInput.value = p.group || '';
      dashboard.hidden = true;
      gate.hidden = false;
      syncCta(false);
      mountPicker(p.mascotId);
    });
  }

  /* ----------------------------- Онбординг-тур ----------------------------- */
  var TOUR_STEPS = [
    { mascot: 'raccoon', who: 'Енот Топотун · наставник',
      text: 'Привет! Я проведу вас по учебному пространству <strong>Сетевая лаборатория</strong>. Это потоковый проект: каждая работа — глава одной истории про живую сеть компании.' },
    { mascot: 'fox', who: 'Лиса Василиса · руководитель IT',
      text: 'Квесты — это реальные задачи из практики. Внутри каждого: бриф-легенда, терминал виртуальной машины, автотесты как в CI и контрольный тест. Переключайте формы деятельности, когда захотите.' },
    { mascot: 'crab', who: 'Краб Клешня · инженер ЦОД',
      text: 'Застряли? Сначала <strong>help</strong> и man на машине, потом спросите коллегу, потом поищите в интернете. Умение искать данные — тоже профессиональный навык.' },
    { mascot: 'owl', who: 'Филин Мудрей · эксперт',
      text: 'Сданную работу проверят автотесты, однокурсники и преподаватель. За проверки коллег начисляются PRP и XP, а лучшие рецензенты попадают в рейтинг справедливых. Удачи в квесте!' }
  ];
  function startTour(onlyIfNew) {
    if (onlyIfNew && localStorage.getItem(TOUR_KEY)) return;
    var overlay = $('tour-overlay');
    if (!overlay) return;
    var step = 0;
    function render() {
      var s = TOUR_STEPS[step];
      overlay.innerHTML = '<div class="tour-pop" role="dialog" aria-modal="true">' +
        (hasMascots() ? window.MASCOTS.speech(s.mascot, s.who, s.text, { size: 56 }) : '<p>' + s.text + '</p>') +
        '<p class="tour-progress">шаг ' + (step + 1) + ' из ' + TOUR_STEPS.length + '</p>' +
        '<div class="tour-actions">' +
        '<button class="btn btn--ghost btn--sm" id="tour-skip" type="button">пропустить</button>' +
        '<button class="btn btn--secondary btn--sm" id="tour-next" type="button">' + (step === TOUR_STEPS.length - 1 ? 'начать квесты →' : 'дальше →') + '</button>' +
        '</div></div>';
      $('tour-skip').onclick = close;
      $('tour-next').onclick = function () { if (step === TOUR_STEPS.length - 1) close(); else { step++; render(); } };
    }
    function close() { overlay.innerHTML = ''; overlay.hidden = true; localStorage.setItem(TOUR_KEY, '1'); }
    overlay.hidden = false;
    render();
  }

  /* Scroll-spy для степпера стенда */
  function initStepSpy() {
    var links = document.querySelectorAll('.step-nav a[href^="#"]');
    if (!links.length || typeof IntersectionObserver === 'undefined') return;
    var map = {};
    links.forEach(function (a) {
      var sec = document.querySelector(a.getAttribute('href'));
      if (sec) map[sec.id] = a;
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.classList.remove('is-active'); });
          if (map[en.target.id]) map[en.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }

  /* ----------------------------- Приветствие маскота в кабинете ----------------------------- */
  function dayGreeting() {
    var h = new Date().getHours();
    if (h < 6) return 'доброй ночи';
    if (h < 12) return 'доброе утро';
    if (h < 18) return 'добрый день';
    return 'добрый вечер';
  }

  function initGreeting(profile) {
    var dashboard = $('cab-dashboard');
    if (!dashboard || !profile) return;
    if (dashboard.querySelector('.greet-card')) return;
    var today = new Date().toISOString().slice(0, 10);
    var flag = Store.get('stands-greet');
    var mascotId = profile.mascotId || (window.LEAGUE && window.LEAGUE.MASCOTS[0].id) || 'raccoon';
    var card = document.createElement('section');
    card.className = 'greet-card' + (flag && flag.date === today ? ' is-dismissed' : '');
    card.innerHTML =
      '<div class="greet-mascot" aria-hidden="true">' + mascotSvg(mascotId, 56, true) + '</div>' +
      '<div class="greet-body">' +
        '<h2>' + esc(dayGreeting()) + ', ' + esc(profile.name.split(' ')[0]) + '!</h2>' +
        '<p>Стенды прогреты, журнал открыт. Правило преподавателя Кирилла Александровича простое: ' +
        'сначала понять, что должно произойти, — потом вводить команду. Ошиблись? Разберитесь и сделайте снова — это и есть практика.</p>' +
        '<div class="greet-actions">' +
          '<a class="btn btn--secondary btn--sm" href="#cab-dashboard">к рабочим задачам →</a>' +
          '<button class="btn btn--ghost btn--sm greet-close" type="button">свернуть</button>' +
        '</div>' +
      '</div>';
    dashboard.insertBefore(card, dashboard.firstElementChild);
    card.querySelector('.greet-close').addEventListener('click', function () {
      card.classList.add('is-dismissed');
      Store.set('stands-greet', { date: today });
    });
  }

  /* ----------------------------- Модальное окно контрольного теста ----------------------------- */
  function initQuizModal(getQuizState) {
    var modal = $('quiz-modal');
    var openBtn = $('btn-quiz-open');
    var closeBtn = $('quiz-modal-close');
    var hint = $('quiz-launch-hint');
    if (!modal || !openBtn) return;

    var lore = modal.querySelector('.quiz-modal-lore');
    if (!lore) {
      lore = document.createElement('p');
      lore.className = 'quiz-modal-lore';
      lore.innerHTML = 'Самопроверка, а не экзамен: ошиблись — вернитесь к стенду, разберитесь и пройдите ещё раз.';
      modal.querySelector('#lab-quiz').parentNode.insertBefore(lore, modal.querySelector('#lab-quiz'));
    }

    function syncHint() {
      if (!hint || !getQuizState) return;
      var st = getQuizState();
      if (st && st.done) {
        hint.textContent = 'Прошлое прохождение: ' + st.correct + '/5. Откройте тест, чтобы разобрать ответы или пройти заново.';
      }
    }
    function open() { modal.hidden = false; document.body.style.overflow = 'hidden'; }
    function close() { modal.hidden = true; document.body.style.overflow = ''; }
    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) close(); });
    var quizBox = modal.querySelector('#lab-quiz');
    if (quizBox && typeof MutationObserver !== 'undefined') {
      var mo = new MutationObserver(function () { syncHint(); });
      mo.observe(quizBox, { childList: true, subtree: true });
    }
    syncHint();
    return { syncHint: syncHint };
  }

  /* ----------------------------- Интерактивная топология стендов ----------------------------- */
  var TOPO = {
    'dhcp-alt': {
      build: function () {
        return '<div class="topo-grid">' +
          '<div class="topo-row"><span class="topo-plate" data-node="wan"><b>WAN</b><small>внешняя сеть · NAT enp0s3</small></span></div>' +
          '<div class="topo-row"><span class="topo-link" data-link="wan-srv"></span></div>' +
          '<div class="topo-row"><span class="topo-plate" data-node="srv"><b>ALT Server</b><small>DHCP + NAT · 192.168.10.1</small></span></div>' +
          '<div class="topo-row topo-fan"><span class="topo-link" data-link="srv-ws1"></span><span class="topo-link" data-link="srv-ws2"></span><span class="topo-link" data-link="srv-prn"></span></div>' +
          '<div class="topo-row topo-fan">' +
            '<span class="topo-plate" data-node="ws1"><b>WS 1</b><small>ALT Workstation · DHCP-клиент</small></span>' +
            '<span class="topo-plate" data-node="ws2"><b>WS 2</b><small>статический IP</small></span>' +
            '<span class="topo-plate" data-node="prn"><b>Принтер</b><small>резерв .50 по MAC</small></span>' +
          '</div></div>' +
          '<div class="topo-legend"><span><i class="dot is-on"></i>узел активен</span><span><i class="dot is-done"></i>настроен верно</span><span><i class="dot"></i>ожидает настройки</span></div>';
      },
      update: function (host, result) {
        var ok = function (id) { var c = result.checks.find(function (x) { return x.id === id; }); return !!(c && c.ok); };
        var states = {
          wan: { on: true, done: ok('subnet') },
          srv: { on: ok('subnet') || ok('range'), done: ok('subnet') && ok('range') && ok('routers') && ok('dns') },
          ws1: { on: ok('range'), done: !!result.ready },
          ws2: { on: ok('routers'), done: ok('authoritative') },
          prn: { on: ok('reservation'), done: ok('reservation') && !!result.ready }
        };
        var links = {
          'wan-srv': states.srv.on,
          'srv-ws1': states.srv.on,
          'srv-ws2': states.srv.on && states.ws2.on,
          'srv-prn': states.prn.on
        };
        Object.keys(states).forEach(function (n) {
          var el = host.querySelector('[data-node="' + n + '"]');
          if (!el) return;
          el.classList.toggle('is-on', states[n].on);
          el.classList.toggle('is-done', states[n].done);
        });
        Object.keys(links).forEach(function (l) {
          var el = host.querySelector('[data-link="' + l + '"]');
          if (el) el.classList.toggle('is-on', links[l]);
        });
      }
    },
    'switch-ovs': {
      build: function () {
        return '<div class="topo-grid">' +
          '<div class="topo-row"><span class="topo-plate" data-node="up"><b>Вышестоящий коммутатор</b><small>магистральная сеть</small></span></div>' +
          '<div class="topo-row"><span class="topo-link" data-link="up-br"></span></div>' +
          '<div class="topo-row"><span class="topo-plate" data-node="br"><b>Open vSwitch · br0</b><small>ovs-vswitchd · OVSDB</small></span></div>' +
          '<div class="topo-row topo-fan"><span class="topo-link" data-link="br-e1"></span><span class="topo-link" data-link="br-e2"></span><span class="topo-link" data-link="br-e3"></span></div>' +
          '<div class="topo-row topo-fan">' +
            '<span class="topo-plate" data-node="e1"><b>eth1</b><small>ПК продаж · access VLAN 10</small></span>' +
            '<span class="topo-plate" data-node="e2"><b>eth2</b><small>бухгалтерия · access VLAN 20</small></span>' +
            '<span class="topo-plate" data-node="e3"><b>eth3</b><small>аплинк · trunk 10,20</small></span>' +
          '</div></div>' +
          '<div class="topo-legend"><span><i class="dot is-on"></i>порт поднят</span><span><i class="dot is-done"></i>настроен по заданию</span><span><i class="dot"></i>порт свободен</span></div>';
      },
      update: function (host, result, world) {
        var st = world.state();
        var SPEC = OVS.SPEC;
        var brOn = !!st.bridge;
        var brDone = brOn && st.enabled;
        var nodeStates = { up: { on: true, done: brDone }, br: { on: brOn, done: brDone } };
        var linkStates = { 'up-br': brOn };
        SPEC.ifaces.forEach(function (name, i) {
          var key = 'e' + (i + 1);
          var p = st.ports[name];
          var want = SPEC.ports[name];
          var on = !!p;
          var done = false;
          if (p && p.trunks) done = want.role === 'trunk' && want.vlans.every(function (v) { return p.trunks.indexOf(v) !== -1; });
          else if (p && p.tag != null) done = want.role === 'access' && want.vlan === p.tag;
          nodeStates[key] = { on: on, done: done };
          linkStates['br-' + key] = on;
        });
        Object.keys(nodeStates).forEach(function (n) {
          var el = host.querySelector('[data-node="' + n + '"]');
          if (!el) return;
          el.classList.toggle('is-on', nodeStates[n].on);
          el.classList.toggle('is-done', nodeStates[n].done);
        });
        Object.keys(linkStates).forEach(function (l) {
          var el = host.querySelector('[data-link="' + l + '"]');
          if (el) el.classList.toggle('is-on', linkStates[l]);
        });
      }
    }
  };

  function mountTopology(standId) {
    var host = $('lab-topo');
    if (!host || !TOPO[standId]) return null;
    host.innerHTML = TOPO[standId].build();
    return host;
  }
  function updateTopology(standId, host, result, world) {
    if (host && TOPO[standId]) TOPO[standId].update(host, result, world);
  }

  /* ----------------------------- Общий каркас стенда ----------------------------- */
  function loadProfile() {
    var profile = Store.get(PROFILE_KEY);
    if (!profile || !profile.name || !profile.group) {
      location.href = 'setpolis.html?return=' + encodeURIComponent(location.pathname.split('/').pop());
      return null;
    }
    if (hasLeague()) {
      var p = window.LEAGUE.getProfile();
      if (!p || !p.name) {
        profile = window.LEAGUE.ensureProfile(profile.name, profile.group);
        if (profile.mascotId) window.LEAGUE.setMascot(profile.mascotId);
      } else profile = p;
    }
    var fpName = $('fp-name'), fpGroup = $('fp-group');
    if (fpName) fpName.textContent = profile.name;
    if (fpGroup) fpGroup.textContent = hasLeague() ? window.LEAGUE.handleFor(profile).text : profile.group;
    return profile;
  }

  function bindCodeModalsOnce() {
    ['sub-code-modal', 'rev-code-modal'].forEach(function (id) {
      var modal = $(id);
      if (!modal) return;
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
      });
    });
  }

  function bindStandExchange(standId, rerender) {
    bindExchange('rv-code-input', 'rv-code-go', 'rv-code-msg', function () {
      if (rerender) rerender();
    });
    var repoBtn = $('rv-repo');
    if (repoBtn) repoBtn.addEventListener('click', function () {
      pullFromRepo(repoBtn, $('rv-code-msg'), function () { if (rerender) rerender(); });
    });
  }

  /* ----------------------------- Стенд DHCP ----------------------------- */
  function initDhcpLab() {
    var editor = $('cfg-editor');
    if (!editor || typeof DHCP === 'undefined') return;
    var profile = loadProfile();
    if (!profile) return;
    bindCodeModalsOnce();
    safeWidget('паспорт', function () { renderPassport('dhcp-alt'); });
    safeWidget('xp-strip', function () { renderXpStrip($('lab-profile')); });
    safeWidget('skills', function () { renderSkills('dhcp-alt'); });
    safeWidget('presence', function () { startPresence('dhcp-alt'); });

    var standId = 'dhcp-alt';
    var standTitle = 'Конфигурация DHCP · ALT Server / ALT Workstation';
    var key = progressKey(standId);
    var checkBox = $('lab-checks'), scoreEl = $('lab-score');
    var progressBar = $('lab-progress-bar'), stepList = $('lab-steps');
    var termScreen = $('term-screen'), termInput = $('term-input');
    var submitBtn = $('lab-submit'), statusEl = $('lab-status');
    var log = [];
    var startedAt = nowISO();
    var autotestsReport = null;
    function addLog(type, msg) { log.push({ t: nowISO(), type: type, msg: msg }); }

    var saved = Store.get(key);
    var world;
    try { world = saved && saved.vm ? DHCP.createWorld(saved.vm) : DHCP.createWorld(); }
    catch (e) { world = DHCP.createWorld(); }
    if (saved && saved.vm) {
      startedAt = saved.startedAt || startedAt;
      addLog('resume', 'прогресс восстановлен из сохранения браузера');
      statusEl.textContent = 'найдено автосохранение от ' + new Date(saved.updatedAt).toLocaleString('ru-RU');
    } else {
      addLog('start', 'стенд открыт, профиль: ' + profile.name + ' (' + profile.group + ')');
    }

    var term = makeTerminal(termScreen, termInput, 'student@alt:~$', function () { return world.os.state.history; });
    if (saved && saved.terminalLog) term.restore(saved.terminalLog);
    else term.print('help', 'введите help — покажем список команд виртуальной машины', false);

    editor.value = world.getConfig();
    var quizApi = mountQuiz($('lab-quiz'), DHCP.QUIZ, saved && saved.quiz, autosave);
    var topoHost = mountTopology('dhcp-alt');
    var quizModal = initQuizModal(function () { return quizApi ? quizApi.getState() : null; });

    var lastResult = null;
    function runValidation(quiet) {
      world.setConfig(editor.value);
      var result = world.validate();
      lastResult = result;
      updateTopology('dhcp-alt', topoHost, result, world);
      if (quizModal) quizModal.syncHint();
      checkBox.innerHTML = result.checks.map(function (c) {
        return '<div class="lab-check ' + (c.ok ? 'is-ok' : 'is-bad') + '">' +
          '<span class="lc-mark">' + (c.ok ? '✓' : '×') + '</span>' +
          '<div><span class="lc-title">' + esc(c.title) + '</span>' +
          '<span class="lc-hint">' + esc(c.hint) + '</span></div></div>';
      }).join('');
      scoreEl.innerHTML = result.passed + '<small>/' + result.total + ' проверок · ' + result.score + '%</small>';
      progressBar.style.setProperty('--p', result.score / 100);
      renderSteps(result);
      if (!quiet) addLog('check', 'проверка конфига: ' + result.passed + '/' + result.total);
      autosave();
      return result;
    }

    function renderSteps(result) {
      var hist = world.os.state.history;
      var done = {
        t1: hist.some(function (h) { return /apt-get install|apt install/.test(h); }) && hist.some(function (h) { return /systemctl .*(start|enable)/.test(h); }),
        t2: result.checks.find(function (c) { return c.id === 'subnet'; }).ok && result.checks.find(function (c) { return c.id === 'range'; }).ok,
        t3: result.checks.find(function (c) { return c.id === 'routers'; }).ok && result.checks.find(function (c) { return c.id === 'dns'; }).ok,
        t4: result.checks.find(function (c) { return c.id === 'authoritative'; }).ok,
        t5: result.checks.find(function (c) { return c.id === 'reservation'; }).ok,
        t6: hist.some(function (h) { return h.indexOf('dhclient') === 0 || /\sdhclient/.test(h); }) && result.ready
      };
      stepList.innerHTML = DHCP.TASKS.map(function (t, i) {
        var ok = done[t.id];
        return '<li class="lab-step' + (ok ? ' is-done' : '') + '">' +
          '<span class="ls-num">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span>' + esc(t.title) + '</span>' +
          '<span class="ls-state">' + (ok ? 'готово' : '—') + '</span></li>';
      }).join('');
    }

    var saveTimer = null;
    function autosave() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        Store.set(key, {
          v: 2,
          vm: world.snapshot(),
          terminalLog: term.log.slice(-60),
          actionLog: log.slice(-200),
          startedAt: startedAt,
          updatedAt: nowISO(),
          lastResult: lastResult,
          quiz: quizApi ? quizApi.getState() : null,
          autotests: autotestsReport
        });
        statusEl.textContent = 'автосохранено ' + new Date().toLocaleTimeString('ru-RU');
      }, 500);
    }
    editor.addEventListener('input', function () { runValidation(true); });

    term.bind(function (line) {
      var res = world.run(line);
      if (res.clear) { term.clear(); autosave(); return false; }
      term.print(line, res.out, res.isErr || res.code !== 0);
      term.log.push({ line: line, out: res.out, err: res.isErr || res.code !== 0 });
      if (res.event) addLog(res.event.type, res.event.msg);
      if (/\sdhclient|^dhclient/.test(line)) runValidation(true);
      autosave();
      return true;
    });

    $('btn-validate').addEventListener('click', function () { runValidation(false); });
    $('btn-bug').addEventListener('click', function () {
      editor.value = DHCP.BROKEN_CONFIG;
      addLog('bug', 'загружен сломанный конфиг ситуационной задачи');
      runValidation(false);
      editor.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    $('btn-reset').addEventListener('click', function () {
      if (!confirm('Сбросить весь прогресс этого стенда?')) return;
      Store.del(key);
      location.reload();
    });
    $('btn-autotests').addEventListener('click', function () {
      var btn = $('btn-autotests');
      btn.disabled = true;
      btn.textContent = 'прогоняю на тестовой ВМ…';
      setTimeout(function () {
        autotestsReport = DHCP.runAutotests();
        renderAutotests(autotestsReport);
        btn.disabled = false;
        btn.textContent = 'прогнать автотесты →';
        addLog('autotests', 'автотесты: ' + autotestsReport.passed + '/' + autotestsReport.total);
        autosave();
      }, 350);
    });

    submitBtn.addEventListener('click', function () {
      var result = runValidation(true);
      var submission = {
        id: uid(),
        schema: 'stands-submission/2',
        standId: standId,
        standTitle: standTitle,
        student: hasLeague() ? window.LEAGUE.publicStudent(profile) : { id: profile.id || profile.name, name: profile.name, group: profile.group },
        startedAt: startedAt,
        updatedAt: nowISO(),
        submittedAt: nowISO(),
        result: { passed: result.passed, total: result.total, score: result.score, ready: result.ready },
        checks: result.checks,
        config: editor.value,
        terminalLog: term.log.slice(-60),
        actionLog: log.slice(-200),
        quiz: quizApi ? quizApi.getState() : null,
        autotests: autotestsReport ? { passed: autotestsReport.passed, total: autotestsReport.total, score: autotestsReport.score } : null,
        skills: hasFgos() ? { pk: window.FGOS.STANDS[standId].pk, ok: window.FGOS.STANDS[standId].ok } : null,
        os: { historyCount: world.os.state.history.length, leases: world.leases().length }
      };
      if (hasLeague()) {
        window.LEAGUE.addSubmission(submission);
        window.LEAGUE.spendPrp(profile.id, 'работа выставлена на взаимную проверку: ' + standId);
        grantSubmitAwards(profile, standId, result, quizApi, autotestsReport);
        refreshXpStrip();
        renderReviewArea(standId);
      }
      addLog('submit', 'работа сдана: ' + result.passed + '/' + result.total + ', score ' + result.score);
      downloadJson(submission);
      if (hasLeague()) openCodeModal(window.LEAGUE.encodeSubmission(submission));
      statusEl.textContent = 'работа сдана (' + result.score + '%): JSON скачан, код готов к отправке коллегам';
      submitBtn.disabled = true;
      setTimeout(function () { submitBtn.disabled = false; }, 2500);
      autosave();
    });

    runValidation(true);
    if (saved && saved.autotests) { autotestsReport = saved.autotests; renderAutotests(autotestsReport); }
    renderReviewArea(standId);
    bindStandExchange(standId, function () { renderReviewArea(standId); });
  }

  /* ----------------------------- Стенд Open vSwitch ----------------------------- */
  function initOvsLab() {
    var panel = $('ovs-panel');
    if (!panel || typeof OVS === 'undefined') return;
    var profile = loadProfile();
    if (!profile) return;
    bindCodeModalsOnce();
    safeWidget('паспорт', function () { renderPassport('switch-ovs'); });
    safeWidget('xp-strip', function () { renderXpStrip($('lab-profile')); });
    safeWidget('skills', function () { renderSkills('switch-ovs'); });
    safeWidget('presence', function () { startPresence('switch-ovs'); });

    var standId = 'switch-ovs';
    var standTitle = 'Коммутация в Linux · Open vSwitch (VLAN, access, trunk)';
    var key = progressKey(standId);
    var checkBox = $('lab-checks'), scoreEl = $('lab-score');
    var progressBar = $('lab-progress-bar'), stepList = $('lab-steps');
    var termScreen = $('term-screen'), termInput = $('term-input');
    var submitBtn = $('lab-submit'), statusEl = $('lab-status');
    var portsBody = $('ovs-ports'), bridgeStatus = $('ovs-bridge-status');
    var log = [];
    var startedAt = nowISO();
    var autotestsReport = null;
    function addLog(type, msg) { log.push({ t: nowISO(), type: type, msg: msg }); }

    var saved = Store.get(key);
    var world;
    try { world = saved && saved.vm ? OVS.createWorld(saved.vm) : OVS.createWorld(); }
    catch (e) { world = OVS.createWorld(); }
    if (saved && saved.vm) {
      startedAt = saved.startedAt || startedAt;
      addLog('resume', 'прогресс восстановлен из сохранения браузера');
      statusEl.textContent = 'найдено автосохранение от ' + new Date(saved.updatedAt).toLocaleString('ru-RU');
    } else {
      addLog('start', 'стенд открыт, профиль: ' + profile.name + ' (' + profile.group + ')');
    }

    var term = makeTerminal(termScreen, termInput, 'student@ovs:~$', function () { return world.os.state.history; });
    if (saved && saved.terminalLog) term.restore(saved.terminalLog);
    else term.print('help', 'введите help — покажем список команд виртуальной машины', false);

    var quizApi = mountQuiz($('lab-quiz'), OVS.QUIZ, saved && saved.quiz, autosave);
    var topoHost = mountTopology('switch-ovs');
    var quizModal = initQuizModal(function () { return quizApi ? quizApi.getState() : null; });
    var prevPortOk = {};

    function renderState() {
      var state = world.state();
      bridgeStatus.textContent = state.bridge
        ? 'мост ' + state.bridge + ' · служба ' + (state.enabled ? 'active' : 'не запущена')
        : 'мост не создан';
      bridgeStatus.className = 'ovs-status ' + (state.bridge && state.enabled ? 'is-ok' : 'is-bad');
      portsBody.innerHTML = OVS.SPEC.ifaces.map(function (name) {
        var want = OVS.SPEC.ports[name];
        var p = state.ports[name];
        var fact, ok = false;
        if (!p) fact = '<span class="ovs-na">порт не добавлен</span>';
        else if (p.trunks) {
          fact = 'trunk · VLAN [' + p.trunks.join(', ') + ']';
          ok = want.role === 'trunk' && want.vlans.every(function (v) { return p.trunks.indexOf(v) !== -1; });
        } else if (p.tag != null) {
          fact = 'access · VLAN ' + p.tag;
          ok = want.role === 'access' && want.vlan === p.tag;
        } else fact = 'порт без VLAN';
        var justCameAlive = ok && !prevPortOk[name];
        return '<tr class="' + (ok ? 'is-ok' : '') + (justCameAlive ? ' ovs-port-flash' : '') + '" data-port="' + name + '">' +
          '<td class="mono">' + esc(name) + '</td><td>' + esc(want.label) + '</td>' +
          '<td class="mono">' + want.role + ' · ' + (want.vlans ? want.vlans.join(',') : want.vlan) + '</td>' +
          '<td class="mono">' + fact + '</td><td class="ovs-mark">' + (ok ? '✓' : '×') + '</td></tr>';
      }).join('');
      OVS.SPEC.ifaces.forEach(function (name) {
        var row = portsBody.querySelector('tr[data-port="' + name + '"]');
        if (row && row.classList.contains('ovs-port-flash')) {
          setTimeout(function () { row.classList.remove('ovs-port-flash'); }, 1200);
        }
        var p = state.ports[name];
        prevPortOk[name] = !!(p && (function () {
          var want = OVS.SPEC.ports[name];
          if (p.trunks) return want.role === 'trunk' && want.vlans.every(function (v) { return p.trunks.indexOf(v) !== -1; });
          if (p.tag != null) return want.role === 'access' && want.vlan === p.tag;
          return false;
        })());
      });
    }

    var lastResult = null;
    function runValidation(quiet) {
      var result = world.validate();
      lastResult = result;
      updateTopology('switch-ovs', topoHost, result, world);
      if (quizModal) quizModal.syncHint();
      checkBox.innerHTML = result.checks.map(function (c) {
        return '<div class="lab-check ' + (c.ok ? 'is-ok' : 'is-bad') + '">' +
          '<span class="lc-mark">' + (c.ok ? '✓' : '×') + '</span>' +
          '<div><span class="lc-title">' + esc(c.title) + '</span>' +
          '<span class="lc-hint">' + esc(c.hint) + '</span></div></div>';
      }).join('');
      scoreEl.innerHTML = result.passed + '<small>/' + result.total + ' проверок · ' + result.score + '%</small>';
      progressBar.style.setProperty('--p', result.score / 100);
      renderSteps();
      renderState();
      if (!quiet) addLog('check', 'проверка конфигурации OVS: ' + result.passed + '/' + result.total);
      autosave();
      return result;
    }

    function renderSteps() {
      var done = OVS.taskStatus(world.state(), world.os.state.history);
      stepList.innerHTML = OVS.TASKS.map(function (t, i) {
        var ok = done[t.id];
        return '<li class="lab-step' + (ok ? ' is-done' : '') + '">' +
          '<span class="ls-num">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span>' + esc(t.title) + '</span>' +
          '<span class="ls-state">' + (ok ? 'готово' : '—') + '</span></li>';
      }).join('');
    }

    var saveTimer = null;
    function autosave() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        Store.set(key, {
          v: 2,
          vm: world.snapshot(),
          terminalLog: term.log.slice(-60),
          actionLog: log.slice(-200),
          startedAt: startedAt,
          updatedAt: nowISO(),
          lastResult: lastResult,
          quiz: quizApi ? quizApi.getState() : null,
          autotests: autotestsReport
        });
        statusEl.textContent = 'автосохранено ' + new Date().toLocaleTimeString('ru-RU');
      }, 500);
    }

    term.bind(function (line) {
      var res = world.run(line);
      if (res.clear) { term.clear(); autosave(); return false; }
      term.print(line, res.out, res.isErr || res.code !== 0);
      term.log.push({ line: line, out: res.out, err: res.isErr || res.code !== 0 });
      if (res.event) addLog(res.event.type, res.event.msg);
      runValidation(true);
      autosave();
      return true;
    });

    $('btn-bug').addEventListener('click', function () {
      world.setState(OVS.brokenState());
      addLog('bug', 'загружена ошибочная конфигурация: eth3 вместо trunk сделан access VLAN 10');
      term.print('ovs-vsctl (bug-report)', 'eth3 назначен tag=10; по заданию это должен быть trunk 10,20', true);
      term.log.push({ line: 'ovs-vsctl (bug-report)', out: 'eth3 назначен tag=10; по заданию это должен быть trunk 10,20', err: true });
      runValidation(false);
      termScreen.scrollTop = termScreen.scrollHeight;
    });
    $('btn-reset').addEventListener('click', function () {
      if (!confirm('Сбросить весь прогресс этого стенда?')) return;
      Store.del(key);
      location.reload();
    });
    $('btn-autotests').addEventListener('click', function () {
      var btn = $('btn-autotests');
      btn.disabled = true;
      btn.textContent = 'прогоняю на тестовой ВМ…';
      setTimeout(function () {
        autotestsReport = OVS.runAutotests();
        renderAutotests(autotestsReport);
        btn.disabled = false;
        btn.textContent = 'прогнать автотесты →';
        addLog('autotests', 'автотесты: ' + autotestsReport.passed + '/' + autotestsReport.total);
        autosave();
      }, 350);
    });

    submitBtn.addEventListener('click', function () {
      var result = runValidation(true);
      var state = world.state();
      var submission = {
        id: uid(),
        schema: 'stands-submission/2',
        standId: standId,
        standTitle: standTitle,
        student: hasLeague() ? window.LEAGUE.publicStudent(profile) : { id: profile.id || profile.name, name: profile.name, group: profile.group },
        startedAt: startedAt,
        updatedAt: nowISO(),
        submittedAt: nowISO(),
        result: { passed: result.passed, total: result.total, score: result.score, ready: result.ready },
        checks: result.checks,
        config: OVS.stateToText(state),
        terminalLog: term.log.slice(-60),
        actionLog: log.slice(-200),
        quiz: quizApi ? quizApi.getState() : null,
        autotests: autotestsReport ? { passed: autotestsReport.passed, total: autotestsReport.total, score: autotestsReport.score } : null,
        skills: hasFgos() ? { pk: window.FGOS.STANDS[standId].pk, ok: window.FGOS.STANDS[standId].ok } : null,
        os: { historyCount: world.os.state.history.length, bridge: state.bridge, ports: Object.keys(state.ports).length }
      };
      if (hasLeague()) {
        window.LEAGUE.addSubmission(submission);
        window.LEAGUE.spendPrp(profile.id, 'работа выставлена на взаимную проверку: ' + standId);
        grantSubmitAwards(profile, standId, result, quizApi, autotestsReport);
        refreshXpStrip();
        renderReviewArea(standId);
      }
      addLog('submit', 'работа сдана: ' + result.passed + '/' + result.total + ', score ' + result.score);
      downloadJson(submission);
      if (hasLeague()) openCodeModal(window.LEAGUE.encodeSubmission(submission));
      statusEl.textContent = 'работа сдана (' + result.score + '%): JSON скачан, код готов к отправке коллегам';
      submitBtn.disabled = true;
      setTimeout(function () { submitBtn.disabled = false; }, 2500);
      autosave();
    });

    runValidation(true);
    if (saved && saved.autotests) { autotestsReport = saved.autotests; renderAutotests(autotestsReport); }
    renderReviewArea(standId);
    bindStandExchange(standId, function () { renderReviewArea(standId); });
  }

  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    safeRun('тема', initTheme);
    safeRun('кабинет', initCabinet);
    safeRun('стенд DHCP', initDhcpLab);
    safeRun('стенд OVS', initOvsLab);
    safeRun('футер', initFooterDate);
    safeRun('навигация шагов', initStepSpy);
  }

  // Единый слот футера «обновлено»: дата берётся из времени выдачи файла,
  // чтобы не хардкодить дату в каждой из 37 страниц.
  function initFooterDate() {
    var el = document.querySelector('[data-footer-updated]');
    if (!el) return;
    var d = new Date(document.lastModified);
    if (isNaN(d.getTime())) return;
    el.textContent = 'обновлено: ' + d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
;
/* ==========================================================================
   OPS KIT · движок лабораторных направления «Серверная лаборатория»
   Страница лабораторной — статический HTML со встроенным JSON (#ops-data).
   Рендерит бриф, теорию, шпаргалку Linux/Windows, бэклог задач, тикет с SLA,
   runbook, (для изменений) план отката, (для инцидентов) blameless postmortem,
   квиз и рефлексию. Состояние — в localStorage (префикс opskit:), сдача
   формирует ops-submission/1 и начисляет XP/неткоины через OPS. Без сервера.
   ========================================================================== */
(function () {
  'use strict';
  var $ = window.DOMKIT.$;  // общий хелпер: dom-kit.js
  var esc = window.DOMKIT.esc;  // единое экранирование: dom-kit.js
  function nowISO() { return new Date().toISOString(); }
  var setMsg = window.DOMKIT.setMsg;  // общий статус: dom-kit.js
  function uid() { return 'opslab-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  var STORE = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  var storageWarned = false;
  function warnStorage() {
    if (storageWarned) return;
    storageWarned = true;
    var host = document.getElementById('main-content') || document.body;
    if (!host) return;
    var box = document.createElement('div');
    box.className = 'st-init-error';
    box.setAttribute('role', 'alert');
    box.textContent = 'прогресс не сохраняется — хранилище недоступно (приватный режим или переполнено). Отметки и тест работают, но после перезагрузки могут пропасть.';
    host.insertBefore(box, host.firstChild);
  }

  function showBootError(name, err) {
    if (window && window.console) console.error('[ops-kit] ' + name + ':', err);
    var host = document.getElementById('main-content') || document.body;
    if (!host) return;
    var box = document.createElement('div');
    box.className = 'st-init-error';
    box.setAttribute('role', 'alert');
    box.innerHTML = '<strong>модуль «' + name + '» запустился с ошибкой.</strong>' +
      '<span>Сохранение работает; обновите страницу. Если повторяется — текст из консоли (F12) преподавателю.</span>';
    host.insertBefore(box, host.firstChild);
  }


  /* Плашка «режим чтения» свёрстана статически (scripts/build-lab-static.js) и
     скрыта: показываем её только когда профиля нет, чтобы вошедшему студенту
     не объяснять то, что ему уже не нужно. */
  function revealReadOnly() {
    var note = document.querySelector('[data-lab-readonly-note]');
    if (note) note.hidden = false;
    var actions = document.querySelector('.hn-hero-actions');
    if (actions && !actions.querySelector('[data-lab-pass-cta]')) {
      var file = location.pathname.split('/').pop() || '';
      var a = document.createElement('a');
      a.className = 'btn btn--primary btn--lg';
      a.setAttribute('data-lab-pass-cta', '');
      a.href = 'index.html?return=' + encodeURIComponent(file);
      a.textContent = 'Получить пропуск';
      actions.insertBefore(a, actions.firstChild);
      var prev = actions.querySelector('.btn--primary:not([data-lab-pass-cta])');
      if (prev) { prev.classList.remove('btn--primary'); prev.classList.add('btn--ghost'); }
    }
  }

  /* Вошедшему студенту движок рисует интерактив — статический текст той же
     работы на экране был бы дублем. Прячем его только здесь, после успешного
     рендера: если движок упал или профиля нет, страница остаётся читаемой. */
  function dropStatic() {
    var block = document.querySelector('[data-lab-static]');
    if (block) block.hidden = true;
  }

  function boot() {
    var node = $('ops-data');
    if (!node || typeof OPS === 'undefined') return;
    var cfg;
    try { cfg = JSON.parse(node.textContent); }
    catch (e) { showBootError('данные лабораторной', e); return; }

    /* Фазы цикла «Понять → Сделать → Проверить → Разобрать»: старые спринты (1–5)
       схлопнуты в четыре фазы. id и href работ не менялись. */
    var SPRINT_TO_PHASE = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
    var PHASE_TITLE = { 1: 'Понять', 2: 'Сделать', 3: 'Проверить', 4: 'Разобрать' };
    function phaseOf(sprint) { return SPRINT_TO_PHASE[sprint] || 1; }

    /* Без профиля страница остаётся читаемой: текст работы уже свёрстан
       статически (scripts/build-lab-static.js), интерактив подключается
       после входа. Раньше здесь стоял location.href на кабинет, и читатель
       из поиска оказывался на другой странице вместо лабораторной. */
    var profile = OPS.getProfile();
    var readOnly = !profile || !profile.name;
    /* Режим чтения: статический текст работы остаётся, интерактив не дублируется. */
    if (readOnly) { revealReadOnly(); return; }
    var fpName = $('fp-name'), fpGroup = $('fp-group');
    if (fpName) fpName.textContent = profile.name;
    if (fpGroup) fpGroup.textContent = OPS.handleFor(profile).text;

    /* Presence изолирован: его сбой не должен убивать рендер лабораторной */
    try {
      (function presence() {
        var beat = function () { OPS.heartbeat(profile, cfg.id); };
        beat(); setInterval(beat, 15000);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) beat(); });
        window.addEventListener('beforeunload', beat);
      })();
    } catch (e) { if (window && window.console) console.warn('[ops-kit] presence:', e); }

    try {
    var key = 'opskit:' + cfg.id;
    var state = STORE.get(key, {
      tasks: {}, quiz: { answers: {}, done: false, correct: 0 }, reflection: {},
      ticketId: null, runbookId: null, rcaId: null, rollback: '', solution: '',
      startedAt: null, finished: false, lastScore: 0
    });
    function save() { if (!STORE.set(key, state)) warnStorage(); }
    if (!state.startedAt) { state.startedAt = nowISO(); save(); }

    function progress() {
      var done = cfg.tasks.filter(function (t) { return state.tasks[t.id]; }).length;
      var pct = Math.round(done / cfg.tasks.length * 100);
      var bar = $('ops-progress-bar'), label = $('ops-progress-label');
      if (bar) bar.style.setProperty('--p', pct / 100);
      if (label) label.textContent = done + ' из ' + cfg.tasks.length + ' задач · ' + pct + '%';
      return { done: done, total: cfg.tasks.length, pct: pct };
    }

    function briefHtml() {
      var svg = window.MASCOTS ? MASCOTS.svg(cfg.mascot || 'wolf', { size: 56, floating: true }) : '';
      return '<section class="lab-panel lab-brief"><div class="mc-speech"><div class="mc-speech-avatar">' + svg + '</div>' +
        '<div class="mc-bubble"><p class="mc-who">' + esc(cfg.who || 'Дежурная смена') + '</p><p class="mc-text">' + cfg.story + '</p></div></div></section>';
    }
    function theoryHtml() {
      if (!cfg.theory || !cfg.theory.length) return '';
      return '<section class="lab-panel" id="ops-theory"><div class="lp-head"><h2>теория и опорные конспекты</h2><span class="kind-badge">индивидуально</span></div><div class="lp-body lab-theory">' +
        cfg.theory.map(function (b, i) {
          return '<article class="theory-block"><h3><span class="theory-num">' + String(i + 1).padStart(2, '0') + '</span> ' + esc(b.h) + '</h3><p>' + b.p + '</p>' +
            (b.code ? '<pre class="lab-codeblock"><code>' + esc(b.code) + '</code></pre>' : '') +
            (b.note ? '<p class="lab-note"><svg class="ui-icon" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#flag"></use></svg> ' + esc(b.note) + '</p>' : '') + '</article>';
        }).join('') + '</div></section>';
    }
    function commandsHtml() {
      if (!cfg.commands || !cfg.commands.length) return '';
      return '<section class="lab-panel" id="ops-commands"><div class="lp-head"><span>шпаргалка команд</span><span class="kind-badge">Linux · Windows</span></div><div class="lp-body"><div class="cmd-duo">' +
        '<div class="cmd-col"><h4><span class="os-tag linux">ALT Linux</span></h4>' +
        cfg.commands.map(function (c) { return '<div class="cmd-row"><code>' + esc(c.linux || '—') + '</code><span>' + esc(c.what) + '</span></div>'; }).join('') + '</div>' +
        '<div class="cmd-col"><h4><span class="os-tag windows">Windows</span></h4>' +
        cfg.commands.map(function (c) { return '<div class="cmd-row"><code>' + esc(c.windows || '—') + '</code><span>' + esc(c.what) + '</span></div>'; }).join('') + '</div>' +
        '</div></div></section>';
    }
    function tasksHtml() {
      return '<section class="lab-panel" id="ops-tasks"><div class="lp-head"><span>бэклог смены</span><span class="kind-badge" id="ops-task-chip">чек-лист</span></div><div class="lp-body">' +
        '<p class="admin-hint">Отмечайте задачу после реального выполнения на сервере, ВМ или стенде. Честность прогресса — правило дежурной смены.</p><div class="task-list">' +
        cfg.tasks.map(function (t, i) {
          var on = !!state.tasks[t.id];
          return '<label class="task-item' + (on ? ' is-done' : '') + '"><input type="checkbox" data-task="' + esc(t.id) + '"' + (on ? ' checked' : '') + '>' +
            '<span class="task-body"><span class="task-title"><span class="task-num">' + String(i + 1).padStart(2, '0') + '</span> ' + esc(t.text) + '</span>' +
            (t.hint ? '<span class="task-hint">' + esc(t.hint) + '</span>' : '') + '</span></label>';
        }).join('') + '</div></div></section>';
    }

    function ticketHtml() {
      if (!cfg.ticket) return '';
      var t = cfg.ticket;
      var kindCls = t.type === 'incident' ? 'tk-incident' : t.type === 'change' ? 'tk-change' : '';
      var typeLabel = t.type === 'incident' ? 'инцидент' : t.type === 'change' ? 'изменение' : 'заявка Service Desk';
      var stateLabel = state.ticketId ? 'в работе/закрыт — смотрите доску' : 'открыт, ждёт реакции';
      var stateCls = state.ticketId ? 'is-progress' : 'is-open';
      var rollback = t.type === 'change' ?
        '<div class="rollback-field"><label class="flat-label" for="ops-rollback">план отката (обязателен для изменения)</label>' +
        '<textarea class="flat-input" id="ops-rollback" rows="2" placeholder="Как вернуть всё как было, если изменение сломает сервис">' + esc(state.rollback) + '</textarea></div>' : '';
      return '<section class="lab-panel ticket-card ' + kindCls + '" id="ops-ticket"><div class="lp-head"><span>тикет обслуживания</span><span class="kind-badge">' + esc(typeLabel) + '</span></div><div class="lp-body">' +
        '<div class="ticket-head"><h3>' + esc(t.title) + '</h3><span class="sev sev-' + esc(t.priority) + '">' + esc(t.priority) + '</span>' +
        '<span class="ticket-state ' + stateCls + '">' + stateLabel + '</span></div>' +
        '<p class="ticket-text">' + esc(t.text) + '</p>' +
        (t.deliverables ? '<ul class="submit-channels">' + t.deliverables.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="sla-meter"><span class="sla-num">SLA-окно: ' + esc(OPS.SLA_MIN[t.priority]) + ' мин</span><div class="xp-bar"><i id="ops-sla-bar" data-ws-value="0"></i></div><span class="sla-num" id="ops-sla-state">не взят</span></div>' +
        rollback +
        '<div class="ticket-actions">' +
        '<button class="btn btn--secondary btn--sm" type="button" id="ops-ticket-ack">взять в работу</button>' +
        '<button class="btn btn--ghost btn--sm" type="button" id="ops-ticket-resolve" disabled>закрыть с решением</button></div>' +
        '<p class="ops-msg" id="ops-ticket-msg" role="status"></p></div></section>';
    }

    function runbookHtml() {
      if (!cfg.runbook) return '';
      return '<section class="lab-panel" id="ops-runbook"><div class="lp-head"><span>runbook · база знаний смены</span><span class="kind-badge">артефакт сдачи</span></div><div class="lp-body runbook-editor">' +
        '<p class="admin-hint">Runbook — пошаговая инструкция, по которой новичок повторит вашу работу без вас. Опирайтесь на предложенный каркас.</p>' +
        '<div class="runbook-step runbook-map">' +
        '<span class="rs-num">карта</span><div>' + cfg.runbook.steps.map(function (s, i) {
          return '<p><strong>' + String(i + 1) + '.</strong> ' + esc(s) + '</p>';
        }).join('') + '</div></div>' +
        '<textarea class="flat-input" id="ops-runbook-text" rows="5" placeholder="Ваш runbook: пронумерованные шаги, команды и проверки результата">' + esc(state.runbookText || '') + '</textarea>' +
        '<button class="btn btn--ghost btn--sm" type="button" id="ops-runbook-save">сохранить runbook в базу знаний</button>' +
        '<p class="ops-msg" id="ops-runbook-msg" role="status"></p></div></section>';
    }

    function rcaHtml() {
      if (!cfg.rca) return '';
      return '<section class="lab-panel rca-box" id="ops-rca"><div class="lp-head"><span>postmortem · разбор без вины</span><span class="kind-badge">blameless</span></div><div class="lp-body">' +
        '<div class="blameless-note"><span><svg class="ui-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#shield"></use></svg></span><span>Цель разбора — найти <strong>причину и защиту на будущее</strong>, а не виноватого. Ошибка сотрудника — это дефект процесса, который чинится системно.</span></div>' +
        '<div class="rca-fields">' +
        '<div><label for="ops-rca-impact">что произошло и влияние (какие сервисы/пользователи затронуты)</label><textarea id="ops-rca-impact" class="flat-input" data-rca="impact" rows="2">' + esc((state.rcaFields || {}).impact || '') + '</textarea></div>' +
        '<div><label for="ops-rca-cause">корневая причина (root cause)</label><textarea id="ops-rca-cause" class="flat-input" data-rca="cause" rows="2">' + esc((state.rcaFields || {}).cause || '') + '</textarea></div>' +
        '<div><label for="ops-rca-actions">меры на будущее (конкретные действия и сроки)</label><textarea id="ops-rca-actions" class="flat-input" data-rca="actions" rows="2">' + esc((state.rcaFields || {}).actions || '') + '</textarea></div>' +
        '</div><button class="btn btn--ghost btn--sm" type="button" id="ops-rca-save">сохранить postmortem</button>' +
        '<p class="ops-msg" id="ops-rca-msg" role="status"></p></div></section>';
    }

    function quizHtml() {
      if (!cfg.quiz || !cfg.quiz.length) return '';
      return '<section class="lab-panel" id="ops-quiz"><div class="lp-head"><span>контрольный тест · ' + cfg.quiz.length + ' вопросов</span><span class="kind-badge">самопроверка</span></div><div class="lp-body"><div id="ops-quiz-box"></div></div></section>';
    }
    function renderQuiz() {
      var box = $('ops-quiz-box');
      if (!box) return;
      box.innerHTML = cfg.quiz.map(function (item, qi) {
        var opts = item.options.map(function (opt, oi) {
          var cls = 'q-opt';
          if (state.quiz.done) {
            if (oi === item.answer) cls += ' is-ok';
            else if (state.quiz.answers[qi] === oi) cls += ' is-bad';
          }
          return '<label class="' + cls + '"><input type="radio" name="opsq' + qi + '" value="' + oi + '"' +
            (state.quiz.answers[qi] === oi ? ' checked' : '') + (state.quiz.done ? ' disabled' : '') + '><span>' + esc(opt) + '</span></label>';
        }).join('');
        var verdict = '', explain = '';
        if (state.quiz.done) {
          var chosen = state.quiz.answers[qi];
          var answered = chosen != null;
          var isCorrect = answered && chosen === item.answer;
          var vCls = !answered ? 'is-warn' : isCorrect ? 'is-ok' : 'is-bad';
          var vText = !answered ? 'без ответа' : isCorrect ? 'верно' : 'неверно';
          verdict = '<p class="q-verdict ' + vCls + '"><span class="q-verdict-badge">' + vText + '</span>' +
            (isCorrect ? '' : ' правильный ответ: <strong>' + esc(item.options[item.answer]) + '</strong>') + '</p>';
          explain = '<p class="q-explain">' + esc(item.explain) + '</p>';
        }
        return '<div class="q-item"><p class="q-title"><span class="q-num">' + String(qi + 1).padStart(2, '0') + '</span> ' + esc(item.q) + '</p><div class="q-opts">' + opts + '</div>' + verdict + explain + '</div>';
      }).join('') +
      '<div class="q-actions"><button class="btn btn--secondary btn--sm" type="button" id="ops-quiz-check"' + (state.quiz.done ? ' hidden' : '') + '>проверить ответы</button>' +
      '<button class="btn btn--ghost btn--sm" type="button" id="ops-quiz-reset"' + (state.quiz.done ? '' : ' hidden') + '>пройти заново</button>' +
      '<span class="q-score" id="ops-quiz-score" role="status"></span></div>';
      box.querySelectorAll('input[type="radio"]').forEach(function (radio) {
        radio.addEventListener('change', function () {
          var qi = Number(radio.closest('.q-item').querySelector('.q-num').textContent) - 1;
          state.quiz.answers[qi] = Number(radio.value); save();
        });
      });
      $('ops-quiz-check').addEventListener('click', function () {
        var correct = 0;
        cfg.quiz.forEach(function (item, qi) { if (state.quiz.answers[qi] === item.answer) correct++; });
        state.quiz.correct = correct; state.quiz.done = true; save(); renderQuiz(); quizScore();
      });
      $('ops-quiz-reset').addEventListener('click', function () {
        state.quiz = { answers: {}, done: false, correct: 0 }; save(); renderQuiz(); quizScore();
      });
      quizScore();
    }
    function quizScore() {
      var el = $('ops-quiz-score');
      if (!el) return;
      el.textContent = state.quiz.done ? 'результат: ' + state.quiz.correct + '/' + cfg.quiz.length : 'ответьте на все вопросы';
      el.className = 'q-score' + (state.quiz.done && state.quiz.correct === cfg.quiz.length ? ' is-ok' : state.quiz.done ? ' is-bad' : '');
    }

    function reflectionHtml() {
      if (!cfg.reflection || !cfg.reflection.length) return '';
      return '<section class="lab-panel" id="ops-reflection"><div class="lp-head"><span>рефлексия смены</span><span class="kind-badge">2 минуты</span></div><div class="lp-body">' +
        cfg.reflection.map(function (q, i) {
          return '<div class="reflect-item"><label for="ops-rf' + i + '">' + esc(q) + '</label><textarea class="flat-input" id="ops-rf' + i + '" rows="2" data-rf="' + i + '">' + esc(state.reflection[i] || '') + '</textarea></div>';
        }).join('') +
        '<div class="plus-minus"><div><strong>плюсы</strong><textarea class="flat-input" rows="2" data-rf="plus" placeholder="что сработало хорошо">' + esc(state.reflection.plus || '') + '</textarea></div>' +
        '<div><strong>минусы · точки роста</strong><textarea class="flat-input" rows="2" data-rf="minus" placeholder="что улучшить в следующую смену">' + esc(state.reflection.minus || '') + '</textarea></div></div></div></section>';
    }

    function bindTicket() {
      if (!cfg.ticket) return;
      var msg = $('ops-ticket-msg'), ack = $('ops-ticket-ack'), res = $('ops-ticket-resolve'), slaBar = $('ops-sla-bar'), slaState = $('ops-sla-state');
      function refresh() {
        if (!state.ticketId) return;
        var t = OPS.getTicket(state.ticketId);
        if (!t) return;
        if (t.ackedAt) { ack.disabled = true; res.disabled = !!t.resolvedAt; slaBar.style.setProperty('--p', 1); slaState.textContent = t.resolvedAt ? ('закрыт · SLA ' + (t.slaMet ? 'выдержан' : 'нарушен')) : 'в работе'; }
      }
      ack.addEventListener('click', function () {
        if (state.ticketId) return;
        var t = OPS.createTicket({
          type: cfg.ticket.type, priority: cfg.ticket.priority, title: cfg.ticket.title,
          description: cfg.ticket.text, labId: cfg.id, crewId: profile.crewId, author: OPS.publicStudent(profile)
        });
        OPS.updateTicket(t.id, { assignee: OPS.publicStudent(profile) });
        state.ticketId = t.id; save();
        ack.disabled = true; res.disabled = false;
        slaState.textContent = 'вы взяли в работу';
        setMsg(msg, 'Тикет ' + t.id + ' создан и назначен на вас. Время реакции зафиксировано.', 'ok');
      });
      res.addEventListener('click', function () {
        if (!state.ticketId) return;
        if (cfg.ticket.type === 'change' && !($('ops-rollback').value || '').trim()) {
          setMsg(msg, 'Для изменения обязателен план отката — заполните поле выше.', 'bad'); return;
        }
        var resolution = ($('ops-solution') ? $('ops-solution').value : '') || 'решение зафиксировано в runbook';
        var t = OPS.updateTicket(state.ticketId, { status: 'resolved', resolution: resolution });
        OPS.award(profile.id, t.type === 'incident' ? 'incidentResolved' : t.type === 'change' ? 'changeReleased' : 'ticketClosed', 'tk:' + t.id, { ticketId: t.id });
        if (t.slaMet) OPS.award(profile.id, 'slaMet', 'sla:' + t.id, { ticketId: t.id });
        res.disabled = true; refresh();
        setMsg(msg, 'Тикет закрыт' + (t.slaMet ? ', SLA выдержан — дополнительный опыт.' : ', SLA нарушен: это повод для postmortem, а не для штрафа.'), t.slaMet ? 'ok' : 'warn');
      });
      var rb = $('ops-rollback');
      if (rb) rb.addEventListener('input', function () { state.rollback = rb.value; save(); });
      refresh();
    }

    function bindRunbook() {
      var ta = $('ops-runbook-text'), btn = $('ops-runbook-save'), msg = $('ops-runbook-msg');
      if (!ta) return;
      ta.addEventListener('input', function () { state.runbookText = ta.value; save(); });
      btn.addEventListener('click', function () {
        if (ta.value.trim().length < 30) { setMsg(msg, 'Слишком короткий runbook: опишите хотя бы несколько конкретных шагов.', 'bad'); return; }
        if (!state.runbookId) {
          var rb = OPS.addRunbook({ title: 'Runbook: ' + cfg.title, steps: ta.value.split('\n').filter(Boolean), labId: cfg.id, author: OPS.publicStudent(profile) });
          state.runbookId = rb.id; save();
          OPS.award(profile.id, 'runbookWritten', 'rb:' + cfg.id, { labId: cfg.id });
          setMsg(msg, 'Runbook сохранён в базу знаний экипажа, опыт начислен.', 'ok');
        } else setMsg(msg, 'Runbook этой лабораторной уже в базе знаний.', 'warn');
      });
    }
    function bindRca() {
      if (!cfg.rca) return;
      state.rcaFields = state.rcaFields || {};
      document.querySelectorAll('[data-rca]').forEach(function (ta) {
        ta.addEventListener('input', function () { state.rcaFields[ta.dataset.rca] = ta.value; save(); });
      });
      $('ops-rca-save').addEventListener('click', function () {
        var f = state.rcaFields;
        if (!f.impact || !f.cause || !f.actions || !f.impact.trim() || !f.cause.trim() || !f.actions.trim()) {
          setMsg($('ops-rca-msg'), 'Заполните все три поля разбора.', 'bad'); return;
        }
        if (!state.rcaId) {
          var pm = OPS.addPostmortem({ ticketId: state.ticketId, labId: cfg.id, impact: f.impact, rootCause: f.cause, actions: f.actions, author: OPS.publicStudent(profile) });
          state.rcaId = pm.id; save();
          OPS.award(profile.id, 'postmortem', 'rca:' + cfg.id, { labId: cfg.id });
          setMsg($('ops-rca-msg'), 'Postmortem сохранён. Без вины, с системными выводами — опыт начислен.', 'ok');
        } else setMsg($('ops-rca-msg'), 'Postmortem этой лабораторной уже сохранён.', 'warn');
      });
    }

    function finishHtml() {
      return '<section class="lab-panel" id="ops-finish"><div class="lp-body finish-body">' +
        '<p class="admin-hint">Сдача засчитается при отмеченном бэклоге и пройденном тесте. Итог попадёт в историю и повлияет на уровень, неткоины и репутацию экипажа.</p>' +
        '<button class="btn btn--secondary btn--sm" id="ops-finish-btn" type="button">сдать лабораторную ↓</button>' +
        '<p class="ops-msg" id="ops-finish-msg" role="status"></p></div></section>';
    }
    function computeScore(p) {
      var taskPart = p.total ? p.done / p.total * 70 : 0;
      var quizPart = cfg.quiz && cfg.quiz.length ? state.quiz.correct / cfg.quiz.length * 30 : 30;
      return Math.round(taskPart + quizPart);
    }
    function syncBtn(score) {
      var b = $('ops-finish-btn');
      if (!b) return;
      if (score >= 100) { b.disabled = true; b.textContent = 'сдано на 100% ✓'; }
      else if (state.finished) { b.disabled = false; b.textContent = 'обновить сдачу ↻'; }
    }
    function bindFinish() {
      var btn = $('ops-finish-btn');
      btn.addEventListener('click', function () {
        var p = progress();
        if (p.total - p.done > 0) { setMsg($('ops-finish-msg'), 'Отметьте выполненные задачи бэклога: осталось ' + (p.total - p.done) + '.', 'bad'); return; }
        if (cfg.quiz && cfg.quiz.length && !state.quiz.done) { setMsg($('ops-finish-msg'), 'Сначала пройдите контрольный тест.', 'bad'); return; }
        var score = computeScore(p);
        var sub = {
          id: uid(), schema: 'ops-submission/1', standId: cfg.id, standTitle: cfg.title,
          student: OPS.publicStudent(profile), startedAt: state.startedAt || nowISO(),
          updatedAt: nowISO(), submittedAt: nowISO(),
          result: { passed: p.done, total: p.total, score: score, ready: score >= 95 },
          checks: cfg.tasks.map(function (t) { return { id: t.id, ok: !!state.tasks[t.id], title: t.text }; }),
          ticketId: state.ticketId, runbookId: state.runbookId, rcaId: state.rcaId,
          quiz: state.quiz.done ? { answers: state.quiz.answers, done: true, correct: state.quiz.correct } : null,
          reflection: state.reflection
        };
        OPS.addSubmission(sub);
        OPS.award(profile.id, 'submit', 'submit:' + cfg.id + ':' + Date.now().toString(36), { standId: cfg.id });
        if (sub.result.ready) OPS.award(profile.id, 'standReady', 'ready:' + cfg.id, { standId: cfg.id });
        if (cfg.quiz && state.quiz.correct === cfg.quiz.length) OPS.award(profile.id, 'quizPerfect', 'quiz:' + cfg.id, { standId: cfg.id });
        state.finished = true; state.lastScore = score; save();
        var fm = $('ops-finish-msg');
        fm.className = 'ops-msg is-ok';
        fm.innerHTML = '✓ Сдано на <strong>' + score + '%</strong>. Запись в истории сервиса, экипаж видит вклад в репутацию.';
        syncBtn(score); progress();
      });
    }

    var root = $('ops-root');
    root.innerHTML =
      '<div class="lk-progress-strip"><div class="xp-bar"><i id="ops-progress-bar" data-ws-value="0"></i></div><span class="xp-meta" id="ops-progress-label">—</span>' +
      '<span class="kind-badge">фаза ' + phaseOf(cfg.sprint) + ' · ' + PHASE_TITLE[phaseOf(cfg.sprint)] + '</span></div>' +
      briefHtml() + theoryHtml() + commandsHtml() + tasksHtml() + ticketHtml() + runbookHtml() + rcaHtml() + quizHtml() + reflectionHtml() + finishHtml();
    dropStatic();

    root.querySelectorAll('input[type="checkbox"][data-task]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        state.tasks[cb.dataset.task] = cb.checked;
        cb.closest('.task-item').classList.toggle('is-done', cb.checked); save(); progress();
      });
    });
    root.querySelectorAll('textarea[data-rf]').forEach(function (ta) {
      ta.addEventListener('input', function () { state.reflection[ta.dataset.rf] = ta.value; save(); });
    });
    var sol = $('ops-solution');
    if (sol) sol.addEventListener('input', function () { state.solution = sol.value; save(); });

    progress(); renderQuiz(); bindTicket(); bindRunbook(); bindRca(); bindFinish();
    if (state.finished) { syncBtn(state.lastScore || 0); var m = $('ops-finish-msg'); if (m) { m.className = 'ops-msg'; m.textContent = '✓ Работа уже сдавалась. Доработайте и отправьте повторно — лучшая версия идёт в зачёт.'; } }
    } catch (e) { showBootError('лабораторная «' + (cfg.title || cfg.id) + '»', e); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
;
/* ==========================================================================
   itsliventsev · home-v19.js — интерактив главной «Графит и лайм»
   Только нативные элементы: меню, тема, подбор направления, фильтр проектов,
   плавное появление блоков. Без JS страница остаётся читаемой и навигабельной.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  if (!body || !body.classList.contains('hn')) return;
  body.classList.add('hn-js');

  /* ——— Шапка: тень-линия при прокрутке ——— */
  var header = doc.querySelector('[data-hn-header]');
  function onScroll() {
    if (!header) return;
    header.toggleAttribute('data-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ——— Мобильное меню: bottom sheet с focus trap, inert и свайпом ——— */
  var menuBtn = doc.querySelector('[data-hn-menu-open]');
  var mobile = doc.querySelector('[data-hn-mobile]');
  if (menuBtn && mobile) {
    var menuOpen = false;
    var menuTimer = 0;
    var lastMenuFocus = null;
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var backdrop = doc.querySelector('.hn-mobile-backdrop');
    if (!backdrop) {
      backdrop = doc.createElement('div');
      backdrop.className = 'hn-mobile-backdrop';
      backdrop.hidden = true;
      /* Шторка и подложка живут в body: backdrop-filter шапки создаёт containing block
         для position: fixed, из-за чего sheet иначе прижимается к шапке, а не к экрану. */
      doc.body.appendChild(backdrop);
      doc.body.appendChild(mobile);
      backdrop.addEventListener('click', function () { setMenu(false, true); });
    } else if (mobile.parentNode !== doc.body) {
      doc.body.appendChild(backdrop);
      doc.body.appendChild(mobile);
    }
    var menuBackground = Array.prototype.slice.call(doc.querySelectorAll('main, footer'));
    function menuFocusable() {
      return Array.prototype.slice.call(mobile.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return !el.hidden && el.offsetParent !== null; });
    }
    var setMenu = function (open, restoreFocus) {
      window.clearTimeout(menuTimer);
      menuOpen = open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      doc.documentElement.classList.toggle('hn-menu-open', open);
      menuBackground.forEach(function (el) { el.inert = open; });
      if (open) {
        lastMenuFocus = doc.activeElement;
        mobile.classList.remove('is-closing');
        mobile.hidden = false;
        mobile.setAttribute('role', 'dialog');
        mobile.setAttribute('aria-modal', 'true');
        backdrop.hidden = false;
        var firstItem = mobile.querySelector('a, button');
        if (firstItem) firstItem.focus();
      } else if (!mobile.hidden) {
        mobile.removeAttribute('role');
        mobile.removeAttribute('aria-modal');
        backdrop.hidden = true;
        if (restoreFocus && lastMenuFocus && typeof lastMenuFocus.focus === 'function') lastMenuFocus.focus();
        if (prefersReduced) {
          mobile.hidden = true;
          mobile.classList.remove('is-closing');
        } else {
          mobile.classList.add('is-closing');
          menuTimer = window.setTimeout(function () {
            mobile.hidden = true;
            mobile.classList.remove('is-closing');
          }, 160);
        }
      }
    };
    menuBtn.addEventListener('click', function () {
      setMenu(!menuOpen, !menuOpen);
    });
    mobile.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('a')) setMenu(false, false);
      if (target && target.closest && target.closest('[data-site-search-open]')) setMenu(false, false);
    });
    mobile.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuOpen) {
        event.preventDefault();
        setMenu(false, true);
        return;
      }
      if (event.key !== 'Tab' || !menuOpen) return;
      var list = menuFocusable();
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (event.shiftKey && (doc.activeElement === first || !mobile.contains(doc.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (doc.activeElement === last || !mobile.contains(doc.activeElement))) { event.preventDefault(); first.focus(); }
    });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuOpen) {
        setMenu(false, true);
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1020 && menuOpen) setMenu(false, false);
    });
    doc.addEventListener('click', function (event) {
      if (!menuOpen) return;
      if (menuBtn.contains(event.target) || mobile.contains(event.target) || backdrop.contains(event.target)) return;
      setMenu(false, false);
    });
    /* Свайп вниз по ручке/шапке шторки закрывает её. */
    var touchStartY = null;
    mobile.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse') return;
      var r = mobile.getBoundingClientRect();
      if (event.clientY - r.top < 80) touchStartY = event.clientY;
    });
    mobile.addEventListener('pointerup', function (event) {
      if (touchStartY !== null && event.clientY - touchStartY > 64) setMenu(false, true);
      touchStartY = null;
    });
  }

  /* ——— Dropdown логотипа: панель проектов ——— */
  var brandBtn = doc.querySelector('[data-hn-brand-menu]');
  var brandPanel = doc.querySelector('[data-hn-brand-panel]');
  if (brandBtn && brandPanel) {
    var brandOpen = false;
    var brandTimer = 0;
    var brandReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var setBrandMenu = function (open) {
      window.clearTimeout(brandTimer);
      brandOpen = open;
      brandBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      brandBtn.setAttribute('aria-label', open ? 'Закрыть проекты' : 'itsliventsev — проекты и разделы');
      if (open) {
        brandPanel.hidden = false;
        window.requestAnimationFrame(function () { brandPanel.classList.add('is-open'); });
        var firstLink = brandPanel.querySelector('a');
        if (firstLink) firstLink.focus();
      } else if (!brandPanel.hidden) {
        brandPanel.classList.remove('is-open');
        brandTimer = window.setTimeout(function () { brandPanel.hidden = true; }, brandReduced ? 0 : 180);
      }
    };
    brandBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      setBrandMenu(!brandOpen);
    });
    brandPanel.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('a')) setBrandMenu(false);
    });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && brandOpen) {
        setBrandMenu(false);
        brandBtn.focus();
      }
    });
    doc.addEventListener('click', function (event) {
      if (!brandOpen) return;
      if (brandBtn.contains(event.target) || brandPanel.contains(event.target)) return;
      setBrandMenu(false);
    });
  }

  /* ——— Тема: светлая / тёмная, ключ совпадает с остальным сайтом ——— */
  var THEME_KEY = 'itsliventsev-theme';
  var LIGHT_META = '#ffffff';
  var DARK_META = '#000000';
  var themeMeta = doc.querySelector('meta[name="theme-color"]');
  function setThemeColor(theme) {
    if (themeMeta) themeMeta.setAttribute('content', theme === 'dark' ? DARK_META : LIGHT_META);
  }
  function paintTheme(theme) {
    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    setThemeColor(theme);
    doc.querySelectorAll('[data-hn-theme]').forEach(function (button) {
      var label = theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';
      button.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      button.setAttribute('aria-label', label);
      button.title = label;
    });
  }
  doc.querySelectorAll('[data-hn-theme]').forEach(function (button) {
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch (error) { /* приватный режим */ }
      paintTheme(next);
    });
  });
  window.addEventListener('storage', function (event) {
    if (event.key !== THEME_KEY) return;
    paintTheme(event.newValue === 'dark' ? 'dark' : 'light');
  });
  /* Пока пользователь не выбрал тему сам, следуем живой смене темы ОС. */
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if (media) {
    var onSystemTheme = function (event) {
      var saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (error) { /* приватный режим */ }
      if (saved === 'dark' || saved === 'light') return;
      paintTheme(event.matches ? 'dark' : 'light');
    };
    if (media.addEventListener) media.addEventListener('change', onSystemTheme);
    else if (media.addListener) media.addListener(onSystemTheme);
  }
  paintTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  /* Единый персональный CTA в шапке на всех страницах: читаем только progress/2.
     Никаких старых ключей и дублирующего выбора работы — логика совпадает с
     MTProgress.getContinueTarget() из progress.js. */
  (function headerProgressCta() {
    var cta = doc.querySelector('.hn-header-cta');
    if (!cta) return;
    var originalHref = cta.getAttribute('href') || '';
    if (/^https?:/i.test(originalHref) || originalHref.indexOf('edu_practice') !== -1) return;
    function paint(payload) {
      var data = payload && payload.data ? payload.data : null;
      if (!data) return;
      var best = null;
      Object.keys(data).forEach(function (key) {
        if (key.indexOf('ai-v1:lab:') !== 0) return;
        var id = key.slice('ai-v1:lab:'.length);
        var lab = null;
        try { lab = JSON.parse(data[key]); } catch (e) { lab = null; }
        if (!lab) return;
        var score = (lab.done && lab.done.quiz ? 1 : 0) + (lab.done && lab.done.sim ? 1 : 0);
        Object.keys(lab.tasks || {}).forEach(function (t) { if (lab.tasks[t] && lab.tasks[t].passed && lab.tasks[t].passed.pass) score += 1; });
        if (!best || score > best.score) best = { score: score, href: '/stands/ai/' + id + '.html' };
      });
      if (best) {
        cta.textContent = 'Продолжить';
        cta.setAttribute('href', best.href);
        cta.setAttribute('title', 'Продолжить: ИИ-лаборатория');
        return;
      }
      var profile = null;
      try { profile = JSON.parse(data['stands-profile'] || 'null'); } catch (e) { profile = null; }
      if (profile && profile.id) {
        cta.textContent = 'Продолжить';
        cta.setAttribute('href', '/stands/setpolis.html#cab-dashboard');
        cta.setAttribute('title', 'Продолжить: Сетевая лаборатория');
      }
    }
    function readLegacyFallback() {
      /* На страницах без progress.js старые модули могли писать в свои ключи;
         для CTA достаточно прочитать их без записи в progress/2. */
      var data = {};
      try {
        for (var i = 0; i < localStorage.length; i += 1) {
          var key = localStorage.key(i);
          if (key && (key.indexOf('ai-v1:lab:') === 0 || key === 'stands-profile' || key === 'league-ledger')) data[key] = localStorage.getItem(key);
        }
      } catch (e) { return null; }
      return Object.keys(data).length ? { data: data } : null;
    }
    try {
      var raw = localStorage.getItem('itsliventsev-progress-v2');
      var parsed = raw ? JSON.parse(raw) : readLegacyFallback();
      if (parsed) paint(parsed);
    } catch (e) { /* приватный режим */ }
    function reread() {
      try {
        var raw = localStorage.getItem('itsliventsev-progress-v2');
        var parsed = raw ? JSON.parse(raw) : readLegacyFallback();
        if (parsed) paint(parsed);
      } catch (e) {}
    }
    window.addEventListener('mtprogresschange', reread);
    window.addEventListener('storage', function (event) { if (!event.key || event.key === 'itsliventsev-progress-v2') reread(); });
  })();

  /* ——— Подбор направления ——— */
  var quiz = doc.querySelector('[data-hn-quiz]');
  if (quiz) {
    var options = Array.prototype.slice.call(quiz.querySelectorAll('[data-quiz-key]'));
    var result = quiz.querySelector('[data-quiz-result]');
    var resultTitle = quiz.querySelector('[data-quiz-title]');
    var resultText = quiz.querySelector('[data-quiz-text]');
    var resultLabel = quiz.querySelector('[data-quiz-label]');
    var resultLink = quiz.querySelector('[data-quiz-link]');
    var data = {};
    try { data = JSON.parse(quiz.getAttribute('data-results') || '{}'); } catch (error) { data = {}; }
    options.forEach(function (button) {
      button.addEventListener('click', function () {
        var key = button.getAttribute('data-quiz-key');
        var item = data[key];
        if (!item || !result || !resultTitle || !resultText || !resultLabel || !resultLink) return;
        options.forEach(function (other) {
          other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
        });
        resultTitle.textContent = item.title;
        resultText.textContent = item.text;
        resultLabel.textContent = item.label;
        resultLink.setAttribute('href', item.href);
        result.hidden = false;
      });
    });
  }

  /* ——— Фильтр проектов ——— */
  var chips = Array.prototype.slice.call(doc.querySelectorAll('[data-hn-filter]'));
  var cards = Array.prototype.slice.call(doc.querySelectorAll('[data-hn-project]'));
  var filterStatus = doc.querySelector('[data-hn-filter-status]');
  if (chips.length && cards.length) {
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var value = chip.getAttribute('data-hn-filter');
        var shown = 0;
        chips.forEach(function (other) {
          other.setAttribute('aria-pressed', other === chip ? 'true' : 'false');
        });
        cards.forEach(function (card) {
          var tags = (card.getAttribute('data-hn-project') || '').split(/\s+/);
          var visible = value === 'all' || tags.indexOf(value) !== -1;
          card.hidden = !visible;
          if (visible) shown += 1;
        });
        if (filterStatus) {
          filterStatus.textContent = value === 'all'
            ? 'Показаны все проекты: ' + shown + '.'
            : 'Показано проектов: ' + shown + '.';
        }
      });
    });
  }

  /* ——— Появление блоков при прокрутке ———
     Секции страницы получают hn-reveal и плавно проявляются, когда входят в
     кадр. Без JS, при reduced-motion и без IntersectionObserver страница
     показывается сразу, без анимации. */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveal = Array.prototype.slice.call(doc.querySelectorAll('main > section:not(.hn-hero)'));
  if (!reduce && 'IntersectionObserver' in window && reveal.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveal.forEach(function (node) {
      node.classList.add('hn-reveal');
      io.observe(node);
    });
  }
  /* ——— Полосы прогресса из данных ———
     Элементы с data-ws-value получают --p: 0.42 (её читает заливка полос),
     включая узлы, которые движки стендов добавляют после загрузки. */
  function paintProgress(scope) {
    var nodes = scope && scope.querySelectorAll ? scope.querySelectorAll('[data-ws-value]') : [];
    Array.prototype.forEach.call(nodes, function (el) {
      var raw = Number(String(el.getAttribute('data-ws-value')).replace('%', '').replace(',', '.'));
      if (!isFinite(raw)) return;
      el.style.setProperty('--p', String(Math.max(0, Math.min(100, raw)) / 100));
    });
  }
  paintProgress(doc);
  if ('MutationObserver' in window) {
    new MutationObserver(function (records) {
      records.forEach(function (record) {
        Array.prototype.forEach.call(record.addedNodes, function (node) {
          if (node.nodeType === 1) paintProgress(node);
        });
      });
    }).observe(doc.body, { childList: true, subtree: true });
  }

})();
;
/* Шторка помощника лабораторной: кнопка «Помощник» и нативный <dialog> с навигацией по этапам. */
(function () {
  'use strict';
  var doc = document;
  if (!doc.querySelector('.lab-static')) return;
  if (doc.querySelector('.lab-assist-btn')) return;
  var toc = doc.querySelector('.lab-toc');
  var links = toc ? Array.prototype.slice.call(toc.querySelectorAll('a')) : [];
  var btn = doc.createElement('button');
  btn.type = 'button';
  btn.className = 'lab-assist-btn';
  btn.textContent = 'Помощник';
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.setAttribute('aria-controls', 'lab-assist-dialog');
  var dialog = doc.createElement('dialog');
  dialog.className = 'lab-assist';
  dialog.id = 'lab-assist-dialog';
  dialog.setAttribute('aria-labelledby', 'lab-assist-title');
  var head = doc.createElement('div');
  head.className = 'lab-assist-head';
  var title = doc.createElement('h2');
  title.id = 'lab-assist-title';
  title.textContent = 'Помощник по работе';
  var close = doc.createElement('button');
  close.type = 'button';
  close.className = 'lab-assist-close';
  close.setAttribute('aria-label', 'Закрыть помощника');
  close.textContent = '×';
  head.appendChild(title);
  head.appendChild(close);
  var body = doc.createElement('div');
  body.className = 'lab-assist-body';
  var tip = doc.createElement('p');
  tip.textContent = 'Не получается с командой? Откройте шпаргалку или бриф, затем вернитесь к бэклогу. Проверьте себя в тесте перед сдачей.';
  body.appendChild(tip);
  if (links.length) {
    var nav = doc.createElement('nav');
    nav.className = 'lab-assist-nav';
    nav.setAttribute('aria-label', 'Этапы работы');
    links.forEach(function (link) {
      var a = doc.createElement('a');
      a.href = link.getAttribute('href') || '#';
      a.textContent = link.textContent || 'Раздел';
      a.addEventListener('click', function () { if (dialog.open) dialog.close(); });
      nav.appendChild(a);
    });
    body.appendChild(nav);
  }
  dialog.appendChild(head);
  dialog.appendChild(body);
  var heroAside = doc.querySelector('.lab-hero-aside');
  (heroAside || doc.body).appendChild(btn);
  doc.body.appendChild(dialog);
  btn.addEventListener('click', function () { if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', ''); });
  close.addEventListener('click', function () { if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open'); });
  dialog.addEventListener('click', function (event) { if (event.target === dialog) { if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open'); } });
})();
