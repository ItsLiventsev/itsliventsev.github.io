'use strict';
/* Меню логотипа itsliventsev: один источник разметки для статических страниц
   (scripts/build-brand-menu.js) и генераторов (scripts/lib/shell-hn.js,
   build-office.js). Меню раскрывается по кнопке-логотипу, без JS скрыто
   атрибутом hidden и управляется home-v19.js. */

const BRAND_LINK = '<a class="hn-brand" href="/">itsliventsev</a>';

const BRAND_MENU = `<div class="hn-brand-wrap">
      <button class="hn-brand" type="button" data-hn-brand-menu aria-expanded="false" aria-controls="hn-brand-panel" aria-haspopup="true" aria-label="itsliventsev — проекты и разделы">
        <span class="hn-brand-logo">itsliventsev</span>
        <svg class="hn-icon hn-brand-caret" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#chevron-down"></use></svg>
      </button>
      <div class="hn-brand-panel" id="hn-brand-panel" data-hn-brand-panel hidden>
        <p class="hn-brand-panel-caption">проекты itsliventsev</p>
        <a class="hn-brand-card" href="/formulyar/">
          <span class="hn-brand-card-logo"><i class="hn-brand-its">its</i><b>formulyar</b></span>
          <span class="hn-badge hn-badge--new">новое</span>
          <span class="hn-brand-card-desc">Документы практики в одном HTML-файле — офлайн, без регистрации.</span>
        </a>
        <nav class="hn-brand-links" aria-label="Проекты">
          <a href="/projects.html">Все проекты</a>
          <a href="/stands/index.html">Практика</a>
          <a href="/explainers/index.html">Теория</a>
        </nav>
      </div>
    </div>`;

const MOBILE_LINK = '<a href="/formulyar/">itsformulyar <span class="hn-new">новое</span></a>';

/* Заменяет старый блок меню логотипа (вариант с .hn-brand-toggle / .hn-brand-menu)
   на текущий BRAND_MENU. Идемпотентно: повторный проход ничего не меняет. */
function replaceLegacyBrandBlock(html) {
  if (!html.includes('data-hn-brand-toggle')) return html;
  const i = html.indexOf('<div class="hn-brand-wrap"');
  if (i < 0) return html;
  let depth = 0;
  let end = -1;
  const re = /<\/?div\b[^>]*>/g;
  re.lastIndex = i;
  let m;
  while ((m = re.exec(html))) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) { end = re.lastIndex; break; }
  }
  if (end < 0) return html;
  const lineStart = html.lastIndexOf('\n', i) + 1;
  const indent = html.slice(lineStart, i);
  const block = BRAND_MENU.split('\n').map((line, idx) => (idx === 0 ? indent + line : line)).join('\n');
  return html.slice(0, lineStart) + block + html.slice(end);
}

/* Патч разметки шапки и мобильной шторки. Идемпотентен: повторный проход
   ничего не меняет. */
function patchHeader(html) {
  let next = replaceLegacyBrandBlock(html);
  if (!next.includes('data-hn-brand-panel')) {
    const headerStart = next.indexOf('<header class="hn-header"');
    if (headerStart !== -1) {
      const headerEnd = next.indexOf('</header>', headerStart);
      const header = next.slice(headerStart, headerEnd === -1 ? undefined : headerEnd);
      if (header.includes(BRAND_LINK)) {
        const patched = header.replace(BRAND_LINK, BRAND_MENU);
        next = next.slice(0, headerStart) + patched + next.slice(headerEnd === -1 ? next.length : headerEnd);
      }
    }
  }
  /* Проверяем именно блок .hn-mobile-extra: на части страниц ссылка
     /formulyar/ уже есть в теле, и общая проверка по всему HTML пропускала
     мобильную шторку (404.html и другие). */
  const extra = next.match(/(<div class="hn-mobile-extra"[^>]*>)([\s\S]*?)(<\/div>)/);
  if (!extra || extra[2].includes('/formulyar/')) return next;
  return next.slice(0, extra.index) + extra[1] + '\n      ' + MOBILE_LINK + '\n      ' + extra[2].trim() + '\n    ' + extra[3] + next.slice(extra.index + extra[0].length);
}

module.exports = { BRAND_LINK, BRAND_MENU, MOBILE_LINK, patchHeader };
