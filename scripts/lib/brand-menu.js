'use strict';
/* Меню шапки: основная навигация (4 раздела) и выпадающее меню «О платформе».
   Один источник разметки для статических страниц (scripts/build-brand-menu.js)
   и генераторов (scripts/lib/shell-hn.js, build-office.js). */

const BRAND_LINK = '<a class="hn-brand" href="/">itsliventsev</a>';

const BRAND_MENU = `<div class="hn-brand-wrap">
      <a class="hn-brand" href="/" aria-label="itsliventsev — на главную"><span class="hn-brand-logo">itsliventsev</span></a>
      <button class="btn btn--ghost btn--sm hn-about-btn" type="button" data-hn-brand-menu aria-expanded="false" aria-controls="hn-brand-panel" aria-haspopup="true">
        О платформе
        <svg class="hn-icon hn-brand-caret" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#chevron-down"></use></svg>
      </button>
      <div class="hn-brand-panel" id="hn-brand-panel" data-hn-brand-panel hidden>
        <p class="hn-brand-panel-caption">о платформе</p>
        <a class="hn-brand-card" href="/formulyar/">
          <span class="hn-brand-card-logo"><i class="hn-brand-its">its</i><b>formulyar</b></span>
          <span class="hn-badge hn-badge--new">новое</span>
          <span class="hn-brand-card-desc">Документы практики в одном HTML-файле — офлайн, без регистрации.</span>
        </a>
        <nav class="hn-brand-links" aria-label="О платформе">
          <a href="/stands/methodology.html">Как учиться</a>
          <a href="/about.html">О себе</a>
          <a href="/teachers.html">Преподавателям</a>
          <a href="/faq.html">Вопросы и ответы</a>
          <a href="/sitemap.html">Карта сайта</a>
        </nav>
      </div>
    </div>`;

const MOBILE_LINK = '<a href="/formulyar/">itsformulyar <span class="hn-new">новое</span></a>';

const PRIMARY_NAV = [
  ['/stands/index.html', 'Практика'],
  ['/explainers/index.html', 'Теория'],
  ['/projects.html', 'Проекты'],
  ['/feed.html', 'Лента']
];

const MOBILE_EXTRA = [
  ['/stands/methodology.html', 'Как учиться'],
  ['/archive.html', 'Архив'],
  ['/faq.html', 'Вопросы и ответы'],
  ['/about.html', 'О себе']
];

function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function collectCurrent(html) {
  const map = new Map();
  for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g)) {
    const tag = match[0];
    const href = match[1];
    const current = tag.match(/aria-current="([^"]+)"/);
    if (!current) continue;
    if (!map.has(href)) map.set(href, new Set());
    map.get(href).add(current[1]);
  }
  return map;
}

function currentAttr(map, href) {
  const values = map.get(href);
  if (!values || !values.size) return '';
  const value = values.has('page') ? 'page' : [...values][0];
  return ` aria-current="${escapeAttr(value)}"`;
}

function findDivEnd(html, start) {
  const re = /<\/?div\b[^>]*>/g;
  re.lastIndex = start;
  let depth = 0;
  let match;
  while ((match = re.exec(html))) {
    depth += match[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return re.lastIndex;
  }
  return -1;
}

function replaceLegacyBrandBlock(html) {
  const start = html.indexOf('<div class="hn-brand-wrap"');
  if (start < 0) return html;
  const end = findDivEnd(html, start);
  if (end < 0) return html;
  const old = html.slice(start, end);
  const homeIcon = (old.match(/<a class="hn-iconbtn hn-home"[\s\S]*?<\/a>/) || [])[0] || '';
  const lineStart = html.lastIndexOf('\n', start) + 1;
  const indent = html.slice(lineStart, start);
  const lines = BRAND_MENU.split('\n');
  let block = lines.map((line, i) => (i === 0 ? indent + line : line)).join('\n');
  if (homeIcon) block = block.replace('<div class="hn-brand-wrap">', '<div class="hn-brand-wrap">\n' + indent + '  ' + homeIcon);
  return html.slice(0, lineStart) + block + html.slice(end);
}

function renderNav(current) {
  const links = PRIMARY_NAV.map(([href, label]) => `      <a href="${href}"${currentAttr(current, href)}>${label}</a>`).join('\n');
  return `<nav class="hn-nav" aria-label="Разделы сайта">\n${links}\n    </nav>`;
}

function renderMobile(openTag, current) {
  const primary = PRIMARY_NAV.map(([href, label]) => `    <a href="${href}"${currentAttr(current, href)}>${label} <span aria-hidden="true">→</span></a>`).join('\n');
  const extra = MOBILE_EXTRA.map(([href, label]) => `      <a href="${href}"${currentAttr(current, href)}>${label}</a>`).join('\n');
  return `${openTag}
${primary}
    <div class="hn-mobile-extra" role="group" aria-label="Дополнительные разделы">
      ${MOBILE_LINK}
${extra}
    </div>
    <a class="btn btn--primary hn-mobile-cta" href="/stands/index.html#universes">Начать учиться</a>
  </nav>`;
}

/* Патч разметки шапки и мобильной шторки. Идемпотентен. */
function patchHeader(html) {
  let next = replaceLegacyBrandBlock(html);
  const headerStart = next.indexOf('<header class="hn-header"');
  const headerEnd = headerStart === -1 ? -1 : next.indexOf('</header>', headerStart);
  if (headerStart === -1 || headerEnd === -1) return next;
  const header = next.slice(headerStart, headerEnd);
  const current = collectCurrent(header);
  let patched = header.replace(/<nav class="hn-nav"[^>]*>[\s\S]*?<\/nav>/, renderNav(current));
  patched = patched.replace(/<nav class="hn-mobile"[\s\S]*?<\/nav>/, (block) => {
    const openTag = (block.match(/^<nav[^>]*>/) || ['<nav class="hn-mobile" id="hn-mobile" data-hn-mobile aria-label="Разделы сайта" hidden>'])[0];
    return renderMobile(openTag, current);
  });
  return next.slice(0, headerStart) + patched + next.slice(headerEnd);
}

/* Добавляет ссылку «Как учиться» в колонку «Учёба» подвала. Идемпотентно. */
function patchFooter(html) {
  if (!html.includes('<footer class="hn-footer"') || html.includes('href="/stands/methodology.html"')) return html;
  return html.replace(/(<nav aria-label="Учёба">\s*<p class="hn-footer-caption">[^<]*<\/p>\s*<ul>)/, '$1\n          <li><a href="/stands/methodology.html">Как учиться</a></li>');
}

module.exports = { BRAND_LINK, BRAND_MENU, MOBILE_LINK, PRIMARY_NAV, MOBILE_EXTRA, patchHeader, patchFooter };
