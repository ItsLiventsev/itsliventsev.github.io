'use strict';
/* Единая оболочка hn-*: шапка, мобильное меню и подвал.
   Один набор пунктов на всех страницах основной части сайта:
   ПК-меню, мобильная шторка и подвал не расходятся между собой. */

const PRIMARY_NAV = [
  ['/stands/index.html', 'Практика'],
  ['/explainers/index.html', 'Теория'],
  ['/projects.html', 'Проекты'],
  ['/feed.html', 'Лента']
];

const EXTRA_LINKS = [
  ['/stands/methodology.html', 'Как учиться'],
  ['/archive.html', 'Архив'],
  ['/faq.html', 'Вопросы и ответы'],
  ['/about.html', 'О себе']
];

const DEFAULT_FOOTER_BOTTOM = '<span>© 2026 itsliventsev — мастер производственного обучения</span>';

const { BRAND_MENU, ABOUT_MENU, MOBILE_LINK } = require('./brand-menu');

/* Страницы раздела практики с общей шапкой сайта: у них нет своей
   контекстной навигации по направлениям, поэтому активен раздел «Практика». */
const STANDS_GLOBAL = new Set([
  'stands/glossary.html', 'stands/league.html', 'stands/teams.html', 'stands/rewards.html',
  'stands/methodology.html', 'stands/office/rewards.html', 'stands/ops/rewards.html', 'stands/ops/crew-ops.html'
]);

/* Текущий раздел для страниц основной части сайта (без стоит/стендов). */
function activeFor(rel) {
  if (rel === 'stands/index.html') return { href: '/stands/index.html', value: 'page' };
  if (rel.startsWith('stands/')) return { href: '/stands/index.html', value: 'true' };
  if (rel === 'explainers/index.html') return { href: '/explainers/index.html', value: 'page' };
  if (rel.startsWith('explainers/')) return { href: '/explainers/index.html', value: 'true' };
  if (rel === 'projects.html') return { href: '/projects.html', value: 'page' };
  if (rel.startsWith('projects/')) return { href: '/projects.html', value: 'true' };
  if (rel === 'feed.html') return { href: '/feed.html', value: 'page' };
  if (rel.startsWith('feed/')) return { href: '/feed.html', value: 'true' };
  if (rel === 'archive.html') return { href: '/archive.html', value: 'page' };
  if (rel.startsWith('archive/')) return { href: '/archive.html', value: 'true' };
  if (rel === 'faq.html') return { href: '/faq.html', value: 'page' };
  if (rel === 'about.html') return { href: '/about.html', value: 'page' };
  return null;
}

function headerHtml(active) {
  const attrs = (href) => (active && active.href === href ? ` aria-current="${active.value || 'page'}"` : '');
  const nav = PRIMARY_NAV.map(([href, label]) => `      <a href="${href}"${attrs(href)}>${label}</a>`).join('\n');
  const mobile = PRIMARY_NAV.map(([href, label]) => `    <a href="${href}"${attrs(href)}>${label} <span aria-hidden="true">→</span></a>`).join('\n');
  const extra = EXTRA_LINKS.map(([href, label]) => `      <a href="${href}"${attrs(href)}>${label}</a>`).join('\n');
  return `<header class="hn-header" data-hn-header>
  <div class="hn-wrap hn-header-inner">
    ${BRAND_MENU}
    <nav class="hn-nav" aria-label="Разделы сайта">
${nav}
    </nav>
    <div class="hn-header-actions">
      ${ABOUT_MENU}
      <a class="btn btn--primary btn--sm hn-header-cta hn-tone--ink" href="/stands/index.html#universes">Начать учиться</a>
      <button class="hn-iconbtn hn-theme" type="button" data-hn-theme aria-pressed="false" aria-label="Включить тёмную тему">
        <svg class="hn-icon hn-icon-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#moon"></use></svg>
        <svg class="hn-icon hn-icon-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#sun"></use></svg>
      </button>
      <button class="hn-iconbtn hn-menu-btn" type="button" data-hn-menu-open aria-expanded="false" aria-controls="hn-mobile" aria-label="Открыть меню">
        <svg class="hn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#menu"></use></svg>
      </button>
    </div>
  </div>
  <nav class="hn-mobile" id="hn-mobile" data-hn-mobile aria-label="Разделы сайта" hidden>
${mobile}
    <div class="hn-mobile-extra" role="group" aria-label="Дополнительные разделы">
      ${MOBILE_LINK}
${extra}
    </div>
    <a class="btn btn--primary hn-mobile-cta" href="/stands/index.html#universes">Начать учиться</a>
  </nav>
</header>`;
}

function footerHtml(options = {}) {
  const bottom = options.bottom || DEFAULT_FOOTER_BOTTOM;
  return `<footer class="hn-footer">
  <div class="hn-wrap">
    <div class="hn-footer-grid">
      <div class="hn-footer-brand">
        <a class="hn-brand" href="/">itsliventsev</a>
        <p>Учебная платформа и портфолио: практика, теория, заметки и проекты в одном месте.</p>
      </div>
      <nav aria-label="Учёба">
        <p class="hn-footer-caption">учёба</p>
        <ul>
          <li><a href="/stands/index.html">Практика</a></li>
                    <li><a href="/stands/methodology.html">Как учиться</a></li>
          <li><a href="/explainers/index.html">Теория</a></li>
          <li><a href="/stands/glossary.html">Словарь</a></li>
        </ul>
      </nav>
      <nav aria-label="Контент">
        <p class="hn-footer-caption">контент</p>
        <ul>
          <li><a href="/feed.html">Лента</a></li>
          <li><a href="/articles.html">Материалы</a></li>
          <li><a href="/archive.html">Архив</a></li>
          <li><a href="/projects.html">Проекты</a></li>
          <li><a href="/about.html">О себе</a></li>
        </ul>
      </nav>
      <nav aria-label="Служебные страницы">
        <p class="hn-footer-caption">служебное</p>
        <ul>
          <li><a href="/faq.html">Вопросы и ответы</a></li>
          <li><a href="/sitemap.html">Карта сайта</a></li>
          <li><a href="/terms.html">Условия</a></li>
          <li><a href="/licenses.html">Лицензии</a></li>
          <li><a href="/privacy.html">Политика ПДн</a></li>
          <li><a href="/teachers.html">Преподавателям</a></li>
        </ul>
      </nav>
    </div>
    <div class="hn-footer-bottom">
      ${bottom}
      <time data-footer-updated></time>
    </div>
  </div>
</footer>`;
}

module.exports = { PRIMARY_NAV, EXTRA_LINKS, DEFAULT_FOOTER_BOTTOM, activeFor, headerHtml, footerHtml };
