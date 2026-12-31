'use strict';
const { esc, escAttr, renderBlocks, truncate, completeSentences, stripTags } = require('./theory-markdown');
const {
  DIRECTIONS, ORDER, AI_MODULES, DIR_ART, STEP_ICONS,
  shell, pageHero, quizItem, practiceBlock, topicCard
} = require('./theory-ui');

function plural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}
function phaseTitle(dir, phase) {
  const label = phase || 'Темы';
  if (dir === 'ai' && AI_MODULES[phase]) return `${phase} · ${AI_MODULES[phase]}`;
  return label;
}
function sectionRank(id) {
  if (id === 'why') return 0;
  if (id === 'definition') return 1;
  if (id.startsWith('how')) return 2;
  if (id.startsWith('formulas')) return 3;
  if (id.startsWith('example')) return 4;
  if (id.startsWith('mistakes')) return 5;
  if (id.startsWith('history')) return 6;
  if (id.startsWith('people')) return 7;
  if (id.startsWith('sources')) return 9;
  return 8;
}
function sectionTitle(section) {
  if (section.id.startsWith('example')) return 'Пример с числами';
  if (section.id.startsWith('formulas')) return 'Формулы и числа';
  if (section.id.startsWith('people')) return 'Ключевые люди и стандарты';
  return section.title;
}
function sectionPanel(section) {
  let modifier = '';
  if (section.id === 'why') modifier = ' ex-panel--goal';
  else if (section.id.startsWith('example')) modifier = ' ex-panel--example';
  else if (section.id.startsWith('mistakes')) modifier = ' ex-panel--warning';
  else if (section.id.startsWith('sources')) modifier = ' ex-panel--sources';
  return `<section class="hn-panel ex-panel${modifier}" id="${escAttr(section.id)}" aria-labelledby="h-${escAttr(section.id)}">
  <h2 class="ex-panel-title" id="h-${escAttr(section.id)}">${esc(sectionTitle(section))}</h2>
  <div class="ex-prose prose">${renderBlocks(section.raw.join('\n'))}</div>
</section>`;
}
function pagerHtml(topic, direction, prev, next) {
  const pos = direction.topics.findIndex((item) => item.id === topic.id) + 1;
  const prevHtml = prev
    ? `<a class="ex-pager-link" href="/${escAttr(prev.path)}"><span class="ex-pager-k">← предыдущая тема</span><span class="ex-pager-t">${esc(prev.title)}</span></a>`
    : '<span class="ex-pager-link ex-pager-empty" aria-hidden="true"></span>';
  const nextHtml = next
    ? `<a class="ex-pager-link ex-pager-next" href="/${escAttr(next.path)}"><span class="ex-pager-k">следующая тема →</span><span class="ex-pager-t">${esc(next.title)}</span></a>`
    : '<span class="ex-pager-link ex-pager-empty" aria-hidden="true"></span>';
  return `<nav class="ex-pager" aria-label="Переход между темами">
  ${prevHtml}
  <a class="ex-pager-home" href="/explainers/${direction.key}/index.html"><span class="ex-pager-num">тема ${pos} из ${direction.topics.length}</span><span class="ex-pager-t">${esc(direction.name)}</span></a>
  ${nextHtml}
</nav>
<p class="ex-practice-cta"><a class="btn btn--ghost btn--sm" href="${escAttr(topic.practice || direction.practice)}">Практика по теме <span aria-hidden="true">→</span></a></p>`;
}

function plainDescription(lines) {
  const raw = stripTags((lines || []).join('\n'));
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line && !/^\|/.test(line) && !/^\s*(?:[-*+]|\d+\.)\s+/.test(line) && !/^#{1,6}\s/.test(line))
    .join(' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
function topicDescription(topic, direction) {
  let text = completeSentences(topic.whyText, 158) || '';
  if (text.length < 110) {
    const sections = (topic.sections || [])
      .filter((section) => section && !section.skipped && section.id !== 'why' && section.id !== 'check-table' && section.id !== 'sources')
      .slice()
      .sort((a, b) => sectionRank(a.id) - sectionRank(b.id));
    for (const section of sections) {
      const extra = plainDescription(section.raw);
      if (!extra) continue;
      const candidate = completeSentences((text + ' ' + extra).trim(), 158);
      if (candidate.length > text.length && candidate.length <= 158) text = candidate;
      if (text.length >= 110) break;
    }
    if (text.length < 110 && topic.title) {
      const candidate = completeSentences((text + ' Тема «' + topic.title + '».').trim(), 158);
      if (candidate.length > text.length) text = candidate;
    }
  }
  return (text || direction.description || completeSentences(direction.lede, 158) || truncate(direction.lede, 155)).replace(/\s+/g, ' ').trim();
}

function topicPage(topic, direction, prev, next) {
  const phaseText = phaseTitle(topic.dir, topic.phase);
  const heroLede = completeSentences(topic.whyText, 280) || truncate(topic.whyText, 280) || direction.lede;
  const description = topicDescription(topic, direction);
  const points = [];
  points.push(`≈ ${topic.readingMin} мин чтения`);
  if (topic.duration) points.push(`в программе — ${topic.duration}`);
  points.push(`${topic.sourceCount || 1} ${plural(topic.sourceCount || 1, 'источник', 'источника', 'источников')}`);
  points.push('проверено: декабрь 2026');
  const crumbs = [
    { label: 'Главная', href: '/' },
    { label: 'Теория', href: '/explainers/index.html' },
    { label: direction.name, href: `/explainers/${direction.key}/index.html` },
    { label: topic.title }
  ];
  const quiz = topic.quiz;
  const toc = [];
  const body = [];
  const visibleSections = topic.sections
    .map((section, index) => ({ section, index }))
    .filter(({ section }) => !section.skipped && !section.special && section.id !== 'check-table')
    .sort((a, b) => sectionRank(a.section.id) - sectionRank(b.section.id) || a.index - b.index)
    .map(({ section }) => section);
  for (const section of visibleSections) {
    toc.push({ id: section.id, title: sectionTitle(section) });
    body.push(sectionPanel(section));
  }
  body.push(practiceBlock(topic, quiz));
  toc.push({ id: 'practice', title: 'Проверка и закрепление' });
  const tocHtml = toc.map((item) =>
    `<a class="ex-toc-link" href="#${escAttr(item.id)}">${esc(item.title)}</a>`
  ).join('');
  const hero = pageHero({
    tone: direction.tone,
    crumbs,
    badge: `теория · ${direction.name} · ${phaseText}`,
    title: `${topic.title} — теория`,
    lede: heroLede,
    points
  });
  const content = `<main id="content" data-ex-topic="${escAttr(topic.id)}" data-ex-title="${escAttr(topic.title)}">
  <div class="ex-readbar" aria-hidden="true"><i data-ex-progress></i></div>
  ${hero}
  <section class="ex-section" aria-label="Материал темы">
    <div class="hn-wrap ex-theory-layout">
      <aside class="ex-toc" id="ex-toc" aria-label="Содержание темы">
        <p class="ex-eyebrow">содержание</p>
        <p class="ex-toc-progress"><span data-ex-progress-label>0%</span> прочитано</p>
        <nav class="ex-toc-nav" aria-label="Разделы темы">${tocHtml}</nav>
        <a class="ex-toc-top" href="#top">Наверх <span aria-hidden="true">↑</span></a>
        <button class="btn btn--ghost btn--sm ex-read-btn" type="button" data-ex-complete aria-pressed="false">Отметить изученной</button>
      </aside>
      <a class="ex-toc-float" href="#ex-toc">Содержание</a>
      <div class="ex-theory-main">
${body.join('\n')}
<nav class="ex-related" aria-label="Связанные работы">
  <h2 class="ex-related-title">Связанные работы</h2>
  <ul class="ex-related-list">
    ${(topic.relatedWorks || []).map((w) => `<li><a href="${escAttr(w.href)}">${esc(w.title)} <span aria-hidden="true">→</span></a></li>`).join('\n    ')}
  </ul>
</nav>
${pagerHtml(topic, direction, prev, next)}
      </div>
    </div>
  </section>
</main>`;
  return shell({
    title: `${topic.title} — теория`,
    description,
    bodyClass: `hn ex-page ex-tone--${direction.tone}`,
    active: { href: '/explainers/index.html', value: 'true' },
    content
  });
}
function directionPage(direction, topics) {
  const totalReading = topics.reduce((sum, topic) => sum + topic.readingMin, 0);
  const totalSources = topics.reduce((sum, topic) => sum + (topic.sourceCount || 1), 0);
  const crumbs = [
    { label: 'Главная', href: '/' },
    { label: 'Теория', href: '/explainers/index.html' },
    { label: direction.name }
  ];
  const phases = [];
  const byPhase = new Map();
  for (const topic of topics) {
    const key = topic.phase || 'Темы';
    if (!byPhase.has(key)) { byPhase.set(key, []); phases.push(key); }
    byPhase.get(key).push(topic);
  }
  const chips = [
    '<button class="hn-chip" type="button" data-ex-filter-chip="all" aria-pressed="true">Все</button>',
    ...phases.map((phase) => `<button class="hn-chip" type="button" data-ex-filter-chip="${escAttr(phase)}" aria-pressed="false">${esc(phaseTitle(direction.key, phase))}</button>`)
  ].join('');
  const groups = phases.map((phase, index) => {
    const groupTopics = byPhase.get(phase);
    return `<section class="ex-phase" data-ex-phase-group data-ex-phase="${escAttr(phase)}" aria-labelledby="phase-${direction.key}-${index}">
  <div class="ex-phase-head">
    <p class="ex-eyebrow">${esc(phaseTitle(direction.key, phase))}</p>
    <h2 class="ex-phase-title" id="phase-${direction.key}-${index}">${esc(phaseTitle(direction.key, phase))}</h2>
    <span class="ex-phase-count">${groupTopics.length} ${plural(groupTopics.length, 'тема', 'темы', 'тем')}</span>
  </div>
  <div class="ex-topic-grid">${groupTopics.map((topic) => topicCard(topic)).join('\n')}</div>
</section>`;
  }).join('\n');
  const hero = pageHero({
    tone: direction.tone,
    crumbs,
    badge: `теория · ${direction.name} · ${topics.length} ${plural(topics.length, 'тема', 'темы', 'тем')}`,
    title: `${direction.name}: ${direction.label}`,
    lede: direction.lede,
    points: [
      `${topics.length} ${plural(topics.length, 'тема', 'темы', 'тем')}`,
      `≈ ${totalReading} мин чтения`,
      `${totalSources} ${plural(totalSources, 'источник', 'источника', 'источников')}`
    ],
    actionsHtml: `<div class="ex-hero-actions"><a class="btn btn--primary btn--sm" href="${escAttr(direction.practice)}">${esc(direction.practiceLabel)} <span aria-hidden="true">→</span></a><a class="btn btn--ghost btn--sm" href="/explainers/index.html">Все направления</a></div>`
  });
  const content = `<main id="content" data-ex-hub="${escAttr(direction.key)}">
  ${hero}
  <section class="ex-section" aria-labelledby="topics-title">
    <div class="hn-wrap">
      <div class="ex-head">
        <div>
          <p class="ex-eyebrow">направление</p>
          <h2 class="ex-h2" id="topics-title">Темы направления</h2>
        </div>
        <a class="btn btn--ghost btn--sm" href="/explainers/index.html">К теории <span aria-hidden="true">→</span></a>
      </div>
      <div class="ex-toolbar" data-ex-filter>
        <div class="ex-field">
          <label class="ex-label" for="ex-filter-${direction.key}">Поиск по темам</label>
          <input class="ex-input" id="ex-filter-${direction.key}" type="search" placeholder="Название или тема" autocomplete="off" data-ex-filter-input>
        </div>
        <div class="ex-chips" role="group" aria-label="Фильтр по фазе">${chips}</div>
        <p class="ex-status" data-ex-filter-status role="status" aria-live="polite"></p>
      </div>
      ${groups}
      <p class="ex-empty" data-ex-filter-empty hidden>По этому запросу тем нет. Очистите поиск или выберите «Все».</p>
    </div>
  </section>
</main>`;
  return shell({
    title: `${direction.name} — теория · itsliventsev`,
    description: direction.description || completeSentences(direction.lede, 158) || truncate(direction.lede, 155),
    bodyClass: `hn ex-page ex-hub-page ex-tone--${direction.tone}`,
    active: { href: '/explainers/index.html', value: 'true' },
    content
  });
}
function hubPage(topics) {
  const totalReading = topics.reduce((sum, topic) => sum + topic.readingMin, 0);
  const totalSources = topics.reduce((sum, topic) => sum + (topic.sourceCount || 1), 0);
  const directionCards = ORDER.map((key, index) => {
    const direction = DIRECTIONS[key];
    const list = topics.filter((topic) => topic.dir === key);
    const phases = new Set(list.map((topic) => topic.phase)).size;
    const reading = list.reduce((sum, topic) => sum + topic.readingMin, 0);
    return `<a class="ex-dir-card ex-tone--${direction.tone}" href="/explainers/${key}/index.html">
  <span class="ex-dir-art" aria-hidden="true">${DIR_ART[key]}</span>
  <span class="ex-dir-top"><span class="ex-dir-num" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><span class="ex-dir-kicker">${esc(direction.kicker)}</span></span>
  <strong class="ex-dir-title">${esc(direction.name)}</strong>
  <span class="ex-dir-desc">${esc(truncate(direction.intro, 120))}</span>
  <span class="ex-dir-meta"><span>${list.length} ${plural(list.length, 'тема', 'темы', 'тем')}</span><span>${phases} ${key === 'ai' ? 'модуля' : 'фазы'}</span><span>≈ ${reading} мин</span></span>
  <span class="ex-dir-more">${key === 'ai' ? 'Открыть ИИ-лабораторию' : 'Открыть пространство'} <span aria-hidden="true">→</span></span>
</a>`;
  }).join('\n');
  const steps = [
    ['why', 'Зачем', 'Сначала — зачем тема нужна и где она используется на практике.'],
    ['how', 'Как работает', 'Определение, как работает, формулы, пример с числами и частые ошибки.'],
    ['check', 'Проверь себя', 'Вопросы в конце темы, сопоставление понятий, объяснение своими словами и чек-лист.'],
    ['repeat', 'Вернись к теме', 'Отметь изученное и запланируй повтор через 1, 3 и 7 дней.']
  ].map(([key, title, text], index) => `<article class="hn-panel ex-panel ex-step-card">
  <span class="hn-step-icon ex-step-icon" aria-hidden="true">${STEP_ICONS[key]}</span>
  <p class="ex-eyebrow">шаг ${String(index + 1).padStart(2, '0')}</p>
  <h3 class="ex-step-title">${esc(title)}</h3>
  <p class="ex-step-text">${esc(text)}</p>
</article>`).join('\n');
  const hero = pageHero({
    tone: 'steel',
    crumbs: [{ label: 'Главная', href: '/' }, { label: 'Теория' }],
    badge: `теория · ${topics.length} ${plural(topics.length, 'тема', 'темы', 'тем')} · 3 пространства и ИИ-лаборатория`,
    title: 'Теория, которая ведёт к',
    titleMark: 'практике',
    lede: `Три пространства и ИИ-лаборатория — ${topics.length} ${plural(topics.length, 'тема', 'темы', 'тем')}: Сетевая лаборатория, Офисная лаборатория, Серверная лаборатория и ИИ-лаборатория. В каждой теме — зачем, определение, как работает, формулы, пример с числами, частые ошибки, история, источники и одна проверка в конце. Отмечайте изученное и возвращайтесь к темам через 1, 3 и 7 дней.`,
    points: [
      `${topics.length} ${plural(topics.length, 'тема', 'темы', 'тем')} по трём пространствам и ИИ-лаборатории`,
      `${totalSources} ${plural(totalSources, 'источник', 'источника', 'источников')}`,
      `≈ ${totalReading} мин чтения`
    ],
    actionsHtml: '<div class="ex-hero-actions"><a class="btn btn--primary btn--sm" href="/explainers/seti/index.html">Начать с сетей <span aria-hidden="true">→</span></a><a class="btn btn--ghost btn--sm" href="/stands/index.html">Перейти к практике</a></div>'
  });
  const content = `<main id="content" data-ex-hub="main">
  ${hero}
  <section class="ex-section" aria-labelledby="directions-title">
    <div class="hn-wrap">
      <div class="ex-head">
        <div>
          <p class="ex-eyebrow">3 пространства и ИИ-лаборатория</p>
          <h2 class="ex-h2" id="directions-title">С чего начать</h2>
        </div>
        <a class="btn btn--ghost btn--sm" href="/stands/index.html">Вся практика <span aria-hidden="true">→</span></a>
      </div>
      <div class="ex-hub-grid">${directionCards}</div>
    </div>
  </section>
  <section class="ex-section" aria-labelledby="how-title">
    <div class="hn-wrap">
      <div class="ex-head">
        <div>
          <p class="ex-eyebrow">как устроена теория</p>
          <h2 class="ex-h2" id="how-title">От мотивации — к проверке</h2>
        </div>
      </div>
      <div class="ex-steps-grid">${steps}</div>
    </div>
  </section>
  <section class="ex-section" aria-labelledby="review-title">
    <div class="hn-wrap">
      <div class="hn-panel ex-panel ex-due" data-ex-due>
        <p class="ex-eyebrow">повторение</p>
        <h2 class="ex-panel-title" id="review-title">Что вернуть в память</h2>
        <p class="ex-due-lead" data-ex-due-text>Отмечайте изученные темы — здесь появится список тех, что пора повторить.</p>
        <ul class="ex-due-list" data-ex-due-list></ul>
      </div>
    </div>
  </section>
</main>`;
  return shell({
    title: 'Теория — концепты и объяснения · itsliventsev',
    description: `Теория по трём пространствам и ИИ-лаборатории: ${topics.length} темы с примерами, разбором ошибок, проверкой и источниками — сети, офис, эксплуатация и ИИ.`,
    bodyClass: 'hn ex-page ex-hub-page ex-tone--steel',
    active: { href: '/explainers/index.html', value: 'page' },
    content
  });
}
function redirectPage() {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light dark">
<title>Теория переехала · itsliventsev</title>
<meta name="description" content="Раздел теории переехал на страницу /explainers/index.html.">
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="https://itsliventsev.github.io/explainers/index.html">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg"><link rel="icon" href="/favicon.ico" sizes="any">
<link rel="preload" href="/assets/fonts/golos-text-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<meta http-equiv="refresh" content="0; url=/explainers/index.html">
<script>location.replace('/explainers/index.html');</script>
</head>
<body>
<nav aria-label="Разделы сайта"><a href="/">Главная</a> · <a href="/explainers/index.html">Теория</a></nav>
<main>
<h1>Теория переехала</h1>
<p>Раздел теории теперь на странице <a href="/explainers/index.html">/explainers/index.html</a>.</p>
</main>
</body>
</html>
`;
}
module.exports = { topicPage, directionPage, hubPage, redirectPage, plural };
