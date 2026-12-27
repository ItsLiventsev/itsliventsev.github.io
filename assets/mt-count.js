/* ==========================================================================
   MT-COUNT · анимированные счётчики (паттерн NumberFlow, ванильный JS).
   Разметка: <span class="ui-count" data-ui-count="75">75</span>.
   Число меняется от data-ui-count-from (по умолчанию 0) к data-ui-count за
   700 мс по easeOutCubic; при prefers-reduced-motion и без requestAnimationFrame
   сразу ставится конечное значение. При появлении в зоне видимости запуск
   откладывается через IntersectionObserver. Формат — ru-RU, tabular-nums.
   UMD: window.MTCount в браузере, module.exports в Node (jsdom-тесты).
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.MTCount = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DURATION = 700;

  function doc() { return typeof document !== 'undefined' ? document : null; }

  function reducedMotion() {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function format(value) {
    var n = Math.round(Number(value) || 0);
    try { return n.toLocaleString('ru-RU'); } catch (e) { return String(n); }
  }

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function animate(el, to, options) {
    if (!el) return;
    var opts = options || {};
    var target = to == null ? Number(el.getAttribute('data-ui-count')) : Number(to);
    if (!isFinite(target)) return;
    var fromAttr = el.getAttribute('data-ui-count-from');
    var from = opts.from != null ? Number(opts.from) : (fromAttr != null ? Number(fromAttr) : 0);
    if (!isFinite(from)) from = 0;
    var duration = opts.duration == null ? DURATION : Number(opts.duration);
    if (el.classList) el.classList.add('ui-count');
    if (reducedMotion() || typeof requestAnimationFrame !== 'function' || duration <= 0) {
      el.textContent = format(target);
      el.setAttribute('data-ui-count-done', 'true');
      return;
    }
    var start = null;
    el.setAttribute('data-ui-count-done', 'false');
    function step(now) {
      if (start == null) start = now;
      var t = Math.min(1, (now - start) / duration);
      el.textContent = format(from + (target - from) * easeOutCubic(t));
      if (t < 1) requestAnimationFrame(step);
      else { el.textContent = format(target); el.setAttribute('data-ui-count-done', 'true'); }
    }
    el.textContent = format(from);
    requestAnimationFrame(step);
  }

  function init(root) {
    var d = doc();
    if (!d) return;
    var scope = root || d;
    var nodes = Array.prototype.slice.call(scope.querySelectorAll('[data-ui-count]'));
    nodes.forEach(function (el) {
      if (el.getAttribute('data-ui-count-started') === 'true') return;
      el.setAttribute('data-ui-count-started', 'true');
      var run = function () { animate(el, null, {}); };
      if (typeof IntersectionObserver === 'function') {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) { io.disconnect(); run(); }
          });
        });
        io.observe(el);
      } else {
        run();
      }
    });
    var btn = scope.querySelector ? scope.querySelector('[data-ui-count-demo]') : null;
    if (btn && btn.getAttribute('data-ui-count-bound') !== 'true') {
      btn.setAttribute('data-ui-count-bound', 'true');
      btn.addEventListener('click', function () {
        nodes.forEach(function (el) { el.setAttribute('data-ui-count-started', 'true'); animate(el, null, {}); });
      });
    }
  }

  /* Демо-кнопка в каталоге компонентов и автозапуск на странице. */
  if (typeof document !== 'undefined') {
    var start = function () {
      init(document);
      var btn = document.querySelector('[data-ui-count-demo]');
      if (btn && btn.getAttribute('data-ui-count-bound') !== 'true') {
        btn.setAttribute('data-ui-count-bound', 'true');
        btn.addEventListener('click', function () {
          Array.prototype.forEach.call(document.querySelectorAll('[data-ui-count]'), function (el) {
            animate(el, null, {});
          });
        });
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }

  return { animate: animate, init: init, format: format, DURATION: DURATION };
});
