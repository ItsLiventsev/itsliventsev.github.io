'use strict';
/* Меню шапки: единый источник — assets/data/site-nav.json.
   Генерирует 5 разделов, выпадающее «О платформе», мобильные группы и кнопку поиска.
   Используется scripts/build-brand-menu.js и генераторами (shell-hn.js, build-office.js). */
const fs = require('node:fs');
const path = require('node:path');
const NAV = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'data', 'site-nav.json'), 'utf8'));

const PRIMARY_NAV = NAV.primary.map((item) => [item.href, item.label]);
const MOBILE_EXTRA = NAV.mobileGroups.flatMap((g) => g.links.map((l) => [l.href, l.label]));
const BRAND_LINK = '<a class="hn-brand" href="/">itsliventsev</a>';

function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}
function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
function aboutPanel(current) {
  const links = NAV.about.children.map((l) => `          <a href="${l.href}"${currentAttr(current, l.href)}>${esc(l.label)}</a>`).join('\n');
  const tools = Array.isArray(NAV.tools) ? NAV.tools : [NAV.tools];
  const cards = tools.map((tool) => {
    const cls = tool.id === 'itsnotes' ? 'hn-brand-card hn-brand-card--notes' : 'hn-brand-card';
    const word = tool.word || String(tool.label || '').replace(/^its/, '');
    return `        <a class="${cls}" href="${tool.href}">
          <span class="hn-brand-card-logo"><i class="hn-brand-its">its</i><b>${esc(word)}</b></span>
          <span class="hn-brand-card-desc">${esc(tool.description)}</span>
        </a>`;
  }).join('\n');
  return `      <div class="hn-brand-panel" id="hn-brand-panel" data-hn-brand-panel hidden>
        <p class="hn-brand-panel-caption">о платформе</p>
${cards}
        <nav class="hn-brand-links" aria-label="О платформе">
${links}
        </nav>
      </div>`;
}
function searchButton() {
  return `<button type="button" class="site-search-open" data-site-search-open aria-keyshortcuts="Control+K Meta+K" aria-expanded="false" title="Поиск по сайту (Ctrl+K)"><svg class="site-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#search"></use></svg><span class="site-search-open-label">Поиск</span><kbd class="site-search-open-kbd">Ctrl K</kbd></button>`;
}
function aboutButton() {
  return `<button class="btn btn--ghost btn--sm" type="button" data-hn-brand-menu aria-expanded="false" aria-controls="hn-brand-panel" aria-haspopup="true">О платформе<svg class="hn-icon hn-brand-caret" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#chevron-down"></use></svg></button>`;
}
function aboutBlock(current) {
  return `<div class="hn-about-wrap">
        ${aboutButton()}
${aboutPanel(current)}
      </div>`;
}
function brandBlock() {
  return `<div class="hn-brand-wrap">
      <a class="hn-iconbtn hn-home" href="/" aria-label="Главная" title="Главная"><svg class="hn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#home"></use></svg></a>
      <a class="hn-brand" href="/" aria-label="itsliventsev — на главную"><span class="hn-brand-logo">itsliventsev</span></a>
      ${searchButton()}
    </div>`;
}
function standardizeActions(html, current) {
  const actionsStart = html.indexOf('<div class="hn-header-actions">');
  if (actionsStart === -1) return html;
  const actionsEnd = findDivEnd(html, actionsStart);
  if (actionsEnd === -1) return html;
  const openEnd = html.indexOf('>', actionsStart) + 1;
  let inner = html.slice(openEnd, actionsEnd - '</div>'.length);
  const aboutStart = inner.indexOf('<div class="hn-about-wrap"');
  if (aboutStart >= 0) {
    const aboutEnd = findDivEnd(inner, aboutStart);
    if (aboutEnd > aboutStart) inner = inner.slice(0, aboutStart) + inner.slice(aboutEnd);
  }
  const take = (re) => {
    const m = inner.match(re);
    if (!m) return '';
    inner = inner.slice(0, m.index) + inner.slice(m.index + m[0].length);
    return m[0];
  };
  const cta = take(/<a\b[^>]*hn-header-cta[^>]*>[\s\S]*?<\/a>/i);
  const theme = take(/<button\b[^>]*hn-theme[^>]*>[\s\S]*?<\/button>/i);
  const menu = take(/<button\b[^>]*hn-menu-btn[^>]*>[\s\S]*?<\/button>/i);
  const rest = inner.replace(/\s+/g, ' ').trim();
  const indentBlock = (block) => block.split('\n').map((line) => '      ' + line.trim()).join('\n');
  const parts = [indentBlock(aboutBlock(current)), cta && indentBlock(cta), theme && indentBlock(theme), menu && indentBlock(menu)].filter(Boolean);
  const tail = rest ? '\n      ' + rest : '';
  return html.slice(0, openEnd) + '\n' + parts.join('\n') + tail + '\n    ' + html.slice(actionsEnd - '</div>'.length);
}
function renderNav(current) {
  const links = NAV.primary.map((item) => `      <a href="${item.href}"${currentAttr(current, item.href)}>${esc(item.label)}</a>`).join('\n');
  return `<nav class="hn-nav" aria-label="Разделы сайта">\n${links}\n    </nav>`;
}
function renderMobile(openTag, current) {
  const groups = NAV.mobileGroups.map((group) => {
    const links = group.links.map((l) => `      <a href="${l.href}"${currentAttr(current, l.href)}>${esc(l.label)}${currentAttr(current, l.href) ? '' : ' <span aria-hidden="true">→</span>'}</a>`).join('\n');
    return `    <div class="hn-mobile-group" role="group" aria-label="${escapeAttr(group.label)}">\n      <p class="hn-mobile-group-title">${esc(group.label)}</p>\n${links}\n    </div>`;
  }).join('\n');
  const extra = (NAV.mobileExtra || []).map((l) => `      <a href="${l.href}"${currentAttr(current, l.href)}>${esc(l.label)}</a>`).join('\n');
  const extraBlock = extra ? `\n    <div class="hn-mobile-extra" role="group" aria-label="Дополнительные разделы">\n${extra}\n    </div>` : '';
  return `${openTag}
    <button type="button" class="site-search-open hn-mobile-search" data-site-search-open><svg class="site-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#search"></use></svg><span class="site-search-open-label">Поиск по сайту</span></button>
${groups}${extraBlock}
    <a class="btn btn--primary hn-mobile-cta" href="/stands/index.html#universes">Начать учиться</a>
  </nav>`;
}
function patchHeader(html) {
  const headerStart = html.indexOf('<header class="hn-header"');
  const headerEnd = headerStart === -1 ? -1 : html.indexOf('</header>', headerStart);
  if (headerStart === -1 || headerEnd === -1) return html;
  const header = html.slice(headerStart, headerEnd);
  const navBlock = (header.match(/<nav class="hn-nav"[\s\S]*?<\/nav>/) || [''])[0];
  const current = collectCurrent(navBlock);
  /* Активный пункт выводится из data-section + canonical, а не из старых ссылок панели. */
  const section = (html.match(/<body[^>]*data-section="([^"]+)"/) || [])[1];
  const sectionHref = { practice: '/stands/index.html', theory: '/explainers/index.html', materials: '/articles.html', projects: '/projects.html', feed: '/feed.html' }[section];
  if (sectionHref && !current.has(sectionHref)) {
    const canonical = (html.match(/<link rel="canonical" href="https:\/\/itsliventsev\.github\.io([^"]*)"/) || [])[1] || '';
    current.set(sectionHref, new Set([canonical === sectionHref ? 'page' : 'true']));
  }
  let patched = header;
  const brandStart = patched.indexOf('<div class="hn-brand-wrap"');
  if (brandStart >= 0) {
    const brandEnd = findDivEnd(patched, brandStart);
    if (brandEnd > brandStart) {
      const lineStart = patched.lastIndexOf('\n', brandStart) + 1;
      const indent = patched.slice(lineStart, brandStart);
      const block = brandBlock().split('\n').map((line, i) => (i === 0 ? indent + line : line)).join('\n');
      patched = patched.slice(0, lineStart) + block + patched.slice(brandEnd);
    }
  }
  patched = standardizeActions(patched, current);
  patched = patched.replace(/<nav class="hn-nav"[^>]*>[\s\S]*?<\/nav>/, renderNav(current));
  patched = patched.replace(/<nav class="hn-mobile"[\s\S]*?<\/nav>/, (block) => {
    const openTag = (block.match(/^<nav[^>]*>/) || ['<nav class="hn-mobile" id="hn-mobile" data-hn-mobile aria-label="Разделы сайта" hidden>'])[0];
    return renderMobile(openTag, current);
  });
  if (!patched.includes('hn-noscript-nav')) {
    const nojs = NAV.primary.map((item) => `<a href="${item.href}">${esc(item.label)}</a>`).join(' · ');
    patched += `\n    <noscript><nav class="hn-noscript-nav" aria-label="Разделы сайта без JavaScript">${nojs} · <a href="/sitemap.html">Карта сайта</a></nav></noscript>`;
  }
  return html.slice(0, headerStart) + patched + html.slice(headerEnd);
}
function patchFooter(html) {
  if (!html.includes('<footer class="hn-footer"')) return html;
  return html;
}
/* Совместимость для генераторов (shell-hn.js): после генерации build-brand-menu всё равно
   пересобирает шапку из site-nav.json, но разметка не должна содержать undefined. */
const BRAND_MENU = brandBlock();
const ABOUT_MENU = aboutBlock(new Map());
const MOBILE_LINK = (NAV.mobileExtra || []).map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join('\n');
module.exports = { NAV, BRAND_LINK, BRAND_MENU, ABOUT_MENU, MOBILE_LINK, PRIMARY_NAV, MOBILE_EXTRA, patchHeader, patchFooter };
