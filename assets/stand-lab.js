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
   Каталог навыков по ФГОС СПО 09.02.06 «Сетевое и системное администрирование»
   Чистые данные без DOM: UMD для браузера (window.FGOS) и Node (тесты).
   Каждый стенд декларирует связку: компетенции + практические навыки,
   которые реально тренируются его заданиями, терминалом и автотестами.
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.FGOS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Общие компетенции (ОК), показанные на стендах */
  var OK = [
    { code: 'ОК 01', title: 'Выбирать способы решения задач профессиональной деятельности применительно к разным контекстам' },
    { code: 'ОК 02', title: 'Осуществлять поиск, анализ и интерпретацию информации для выполнения задач' },
    { code: 'ОК 03', title: 'Планировать и реализовывать собственное профессиональное и личностное развитие' },
    { code: 'ОК 04', title: 'Работать в коллективе и команде, взаимодействовать с коллегами и руководством' },
    { code: 'ОК 05', title: 'Осуществлять устную и письменную коммуникацию на государственном языке' },
    { code: 'ОК 09', title: 'Использовать информационные технологии в профессиональной деятельности' },
    { code: 'ОК 10', title: 'Пользоваться профессиональной документацией, в том числе на иностранном языке' }
  ];

  /* Профессиональные компетенции ФГОС-2016 (полный перечень видов деятельности) */
  var PK = [
    { vd: 'Проектирование сетевой инфраструктуры', code: 'ПК 1.1', title: 'Выполнять проектирование кабельной структуры компьютерной сети' },
    { vd: 'Проектирование сетевой инфраструктуры', code: 'ПК 1.2', title: 'Осуществлять выбор технологии, инструментальных средств и средств вычислительной техники' },
    { vd: 'Проектирование сетевой инфраструктуры', code: 'ПК 1.3', title: 'Обеспечивать защиту информации в сети программно-аппаратными средствами' },
    { vd: 'Проектирование сетевой инфраструктуры', code: 'ПК 1.4', title: 'Участвовать в приёмо-сдаточных испытаниях сетей и оценке качества сетевой топологии' },
    { vd: 'Проектирование сетевой инфраструктуры', code: 'ПК 1.5', title: 'Выполнять требования нормативно-технической документации, оформлять проектную документацию' },

    { vd: 'Организация сетевого администрирования', code: 'ПК 2.1', title: 'Администрировать локальные вычислительные сети и принимать меры по устранению сбоев' },
    { vd: 'Организация сетевого администрирования', code: 'ПК 2.2', title: 'Администрировать сетевые ресурсы в информационных системах' },
    { vd: 'Организация сетевого администрирования', code: 'ПК 2.3', title: 'Собирать данные для анализа использования и функционирования программно-технических средств' },
    { vd: 'Организация сетевого администрирования', code: 'ПК 2.4', title: 'Взаимодействовать со специалистами смежного профиля при разработке методов и средств' },

    { vd: 'Эксплуатация объектов сетевой инфраструктуры', code: 'ПК 3.1', title: 'Устанавливать, настраивать, эксплуатировать и обслуживать технические и программно-аппаратные средства сетей' },
    { vd: 'Эксплуатация объектов сетевой инфраструктуры', code: 'ПК 3.2', title: 'Проводить профилактические работы на объектах сетевой инфраструктуры и рабочих станциях' },
    { vd: 'Эксплуатация объектов сетевой инфраструктуры', code: 'ПК 3.3', title: 'Устанавливать, настраивать, эксплуатировать и обслуживать сетевые конфигурации' },
    { vd: 'Эксплуатация объектов сетевой инфраструктуры', code: 'ПК 3.4', title: 'Разрабатывать схему послеаварийного восстановления, выполнять восстановление и резервное копирование' },
    { vd: 'Эксплуатация объектов сетевой инфраструктуры', code: 'ПК 3.5', title: 'Организовывать инвентаризацию технических средств и контроль оборудования после ремонта' },
    { vd: 'Эксплуатация объектов сетевой инфраструктуры', code: 'ПК 3.6', title: 'Выполнять замену расходных материалов и мелкий ремонт периферийного оборудования' },

    { vd: 'Управление сетевыми сервисами', code: 'ПК 4.1', title: 'Принимать меры по отслеживанию, предотвращению и устранению нештатных ситуаций' },
    { vd: 'Управление сетевыми сервисами', code: 'ПК 4.2', title: 'Контролировать сетевую инфраструктуру инструментальными средствами эксплуатации' },
    { vd: 'Управление сетевыми сервисами', code: 'ПК 4.3', title: 'Обеспечивать максимальную стабильность предоставляемых сетевых сервисов' },
    { vd: 'Управление сетевыми сервисами', code: 'ПК 4.4', title: 'Предоставлять согласованные сетевые сервисы и выполнять процедуры их поддержки' },
    { vd: 'Управление сетевыми сервисами', code: 'ПК 4.5', title: 'Восстанавливать нормальную работу сетевых сервисов по требованиям регламентов' },
    { vd: 'Управление сетевыми сервисами', code: 'ПК 4.6', title: 'Вести учёт плановой потребности в расходных материалах и комплектующих' },

    { vd: 'Сопровождение модернизации сетевой инфраструктуры', code: 'ПК 5.1', title: 'Идентифицировать проблемы в процессе эксплуатации программного обеспечения' },
    { vd: 'Сопровождение модернизации сетевой инфраструктуры', code: 'ПК 5.2', title: 'Разрабатывать предложения по повышению эффективности работы сетевой инфраструктуры' },
    { vd: 'Сопровождение модернизации сетевой инфраструктуры', code: 'ПК 5.3', title: 'Разрабатывать сетевые топологии с учётом отказоустойчивости и производительности' },
    { vd: 'Сопровождение модернизации сетевой инфраструктуры', code: 'ПК 5.4', title: 'Составлять отчёт по выполненному заданию, участвовать во внедрении результатов' },
    { vd: 'Сопровождение модернизации сетевой инфраструктуры', code: 'ПК 5.5', title: 'Проводить эксперименты по заданной методике и анализировать результаты' }
  ];

  var FGOS2023 = [
    { code: 'ПК 1.1 (2023)', title: 'Документировать состояние инфокоммуникационных систем и их составляющих в процессе наладки и эксплуатации', maps: ['ПК 2.3', 'ПК 1.5', 'ПК 5.4'] },
    { code: 'ПК 2.1 (2023)', title: 'Администрировать операционные системы и принимать меры по устранению сбоев', maps: ['ПК 2.1', 'ПК 4.1', 'ПК 4.5'] },
    { code: 'ПК 3.1 (2023)', title: 'Устанавливать, настраивать и эксплуатировать технические и программно-аппаратные средства компьютерных сетей', maps: ['ПК 3.1', 'ПК 3.3'] }
  ];

  /* Навыки по стендам: компетенции + конкретные умения, которые видны в действиях студента */
  var STANDS = {
    'dhcp-alt': {
      title: 'Конфигурация DHCP на ALT Server',
      pk: ['ПК 2.1', 'ПК 3.1', 'ПК 4.1', 'ПК 4.5'],
      ok: ['ОК 01', 'ОК 02', 'ОК 09'],
      skills: [
        'Объяснять обмен DORA (Discover → Offer → Request → Acknowledge) и роли UDP/67 и UDP/68',
        'Устанавливать и включать сетевую службу пакетным менеджером и systemctl (в т.ч. через sudo)',
        'Объявлять подсеть subnet/netmask и задавать динамический пул range',
        'Настраивать параметры клиента: option routers и option domain-name-servers',
        'Резервировать статический адрес по MAC блоком host/fixed-address вне динамического пула',
        'Диагностировать службу: systemctl status, journalctl -u, ip addr, dhclient -v',
        'Читать сообщения об ошибках конфигурации и устранять нештатную ситуацию (bug report)'
      ],
      masterySignals: { checksPassed: 7, quizPerfect: true, autotestsPassed: 8, dhclientOk: true }
    },
    'switch-ovs': {
      title: 'Коммутация в Linux · Open vSwitch',
      pk: ['ПК 1.1', 'ПК 2.2', 'ПК 3.3', 'ПК 4.2'],
      ok: ['ОК 01', 'ОК 04', 'ОК 09'],
      skills: [
        'Различать канальный и сетевой уровни: MAC-таблица, доставка кадров, flooding',
        'Объяснять архитектуру Open vSwitch: ovs-vswitchd, OVSDB, OpenFlow',
        'Создавать мост и добавлять порты командами ovs-vsctl add-br/add-port',
        'Настраивать access-порты (tag) и trunk (trunks, тегирование 802.1Q)',
        'Проверять конфигурацию утилитами ovs-vsctl show, ovs-ofctl show и ip link',
        'Устанавливать и запускать службу openvswitch, читать её статус',
        'Находить ошибку назначения VLAN и исправлять конфигурацию по требованиям задания'
      ],
      masterySignals: { checksPassed: 6, quizPerfect: true, autotestsPassed: 8, showOk: true }
    },
    'lab-alt-basics': {
      title: 'ALT Linux · базовая настройка узла',
      pk: ['ПК 1.1', 'ПК 1.3'],
      ok: ['ОК 01', 'ОК 02', 'ОК 05'],
      skills: [
        'Ориентироваться в файловой системе ALT Linux и работать в консоли от root и обычного пользователя',
        'Настраивать сетевые интерфейсы через /etc/net/ifaces и просматривать их командой ip',
        'Задавать имя узла и проверять его через hostname',
        'Устанавливать пакеты через apt-get и управлять службами через systemctl',
        'Сопоставлять сетевые настройки Linux и Cisco IOS на одном уровне абстракций'
      ],
      masterySignals: { checksPassed: 7, quizPerfect: true }
    },
    'lab-ios-basics': {
      title: 'Cisco IOS · базовая настройка коммутатора и маршрутизатора',
      pk: ['ПК 1.1', 'ПК 1.2', 'ПК 1.3'],
      ok: ['ОК 01', 'ОК 02', 'ОК 05'],
      skills: [
        'Различать режимы Cisco IOS: пользовательский, привилегированный, конфигурации',
        'Настраивать hostname, пароли, баннер и описания интерфейсов',
        'Поднимать интерфейсы командой no shutdown и проверять статус show ip interface brief',
        'Сохранять конфигурацию командами copy running-config startup-config и write',
        'Читать running-config и находить в нём ошибки настройки'
      ],
      masterySignals: { checksPassed: 7, quizPerfect: true }
    },
    'lab-ip-subnet': {
      title: 'IP-адресация · расчёт подсетей',
      pk: ['ПК 1.1', 'ПК 2.1'],
      ok: ['ОК 01', 'ОК 02', 'ОК 09'],
      skills: [
        'Переводить IP-адрес и маску между десятичной и двоичной формами',
        'Определять адрес сети, широковещательный адрес и диапазон узлов',
        'Рассчитывать подсети по числу узлов и числу подсетей (VLSM)',
        'Проверять расчёты IP-калькулятором и обосновывать результат',
        'Назначать корректные адреса интерфейсам Cisco и Linux'
      ],
      masterySignals: { checksPassed: 7, quizPerfect: true }
    },
    'lab-cabling': {
      title: 'Физический уровень · обжим, розетки, расчёт кабеля',
      pk: ['ПК 1.2', 'ПК 1.3'],
      ok: ['ОК 01', 'ОК 04', 'ОК 07'],
      skills: [
        'Различать схемы T568A/T568B и собирать прямой и перекрёстный патч-корды',
        'Обжимать витую пару коннекторами RJ-45 и тестировать кабель-тестером',
        'Монтировать сетевые розетки и коммутационную панель по цветовой схеме',
        'Рассчитывать среднюю длину кабельной трассы: Lср = (Lмин+Lмакс)/2×1,1+X',
        'Оформлять ведомость объёмов кабеля и планировать закупку'
      ],
      masterySignals: { checksPassed: 6, quizPerfect: true }
    },
    'lab-vlan-cisco': {
      title: 'Cisco IOS · VLAN, STP и EtherChannel',
      pk: ['ПК 1.2', 'ПК 2.2'],
      ok: ['ОК 01', 'ОК 02', 'ОК 04'],
      skills: [
        'Создавать VLAN и назначать access-порты, настраивать trunk и allowed vlan',
        'Объяснять роль STP и настраивать PortFast, rapid-pvst на доступных портах',
        'Агрегировать каналы через EtherChannel (channel-group active/passive)',
        'Проверять настройки show vlan brief, show interfaces trunk, show etherchannel summary',
        'Диагностировать несовпадение VLAN и режимов агрегации'
      ],
      masterySignals: { checksPassed: 7, quizPerfect: true }
    },
    'lab-intervlan': {
      title: 'Маршрутизация между VLAN · 802.1Q и Linux-бридж',
      pk: ['ПК 1.2', 'ПК 2.2', 'ПК 2.3'],
      ok: ['ОК 01', 'ОК 02', 'ОК 09'],
      skills: [
        'Настраивать подынтерфейсы с инкапсуляцией 802.1Q на Cisco-маршрутизаторе',
        'Создавать Linux-бридж и VLAN-интерфейсы (ip link add link … type vlan)',
        'Проверять связность между VLAN командами ping и traceroute',
        'Назначать шлюзы по умолчанию и объяснять путь кадра между подсетями',
        'Сопоставлять «роутер-на-палочке» с мостовой схемой Linux'
      ],
      masterySignals: { checksPassed: 6, quizPerfect: true }
    },
    'lab-static-cisco': {
      title: 'Cisco IOS · статическая маршрутизация',
      pk: ['ПК 2.1', 'ПК 2.3'],
      ok: ['ОК 01', 'ОК 02', 'ОК 05'],
      skills: [
        'Составлять таблицу сетей и определять маршруты по топологии',
        'Настраивать ip route с указанием next-hop и выходного интерфейса',
        'Настраивать маршрут по умолчанию и суммарные маршруты',
        'Проверять таблицу маршрутизации show ip route и диагностировать разрывы',
        'Оценивать границы применимости статической маршрутизации'
      ],
      masterySignals: { checksPassed: 6, quizPerfect: true }
    },
    'lab-frr': {
      title: 'ALT Linux · FRR: RIP, OSPF, EIGRP через vtysh',
      pk: ['ПК 2.1', 'ПК 2.3'],
      ok: ['ОК 01', 'ОК 02', 'ОК 09'],
      skills: [
        'Устанавливать и запускать FRR, работать в его интерфейсе vtysh',
        'Настраивать OSPF: router-id, network, area и проверять соседство',
        'Настраивать RIP и EIGRP (router eigrp, network) на демо-топологии',
        'Сравнивать синтаксис FRR и Cisco IOS, переносить конфигурацию между ними',
        'Читать show ip route и show ip protocols, находить причину отсутствия маршрутов'
      ],
      masterySignals: { checksPassed: 7, quizPerfect: true }
    },
    'lab-nat-firewall': {
      title: 'ALT Linux · NAT и фильтрация трафика (iptables)',
      pk: ['ПК 3.1', 'ПК 3.2', 'ПК 3.3'],
      ok: ['ОК 01', 'ОК 02', 'ОК 07'],
      skills: [
        'Включать форвардинг пакетов через net.ipv4.ip_forward',
        'Настраивать MASQUERADE и SNAT/DNAT в таблице nat',
        'Составлять правила filter: ACCEPT, DROP, REJECT по адресам, портам и протоколам',
        'Сохранять правила и восстанавливать их после перезагрузки',
        'Проверять результат iptables -L -n -v и траблшутить блокировки'
      ],
      masterySignals: { checksPassed: 7, quizPerfect: true }
    },
    'lab-ssh-sudo': {
      title: 'Доступ и права · SSH, sudoers, AAA',
      pk: ['ПК 3.1', 'ПК 3.2', 'ПК 4.2'],
      ok: ['ОК 01', 'ОК 02', 'ОК 07'],
      skills: [
        'Развёртывать openssh-server на ALT и настраивать sshd_config',
        'Переходить с паролей на ключевую аутентификацию и запрещать вход root',
        'Выдавать привилегии через группу wheel и /etc/sudoers без лишних прав',
        'Настраивать локальную AAA на Cisco: username, privilege, vty, crypto key rsa',
        'Объяснять разницу TACACS+ и RADIUS и когда они нужны'
      ],
      masterySignals: { checksPassed: 7, quizPerfect: true }
    },
    'lab-netdoc': {
      title: 'Документирование сети · топология и ведомости',
      pk: ['ПК 4.1', 'ПК 4.2', 'ПК 4.4'],
      ok: ['ОК 01', 'ОК 04', 'ОК 05', 'ОК 09'],
      skills: [
        'Собирать данные о действующей сети: устройства, порты, VLAN, адреса, кабельные трассы',
        'Строить логическую и физическую схемы по единой системе обозначений',
        'Оформлять IP-план, таблицу маршрутизации и ведомость оборудования',
        'Готовить документацию в формате, пригодном для передачи сменному администратору',
        'Проверять документы на полноту и непротиворечивость во время ревью'
      ],
      masterySignals: { checksPassed: 6, quizPerfect: true }
    },
    'lab-final': {
      title: 'Комплексный проект · ЛВС организации под ключ',
      pk: ['ПК 1.1', 'ПК 1.2', 'ПК 2.1', 'ПК 3.1', 'ПК 4.1'],
      ok: ['ОК 01', 'ОК 02', 'ОК 04', 'ОК 05', 'ОК 07', 'ОК 09'],
      skills: [
        'Проектировать ЛВС от требований заказчика до рабочих конфигураций',
        'Делить проект на итерации и вести бэклог командного проекта',
        'Настраивать адресацию, VLAN, маршрутизацию, NAT и службы в едином стенде',
        'Защищать решения на защите проекта и отвечать на вопросы ревью',
        'Проводить ретроспективу: плюсы, минусы, план улучшений'
      ],
      masterySignals: { checksPassed: 8, quizPerfect: true }
    }
  };

  function byCode(code) {
    return PK.concat(OK).filter(function (c) { return c.code === code; })[0] || null;
  }

  return {
    SPECIALTY: '09.02.06 Сетевое и системное администрирование',
    OK: OK,
    PK: PK,
    FGOS2023: FGOS2023,
    STANDS: STANDS,
    byCode: byCode
  };
});
;
/* ==========================================================================
   LEAGUE · учебная геймификация и взаимные проверки (без сервера)
   Всё состояние — localStorage одного браузера; обмен между устройствами и
   студентами — JSON-бандлы, коды работ ITS-LAB1 и коды рецензий ITS-REV1,
   плюс публичная папка репозитория (читается без токена).
   Профили с маскотами-хэндлами (#енот 7), XP/уровни/неткоины, PRP-очки
   взаимных проверок, трайбы, достижения, рейтинг проверяющего
   (справедливость, доброжелательность, заинтересованность, пунктуальность),
   presence. UMD: браузер и Node.
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory((function () { try { return require('./fgos-skills.js'); } catch (e) { return null; } })());
  } else root.LEAGUE = factory(root.FGOS);
})(typeof self !== 'undefined' ? self : this, function (FGOS) {
  'use strict';

  var KEYS = {
    profile: 'stands-profile',
    submissions: 'stands-submissions',
    ledger: 'league-ledger',
    reviews: 'league-reviews',
    presence: 'league-presence',
    prp: 'league-prp',
    claims: 'league-claims'
  };

  /* Публичный репозиторий используется как общая доска обмена без сервера:
     чтение папок submissions/ и reviews/ доступно без токена (Contents API). */
  var REPO_CONFIG = {
    owner: 'ItsLiventsev',
    repo: 'itsliventsev.github.io',
    branch: 'main',
    submissionsPath: 'submissions',
    reviewsPath: 'reviews'
  };

  /* В браузере используем localStorage, в Node — память (юнит-тесты) */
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
  function write(k, v) {
    try { storage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function hash(s) {
    var h = 0;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
    return Math.abs(h);
  }

  /* ----------------------------- Уровни и награды ----------------------------- */
  var LEVELS = [
    { level: 1, title: 'Стажёр', need: 0 },
    { level: 2, title: 'Младший администратор', need: 120 },
    { level: 3, title: 'Администратор сети', need: 300 },
    { level: 4, title: 'Старший администратор', need: 600 },
    { level: 5, title: 'Инженер сетевых сервисов', need: 1000 },
    { level: 6, title: 'Ведущий инженер', need: 1500 },
    { level: 7, title: 'Сетевой архитектор', need: 2200 }
  ];

  var AWARDS = {
    login:        { xp: 10, coins: 2,  note: 'ежедневный вход' },
    submit:       { xp: 40, coins: 8,  note: 'сдача лабораторной' },
    standReady:   { xp: 50, coins: 10, note: 'стенд пройден на 100%' },
    autotests:    { xp: 30, coins: 6,  note: 'все автотесты пройдены' },
    quizPerfect:  { xp: 20, coins: 4,  note: 'тест без ошибок' },
    review:       { xp: 15, coins: 3,  note: 'взаимная оценка работы' },
    expertReview: { xp: 25, coins: 5,  note: 'экспертная оценка преподавателя' }
  };

  function levelOf(xp) {
    var cur = LEVELS[0];
    for (var i = 0; i < LEVELS.length; i++) { if (xp >= LEVELS[i].need) cur = LEVELS[i]; }
    var next = LEVELS[cur.level] || null;
    return {
      level: cur.level, title: cur.title,
      next: next ? next.title : null,
      progress: next ? Math.round(((xp - cur.need) / (next.need - cur.need)) * 100) : 100,
      into: next ? xp - cur.need : 0,
      span: next ? next.need - cur.need : 0
    };
  }

  /* ----------------------------- Маскоты и хэндлы ----------------------------- */
  var MASCOTS = [
    { id: 'raccoon', animal: 'енот',    color: '#8b93a7' },
    { id: 'fox',     animal: 'лиса',    color: '#e8843c' },
    { id: 'crab',    animal: 'краб',    color: '#ef5d5d' },
    { id: 'owl',     animal: 'филин',   color: '#9b7bd4' },
    { id: 'cat',     animal: 'кот',     color: '#5b9dff' },
    { id: 'wolf',    animal: 'волк',    color: '#7d8fa3' },
    { id: 'otter',   animal: 'выдра',   color: '#3aa6a0' },
    { id: 'hedgehog', animal: 'ёж',     color: '#b0794a' }
  ];
  function mascotById(id) {
    for (var i = 0; i < MASCOTS.length; i++) if (MASCOTS[i].id === id) return MASCOTS[i];
    return MASCOTS[0];
  }
  /* Хэндл — социальное имя студента: животное-маскот + стабильный номер */
  function handleFor(p) {
    if (!p) return { animal: 'енот', num: 1, text: 'енот #1' };
    var m = mascotById(p.mascotId);
    var num = p.handleNum || (hash(p.id || p.name || 'x') % 99) + 1;
    return { animal: m.animal, num: num, text: m.animal + ' #' + num };
  }

  /* ----------------------------- Трайбы ----------------------------- */
  var TRIBES = [
    { id: 'tribe-packet', name: 'Трайб «Пакет»', glyph: 'PKT' },
    { id: 'tribe-frame', name: 'Трайб «Кадр»', glyph: 'FRM' },
    { id: 'tribe-route', name: 'Трайб «Маршрут»', glyph: 'RTE' },
    { id: 'tribe-socket', name: 'Трайб «Сокет»', glyph: 'SKT' }
  ];
  function tribeFor(group) { return TRIBES[hash(group || 'ИС-21') % TRIBES.length]; }


  /* ----------------------------- Профиль и журнал ----------------------------- */
  function getProfile() { return read(KEYS.profile, null); }
  function ensureProfile(name, group) {
    var p = getProfile();
    if (p && p.name && p.group) return p;
    var id = uid('stu');
    var m = MASCOTS[hash(group || name || id) % MASCOTS.length];
    p = {
      id: id, name: name, group: group,
      createdAt: new Date().toISOString(), savedAt: new Date().toISOString(),
      tribeId: tribeFor(group).id,
      mascotId: m.id, handleNum: (hash(id) % 99) + 1
    };
    write(KEYS.profile, p);
    var prp = prpMap();
    prp[id] = INITIAL_PRP;
    write(KEYS.prp, prp);
    return p;
  }
  function updateProfile(patch) {
    var p = getProfile() || {};
    Object.assign(p, patch, { savedAt: new Date().toISOString() });
    if (patch.group) p.tribeId = tribeFor(patch.group).id;
    write(KEYS.profile, p);
    return p;
  }
  function setMascot(mascotId) {
    var p = getProfile();
    if (!p || !mascotById(mascotId)) return p;
    p.mascotId = mascotId;
    p.savedAt = new Date().toISOString();
    write(KEYS.profile, p);
    return p;
  }
  function publicStudent(p) {
    if (!p) return p;
    var h = handleFor(p);
    return {
      id: p.id, name: p.name, group: p.group, tribeId: p.tribeId || null,
      mascotId: p.mascotId || 'raccoon', handle: h.text, handleNum: h.num
    };
  }

  function ledger() { return read(KEYS.ledger, []); }
  function totals(profileId) {
    var xp = 0, coins = 0;
    ledger().forEach(function (e) {
      if (e && e.profileId === profileId) {
        xp += Number.isFinite(Number(e.xp)) ? Number(e.xp) : 0;
        coins += Number.isFinite(Number(e.coins)) ? Number(e.coins) : 0;
      }
    });
    return { xp: xp, coins: coins, level: levelOf(xp) };
  }
  function award(profileId, type, dedupKey, extra) {
    /* Произвольные xp/coins в extra (ордера, возвраты, командные бонусы)
       переопределяют каталог: так траты и возвраты остаются в общем журнале. */
    var spec = (extra && (typeof extra.xp === 'number' || typeof extra.coins === 'number'))
      ? { xp: extra.xp || 0, coins: extra.coins || 0, note: extra.note || 'начисление' }
      : AWARDS[type];
    if (!spec) throw new Error('неизвестная награда ' + type);
    var log = ledger();
    if (dedupKey && log.some(function (e) { return e.profileId === profileId && e.dedupKey === dedupKey; })) {
      return { duplicated: true };
    }
    var event = Object.assign({
      id: uid('xp'), profileId: profileId, at: new Date().toISOString(),
      type: type, xp: spec.xp, coins: spec.coins, note: spec.note, dedupKey: dedupKey || null
    }, extra || {});
    log.push(event);
    write(KEYS.ledger, log);
    return { duplicated: false, event: event };
  }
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
    return award(profileId, 'login', 'login:' + day);
  }

  /* ----------------------------- PRP · очки взаимных проверок -----------------------------
     Каждому новичку — 5 PRP. Сдача работы на взаимную проверку стоит 1 PRP,
     проверка чужой работы приносит 1 PRP: помогать коллегам напрямую выгодно,
     а бесконечно заказывать рецензии нельзя. В офлайне баланс не блокирует сдачу. */
  var INITIAL_PRP = 5;
  var PRP_CAP = 20;
  function prpMap() { return read(KEYS.prp, {}); }
  function prpBalance(profileId) {
    var m = prpMap();
    return typeof m[profileId] === 'number' ? m[profileId] : 0;
  }
  function earnPrp(profileId, n, reason) {
    var m = prpMap();
    m[profileId] = Math.min(PRP_CAP, (m[profileId] || 0) + (n || 1));
    write(KEYS.prp, m);
    return { balance: m[profileId], reason: reason || 'проверка работы коллеги' };
  }
  function spendPrp(profileId, reason) {
    var m = prpMap();
    var before = m[profileId] || 0;
    m[profileId] = Math.max(0, before - 1);
    write(KEYS.prp, m);
    return { balance: m[profileId], charged: before > 0, reason: reason || 'работа выставлена на взаимную проверку' };
  }

  /* ----------------------------- Работы студентов ----------------------------- */
  function submissions() { return read(KEYS.submissions, []); }
  /* Демо-данные разработки в боевой системе не принимаем ниоткуда */
  function isDemoRecord(x) {
    if (!x || typeof x !== 'object') return false;
    if (x.demo === true) return true;
    var ids = [x.id, x.student && x.student.id, x.reviewer && x.reviewer.id, x.reviewee && x.reviewee.id].filter(Boolean);
    return ids.some(function (v) { return /^demo(-|_)/i.test(String(v)); });
  }

  function addSubmission(s) {
    if (isDemoRecord(s)) return submissions();
    var list = submissions();
    if (list.some(function (x) { return x.id === s.id; })) return list;
    list.push(s);
    write(KEYS.submissions, list);
    return list;
  }
  function bestSubmission(profileId, standId) {
    var best = null;
    submissions().forEach(function (s) {
      if (s.student.id === profileId && s.standId === standId && (!best || (s.result.score || 0) > (best.result.score || 0))) best = s;
    });
    return best;
  }

  /* Компактный код работы для пересылки в чате/почте (без файлов) */
  function b64encodeUnicode(str) {
    return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64decodeUnicode(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return decodeURIComponent(escape(atob(str)));
  }
  function encodeSubmission(s) { return 'ITS-LAB1.' + b64encodeUnicode(JSON.stringify(s)); }
  function decodeSubmission(code) {
    code = String(code).trim();
    if (code.indexOf('ITS-LAB1.') !== 0) throw new Error('код работы должен начинаться с ITS-LAB1.');
    var obj = JSON.parse(b64decodeUnicode(code.slice(9)));
    if (!obj || obj.schema !== 'stands-submission/2' || !obj.student || !obj.standId || !obj.submittedAt) {
      throw new Error('структура кода не соответствует контракту stands-submission/2');
    }
    if (obj.result != null) {
      if (typeof obj.result !== 'object' || Array.isArray(obj.result)) {
        throw new Error('поле result в коде работы должно быть объектом');
      }
      ['score', 'passed', 'total'].forEach(function (k) {
        if (obj.result[k] != null && (typeof obj.result[k] !== 'number' || !isFinite(obj.result[k]))) {
          throw new Error('поле result.' + k + ' в коде работы должно быть числом');
        }
      });
    }
    return obj;
  }

  /* ----------------------------- Взаимные оценки ----------------------------- */
  var REVIEW_CRITERIA = ['config', 'completeness', 'journal', 'communication'];
  function isValidReview(r) {
    if (!r || typeof r !== 'object') return false;
    var s = r.scores;
    if (!s || typeof s !== 'object' || Array.isArray(s)) return false;
    return REVIEW_CRITERIA.every(function (k) {
      return s[k] != null && typeof s[k] === 'number' && isFinite(s[k]) && s[k] >= 1 && s[k] <= 5;
    });
  }
  function reviews() { return read(KEYS.reviews, []); }
  function addReview(r) {
    if (isDemoRecord(r)) return reviews();
    var list = reviews();
    r.id = r.id || uid('rev');
    r.createdAt = r.createdAt || new Date().toISOString();
    list.push(r);
    write(KEYS.reviews, list);
    if (r.kind === 'peer' && r.reviewer && r.reviewer.id) {
      earnPrp(r.reviewer.id, 1, 'взаимная проверка работы ' + r.submissionId);
      /* Командная связность: проверил коллегу своего трайба — +1 PRP сверху.
         Помогать своим напрямую выгоднее, знания остаются внутри команды. */
      var sameTribe = r.reviewer.group && r.reviewee && r.reviewee.group &&
        tribeFor(r.reviewer.group).id === tribeFor(r.reviewee.group).id;
      if (sameTribe && r.reviewer.id !== (r.reviewee && r.reviewee.id)) {
        earnPrp(r.reviewer.id, 1, 'бонус трайба: проверил коллегу по команде');
      }
    }
    return r;
  }
  function reviewsFor(submissionId) {
    return reviews().filter(function (r) { return r.submissionId === submissionId; });
  }
  function reviewsBy(profileId) {
    return reviews().filter(function (r) { return r.reviewer.id === profileId; });
  }
  /* Импорт уже готовой рецензии (из кода ITS-REV1 или файла): без начисления PRP,
     т.к. очки получает рецензент на своей машине в момент написания. */
  function importReview(r) {
    if (!isValidReview(r)) throw new Error('рецензия не принята: нужны четыре числовые оценки 1–5');
    var list = reviews();
    if (r.id && list.some(function (x) { return x.id === r.id; })) return { duplicated: true };
    r.id = r.id || uid('rev');
    r.createdAt = r.createdAt || new Date().toISOString();
    list.push(r);
    write(KEYS.reviews, list);
    return { duplicated: false, review: r };
  }

  /* Код рецензии: проверяющий отправляет его автору работы в любом мессенджере,
     автор вставляет код у себя на стенде — рецензия подхватывается без сервера. */
  function encodeReview(r) { return 'ITS-REV1.' + b64encodeUnicode(JSON.stringify(r)); }
  function decodeReview(code) {
    code = String(code).trim();
    if (code.indexOf('ITS-REV1.') !== 0) throw new Error('код рецензии должен начинаться с ITS-REV1.');
    var obj = JSON.parse(b64decodeUnicode(code.slice(9)));
    if (!obj || obj.schema !== 'league-review/1' || !obj.submissionId || !obj.reviewer || !obj.reviewee ||
        !obj.scores || !obj.comment) {
      throw new Error('структура кода не соответствует контракту league-review/1');
    }
    if (!isValidReview(obj)) throw new Error('в коде рецензии неполные оценки: нужны четыре числа 1–5');
    return obj;
  }

  var RUDE = /дурак|туп|плох|ужас|ненавиж|отстой|fail|дно|бездар/i;
  var KIND = /молод|хорош|отлич|супер|спасибо|понрав|аккурат|верно|успеш|рекоменд|пожалуйста/i;

  /* Рейтинг проверяющего: четыре качества взаимной оценки */
  function reviewerRating(profileId) {
    var mine = reviewsBy(profileId);
    if (!mine.length) return null;
    var fair = [], kindness = [], engagement = [], punctuality = [];
    mine.forEach(function (r) {
      var sub = submissions().filter(function (s) { return s.id === r.submissionId; })[0];
      var peerAvg = (r.scores.config + r.scores.completeness + r.scores.journal + r.scores.communication) / 4;
      if (sub && sub.result && typeof sub.result.score === 'number') {
        var ciScore = (sub.result.score / 100) * 5;            // CI-истина в шкале 1..5
        fair.push(Math.max(0, 100 - Math.abs(peerAvg - ciScore) * 25));
      }
      var comment = String(r.comment || '');
      var k = 70;
      if (KIND.test(comment)) k += 15;
      if (RUDE.test(comment)) k -= 40;
      if (comment.length > 120) k += 10;
      kindness.push(Math.max(0, Math.min(100, k)));
      var e = 40 + Math.min(40, comment.length / 4) + (Object.keys(r.scores).length === 4 ? 20 : 0);
      engagement.push(Math.min(100, e));
      if (sub) {
        var hours = (new Date(r.createdAt) - new Date(sub.submittedAt)) / 36e5;
        punctuality.push(hours < 1 ? 100 : hours < 6 ? 90 : hours < 24 ? 75 : hours < 72 ? 60 : 45);
      }
    });
    var avg = function (a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : 70; };
    var dims = {
      fairness: avg(fair),
      kindness: avg(kindness),
      engagement: avg(engagement),
      punctuality: avg(punctuality)
    };
    dims.overall = Math.round((dims.fairness + dims.kindness + dims.engagement + dims.punctuality) / 4);
    dims.count = mine.length;
    return dims;
  }

  function reviewerLeaderboard() {
    var ids = {};
    reviews().forEach(function (r) { ids[r.reviewer.id] = r.reviewer; });
    return Object.keys(ids).map(function (id) {
      var rating = reviewerRating(id);
      return { reviewer: ids[id], rating: rating };
    }).filter(function (x) { return x.rating; }).sort(function (a, b) { return b.rating.overall - a.rating.overall; });
  }

  /* ----------------------------- Presence (кто онлайн) ----------------------------- */
  function presence() { return read(KEYS.presence, {}); }
  function heartbeat(profile, standId) {
    var map = presence();
    map[profile.id] = {
      id: profile.id, name: profile.name, group: profile.group, tribeId: profile.tribeId,
      mascotId: profile.mascotId || 'raccoon', handle: handleFor(profile).text,
      standId: standId || null, lastSeen: new Date().toISOString()
    };
    var cutoff = Date.now() - 7 * 864e5;
    Object.keys(map).forEach(function (id) { if (new Date(map[id].lastSeen).getTime() < cutoff) delete map[id]; });
    write(KEYS.presence, map);
    return map;
  }
  function listPresence(onlineWindowMs) {
    var now = Date.now(), window = onlineWindowMs || 45000;
    return Object.keys(presence()).map(function (id) {
      var p = presence()[id];
      return Object.assign({}, p, { online: now - new Date(p.lastSeen).getTime() <= window });
    }).filter(function (p) { return !isDemoRecord(p); })
      .sort(function (a, b) { return new Date(b.lastSeen) - new Date(a.lastSeen); });
  }

  /* ----------------------------- Мастерство навыков (ФГОС) ----------------------------- */
  function standMastery(profileId, standId) {
    var best = bestSubmission(profileId, standId);
    if (!best) return { percent: 0, signals: {} };
    var r = best.result || {}, quiz = best.quiz || {}, auto = best.autotests || {};
    var score = r.score || 0;
    var quizBonus = quiz.done && quiz.correct === Object.keys(quiz.answers || {}).length ? 10 : 0;
    var autoBonus = auto.total && auto.passed === auto.total ? 10 : 0;
    return {
      percent: Math.min(100, Math.round(score * 0.8 + quizBonus + autoBonus)),
      signals: { checks: r.passed + '/' + r.total, quiz: quiz.done ? quiz.correct + '/' + Object.keys(quiz.answers || {}).length : '—', autotests: auto.total ? auto.passed + '/' + auto.total : '—' },
      submissionId: best.id
    };
  }
  function skillsMatrix(profileId) {
    if (!FGOS) return [];
    var rows = {};
    Object.keys(FGOS.STANDS).forEach(function (standId) {
      var spec = FGOS.STANDS[standId], mastery = standMastery(profileId, standId);
      spec.pk.forEach(function (code) {
        if (!rows[code]) rows[code] = { code: code, title: (FGOS.byCode(code) || {}).title || '', percents: [], stands: [] };
        rows[code].percents.push(mastery.percent);
        rows[code].stands.push(standId);
      });
    });
    return Object.keys(rows).map(function (code) {
      var row = rows[code];
      row.percent = Math.round(row.percents.reduce(function (a, b) { return a + b; }, 0) / row.percents.length);
      delete row.percents;
      return row;
    }).sort(function (a, b) { return a.code.localeCompare(b.code); });
  }

  /* ----------------------------- Достижения (бейджи) -----------------------------
     Вычисляются из реальных данных, ничего отдельно не храним — честность и простота.
     Иконки — глифы спрайта assets/icons.svg; эмодзи из интерфейса убраны. */
  function achIcon(name) {
    return '<svg class="ui-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#' + name + '"></use></svg>';
  }
  var ACHIEVEMENTS = [
    { id: 'first-login', icon: achIcon('sunrise'), title: 'Первый день в Сетевой лаборатории', desc: 'войти на стенды впервые' },
    { id: 'first-submit', icon: achIcon('upload'), title: 'Боевое крещение', desc: 'сдать первую лабораторную' },
    { id: 'stand-ready', icon: achIcon('award'), title: 'Идеальная настройка', desc: 'пройти стенд на 100%' },
    { id: 'autotests-master', icon: achIcon('robot'), title: 'Повелитель автотестов', desc: '8 из 8 автотестов на стенде' },
    { id: 'quiz-perfect', icon: achIcon('brain'), title: 'Эрудит', desc: 'контрольный тест без единой ошибки' },
    { id: 'both-stands', icon: achIcon('map'), title: 'Покоритель двух квестов', desc: 'сдать оба доступных стенда' },
    { id: 'first-review', icon: achIcon('doc-check'), title: 'Первое ревью', desc: 'проверить работу однокурсника' },
    { id: 'reviewer-5', icon: achIcon('star'), title: 'Опытный проверяющий', desc: 'оставить 5 взаимных оценок' },
    { id: 'fair-reviewer', icon: achIcon('scales'), title: 'Справедливый глаз', desc: 'рейтинг справедливости не ниже 85' },
    { id: 'kind-reviewer', icon: achIcon('message'), title: 'Доброе слово', desc: 'рейтинг доброжелательности не ниже 85' },
    { id: 'prp-rich', icon: achIcon('coin'), title: 'Капитал доверия', desc: 'накопить 8 PRP проверками коллег' },
    { id: 'tribe-mentor', icon: achIcon('shield'), title: 'Наставник трайба', desc: 'три ревью коллегам своего трайба' },
    { id: 'early-bird', icon: achIcon('clock'), title: 'Ранняя пташка', desc: 'начать работу до 9:00' },
    { id: 'streak-3', icon: achIcon('flame'), title: 'На три дня', desc: 'заходить на стенды три разных дня' },
    { id: 'streak-7', icon: achIcon('bolt'), title: 'Неделя силы', desc: 'заходить на стенды семь разных дней' },
    { id: 'level-3', icon: achIcon('cap'), title: 'Администратор сети', desc: 'достичь третьего уровня' }
  ];
  function achievements(profileId) {
    var log = ledger().filter(function (e) { return e.profileId === profileId; });
    var has = function (type) { return log.some(function (e) { return e.type === type; }); };
    var mySubs = submissions().filter(function (s) { return s.student.id === profileId; });
    var myReviews = reviewsBy(profileId);
    var rating = reviewerRating(profileId);
    var standsDone = {};
    mySubs.forEach(function (s) { standsDone[s.standId] = true; });
    var loginDays = {};
    log.filter(function (e) { return e.type === 'login'; }).forEach(function (e) { loginDays[e.at.slice(0, 10)] = true; });
    var early = log.some(function (e) { return new Date(e.at).getHours() < 9; });
    var checks = {
      'first-login': log.some(function (e) { return e.type === 'login'; }),
      'first-submit': has('submit'),
      'stand-ready': has('standReady'),
      'autotests-master': has('autotests'),
      'quiz-perfect': has('quizPerfect'),
      'both-stands': Object.keys(standsDone).length >= 2,
      'first-review': myReviews.length >= 1,
      'reviewer-5': myReviews.length >= 5,
      'fair-reviewer': !!rating && rating.fairness >= 85,
      'kind-reviewer': !!rating && rating.kindness >= 85,
      'prp-rich': prpBalance(profileId) >= 8,
      'early-bird': early,
      'streak-3': Object.keys(loginDays).length >= 3,
      'streak-7': Object.keys(loginDays).length >= 7,
      'level-3': totals(profileId).level.level >= 3
    };
    /* Наставничество: ревью коллегам своего трайба (сам себе не считается) */
    var mentorReviews = 0;
    myReviews.forEach(function (r) {
      if (r.reviewer && r.reviewee && r.reviewer.group && r.reviewee.group &&
          r.reviewer.id !== r.reviewee.id &&
          tribeFor(r.reviewer.group).id === tribeFor(r.reviewee.group).id) mentorReviews++;
    });
    checks['tribe-mentor'] = mentorReviews >= 3;
    return ACHIEVEMENTS.map(function (a) {
      return Object.assign({}, a, { unlocked: !!checks[a.id] });
    });
  }

  /* ----------------------------- Биржа привилегий -----------------------------
     Неткоины тратятся на реальные учебные привилегии. Студент создаёт ордер
     (claim): монеты списываются в общий журнал, ордер уезжает преподавателю
     внутри бандла и подтверждается публикацией стенда лиги. Отклонённый ордер
     студент возвращает себе кнопкой — журнал снова честный. */
  var REWARDS = {
    'hint':        { coins: 25,  title: 'Подсказка преподавателя',    note: 'одна наводящая подсказка во время проверки работы' },
    'board-pass':  { coins: 30,  title: 'Час без доски',              note: 'освобождение от ответа у доски на одном занятии' },
    'deadline':    { coins: 35,  title: 'Личный дедлайн +1 день',     note: 'перенос личного срока сдачи на один день' },
    'point-wipe':  { coins: 40,  title: 'Не ставить точку',           note: 'аннулирование одного замечания («точки») в журнале' },
    'rescue':      { coins: 60,  title: 'Спасательная круглая',       note: 'пересдача двойки без журнальной записи' },
    'topic-first': { coins: 80,  title: 'Первый выбор темы',          note: 'право первым выбрать тему проекта или работы' },
    'grade-plus':  { coins: 150, title: '+1 балл к четвертной',       note: 'прибавка один балл к оценке за период' }
  };
  function claims() { return read(KEYS.claims, []); }
  function myClaims(profileId) {
    return claims().filter(function (c) { return c.profileId === profileId; });
  }
  function createClaim(profileId, rewardId) {
    var reward = REWARDS[rewardId];
    if (!reward) throw new Error('неизвестная награда: ' + rewardId);
    var profile = getProfile();
    var mine = myClaims(profileId);
    if (mine.some(function (c) { return c.rewardId === rewardId && c.status === 'local'; })) {
      throw new Error('ордер на «' + reward.title + '» уже ждёт подтверждения');
    }
    var balance = totals(profileId).coins;
    if (balance < reward.coins) {
      throw new Error('не хватает неткоинов: нужно ' + reward.coins + ' ◈, на счету ' + balance + ' ◈');
    }
    var claim = {
      id: uid('clm'), profileId: profileId, rewardId: rewardId,
      handle: handleFor(profile).text, status: 'local',
      at: new Date().toISOString()
    };
    write(KEYS.claims, claims().concat([claim]));
    award(profileId, 'rewardSpend', null, {
      xp: 0, coins: -reward.coins,
      note: 'ордер №' + claim.id.slice(-4) + ': ' + reward.title
    });
    return claim;
  }
  /* Отмена до решения преподавателя: «передумал» — монеты возвращаются,
     в публичном стенде отменённый ордер не участвует. */
  function cancelClaim(claimId) {
    var list = claims();
    var claim = null;
    list.forEach(function (c) { if (c.id === claimId) claim = c; });
    if (!claim) throw new Error('ордер не найден');
    if (claim.status !== 'local') throw new Error('отменить можно только ордер, который ещё ждёт подтверждения');
    var reward = REWARDS[claim.rewardId];
    claim.status = 'cancelled';
    write(KEYS.claims, list);
    award(claim.profileId, 'rewardRefund', null, {
      xp: 0, coins: reward ? reward.coins : 0,
      note: 'отмена ордера №' + claim.id.slice(-4)
    });
    return { refunded: true };
  }
  /* Возврат монет после отклонения преподавателем. */
  function refundClaim(claimId) {
    var list = claims();
    var claim = null;
    list.forEach(function (c) { if (c.id === claimId) claim = c; });
    if (!claim) throw new Error('ордер не найден');
    if (claim.status === 'refunded') return { duplicated: true };
    if (claim.status !== 'rejected') throw new Error('вернуть монеты можно только по отклонённому ордеру');
    var reward = REWARDS[claim.rewardId];
    claim.status = 'refunded';
    write(KEYS.claims, list);
    award(claim.profileId, 'rewardRefund', null, {
      xp: 0, coins: reward ? reward.coins : 0,
      note: 'возврат по ордеру №' + claim.id.slice(-4)
    });
    return { refunded: true };
  }
  function setClaimStatus(claimId, status) {
    var list = claims();
    var found = false;
    list.forEach(function (c) { if (c.id === claimId) { c.status = status; c.decidedAt = new Date().toISOString(); found = true; } });
    if (found) write(KEYS.claims, list);
    return found;
  }

  /* ----------------------------- Трайбы: состав и таблица ----------------------------- */
  /* Ростер собирается только из реальных следов: свой профиль, авторы работ,
     участники рецензий, presence-сessions. Никаких искусственных студентов. */
  function roster() {
    var people = {};
    function add(s) {
      if (!s || !s.id || !s.name || isDemoRecord(s)) return;
      if (!people[s.id]) people[s.id] = { id: s.id, name: s.name, group: s.group, tribeId: s.tribeId, handle: s.handle };
    }
    var p = getProfile();
    if (p && p.name) add(Object.assign({}, p, { handle: handleFor(p).text }));
    submissions().forEach(function (s) { add(s.student); });
    reviews().forEach(function (r) { add(r.reviewer); add(r.reviewee); });
    Object.keys(presence()).forEach(function (id) { add(presence()[id]); });
    return Object.keys(people).map(function (k) { return people[k]; });
  }
  function tribeStandings() {
    var log = ledger();
    var byTribe = {};
    TRIBES.forEach(function (t) { byTribe[t.id] = { tribe: t, xp: 0, coins: 0, members: 0, works: 0 }; });
    roster().forEach(function (person) {
      if (!byTribe[person.tribeId]) return;
      byTribe[person.tribeId].members++;
      log.forEach(function (e) {
        if (e.profileId !== person.id) return;
        byTribe[person.tribeId].xp += e.xp || 0;
        byTribe[person.tribeId].coins += e.coins || 0;
      });
      byTribe[person.tribeId].works += submissions().filter(function (s) { return s.student.id === person.id; }).length;
    });
    return Object.keys(byTribe).map(function (id) { return byTribe[id]; }).sort(function (a, b) { return b.xp - a.xp; });
  }

  /* ----------------------------- Стенд лиги (публичный снапшот) -----------------------------
     Обезличенная сводка для публикации в репозиторий: только хэндлы, трайбы и числа.
     Преподаватель собирает её из импортированных бандлов и публикует одной кнопкой;
     студенты читают без токена — общий рейтинг виден всем и живёт на GitHub. */
  function standingsSnapshot(period) {
    var members = roster().map(function (person) {
      var t = totals(person.id);
      return {
        handle: person.handle || (handleFor(person).text),
        tribeId: person.tribeId || null,
        xp: t.xp, coins: t.coins, level: t.level.level,
        prp: prpBalance(person.id),
        works: submissions().filter(function (s) { return s.student.id === person.id; }).length,
        reviews: reviewsBy(person.id).length
      };
    }).sort(function (a, b) { return b.xp - a.xp; });
    var tribes = tribeStandings().map(function (row) {
      return { id: row.tribe.id, name: row.tribe.name, xp: row.xp, coins: row.coins, members: row.members, works: row.works };
    });
    var totalXp = 0, totalCoins = 0;
    members.forEach(function (m) { totalXp += m.xp; totalCoins += m.coins; });
    return {
      schema: 'standings/1',
      generatedAt: new Date().toISOString(),
      period: period || (new Date().getFullYear() + ' · ' + (Math.floor(new Date().getMonth() / 3) + 1) + '-й квартал'),
      setpolis: { members: members, tribes: tribes },
      claims: claims().filter(function (c) { return c.status !== 'cancelled'; }).map(function (c) {
        return { id: c.id, handle: c.handle, rewardId: c.rewardId, status: c.status, at: c.at };
      }),
      totals: { xp: totalXp, coins: totalCoins, works: submissions().length, reviews: reviews().length }
    };
  }

  /* ----------------------------- Бандлы обмена между устройствами ----------------------------- */
  function exportBundle() {
    return {
      schema: 'league-bundle/3',
      exportedAt: new Date().toISOString(),
      profile: getProfile(),
      submissions: submissions(),
      reviews: reviews(),
      presence: presence(),
      prp: prpMap(),
      ledger: ledger(),
      claims: claims()
    };
  }
  function importBundle(bundle) {
    if (!bundle || !/^league-bundle\/[123]$/.test(bundle.schema)) {
      throw new Error('ожидался league-bundle/1, /2 или /3');
    }
    var report = { submissions: 0, reviews: 0, presence: 0, ledger: 0, prp: 0, claims: 0 };
    (bundle.submissions || []).forEach(function (s) {
      var before = submissions().length;
      addSubmission(s);
      if (submissions().length > before) report.submissions++;
    });
    var rv = reviews();
    (bundle.reviews || []).forEach(function (r) { if (!rv.some(function (x) { return x.id === r.id; })) { rv.push(r); report.reviews++; } });
    write(KEYS.reviews, rv);
    var pm = presence();
    Object.keys(bundle.presence || {}).forEach(function (id) { if (!pm[id]) { pm[id] = bundle.presence[id]; report.presence++; } });
    write(KEYS.presence, pm);
    var lg = ledger();
    (bundle.ledger || []).forEach(function (e) {
      if (!e || typeof e !== 'object' || !e.id || typeof e.profileId !== 'string') return;
      if (e.xp != null && !Number.isFinite(Number(e.xp))) return;
      if (e.coins != null && !Number.isFinite(Number(e.coins))) return;
      var xp = e.xp == null ? 0 : Number(e.xp);
      var coins = e.coins == null ? 0 : Number(e.coins);
      if (!Number.isFinite(xp) || !Number.isFinite(coins)) return;
      if (!lg.some(function (x) { return x && x.id === e.id; })) {
        lg.push(Object.assign({}, e, { xp: xp, coins: coins }));
        report.ledger++;
      }
    });
    write(KEYS.ledger, lg);
    if (bundle.schema === 'league-bundle/2' && bundle.prp) {
      var m = prpMap();
      Object.keys(bundle.prp).forEach(function (id) {
        if (typeof m[id] !== 'number') { m[id] = bundle.prp[id]; report.prp++; }
      });
      write(KEYS.prp, m);
    }
    /* Ордера на награды: v3. Слияние по id — статус преподавателя старше
       локального, поэтому чужие решения не затирают свои. */
    (bundle.claims || []).forEach(function (c) {
      if (!c || !c.id || !c.rewardId) return;
      var list = claims();
      var known = null;
      list.forEach(function (x) { if (x.id === c.id) known = x; });
      if (!known) { list.push(c); report.claims++; }
      else if ((c.decidedAt || '') > (known.decidedAt || '') && known.status === 'local') {
        known.status = c.status; known.decidedAt = c.decidedAt || known.decidedAt;
      }
      write(KEYS.claims, list);
    });
    return report;
  }

  function resetAll() {
    Object.keys(KEYS).forEach(function (k) { storage.removeItem(KEYS[k]); });
  }

  return {
    KEYS: KEYS,
    REPO_CONFIG: REPO_CONFIG,
    AWARDS: AWARDS,
    LEVELS: LEVELS,
    TRIBES: TRIBES,
    MASCOTS: MASCOTS,
    INITIAL_PRP: INITIAL_PRP,
    PRP_CAP: PRP_CAP,
    levelOf: levelOf,
    tribeFor: tribeFor,
    mascotById: mascotById,
    handleFor: handleFor,
    setMascot: setMascot,
    publicStudent: publicStudent,
    getProfile: getProfile,
    ensureProfile: ensureProfile,
    updateProfile: updateProfile,
    prpBalance: prpBalance,
    earnPrp: earnPrp,
    spendPrp: spendPrp,
    ledger: ledger,
    totals: totals,
    award: award,
    dailyLogin: dailyLogin, loginStreak: loginStreak,
    submissions: submissions,
    addSubmission: addSubmission,
    bestSubmission: bestSubmission,
    encodeSubmission: encodeSubmission,
    decodeSubmission: decodeSubmission,
    reviews: reviews,
    isValidReview: isValidReview,
    addReview: addReview,
    importReview: importReview,
    encodeReview: encodeReview,
    decodeReview: decodeReview,
    reviewsFor: reviewsFor,
    reviewsBy: reviewsBy,
    reviewerRating: reviewerRating,
    reviewerLeaderboard: reviewerLeaderboard,
    heartbeat: heartbeat,
    listPresence: listPresence,
    standMastery: standMastery,
    skillsMatrix: skillsMatrix,
    achievements: achievements,
    roster: roster,
    tribeStandings: tribeStandings,
    standingsSnapshot: standingsSnapshot,
    REWARDS: REWARDS,
    claims: claims,
    myClaims: myClaims,
    createClaim: createClaim,
    cancelClaim: cancelClaim,
    refundClaim: refundClaim,
    setClaimStatus: setClaimStatus,
    exportBundle: exportBundle,
    importBundle: importBundle,
    resetAll: resetAll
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
   LAB KIT · движок лабораторных работ практики ПМ.01
   Страница лабораторной — статический HTML со встроенным JSON (#lab-data).
   Движок рисует бриф, теорию, справочник команд (Cisco/Linux), чек-лист задач,
   ситуационную задачу, контрольный тест и блок рефлексии. Прогресс хранится
   в localStorage, завершённая работа превращается в stands-submission/2 и
   попадает в общий прогресс лиги (XP, квесты, матрица навыков). Без сервера.
   ========================================================================== */
(function () {
  'use strict';

  var $ = window.DOMKIT.$;  // общий хелпер: dom-kit.js
  var esc = window.DOMKIT.esc;  // единое экранирование: dom-kit.js
  function nowISO() { return new Date().toISOString(); }
  function uid() { return 'lab-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }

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
    if (window && window.console) console.error('[lab-kit] ' + name + ':', err);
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
      a.href = 'setpolis.html?return=' + encodeURIComponent(file);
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
    var node = $('lab-data');
    if (!node || typeof LEAGUE === 'undefined') return;
    var cfg;
    try { cfg = JSON.parse(node.textContent); }
    catch (e) { showBootError('данные лабораторной', e); return; }

    /* Фазы цикла «Понять → Сделать → Проверить → Разобрать»: старые спринты (1–5)
       схлопнуты в четыре фазы. id и href работ не менялись. */
    var SPRINT_TO_PHASE = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
    var PHASE_TITLE = { 1: 'Понять', 2: 'Сделать', 3: 'Проверить', 4: 'Разобрать' };
    function phaseOf(sprint) { return SPRINT_TO_PHASE[sprint] || 1; }

    /* Без профиля страница остаётся читаемой: текст работы уже свёрстан
       статически (scripts/build-lab-static.js), интерактив подключается после
       входа, а прогресс появляется в кабинете. Раньше здесь стоял location.href
       на кабинет — и читатель из поиска оказывался на другой странице вместо
       лабораторной, а робот видел редирект вместо контента. */
    var profile = LEAGUE.getProfile();
    var readOnly = !profile || !profile.name;
    /* Режим чтения: статический текст работы остаётся на странице, а интерактив
       (прогресс, тест, сдача) не дублирует его сверху вторым экземпляром. */
    if (readOnly) { revealReadOnly(); return; }
    var fpName = $('fp-name'), fpGroup = $('fp-group');
    if (fpName) fpName.textContent = profile.name;
    if (fpGroup) fpGroup.textContent = LEAGUE.handleFor ? LEAGUE.handleFor(profile).text : (profile.group || '');

    /* presence-пульс: студент виден в лиге на этой лабораторной.
       Сбой presence не должен убивать рендер всей лабораторной. */
    try {
      (function startPresence() {
        var beat = function () { LEAGUE.heartbeat(profile, cfg.id); };
        beat();
        setInterval(beat, 15000);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) beat(); });
        window.addEventListener('beforeunload', beat);
      })();
    } catch (e) { if (window && window.console) console.warn('[lab-kit] presence:', e); }

    try {
    var key = 'labkit:' + cfg.id;
    var state = STORE.get(key, { tasks: {}, quiz: { answers: {}, done: false, correct: 0 }, reflection: {}, finished: false });
    if (!state.tasks) state.tasks = {};
    if (!state.quiz) state.quiz = { answers: {}, done: false, correct: 0 };
    if (!state.reflection) state.reflection = {};
    var submitting = false;

    function save() { if (!STORE.set(key, state)) warnStorage(); }

    /* ----------------------------- Шапка-прогресс ----------------------------- */
    function renderProgress() {
      var total = cfg.tasks.length;
      var done = cfg.tasks.filter(function (t) { return state.tasks[t.id]; }).length;
      var pct = Math.round(done / total * 100);
      var bar = $('lk-progress-bar');
      if (bar) bar.style.setProperty('--p', pct / 100);
      var label = $('lk-progress-label');
      if (label) label.textContent = done + ' из ' + total + ' задач · ' + pct + '%';
      var chip = $('lk-sprint-chip');
      if (chip) { var ph = phaseOf(cfg.sprint); chip.textContent = 'фаза ' + ph + ' · ' + PHASE_TITLE[ph]; }
      return { done: done, total: total, pct: pct };
    }

    /* ----------------------------- Бриф с маскотом ----------------------------- */
    function briefHtml() {
      var svg = window.MASCOTS ? MASCOTS.svg(cfg.mascot || 'fox', { size: 56, floating: true }) : '';
      return '<section class="lab-panel lab-brief">' +
        '<div class="mc-speech">' +
          '<div class="mc-speech-avatar">' + svg + '</div>' +
          '<div class="mc-bubble">' +
            '<p class="mc-who">' + esc(cfg.who || 'Куратор практики') + '</p>' +
            '<p class="mc-text">' + cfg.story + '</p>' +
          '</div>' +
        '</div>' +
      '</section>';
    }

    /* ----------------------------- Теория ----------------------------- */
    function theoryHtml() {
      if (!cfg.theory || !cfg.theory.length) return '';
      return '<section class="lab-panel" id="lk-theory"><div class="lp-head"><h2>теория и опорные конспекты</h2>' +
        '<span class="flat-badge">индивидуально</span></div><div class="lp-body lab-theory">' +
        cfg.theory.map(function (b, i) {
          return '<article class="theory-block">' +
            '<h3><span class="theory-num">' + String(i + 1).padStart(2, '0') + '</span> ' + esc(b.h) + '</h3>' +
            '<p>' + b.p + '</p>' +
            (b.code ? '<pre class="lab-codeblock"><code>' + esc(b.code) + '</code></pre>' : '') +
            (b.note ? '<p class="lab-note"><svg class="ui-icon" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#flag"></use></svg> ' + esc(b.note) + '</p>' : '') +
          '</article>';
        }).join('') +
      '</div></section>';
    }

    /* ----------------------------- Справочник команд ----------------------------- */
    function commandsHtml() {
      if (!cfg.commands || !cfg.commands.length) return '';
      return '<section class="lab-panel" id="lk-commands"><div class="lp-head"><span>шпаргалка команд</span>' +
        '<span class="flat-badge is-run">Cisco · Linux</span></div><div class="lp-body">' +
        '<div class="cmd-duo">' +
          '<div class="cmd-col"><h4>Cisco IOS / Packet Tracer</h4>' +
            cfg.commands.map(function (c) {
              return '<div class="cmd-row"><code>' + esc(c.cisco || '—') + '</code><span>' + esc(c.what) + '</span></div>';
            }).join('') +
          '</div>' +
          '<div class="cmd-col"><h4>ALT Linux / FRR</h4>' +
            cfg.commands.map(function (c) {
              return '<div class="cmd-row"><code>' + esc(c.linux || '—') + '</code><span>' + esc(c.what) + '</span></div>';
            }).join('') +
          '</div>' +
        '</div></div></section>';
    }

    /* ----------------------------- Чек-лист задач ----------------------------- */
    function tasksHtml() {
      return '<section class="lab-panel" id="lk-tasks"><div class="lp-head"><span>бэклог задач лабораторной</span>' +
        '<span class="flat-badge" id="lk-task-chip"></span></div><div class="lp-body">' +
        '<p class="admin-hint">Отмечайте задачу только после того, как реально выполнили её на оборудовании, в Packet Tracer или на виртуальной машине. Честность прогресса — главное правило практики.</p>' +
        '<div class="task-list">' +
        cfg.tasks.map(function (t, i) {
          var on = !!state.tasks[t.id];
          return '<label class="task-item' + (on ? ' is-done' : '') + '">' +
            '<input type="checkbox" data-task="' + esc(t.id) + '"' + (on ? ' checked' : '') + '>' +
            '<span class="task-body"><span class="task-title"><span class="task-num">' + String(i + 1).padStart(2, '0') + '</span> ' + esc(t.text) + '</span>' +
            (t.hint ? '<span class="task-hint">' + esc(t.hint) + '</span>' : '') +
            '</span></label>';
        }).join('') +
        '</div></div></section>';
    }

    /* ----------------------------- Ситуационная задача ----------------------------- */
    function situationalHtml() {
      if (!cfg.situational) return '';
      return '<section class="lab-panel" id="lk-situational"><div class="lp-head"><span>ситуационная задача · кейс</span>' +
        '<span class="flat-badge is-soon">мозговой штурм</span></div><div class="lp-body">' +
        '<p>' + cfg.situational.text + '</p>' +
        (cfg.situational.deliverables ? '<ul class="submit-channels">' +
          cfg.situational.deliverables.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' : '') +
        '<textarea class="flat-input lab-solution" id="lk-solution" rows="4" placeholder="Зафиксируйте решение: команды, схему, выводы — это часть вашей сдачи">' + esc(state.solution || '') + '</textarea>' +
        '</div></section>';
    }

    /* ----------------------------- Контрольный тест ----------------------------- */
    function quizHtml() {
      if (!cfg.quiz || !cfg.quiz.length) return '';
      return '<section class="lab-panel" id="lk-quiz"><div class="lp-head"><span>контрольный тест · ' + cfg.quiz.length + ' вопросов</span>' +
        '<span class="flat-badge">самопроверка</span></div><div class="lp-body"><div id="lk-quiz-box"></div></div></section>';
    }

    function renderQuiz() {
      var box = $('lk-quiz-box');
      if (!box) return;
      box.innerHTML = cfg.quiz.map(function (item, qi) {
        var opts = item.options.map(function (opt, oi) {
          var cls = 'q-opt';
          if (state.quiz.done) {
            if (oi === item.answer) cls += ' is-ok';
            else if (state.quiz.answers[qi] === oi) cls += ' is-bad';
          }
          return '<label class="' + cls + '"><input type="radio" name="lkq' + qi + '" value="' + oi + '"' +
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
        return '<div class="q-item"><p class="q-title"><span class="q-num">' + String(qi + 1).padStart(2, '0') + '</span> ' + esc(item.q) + '</p>' +
          '<div class="q-opts">' + opts + '</div>' + verdict + explain + '</div>';
      }).join('') +
      '<div class="q-actions"><button class="btn btn--secondary btn--sm" type="button" id="lk-quiz-check"' + (state.quiz.done ? ' hidden' : '') + '>проверить ответы</button>' +
      '<button class="btn btn--ghost btn--sm" type="button" id="lk-quiz-reset"' + (state.quiz.done ? '' : ' hidden') + '>пройти заново</button>' +
      '<span class="q-score" id="lk-quiz-score" role="status"></span></div>';

      box.querySelectorAll('input[type="radio"]').forEach(function (radio) {
        radio.addEventListener('change', function () {
          var qi = Number(radio.closest('.q-item').querySelector('.q-num').textContent) - 1;
          state.quiz.answers[qi] = Number(radio.value);
          save();
        });
      });
      $('lk-quiz-check').addEventListener('click', function () {
        var correct = 0;
        cfg.quiz.forEach(function (item, qi) { if (state.quiz.answers[qi] === item.answer) correct++; });
        state.quiz.correct = correct;
        state.quiz.done = true;
        save(); renderQuiz(); setQuizScore(); syncFinishBtn(computeScore(renderProgress()));
      });
      $('lk-quiz-reset').addEventListener('click', function () {
        state.quiz = { answers: {}, done: false, correct: 0 };
        save(); renderQuiz(); setQuizScore(); syncFinishBtn(computeScore(renderProgress()));
      });
      setQuizScore();
    }
    function setQuizScore() {
      var el = $('lk-quiz-score');
      if (!el) return;
      el.textContent = state.quiz.done
        ? 'результат: ' + state.quiz.correct + '/' + cfg.quiz.length + (state.quiz.correct === cfg.quiz.length ? ' · все верно' : '')
        : 'ответьте на все вопросы';
      el.className = 'q-score' + (state.quiz.done && state.quiz.correct === cfg.quiz.length ? ' is-ok' : state.quiz.done ? ' is-bad' : '');
    }

    /* ----------------------------- Рефлексия ----------------------------- */
    function reflectionHtml() {
      if (!cfg.reflection || !cfg.reflection.length) return '';
      return '<section class="lab-panel" id="lk-reflection"><div class="lp-head"><span>рефлексия · ван-он-ван с собой</span>' +
        '<span class="flat-badge is-run">2 минуты</span></div><div class="lp-body">' +
        '<p class="admin-hint">Короткая рефлексия после практики закрепляет результат лучше повторного чтения. Ответы видны только вам.</p>' +
        cfg.reflection.map(function (q, i) {
          return '<div class="reflect-item"><label for="lk-rf' + i + '">' + esc(q) + '</label>' +
            '<textarea class="flat-input" id="lk-rf' + i + '" rows="2" data-rf="' + i + '">' + esc(state.reflection[i] || '') + '</textarea></div>';
        }).join('') +
        '<div class="plus-minus"><div><strong>плюсы</strong><textarea class="flat-input" rows="2" data-rf="plus" placeholder="что получилось хорошо">' + esc(state.reflection.plus || '') + '</textarea></div>' +
        '<div><strong>минусы · точки роста</strong><textarea class="flat-input" rows="2" data-rf="minus" placeholder="что улучшить в следующий раз">' + esc(state.reflection.minus || '') + '</textarea></div></div>' +
        '</div></section>';
    }

    /* ----------------------------- Сдача ----------------------------- */
    var LAB_ORDER = ['lab-ios-basics', 'lab-alt-basics', 'lab-ip-subnet', 'lab-cabling', 'switch-ovs',
      'lab-vlan-cisco', 'lab-intervlan', 'lab-static-cisco', 'lab-frr', 'lab-nat-firewall',
      'dhcp-alt', 'lab-ssh-sudo', 'lab-dns-bind', 'lab-netdoc', 'lab-final'];
    function labHref(id) {
      return (id === 'switch-ovs' || id === 'dhcp-alt' ? id + '.html' : id + '.html');
    }
    function labNavHtml() {
      var idx = LAB_ORDER.indexOf(cfg.id);
      var prev = idx > 0 ? LAB_ORDER[idx - 1] : null;
      var next = idx >= 0 && idx < LAB_ORDER.length - 1 ? LAB_ORDER[idx + 1] : null;
      var out = '<nav class="lab-nav" aria-label="Соседние работы">';
      if (prev) out += '<a class="btn btn--ghost btn--sm" href="' + labHref(prev) + '">← Предыдущая работа</a>';
      if (next) out += '<a class="btn btn--ghost btn--sm" href="' + labHref(next) + '">Следующая работа →</a>';
      out += '<a class="btn btn--ghost btn--sm" href="setpolis.html#cab-quests">К роадмапу</a></nav>';
      return out;
    }
    function finishHtml() {
      var idx = LAB_ORDER.indexOf(cfg.id);
      var next = idx >= 0 && idx < LAB_ORDER.length - 1 ? LAB_ORDER[idx + 1] : null;
      var links = next
        ? '<a class="btn btn--secondary btn--sm" href="' + labHref(next) + '">Следующая работа →</a> <a class="btn btn--ghost btn--sm" href="setpolis.html#cab-quests">Вернуться к роадмапу</a>'
        : '<a class="btn btn--secondary btn--sm" href="setpolis.html#cab-quests">Вернуться к роадмапу</a> <a class="btn btn--ghost btn--sm" href="league.html">Посмотреть лигу</a>';
      return '<section class="lab-panel lab-finish" id="lk-finish"><div class="lp-body finish-body">' +
        '<p class="admin-hint">Сдача засчитается, когда отмечены все задачи и пройден тест. Результат уйдёт в вашу историю и повлияет на уровень, неткоины и матрицу навыков.</p>' +
        '<button class="btn btn--secondary btn--sm" id="lk-finish-btn" type="button">сдать лабораторную ↓</button>' +
        '<p class="lab-finish-msg" id="lk-finish-msg" role="status"></p>' +
        '<p class="lab-finish-next" id="lk-finish-next">' + links + '</p>' +
        '</div></section>';
    }

    function computeScore(progress) {
      var taskPart = progress.total ? progress.done / progress.total * 70 : 0;
      var quizPart = cfg.quiz && cfg.quiz.length ? (state.quiz.correct / cfg.quiz.length) * 30 : 30;
      return Math.round(taskPart + quizPart);
    }

    function syncFinishBtn(score) {
      var btn0 = $('lk-finish-btn');
      if (!btn0) return;
      if (submitting) { btn0.disabled = true; btn0.textContent = 'отправляю…'; return; }
      if (score >= 100 && state.finished) { btn0.disabled = true; btn0.textContent = 'сдано на 100% ✓'; }
      else if (state.finished) { btn0.disabled = false; btn0.textContent = 'обновить сдачу ↻'; }
      else { btn0.disabled = false; btn0.textContent = 'сдать лабораторную ↓'; }
    }

    function finishSignature(score) {
      var rf = {};
      Object.keys(state.reflection || {}).sort().forEach(function (k) { rf[k] = state.reflection[k]; });
      return JSON.stringify([
        score,
        cfg.tasks.map(function (t) { return !!state.tasks[t.id]; }),
        state.quiz.done ? state.quiz.correct : null,
        state.quiz.answers || {},
        state.solution || '',
        rf
      ]);
    }

    function bindFinish(progress) {
      var btn = $('lk-finish-btn');
      if (!btn) return;
      btn.addEventListener('click', function () {
        if (submitting) return;
        var p = renderProgress();
        var missing = p.total - p.done;
        if (missing > 0) { $('lk-finish-msg').textContent = 'Осталось задач: ' + missing + ' — отметьте выполненные в бэклоге.'; return; }
        if (cfg.quiz && cfg.quiz.length && !state.quiz.done) { $('lk-finish-msg').textContent = 'Сначала пройдите контрольный тест.'; return; }
        var score = computeScore(p);
        var signature = finishSignature(score);
        if (state.finished && state.lastSignature === signature) {
          $('lk-finish-msg').textContent = 'С прошлой сдачи ничего не изменилось: отметки, тест и решение те же. Внесите изменения и отправьте доработку заново.';
          return;
        }
        submitting = true;
        syncFinishBtn(score);
        try {
          var checks = cfg.tasks.map(function (t) { return { id: t.id, ok: !!state.tasks[t.id], title: t.text, hint: t.hint || '' }; });
          var submission = {
            id: uid(),
            schema: 'stands-submission/2',
            standId: cfg.id,
            standTitle: cfg.title,
            student: LEAGUE.publicStudent(profile),
            startedAt: state.startedAt || nowISO(),
            updatedAt: nowISO(),
            submittedAt: nowISO(),
            result: { passed: p.done, total: p.total, score: score, ready: score >= 95 },
            checks: checks,
            config: state.solution || '',
            terminalLog: [],
            actionLog: [{ t: nowISO(), type: 'labkit', msg: 'лабораторная сдана через lab-kit, score ' + score }],
            quiz: state.quiz.done ? { answers: state.quiz.answers, done: true, correct: state.quiz.correct } : null,
            autotests: null,
            skills: window.FGOS && FGOS.STANDS[cfg.id] ? { pk: FGOS.STANDS[cfg.id].pk, ok: FGOS.STANDS[cfg.id].ok } : null,
            os: { historyCount: 0, leases: 0 },
            reflection: state.reflection
          };
          LEAGUE.addSubmission(submission);
          /* submit начисляется за каждую новую сдачу (итерации — тоже работа),
             standReady и quizPerfect защищены дедуп-ключами внутри LEAGUE.award */
          LEAGUE.award(profile.id, 'submit', 'submit:' + cfg.id + ':' + Date.now().toString(36), { standId: cfg.id });
          if (submission.result.ready) LEAGUE.award(profile.id, 'standReady', 'ready:' + cfg.id, { standId: cfg.id });
          if (cfg.quiz && state.quiz.correct === cfg.quiz.length) LEAGUE.award(profile.id, 'quizPerfect', 'quiz:' + cfg.id, { standId: cfg.id });
          state.finished = true; state.lastScore = score; state.lastSignature = signature; save();
          $('lk-finish-msg').innerHTML = '✓ Работа сдана на <strong>' + score + '%</strong>. Запись появилась в лиге и в истории ваших работ. ' +
            'Коллеги смогут проверить её по коду ITS-LAB1 в кабинете.';
        } catch (e) {
          if (window && window.console) console.error('[lab-kit] submit:', e);
          $('lk-finish-msg').textContent = 'Не удалось сохранить сдачу — попробуйте ещё раз.';
        } finally {
          submitting = false;
          syncFinishBtn(computeScore(renderProgress()));
        }
      });
    }

    /* ----------------------------- Сборка страницы ----------------------------- */
    var root = $('lab-root');
    root.innerHTML =
      '<div class="lk-progress-strip"><div class="xp-bar"><i id="lk-progress-bar" data-ws-value="0"></i></div>' +
        '<span class="xp-meta" id="lk-progress-label">—</span>' +
        '<span class="flat-badge is-run" id="lk-sprint-chip"></span></div>' +
      briefHtml() + theoryHtml() + commandsHtml() + tasksHtml() + situationalHtml() + quizHtml() + reflectionHtml() + finishHtml() + labNavHtml();
    dropStatic();

    root.querySelectorAll('input[type="checkbox"][data-task]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        state.tasks[cb.dataset.task] = cb.checked;
        cb.closest('.task-item').classList.toggle('is-done', cb.checked);
        save(); syncFinishBtn(computeScore(renderProgress()));
      });
    });
    var solution = $('lk-solution');
    if (solution) solution.addEventListener('input', function () { state.solution = solution.value; save(); });
    root.querySelectorAll('textarea[data-rf]').forEach(function (ta) {
      ta.addEventListener('input', function () { state.reflection[ta.dataset.rf] = ta.value; save(); });
    });

    if (!state.startedAt) { state.startedAt = nowISO(); save(); }
    renderProgress();
    renderQuiz();
    bindFinish(renderProgress());
    syncFinishBtn(computeScore(renderProgress()));
    if (state.finished) {
      if ($('lk-finish-msg')) $('lk-finish-msg').innerHTML = '✓ Работа уже сдана. Можете дополнить конспект и пройти тест заново — прогресс сохраняется, доработку можно отправить повторно.';
    }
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
