/* Регистрация service worker на всех страницах сайта. */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function (err) { console.warn('[sw] регистрация не удалась:', err); });
  });
})();
