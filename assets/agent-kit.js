/* ==========================================================================
   AGENT KIT · Локальный Tutor-navigator для трёх направлений

   Зачем: после переработки курсов (5 спринтов → 4 фазы) ученик получает
   единого «агента курса», который в браузере — без сервера и сетевых
   вызовов — читает профиль и прогресс из localStorage и говорит, что делать
   дальше: ближайшая фаза, следующий шаг, блокеры, подсказку формата и
   приглашение к рефлексии.

   Работает тремя направлениями: Сетевая лаборатория (labkit:), Офисная лаборатория (officekit:),
   Серверная лаборатория (opskit:). Конфиг — одна таблица UNITS ниже; подключение —
   <script defer src="/assets/agent-kit.js"></script> +
   <div data-agent-universe="setpolis"></div>.
   Без JavaScript блок остаётся статическим: страница читается, агент просто
   не рисуется (контракт 14 — контент доступен без скриптов).

   UMD: window.AgentKit в браузере, module.exports в Node (юнит-тесты).
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.AgentKit = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PHASES = [
    { n: 1, title: 'Понять', note: 'Короткая теория, контекст, легенда и чек-лист: что должно получиться.' },
    { n: 2, title: 'Сделать', note: 'Работа руками: конфиг, документ, сервис, заявка.' },
    { n: 3, title: 'Проверить', note: 'Автотесты, чек-лист и критерии готовности видят результат, а не самооценку.' },
    { n: 4, title: 'Разобрать', note: 'Рефлексия и разбор: что получилось, что нет, что повторить.' }
  ];

  var GATES = {
    setpolis: { key: 'stands-profile', path: 'setpolis.html', gate: '#profile-gate', animal: 'лис', hub: 'Сетевая лаборатория' },
    office: { key: 'office-profile', path: 'office/index.html', gate: '#gate', animal: 'лис', hub: 'Офисная лаборатория' },
    ops: { key: 'ops-profile', path: 'ops/index.html', gate: '#gate', animal: 'волк', hub: 'Серверная лаборатория' }
  };

  /* Формат — как работает работа; подсказка агент выводит в блоке. */
  var UNITS = {
    setpolis: {
      config: GATES.setpolis,
      kitPrefix: 'labkit:',
      phases: [
        { n: 1, works: [
          { id: 'lab-ios-basics', title: 'Cisco IOS · первая настройка', href: 'lab-ios-basics.html', format: 'индивидуально' },
          { id: 'lab-alt-basics', title: 'ALT Linux · базовая настройка', href: 'lab-alt-basics.html', format: 'индивидуально' },
          { id: 'lab-ip-subnet', title: 'IP-адресация и подсети', href: 'lab-ip-subnet.html', format: 'пара' },
          { id: 'lab-cabling', title: 'Обжим и кабельный расчёт', href: 'lab-cabling.html', format: 'бригада' }
        ] },
        { n: 2, works: [
          { id: 'switch-ovs', title: 'Коммутация · Open vSwitch', href: 'switch-ovs.html', format: 'интерактивный стенд' },
          { id: 'lab-vlan-cisco', title: 'Cisco · VLAN, STP, EtherChannel', href: 'lab-vlan-cisco.html', format: 'пара' },
          { id: 'lab-intervlan', title: 'Маршрутизация между VLAN', href: 'lab-intervlan.html', format: 'индивидуально' },
          { id: 'lab-static-cisco', title: 'Статическая маршрутизация', href: 'lab-static-cisco.html', format: 'пара' },
          { id: 'lab-frr', title: 'FRR · RIP, OSPF, EIGRP', href: 'lab-frr.html', format: 'группа' },
          { id: 'lab-nat-firewall', title: 'NAT и firewall на iptables', href: 'lab-nat-firewall.html', format: 'пара' }
        ] },
        { n: 3, works: [
          { id: 'dhcp-alt', title: 'DHCP на ALT Server', href: 'dhcp-alt.html', format: 'интерактивный стенд' },
          { id: 'lab-ssh-sudo', title: 'SSH, sudoers и AAA', href: 'lab-ssh-sudo.html', format: 'индивидуально + 1:1' },
          { id: 'lab-dns-bind', title: 'DNS на BIND · зоны и записи', href: 'lab-dns-bind.html', format: 'пара + ревью' }
        ] },
        { n: 4, works: [
          { id: 'lab-netdoc', title: 'Документирование сети', href: 'lab-netdoc.html', format: 'группа + ревью' },
          { id: 'lab-final', title: 'Комплексный проект ЛВС', href: 'lab-final.html', format: 'командный проект' }
        ] }
      ]
    },
    office: {
      config: GATES.office,
      kitPrefix: 'officekit:',
      phases: [
        { n: 1, works: [
          { id: 'office-docs', title: 'Сложные текстовые документы', href: 'office-docs.html', format: 'практическая работа' },
          { id: 'office-scan', title: 'Сканированные документы и OCR', href: 'office-scan.html', format: 'практическая работа' }
        ] },
        { n: 2, works: [
          { id: 'office-sheets', title: 'Таблицы и вычисления', href: 'office-sheets.html', format: 'практическая работа' },
          { id: 'office-charts', title: 'Диаграммы и графики', href: 'office-charts.html', format: 'практическая работа' },
          { id: 'office-slides', title: 'Презентации и слайд-шоу', href: 'office-slides.html', format: 'практическая работа' },
          { id: 'office-animation', title: 'Анимация, графика и звук слайда', href: 'office-animation.html', format: 'практическая работа' }
        ] },
        { n: 3, works: [
          { id: 'office-draw', title: 'Простые схемы и чертежи', href: 'office-draw.html', format: 'практическая работа' },
          { id: 'office-db', title: 'Работа с базами данных', href: 'office-db.html', format: 'практическая работа' }
        ] },
        { n: 4, works: [
          { id: 'office-monitor', title: 'Мониторинг сетевой инфраструктуры', href: 'office-monitor.html', format: 'практическая работа' },
          { id: 'office-web', title: 'Создание простого сайта', href: 'office-web.html', format: 'практическая работа' }
        ] }
      ]
    },
    ops: {
      config: GATES.ops,
      kitPrefix: 'opskit:',
      phases: [
        { n: 1, works: [
          { id: 'ops-install-alt', title: 'Установка ALT Server', href: 'ops-install-alt.html', format: 'индивидуально' },
          { id: 'ops-install-win', title: 'Установка Windows Server', href: 'ops-install-win.html', format: 'индивидуально' },
          { id: 'ops-inventory', title: 'Инвентаризация и сервисный каталог', href: 'ops-inventory.html', format: 'группа' },
          { id: 'ops-samba-ad', title: 'Samba DC · домен и учётные записи', href: 'ops-samba-ad.html', format: 'пара' },
          { id: 'ops-win-ad', title: 'Windows AD · подразделения и политики', href: 'ops-win-ad.html', format: 'индивидуально' },
          { id: 'ops-domain-join', title: 'Ввод рабочих станций в домен', href: 'ops-domain-join.html', format: 'пара' }
        ] },
        { n: 2, works: [
          { id: 'ops-dns-time', title: 'DNS и синхронизация времени', href: 'ops-dns-time.html', format: 'инцидент-день' },
          { id: 'ops-files', title: 'Файловые сервисы NFS и права', href: 'ops-files.html', format: 'пара' },
          { id: 'ops-web', title: 'Веб-стек, Docker и reverse proxy', href: 'ops-web.html', format: 'пара' },
          { id: 'ops-remote', title: 'Удалённый доступ SSH и RDP', href: 'ops-remote.html', format: 'индивидуально' }
        ] },
        { n: 3, works: [
          { id: 'ops-monitor', title: 'Мониторинг, алерты и логи', href: 'ops-monitor.html', format: 'группа' },
          { id: 'ops-backup', title: 'Резервное копирование', href: 'ops-backup.html', format: 'пара' },
          { id: 'ops-log-audit', title: 'Журналы, auditd и ротация', href: 'ops-log-audit.html', format: 'индивидуально' },
          { id: 'ops-net-tshoot', title: 'Диагностика сети · парный инцидент', href: 'ops-net-tshoot.html', format: 'пара' }
        ] },
        { n: 4, works: [
          { id: 'ops-security-change', title: 'Безопасность и управление изменениями', href: 'ops-security-change.html', format: 'группа' },
          { id: 'ops-final', title: 'Запуск сервиса под ключ', href: 'ops-final.html', format: 'командный проект' }
        ] }
      ]
    }
  };

  var FORMAT_HINT = {
    'индивидуально': 'Индивидуально — без ревью не торопись, разбирайтесь с рефлексией.',
    'пара': 'В паре: распределите роли (инженер/копировщик), сверьтесь по чек-листу и отдайте ревью другу.',
    'группа': 'Группой: запишитесь в бэклог, распределите шаги и докладывайте о блоке.',
    'бригада': 'Бригадой: тот же состав работает на общую цель — одна сдаёт, все проверяют.',
    'командный проект': 'Командный проект: роли и DoD — проверяет вся команда.',
    'интерактивный стенд': 'Стенд: приступайте — чек-лист сохраняется сам.',
    'пара + ревью': 'Пара + ревью: как только готово — выставьте работу на взаимную проверку.',
    'индивидуально + 1:1': 'Индивидуально + 1:1 с наставником: разберите результат в пару минут.',
    'группа + ревью': 'Группа + ревью: снесите отчёт в общий пул и проверьте ревью коллег.',
    'инцидент-день': 'День инцидента: работайте в паре, держите тайминги и фиксацию событий.',
    'практическая работа': 'Практика: отмечайте задачи после настоящего запуска — не интуитивно.'
  };

  function store() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (e) { return null; }
  }

  function readJson(key, fallback) {
    var s = store();
    if (!s) return fallback;
    try {
      var raw = s.getItem(key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (e) { return fallback; }
  }

  function phaseMeta(n) {
    for (var i = 0; i < PHASES.length; i++) if (PHASES[i].n === n) return PHASES[i];
    return { n: n, title: 'Фаза ' + n, note: '' };
  }

  function workState(prefix, id) {
    var s = readJson(prefix + id, null);
    if (!s) return { done: false, started: false };
    return {
      done: s.finished === true,
      started: s.startedAt != null || (s.tasks && Object.keys(s.tasks).length > 0) || (s.quiz && s.quiz.done) === true
    };
  }

  function progress(unit, prefix) {
    var total = 0, done = 0, incomplete = [];
    unit.phases.forEach(function (p) { p.works.forEach(function (w) {
      total++;
      if (workState(prefix, w.id).done) done++; else incomplete.push({ phase: p.n, work: w });
    }); });
    return { total: total, done: done, incomplete: incomplete };
  }

  function currentPhase(progress) {
    if (!progress.incomplete.length) return 4;
    var first = progress.incomplete[0].phase;
    return first;
  }

  function nextStep(unit, progress) {
    if (!progress.incomplete.length) return null;
    var phase = currentPhase(progress);
    var cycle = unit.phases.find(function (p) { return p.n === phase; });
    return cycle.works.find(function (w) { return !workState(unit.kitPrefix, w.id).done; }) || null;
  }

  function blockers(unit, profile, progress) {
    var list = [];
    if (!profile || !profile.name) {
      list.push({ level: 'bad', text: 'Профиль не создан — получите пропуск, чтобы работа открывалась в кабинете.' });
    }
    if (progress.done === 0 && profile && profile.name) {
      list.push({ level: 'warn', text: 'Пока ничего не сдано — начнём с фазы 1: «Понять».' });
    }
    if (!progress.incomplete.length) {
      list.push({ level: 'ok', text: 'Все фазы закрыты — пора к комплексному проекту и зачёту экипажа.' });
    }
    return list;
  }

  function formatHint(work) {
    var hint = FORMAT_HINT[work.format] || 'Работайте так, как удобнее вашей команде: формальность проверяет не награждает скорость.';
    return hint;
  }

  function refletionCopy(work) {
    return 'После сдачи — 3 вопроса: что получилось, где споткнулись, что повторите в следующей фазе. Это рефлексия, и без неё зачёт не закрывается.';
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function render(mount, unit) {
    var profile = readJson(unit.config.key, null);
    var prog = progress(unit, unit.kitPrefix);
    var phase = currentPhase(prog);
    var meta = phaseMeta(phase);
    var step = nextStep(unit, prog);
    var blockers = blockers(unit, profile, prog);
    var track = PHASES.map(function (p) {
      var works = unit.phases.find(function (x) { return x.n === p.n; }) ? unit.phases.find(function (x) { return x.n === p.n; }).works : [];
      var total = works.length;
      var done = works.filter(function (w) { return workState(unit.kitPrefix, w.id).done; }).length;
      var state = done >= total && total > 0 ? 'done' : (p.n === phase ? 'current' : 'pending');
      return '<span class="agent-track-pill agent-track-pill--' + state + '"><span class="agent-track-num">' + p.n + '</span> ' + escHtml(p.title) + '</span>';
    }).join('');

    var rows = [];
    if (step) {
      rows.push('<li class="agent-block-row"><strong>Следующий шаг</strong><a href="' + escHtml(step.href) + '">' + escHtml(step.title) + '</a></li>');
      rows.push('<li class="agent-block-row"><strong>Формат</strong>' + escHtml(step.format || 'индивидуально') + ' — ' + escHtml(formatHint(step)) + '</li>');
    } else {
      rows.push('<li class="agent-block-row"><strong>Финал</strong>все фазы закрыты — пора к комплексному проекту и зачёту.</li>');
    }
    rows.push('<li class="agent-block-row"><strong>Рефлексия</strong>' + escHtml(refletionCopy(step || {})) + '</li>');

    var warns = blockers.map(function (b) {
      return '<p class="agent-warn agent-warn--' + escHtml(b.level) + '">' + escHtml(b.text) + (!profile || !profile.name ? ' <a class="agent-gate" href="' + escHtml(unit.config.gate) + '">получите пропуск</a>' : '') + '</p>';
    }).join('');

    var donePct = prog.total ? Math.round(prog.done / prog.total * 100) : 0;

    mount.innerHTML =
      '<div class="agent-panel">' +
      '<p class="agent-kicker">Агент курса · ' + escHtml(unit.config.hub) + '</p>' +
      '<div class="agent-track" aria-label="Фазы курса">' + track + '</div>' +
      '<h2 class="agent-phase-title">Фаза ' + meta.n + ' · ' + escHtml(meta.title) + '</h2>' +
      '<p class="agent-phase-note">' + escHtml(meta.note || '') + '</p>' +
      '<p class="agent-progress">Пропушено <strong>' + prog.done + '</strong> из ' + prog.total + ' (' + donePct + '%)</p>' +
      warns +
      '<ul class="agent-rows">' + rows.join('') + '</ul>' +
      '<p class="agent-foot">Всё локально в этом браузере: сервера, ключей и внешних вызовов нет.</p>' +
      '</div>';
  }

  function init(root) {
    var scope = root || document;
    if (!scope || !scope.querySelectorAll) return;
    var mounts = scope.querySelectorAll('[data-agent-universe]');
    for (var i = 0; i < mounts.length; i++) {
      var mount = mounts[i];
      var unitKey = mount.getAttribute('data-agent-universe');
      var unit = UNITS[unitKey];
      if (!unit) continue;
      try { render(mount, unit); } catch (e) { if (window.console) window.console.warn('[agent-kit]', e); }
    }
  }

  return {
    init: init,
    PHASES: PHASES,
    UNITS: UNITS,
    progress: progress,
    currentPhase: currentPhase,
    nextStep: nextStep,
    render: render
  };
});
