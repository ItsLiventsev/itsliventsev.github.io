'use strict';
const { esc, escAttr, renderBlocks, truncate, completeSentences, stripTags } = require('./theory-markdown');
const {
  DIRECTIONS, ORDER, AI_MODULES, DIR_ART, STEP_ICONS,
  shell, pageHero, quizItem, practiceBlock, topicCard, phaseParts
} = require('./theory-ui');

function plural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}
function phaseLabel(dir, phase) {
  const { num, name } = phaseParts(dir, phase);
  if (!num) return name;
  if (/^\d+$/.test(num)) return `фаза ${num} · ${name}`;
  return `${num} · ${name}`;
}
function sectionRank(id) {
  if (id === 'why') return 0;
  if (id === 'definition') return 1;
  if (id.startsWith('history')) return 2;
  if (id.startsWith('how')) return 3;
  if (id.startsWith('formulas')) return 4;
  if (id.startsWith('example')) return 5;
  if (id.startsWith('mistakes')) return 6;
  if (id.startsWith('people')) return 7;
  if (id.startsWith('sources')) return 9;
  return 8;
}
function sectionTitle(section) {
  if (section.id === 'why') return 'Зачем это нужно';
  if (section.id === 'definition') return 'Определение';
  if (section.id.startsWith('history')) return 'История и контекст';
  if (section.id.startsWith('how')) return 'Как это работает';
  if (section.id.startsWith('example')) return 'Разобранный пример';
  if (section.id.startsWith('formulas')) return 'Формулы и числа';
  if (section.id.startsWith('mistakes')) return 'Частые ошибки';
  if (section.id.startsWith('people')) return 'Ключевые люди и стандарты';
  if (section.id.startsWith('sources')) return 'Источники и литература';
  return section.title;
}
function sectionPanel(section, extraHtml, number) {
  let modifier = '';
  if (section.id === 'why') modifier = ' ex-panel--goal';
  else if (section.id === 'definition') modifier = ' ex-panel--definition';
  else if (section.id.startsWith('example')) modifier = ' ex-panel--example';
  else if (section.id.startsWith('mistakes')) modifier = ' ex-panel--warning';
  else if (section.id.startsWith('sources')) modifier = ' ex-panel--sources';
  const numHtml = number ? `<span class="ex-panel-num" aria-hidden="true">${String(number).padStart(2, '0')}</span>` : '';
  return `<section class="hn-panel ex-panel${modifier}" id="${escAttr(section.id)}" aria-labelledby="h-${escAttr(section.id)}">
  <h2 class="ex-panel-title" id="h-${escAttr(section.id)}">${numHtml}${esc(sectionTitle(section))}</h2>
  <div class="ex-prose prose">${renderBlocks(section.raw.join('\n'))}</div>${extraHtml ? `\n  ${extraHtml}` : ''}
</section>`;
}

/* ─── медиа: фото, графики, видео ─── */
function creditHtml(photo, kind) {
  const author = photo && photo.author ? esc(photo.author) : 'автор не указан';
  const authorHtml = photo && photo.page
    ? `<a href="${escAttr(photo.page)}" target="_blank" rel="noopener noreferrer">${author}</a>`
    : author;
  const license = photo && photo.license ? esc(photo.license) : '';
  return `${kind || 'Фото'}: ${authorHtml}${license ? ', ' + license : ''}, Wikimedia Commons`;
}
function imgHtml(photo, alt) {
  if (!photo) return '';
  return `<img src="${escAttr(photo.file)}" alt="${escAttr(alt)}" width="${Number(photo.width) || 480}" height="${Number(photo.height) || 480}" loading="lazy" decoding="async">`;
}
function figureHtml(photo, caption, opts) {
  if (!photo) return '';
  const extra = opts && opts.extraClass ? ' ' + opts.extraClass : '';
  const captionHtml = caption ? `\n  <figcaption>${esc(caption)} <span class="ex-figure-credit">${creditHtml(photo, 'Фото')}</span></figcaption>` : `\n  <figcaption><span class="ex-figure-credit">${creditHtml(photo, 'Фото')}</span></figcaption>`;
  return `<figure class="ex-figure${extra}">
  ${imgHtml(photo, caption || photo.title || 'Иллюстрация')}${captionHtml}
</figure>`;
}
function formatNum(value) {
  const num = Number(value) || 0;
  const digits = Math.abs(num % 1) > 0.0001 ? String(Math.round(num * 100) / 100).replace('.', ',') : String(Math.round(num));
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
function chartHtml(chart) {
  if (!chart || !Array.isArray(chart.bars) || !chart.bars.length) return '';
  const width = 640, labelW = 170, barW = 380, top = 12, rowH = 34;
  const height = top + chart.bars.length * rowH + 6;
  const max = Math.max.apply(null, chart.bars.map((bar) => Number(bar[1]) || 0)) || 1;
  const unit = chart.unit ? ' ' + chart.unit : '';
  const rows = chart.bars.map((bar, index) => {
    const value = Number(bar[1]) || 0;
    const y = top + index * rowH;
    const w = Math.max(2, Math.round((value / max) * barW));
    const valueText = formatNum(value) + (chart.unit === '%' || chart.unit === 'МГц' || chart.unit === 'адресов' ? unit : unit);
    return `<g class="ex-chart-row"><text class="ex-chart-label" x="${labelW - 10}" y="${y + 20}" text-anchor="end">${esc(bar[0])}</text><rect class="ex-chart-track" x="${labelW}" y="${y + 6}" width="${barW}" height="18" rx="4"/><rect class="ex-chart-bar" x="${labelW}" y="${y + 6}" width="${w}" height="18" rx="4"/><text class="ex-chart-value" x="${labelW + w + 8}" y="${y + 20}">${esc(valueText)}</text></g>`;
  }).join('');
  return `<figure class="ex-figure ex-chart">
  <svg class="ex-chart-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escAttr(chart.title + '. ' + (chart.caption || ''))}" focusable="false"><title>${esc(chart.title)}</title>${rows}</svg>
  <figcaption><strong class="ex-chart-title">${esc(chart.title)}</strong>${chart.caption ? ' — ' + esc(chart.caption) : ''}</figcaption>
</figure>`;
}
function videoHtml(video) {
  if (!video || !video.file) return '';
  const author = video.page
    ? `<a href="${escAttr(video.page)}" target="_blank" rel="noopener noreferrer">${esc(video.author || 'автор')}</a>`
    : esc(video.author || 'автор');
  return `<figure class="ex-figure ex-video">
  <video controls preload="metadata" width="${Number(video.width) || 1280}" height="${Number(video.height) || 720}" poster="${escAttr(video.poster || '')}" playsinline>
    <source src="${escAttr(video.file)}" type="video/webm">
    <p>Ваш браузер не поддерживает встроенное видео. <a href="${escAttr(video.file)}" target="_blank" rel="noopener noreferrer">Открыть файл</a>.</p>
  </video>
  <figcaption>${esc(video.caption || '')} <span class="ex-figure-credit">Видео: ${author}${video.license ? ', ' + esc(video.license) : ''}, Wikimedia Commons</span></figcaption>
</figure>`;
}
function timelineHtml(topic) {
  if (!topic.timeline || topic.timeline.length < 2) return '';
  const items = topic.timeline.map((item) => `<li><span class="ex-timeline-year">${esc(item.year)}</span><span class="ex-timeline-text">${esc(item.text)}</span></li>`).join('');
  return `<div class="ex-timeline-wrap">
  <h3 class="ex-subhead ex-inline-head">Хронология</h3>
  <ol class="ex-timeline">${items}</ol>
</div>`;
}
function termsPanel(topic) {
  if (!topic.pairs || !topic.pairs.length) return '';
  const items = topic.pairs.map((pair) => `<div class="ex-term"><dt>${esc(pair.term)}</dt><dd>${esc(pair.value)}</dd></div>`).join('');
  return `<section class="hn-panel ex-panel ex-terms" id="terms" aria-labelledby="h-terms">
  <h2 class="ex-panel-title" id="h-terms">Ключевые термины</h2>
  <dl class="ex-terms-list">${items}</dl>
</section>`;
}
function infoboxHtml(topic, direction) {
  const facts = [];
  facts.push(`<div class="ex-fact"><dt>Раздел</dt><dd><a href="/explainers/${escAttr(direction.key)}/index.html">${esc(direction.name)}</a></dd></div>`);
  facts.push(`<div class="ex-fact"><dt>Этап</dt><dd>${esc(phaseLabel(topic.dir, topic.phase))}</dd></div>`);
  facts.push(`<div class="ex-fact"><dt>Чтение</dt><dd>≈ ${topic.readingMin} мин${topic.duration ? ' · в программе ' + esc(topic.duration) : ''}</dd></div>`);
  if (topic.totalWords) facts.push(`<div class="ex-fact"><dt>Объём</dt><dd>${formatNum(topic.totalWords)} слов</dd></div>`);
  facts.push(`<div class="ex-fact"><dt>Источники</dt><dd>${topic.sourceCount || 1}</dd></div>`);
  facts.push('<div class="ex-fact"><dt>Проверено</dt><dd>декабрь 2026</dd></div>');
  if (topic.pairs && topic.pairs.length) {
    facts.push(`<div class="ex-fact"><dt>Терминов</dt><dd><a href="#terms">${topic.pairs.length}</a></dd></div>`);
  }
  return `<aside class="hn-panel ex-panel ex-infobox" aria-label="Карточка темы">
  <p class="ex-eyebrow">карточка темы</p>
  <dl class="ex-factlist">${facts.join('')}</dl>
</aside>`;
}
function seeAlsoHtml(topic, direction) {
  const siblings = (direction.topics || []).filter((item) => item.id !== topic.id);
  const near = siblings
    .map((item) => ({ item, dist: Math.abs(Number(item.num) - Number(topic.num)) || Math.abs((Number(item.num) || 0) - (Number(topic.num) || 0)) }))
    .filter(({ item }) => item.phase === topic.phase || Math.abs(Number(item.num) - Number(topic.num)) <= 2)
    .sort((a, b) => Math.abs(Number(a.item.num) - Number(topic.num)) - Math.abs(Number(b.item.num) - Number(topic.num)))
    .map(({ item }) => item)
    .filter((item, index, list) => list.indexOf(item) === index)
    .slice(0, 4);
  if (!near.length) return '';
  const items = near.map((item) => `<li><a href="/${escAttr(item.path)}"><span class="ex-seealso-num">${esc(item.num)}</span>${esc(item.title)}</a></li>`).join('');
  return `<nav class="ex-seealso" aria-label="См. также">
  <h2 class="ex-seealso-title">См. также</h2>
  <ul class="ex-seealso-list">${items}</ul>
</nav>`;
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

function topicPage(topic, direction, prev, next, media) {
  const photos = (media && media.photos) || {};
  const tmedia = (media && media.topics && media.topics[topic.id]) || {};
  const phaseText = phaseLabel(topic.dir, topic.phase);
  const heroLede = completeSentences(topic.definitionText, 230) || truncate(topic.definitionText, 230) || completeSentences(topic.whyText, 240) || direction.lede;
  const description = topicDescription(topic, direction);

  const portraitPhoto = tmedia.portrait ? photos[tmedia.portrait] : null;
  const asideHtml = portraitPhoto
    ? `<figure class="ex-figure ex-hero-figure">
  ${imgHtml(portraitPhoto, `Портрет: ${portraitPhoto.title || tmedia.portraitCaption || topic.title}`)}
  <figcaption>${esc(tmedia.portraitCaption || portraitPhoto.title || '')} <span class="ex-figure-credit">${creditHtml(portraitPhoto, 'Фото')}</span></figcaption>
</figure>`
    : '';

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

  body.push(infoboxHtml(topic, direction));

  let number = 0;
  let termsAdded = false;
  const sourceTitles = new Set();
  for (const section of visibleSections) {
    number += 1;
    const title = sectionTitle(section);
    if (section.id === 'history' || section.id.startsWith('history')) {
      const extras = [timelineHtml(topic), videoHtml(tmedia.video)].filter(Boolean).join('\n  ');
      toc.push({ id: section.id, title });
      body.push(sectionPanel(section, extras, number));
      continue;
    }
    if (section.id.startsWith('people')) {
      const figs = (tmedia.figures || []).map(([slug, caption]) => {
        const photo = photos[slug];
        return photo ? figureHtml(photo, caption) : '';
      }).filter(Boolean);
      const extras = figs.length ? `<div class="ex-figure-grid">${figs.join('\n')}</div>` : '';
      toc.push({ id: section.id, title });
      body.push(sectionPanel(section, extras, number));
      if (!termsAdded && topic.pairs && topic.pairs.length) {
        body.push(termsPanel(topic));
        toc.push({ id: 'terms', title: 'Ключевые термины' });
        termsAdded = true;
      }
      continue;
    }
    if (section.id.startsWith('formulas')) {
      const extras = chartHtml(tmedia.chart);
      toc.push({ id: section.id, title });
      body.push(sectionPanel(section, extras, number));
      continue;
    }
    toc.push({ id: section.id, title });
    sourceTitles.add(section.id);
    body.push(sectionPanel(section, '', number));
  }
  if (!termsAdded && topic.pairs && topic.pairs.length) {
    body.push(termsPanel(topic));
    toc.push({ id: 'terms', title: 'Ключевые термины' });
  }
  const seeAlso = seeAlsoHtml(topic, direction);
  if (seeAlso) body.push(seeAlso);
  body.push(practiceBlock(topic, quiz));
  toc.push({ id: 'practice', title: 'Проверка и закрепление' });

  const tocHtml = toc.map((item) =>
    `<a class="ex-toc-link" href="#${escAttr(item.id)}">${esc(item.title)}</a>`
  ).join('');
  const hero = pageHero({
    tone: direction.tone,
    crumbs,
    badge: `теория · ${direction.name}`,
    title: topic.title,
    lede: heroLede,
    asideHtml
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
  const mediaTopics = topics.filter((topic) => topic.media && (topic.media.portrait || topic.media.chart || topic.media.video || (topic.media.figures && topic.media.figures.length))).length;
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
  const chipLabel = (phase) => {
    const { num, name } = phaseParts(direction.key, phase);
    if (!num) return name;
    return /^\d+$/.test(num) ? `${num} ${name}` : `${num} · ${name}`;
  };
  const chips = [
    '<button class="hn-chip" type="button" data-ex-filter-chip="all" aria-pressed="true">Все</button>',
    ...phases.map((phase) => `<button class="hn-chip" type="button" data-ex-filter-chip="${escAttr(phase)}" aria-pressed="false">${esc(chipLabel(phase))}</button>`)
  ].join('');
  const groups = phases.map((phase, index) => {
    const groupTopics = byPhase.get(phase);
    const { num, name } = phaseParts(direction.key, phase);
    return `<section class="ex-phase" data-ex-phase-group data-ex-phase="${escAttr(phase)}" aria-labelledby="phase-${direction.key}-${index}">
  <div class="ex-phase-head">
    <span class="ex-phase-num" aria-hidden="true">${esc(num)}</span>
    <h2 class="ex-phase-title" id="phase-${direction.key}-${index}">${esc(name || phase)}</h2>
    <span class="ex-phase-count">${groupTopics.length} ${plural(groupTopics.length, 'тема', 'темы', 'тем')}</span>
  </div>
  <div class="ex-topic-grid">${groupTopics.map((topic) => topicCard(topic)).join('\n')}</div>
</section>`;
  }).join('\n');
  const points = [`≈ ${totalReading} мин чтения`, `${totalSources} ${plural(totalSources, 'источник', 'источника', 'источников')}`];
  if (mediaTopics) points.push(`${mediaTopics} ${plural(mediaTopics, 'тема', 'темы', 'тем')} с фото, графиками и видео`);
  const hero = pageHero({
    tone: direction.tone,
    crumbs,
    badge: `теория · ${topics.length} ${plural(topics.length, 'тема', 'темы', 'тем')}`,
    title: `${direction.name}: ${direction.label}`,
    lede: direction.lede,
    points,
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

function hubPeople(topics, photos) {
  const seen = new Set();
  const cards = [];
  for (const topic of topics) {
    const tmedia = topic.media || {};
    const entries = [];
    if (tmedia.portrait) entries.push([tmedia.portrait, tmedia.portraitCaption || '']);
    for (const [slug, caption] of tmedia.figures || []) entries.push([slug, caption || '']);
    for (const [slug, caption] of entries) {
      if (!photos[slug] || seen.has(slug)) continue;
      seen.add(slug);
      const photo = photos[slug];
      const name = String(caption || photo.title || slug).split(' — ')[0];
      cards.push(`<li class="ex-person-item"><a class="ex-person" href="/${escAttr(topic.path)}">
  ${imgHtml(photo, `Портрет: ${name}`)}
  <span class="ex-person-body"><strong class="ex-person-name">${esc(name)}</strong><span class="ex-person-note">${esc(truncate(caption, 92))}</span><span class="ex-person-credit">${creditHtml(photo, 'Фото')}</span></span>
</a></li>`);
      if (cards.length === 8) return cards.join('\n');
    }
  }
  return cards.join('\n');
}

function hubPage(topics, media) {
  const photos = (media && media.photos) || {};
  const totalReading = topics.reduce((sum, topic) => sum + topic.readingMin, 0);
  const totalSources = topics.reduce((sum, topic) => sum + (topic.sourceCount || 1), 0);
  const mediaTopics = topics.filter((topic) => topic.media && (topic.media.portrait || topic.media.chart || topic.media.video || (topic.media.figures && topic.media.figures.length))).length;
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
    ['why', 'Вопрос и определение', 'Зачем тема нужна на практике, точное определение и карточка темы с ключевыми параметрами.'],
    ['how', 'История, механизм и данные', 'Хронология, как это работает, формулы, графики, фото, видео и разобранный пример с числами.'],
    ['check', 'Проверка и закрепление', 'Вопросы, сопоставление понятий, объяснение своими словами, чек-лист и словарь терминов.'],
    ['repeat', 'Повторение', 'Отметьте изученное и вернитесь к теме через 1, 3, 7 и 14 дней.']
  ].map(([key, title, text], index) => `<article class="hn-panel ex-panel ex-step-card">
  <span class="hn-step-icon ex-step-icon" aria-hidden="true">${STEP_ICONS[key]}</span>
  <p class="ex-eyebrow">шаг ${String(index + 1).padStart(2, '0')}</p>
  <h3 class="ex-step-title">${esc(title)}</h3>
  <p class="ex-step-text">${esc(text)}</p>
</article>`).join('\n');
  const people = hubPeople(topics, photos);
  const peopleSection = people ? `<section class="ex-section" aria-labelledby="people-title">
    <div class="hn-wrap">
      <div class="ex-head">
        <div>
          <p class="ex-eyebrow">люди и первоисточники</p>
          <h2 class="ex-h2" id="people-title">Кто стоит за технологиями</h2>
        </div>
      </div>
      <ul class="ex-people-grid">
${people}
      </ul>
    </div>
  </section>` : '';
  const indexGroups = ORDER.map((key) => {
    const direction = DIRECTIONS[key];
    const list = topics.filter((topic) => topic.dir === key);
    const items = list.map((topic) => `<li><a href="/${escAttr(topic.path)}"><span class="ex-index-num">${esc(topic.num)}</span>${esc(topic.title)}</a></li>`).join('');
    return `<div class="ex-index-col ex-tone--${direction.tone}">
  <h3 class="ex-index-title"><a href="/explainers/${key}/index.html">${esc(direction.name)}</a></h3>
  <ol class="ex-index-list">${items}</ol>
</div>`;
  }).join('\n');
  const hero = pageHero({
    tone: 'steel',
    crumbs: [{ label: 'Главная', href: '/' }, { label: 'Теория' }],
    badge: `теория · ${topics.length} ${plural(topics.length, 'тема', 'темы', 'тем')} · 3 пространства и ИИ-лаборатория`,
    title: 'Теория, которая ведёт к',
    titleMark: 'практике',
    lede: `Три пространства и ИИ-лаборатория — ${topics.length} ${plural(topics.length, 'тема', 'темы', 'тем')}: Сетевая лаборатория, Офисная лаборатория, Серверная лаборатория и ИИ-лаборатория. В каждой теме — карточка с параметрами, определение, история, как работает, формулы, графики, фото и видео, разобранный пример, частые ошибки, источники, словарь терминов и проверка в конце. Отмечайте изученное и возвращайтесь к темам через 1, 3 и 7 дней.`,
    points: [
      `${totalSources} ${plural(totalSources, 'источник', 'источника', 'источников')}`,
      `${mediaTopics} ${plural(mediaTopics, 'тема', 'темы', 'тем')} с фото, графиками и видео`,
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
          <h2 class="ex-h2" id="how-title">От вопроса — к проверке</h2>
        </div>
      </div>
      <div class="ex-steps-grid">${steps}</div>
    </div>
  </section>
${peopleSection}
  <section class="ex-section" aria-labelledby="index-title">
    <div class="hn-wrap">
      <div class="ex-head">
        <div>
          <p class="ex-eyebrow">указатель</p>
          <h2 class="ex-h2" id="index-title">Все темы по разделам</h2>
        </div>
      </div>
      <nav class="ex-index" aria-label="Указатель тем по направлениям">
${indexGroups}
      </nav>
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
    description: `Теория по трём пространствам и ИИ-лаборатории: ${topics.length} темы с фото, графиками, видео, примерами, проверкой и источниками — сети, офис, эксплуатация и ИИ.`,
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
