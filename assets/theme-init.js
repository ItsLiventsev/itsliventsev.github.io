/* Ранняя установка темы до загрузки стилей: вынесена из <head> в файл,
   чтобы CSP оставался строгим (script-src 'self') без ручных sha256-хэшей.
   Светлая тема — по умолчанию; тёмная выбирается из localStorage или
   системной настройки. home-v19.js дальше следит за живым переключением ОС. */
(function () {
  try {
    var stored = localStorage.getItem('itsliventsev-theme');
    var theme = stored === 'dark' || stored === 'light'
      ? stored
      : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var meta = document.querySelector('meta[name=theme-color]');
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      if (meta) meta.setAttribute('content', '#000000');
    } else if (meta) {
      meta.setAttribute('content', '#ffffff');
    }
  } catch (e) { /* localStorage может быть недоступен — остаётся светлая тема */ }
})();
