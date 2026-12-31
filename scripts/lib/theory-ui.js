'use strict';
const shellHn = require('./shell-hn');
const { esc, escAttr, truncate } = require('./theory-markdown');

const DIRECTIONS = {
  seti: {
    key: 'seti', name: 'Сетевая лаборатория', tone: 'steel',
    label: 'Сеть изнутри',
    kicker: 'пространство · сеть изнутри',
    intro: 'Адресация, коммутация, маршрутизация, службы и документирование сети.',
    lede: 'Восемь тем о сети изнутри: от 32 бит IPv4 и VLAN до маршрутизации, DHCP, DNS, SSH и проекта ЛВС. В каждой теме — определение, как работает, пример с числами, частые ошибки, история и источники.',
    description: 'Восемь тем о сети изнутри: адресация и подсети, коммутация и VLAN, маршрутизация, DHCP, DNS, SSH и проект ЛВС.',
    practice: '/stands/setpolis.html', practiceLabel: 'Практика Сетевой лаборатории'
  },
  ofis: {
    key: 'ofis', name: 'Офисная лаборатория', tone: 'clay',
    label: 'Документы и данные',
    kicker: 'пространство · рабочее место',
    intro: 'Документы, таблицы, графики, презентации, схемы, базы данных и простой сайт.',
    lede: 'Десять тем о цифровом рабочем месте: от стилей и оглавления в Word до таблиц, диаграмм, презентаций, баз данных и своего сайта. С примерами, таблицами и проверкой понимания.',
    description: 'Десять тем о цифровом рабочем месте: документы и стили, таблицы, диаграммы, презентации, схемы, базы данных и свой сайт.',
    practice: '/stands/office/index.html', practiceLabel: 'Практика Офисной лаборатории'
  },
  ops: {
    key: 'ops', name: 'Серверная лаборатория', tone: 'plum',
    label: 'Эксплуатация и дежурства',
    kicker: 'пространство · эксплуатация',
    intro: 'Серверы, домен, сервисы, мониторинг, резерв, журналы и инциденты.',
    lede: 'Шестнадцать тем об эксплуатации: ALT Server и Windows Server, домен и Samba, DNS и NTP, NFS, веб-стек, удалённый доступ, мониторинг, резервное копирование и запуск сервиса под ключ.',
    description: 'Шестнадцать тем об эксплуатации: ALT Server и Windows Server, домен и Samba, DNS и NTP, NFS, веб-стек, мониторинг, резерв и запуск сервиса.',
    practice: '/stands/ops/index.html', practiceLabel: 'Практика Серверной лаборатории'
  },
  ai: {
    key: 'ai', name: 'ИИ-лаборатория', tone: 'olive',
    label: 'Код, данные и модели',
    kicker: 'ИИ-лаборатория · 3 модуля',
    intro: 'Вызов модели, экран, тестирование, данные, SQL, обучение, интеграция и промпты.',
    lede: 'Восемь треков ИИ-лаборатории: контракт вызова модели, экран с состояниями, тестирование, база данных, SQL, обучение и оценка, интеграция и промпты с визуализацией.',
    description: 'Восемь треков ИИ-лаборатории: вызов модели, экран с состояниями, тестирование, база данных, SQL, обучение, интеграция и промпты.',
    practice: '/stands/ai/index.html', practiceLabel: 'Практика ИИ-лаборатории'
  }
};

const ORDER = ['seti', 'ofis', 'ops', 'ai'];

const PRACTICE = {
  seti: [
    '/stands/lab-ip-subnet.html', '/stands/lab-vlan-cisco.html', '/stands/lab-static-cisco.html',
    '/stands/dhcp-alt.html', '/stands/lab-ssh-sudo.html', '/stands/lab-nat-firewall.html',
    '/stands/lab-netdoc.html', '/stands/lab-cabling.html'
  ],
  ofis: [
    '/stands/office/office-docs.html', '/stands/office/office-scan.html', '/stands/office/office-sheets.html',
    '/stands/office/office-charts.html', '/stands/office/office-slides.html', '/stands/office/office-animation.html',
    '/stands/office/office-draw.html', '/stands/office/office-db.html', '/stands/office/office-monitor.html',
    '/stands/office/office-web.html'
  ],
  ops: [
    '/stands/ops/ops-install-alt.html', '/stands/ops/ops-install-win.html', '/stands/ops/ops-inventory.html',
    '/stands/ops/ops-samba-ad.html', '/stands/ops/ops-win-ad.html', '/stands/ops/ops-domain-join.html',
    '/stands/ops/ops-dns-time.html', '/stands/ops/ops-files.html', '/stands/ops/ops-web.html',
    '/stands/ops/ops-remote.html', '/stands/ops/ops-monitor.html', '/stands/ops/ops-backup.html',
    '/stands/ops/ops-log-audit.html', '/stands/ops/ops-net-tshoot.html', '/stands/ops/ops-security-change.html',
    '/stands/ops/ops-final.html'
  ],
  ai: [
    '/stands/ai/m01-01.html', '/stands/ai/m01-02.html', '/stands/ai/m01-03.html',
    '/stands/ai/m02-01.html', '/stands/ai/m02-02.html', '/stands/ai/m03-01.html',
    '/stands/ai/m03-02.html', '/stands/ai/m03-03.html'
  ]
};

const AI_MODULES = { 'ПМ.01': 'Код для ИИ', 'ПМ.02': 'Данные и БД', 'ПМ.03': 'Модели' };

const DIR_ART = {
  seti: '<svg viewBox="0 0 320 126" aria-hidden="true" focusable="false"><rect x="24" y="28" width="72" height="58" rx="12" fill="currentColor" fill-opacity=".08"/><path d="M40 48 H80 M40 62 H72 M40 76 H62"/><rect x="124" y="38" width="72" height="44" rx="10"/><rect x="224" y="24" width="72" height="72" rx="12"/><path d="M96 56 H124 M196 60 H224"/><circle cx="160" cy="60" r="8" fill="currentColor"/><circle cx="260" cy="60" r="10" fill="currentColor"/></svg>',
  ofis: '<svg viewBox="0 0 320 126" aria-hidden="true" focusable="false"><rect x="30" y="22" width="112" height="82" rx="10" fill="currentColor" fill-opacity=".08"/><path d="M48 42 H124 M48 58 H112 M48 74 H96"/><rect x="170" y="28" width="118" height="34" rx="8"/><rect x="170" y="70" width="50" height="34" rx="8"/><rect x="236" y="70" width="52" height="34" rx="8"/><path d="M190 84 H220 M256 84 H288"/></svg>',
  ops: '<svg viewBox="0 0 320 126" aria-hidden="true" focusable="false"><rect x="42" y="22" width="72" height="82" rx="10" fill="currentColor" fill-opacity=".08"/><rect x="128" y="22" width="72" height="82" rx="10"/><rect x="214" y="22" width="64" height="82" rx="10"/><path d="M58 42 H98 M58 58 H90 M144 42 H184 M144 58 H176 M230 42 H262 M230 58 H254"/><circle cx="78" cy="86" r="5" fill="currentColor"/><circle cx="164" cy="86" r="5" fill="currentColor"/><circle cx="246" cy="86" r="5" fill="currentColor"/></svg>',
  ai: '<svg viewBox="0 0 320 126" aria-hidden="true" focusable="false"><rect x="116" y="24" width="88" height="78" rx="14" fill="currentColor" fill-opacity=".08"/><circle cx="160" cy="63" r="15"/><path d="M160 32 V24 M160 94 V102 M124 63 H106 M196 63 H214 M134 37 L122 28 M186 37 L198 28 M134 89 L122 98 M186 89 L198 98"/><circle cx="52" cy="34" r="6" fill="currentColor"/><circle cx="44" cy="94" r="6"/><circle cx="272" cy="34" r="6"/><circle cx="278" cy="94" r="6" fill="currentColor"/><path d="M64 40 C86 44 96 52 106 59 M58 88 C82 84 94 76 106 68 M256 40 C236 44 226 52 214 59 M262 88 C238 84 226 76 214 68"/></svg>'
};

const STEP_ICONS = {
  why: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 8 V12 M12 15.5 V16"/></svg>',
  how: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 7 H19 M5 12 H19 M5 17 H13"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12 L10 17 L19 7"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 11 A8 8 0 0 1 18 6 M20 13 A8 8 0 0 1 6 18"/><path d="M18 3 V6 H15 M6 21 V18 H9"/></svg>'
};

function head({ title, description }) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light dark">
<script>(function(){try{var s=localStorage.getItem("itsliventsev-theme"),t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");var m=document.querySelector("meta[name=theme-color]");if(m)m.setAttribute("content","#000000");}}catch(e){}})();</script>
<title>${esc(title)}</title>
<meta name="description" content="${escAttr(description)}">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="preload" href="/assets/fonts/golos-text-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/unbounded-cyrillic-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/home-v19.css">
<link rel="stylesheet" href="/assets/explainers.css">
<link rel="stylesheet" href="/assets/global-search.css">
<!-- SEO:AUTO:START --><!-- SEO:AUTO:END -->
</head>`;
}

function footer() {
  return shellHn.footerHtml({ bottom: '<span>© 2026 itsliventsev · теория</span>' });
}

function shell({ title, description, bodyClass, active, content }) {
  return `${head({ title, description })}
<body class="${bodyClass}">
<a class="hn-skip" href="#content">перейти к содержанию</a>
${shellHn.headerHtml(active)}
${content}
${footer()}
<script src="/assets/home-v19.js" defer></script>
<script src="/assets/theory.js" defer></script>
<script src="/assets/sw-register.js" defer></script>
<script src="/assets/global-search.js" defer></script>
</body>
</html>
`;
}
function phaseParts(dir, phase) {
  if (dir === 'ai') return { num: phase, name: AI_MODULES[phase] || phase };
  const match = String(phase || '').match(/^(\d+)\s+(.+)$/);
  return match ? { num: match[1], name: match[2] } : { num: '', name: String(phase || 'Темы') };
}
function pageHero({ tone, crumbs, badge, title, lede, points = [], titleMark = '', actionsHtml = '', asideHtml = '' }) {
  const crumbHtml = crumbs.map((item, index) => {
    const sep = index ? '<span aria-hidden="true">/</span>' : '';
    return sep + (item.href ? `<a href="${escAttr(item.href)}">${esc(item.label)}</a>` : `<span aria-current="page">${esc(item.label)}</span>`);
  }).join('');
  const pointsHtml = points.length ? `<ul class="ex-hub-points" aria-label="Коротко о разделе">${points.map((point) => `<li>${esc(point)}</li>`).join('')}</ul>` : '';
  const pointsBlock = pointsHtml ? `\n    ${pointsHtml}` : '';
  const actionsBlock = actionsHtml ? `\n    ${actionsHtml}` : '';
  const h1 = titleMark ? `${esc(title)} <span class="ex-title-mark">${esc(titleMark)}</span>` : esc(title);
  const copy = `<nav class="hn-crumbs" aria-label="Хлебные крошки">${crumbHtml}</nav>
    <p class="hn-badge"><i aria-hidden="true"></i>${esc(badge)}</p>
    <h1 class="ex-title" id="ex-title">${h1}</h1>
    <p class="ex-lede">${esc(lede)}</p>${pointsBlock}${actionsBlock}`;
  if (asideHtml) {
    return `<section class="ex-hero ex-hero--media ex-tone--${tone} hn-band--surface" id="top" aria-labelledby="ex-title">
  <div class="hn-wrap">
    <div class="ex-hero-grid">
      <div class="ex-hero-copy">${copy}</div>
      <div class="ex-hero-aside">${asideHtml}</div>
    </div>
  </div>
</section>`;
  }
  return `<section class="ex-hero ex-tone--${tone} hn-band--surface" id="top" aria-labelledby="ex-title">
  <div class="hn-wrap">
    ${copy}
  </div>
</section>`;
}
function quizItem(question, index) {
  const id = 'q-' + index;
  const options = question.options.map((option) =>
    `<button class="btn btn--ghost btn--sm quiz-option ex-quiz-opt" type="button" data-ex-option="${escAttr(option)}">${esc(option)}</button>`
  ).join('');
  return `<div class="ex-quiz-item" data-ex-quiz-item data-ex-answer="${escAttr(question.answer)}" id="${id}">
  <p class="ex-quiz-q">${esc(question.q)}</p>
  <div class="ex-quiz-options" data-ex-options hidden role="group" aria-label="Варианты ответа">${options}</div>
  <p class="ex-quiz-feedback" data-ex-feedback aria-live="polite"></p>
  <details class="ex-qa ex-quiz-fallback"><summary>Показать ответ</summary><p>${esc(question.answer)}</p></details>
</div>`;
}
function gameBlock(topic) {
  if (!topic.gamePairs || topic.gamePairs.length < 2) return '';
  const pairs = topic.gamePairs.map((pair) =>
    `<span data-term="${escAttr(pair.term)}" data-value="${escAttr(pair.value)}"></span>`
  ).join('');
  return `<div class="ex-practice-block">
  <h3 class="ex-subhead">Сопоставьте понятия</h3>
  <div class="ex-game" data-ex-game hidden>
    <p class="ex-game-hint">Выберите термин, затем подходящее значение.</p>
    <div class="ex-game-cols">
      <div class="ex-game-col" data-ex-game-terms></div>
      <div class="ex-game-col" data-ex-game-values></div>
    </div>
    <p class="ex-game-status" data-ex-game-status aria-live="polite"></p>
  </div>
  <div data-ex-pairs hidden>${pairs}</div>
</div>`;
}
function selfExplainBlock(topic) {
  const id = 'ex-self-' + topic.id;
  return `<div class="ex-practice-block ex-self">
  <h3 class="ex-subhead">Объясните своими словами</h3>
  <label class="ex-label" for="${id}">Коротко объясните тему «${esc(topic.title)}» в 3 предложениях — без подсказок.</label>
  <textarea class="ex-textarea" id="${id}" rows="4" data-ex-self placeholder="Своими словами: что это, как работает и где используется…"></textarea>
  <p class="ex-save" data-ex-self-status aria-live="polite"></p>
</div>`;
}
function reviewBlock() {
  return `<div class="ex-practice-block ex-review" data-ex-review hidden>
  <h3 class="ex-subhead">Когда вернуться к теме</h3>
  <p class="ex-review-lead">Интервальное повторение: вернитесь к теме через 1, 3, 7 или 14 дней.</p>
  <div class="ex-review-actions">
    <button class="btn btn--ghost btn--sm ex-review-btn" type="button" data-ex-review-step="again">Повторить через 1 день</button>
    <button class="btn btn--ghost btn--sm ex-review-btn" type="button" data-ex-review-step="good">Знаю — дальше</button>
  </div>
  <p class="ex-review-status" data-ex-review-status aria-live="polite"></p>
</div>`;
}
function checklistBlock(topic) {
  if (!topic.checklist.length) return '';
  const items = topic.checklist.map((item, index) =>
    `<label class="ex-check"><input type="checkbox" data-ex-check="${index}"><span>${esc(item)}</span></label>`
  ).join('');
  return `<div class="ex-practice-block">
  <h3 class="ex-subhead">Чек-лист самопроверки</h3>
  <div class="ex-checklist" data-ex-checklist>${items}</div>
</div>`;
}
function practiceBlock(topic, quiz) {
  const blocks = [];
  if (quiz.length) {
    blocks.push(`<div class="ex-practice-block">
  <h3 class="ex-subhead">Проверьте себя</h3>
  <div class="ex-quiz">${quiz.map((question, index) => quizItem(question, 100 + index)).join('\n')}</div>
</div>`);
  }
  const game = gameBlock(topic);
  if (game) blocks.push(game);
  blocks.push(selfExplainBlock(topic));
  const checklist = checklistBlock(topic);
  if (checklist) blocks.push(checklist);
  blocks.push(reviewBlock());
  return `<section class="hn-panel ex-panel ex-practice" id="practice" aria-labelledby="h-practice">
  <p class="ex-eyebrow">закрепление</p>
  <h2 class="ex-panel-title" id="h-practice">Проверка и закрепление</h2>
  <p class="ex-practice-lead">Ответьте на вопросы, сопоставьте понятия, объясните тему своими словами и отметьте, когда к ней вернуться.</p>
  ${blocks.join('\n')}
</section>`;
}
function topicCard(topic, index) {
  const direction = DIRECTIONS[topic.dir];
  const { num, name } = phaseParts(topic.dir, topic.phase);
  const phaseText = num && !/^\d+$/.test(num) ? `${num} · ${name}` : name;
  const desc = truncate(topic.whyText, 150);
  const search = (topic.title + ' ' + desc + ' ' + topic.phase + ' ' + (AI_MODULES[topic.phase] || '')).toLowerCase();
  const media = topic.media || {};
  const marks = [];
  if (media.portrait || (media.figures && media.figures.length)) marks.push('<span class="ex-topic-mark">фото</span>');
  if (media.video) marks.push('<span class="ex-topic-mark">видео</span>');
  if (media.chart) marks.push('<span class="ex-topic-mark">график</span>');
  const marksHtml = marks.length ? `<span class="ex-topic-marks">${marks.join('')}</span>` : '';
  return `<a class="ex-topic-card ex-tone--${direction.tone}" href="/${escAttr(topic.path)}" data-ex-topic-card data-ex-topic="${escAttr(topic.id)}" data-ex-phase="${escAttr(topic.phase)}" data-ex-search="${escAttr(search)}">
  <span class="ex-topic-head">
    <span class="ex-topic-num" aria-hidden="true">${esc(topic.num)}</span>
    <span class="ex-topic-phase">${esc(phaseText)}</span>
    <span class="ex-topic-state" data-ex-status></span>
  </span>
  <strong class="ex-topic-title">${esc(topic.title)}</strong>
  <span class="ex-topic-desc">${esc(desc)}</span>
  <span class="ex-topic-meta"><span>≈ ${topic.readingMin} мин чтения</span><span>${topic.sourceCount || 1} ист.</span>${marksHtml}</span>
  <span class="ex-topic-more">Открыть тему <span aria-hidden="true">→</span></span>
</a>`;
}

module.exports = {
  DIRECTIONS, ORDER, PRACTICE, AI_MODULES, DIR_ART, STEP_ICONS,
  head, footer, shell, pageHero, quizItem, gameBlock, selfExplainBlock,
  reviewBlock, checklistBlock, practiceBlock, topicCard, phaseParts
};
