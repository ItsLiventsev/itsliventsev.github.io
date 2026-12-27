/* Регистрация service worker на всех страницах сайта.
   После первого визита просим SW заранее сохранить ключевые разделы для офлайна.
   Ключ флага версионирован: при расширении списка предзагрузки его поднимают,
   чтобы вернувшиеся пользователи догрузили новые страницы и слои. */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  function prefetchOffline(worker) {
    return new Promise(function (resolve) {
      try {
        var channel = new MessageChannel();
        var timer = setTimeout(function () { resolve({ ok: false, timeout: true }); }, 8000);
        channel.port1.onmessage = function (event) { clearTimeout(timer); resolve(event.data || { ok: false }); };
        worker.postMessage({ type: 'PREFETCH_OFFLINE' }, [channel.port2]);
      } catch (error) { resolve({ ok: false, error: String(error && error.message || error) }); }
    });
  }
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').then(function (registration) {
      return navigator.serviceWorker.ready.then(function (ready) {
        var done = false;
        try { done = window.localStorage.getItem('itsliventsev-offline-prefetch-v2') === '1'; } catch (error) {}
        window.__offlinePrefetchReady = done ? Promise.resolve({ ok: true, skipped: true }) : prefetchOffline(ready.active || navigator.serviceWorker.controller).then(function (result) {
          try { if (result && result.ok) window.localStorage.setItem('itsliventsev-offline-prefetch-v2', '1'); } catch (error) {}
          return result;
        });
        return window.__offlinePrefetchReady;
      });
    }).catch(function (err) { console.warn('[sw] регистрация не удалась:', err); });
  });
})();
