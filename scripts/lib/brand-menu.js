'use strict';
/* Меню логотипа itsliventsev: один источник разметки для статических страниц
   (scripts/build-brand-menu.js) и генераторов (scripts/lib/shell-hn.js,
   build-office.js). Меню раскрывается при наведении на логотип и по кнопке-
   стрелке, без JS работает на :hover / :focus-within. */

const BRAND_LINK = '<a class="hn-brand" href="/">itsliventsev</a>';

const BRAND_MENU = `<div class="hn-brand-wrap" data-hn-brand>
  <a class="hn-brand" href="/">itsliventsev</a>
  <button class="hn-brand-toggle" type="button" aria-expanded="false" aria-controls="hn-brand-menu" aria-label="Меню проектов" data-hn-brand-toggle>
    <svg class="hn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#chevron-down"></use></svg>
  </button>
  <div class="hn-brand-menu" id="hn-brand-menu" data-hn-brand-menu>
    <p class="hn-brand-menu-caption">проекты itsliventsev</p>
    <a class="hn-brand-feature" href="/formulyar/">
      <span class="hn-brand-feature-top">
        <span class="hn-brand-logo" aria-hidden="true"><span class="hn-brand-logo-its">its</span><span class="hn-brand-logo-word">formulyar</span></span>
        <span class="hn-new">новое</span>
      </span>
      <span class="hn-brand-feature-text">Документы практики в одном HTML-файле — офлайн, без регистрации.</span>
    </a>
    <div class="hn-brand-links">
      <a href="/projects.html">Все проекты</a>
      <a href="/stands/index.html">Практика</a>
      <a href="/explainers/index.html">Теория</a>
    </div>
  </div>
</div>`;

const MOBILE_LINK = '<a href="/formulyar/">itsformulyar <span class="hn-new">новое</span></a>';

/* Патч разметки шапки и мобильной шторки. Идемпотентен: повторный проход
   ничего не меняет. */
function patchHeader(html) {
  let next = html;
  if (!next.includes('data-hn-brand')) {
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
