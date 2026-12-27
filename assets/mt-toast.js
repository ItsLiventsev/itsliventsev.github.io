/* MT-TOAST · уведомления (паттерн Sonner): MTToast.show(text, {type:'ok'|'bad', duration}).
   aria-live=polite, role=status/alert, закрытие кнопкой 44×44 и Escape; UMD. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.MTToast = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_TOASTS = 3;
  var DURATION = 4000;
  var EXIT_MS = 200;

  function doc() { return typeof document !== 'undefined' ? document : null; }

  function region() {
    var d = doc();
    if (!d) return null;
    var el = d.querySelector('[data-ui-toast-region]');
    if (el) return el;
    el = d.createElement('div');
    el.className = 'ui-toast-region';
    el.setAttribute('data-ui-toast-region', '');
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Уведомления');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-atomic', 'false');
    (d.body || d.documentElement).appendChild(el);
    return el;
  }

  function toastElements() {
    var d = doc();
    return d ? Array.prototype.slice.call(d.querySelectorAll('.ui-toast')) : [];
  }

  function dismiss(el) {
    if (!el || el.getAttribute('data-ui-toast-closing') === 'true') return;
    el.setAttribute('data-ui-toast-closing', 'true');
    if (el._mtTimer) { clearTimeout(el._mtTimer); el._mtTimer = null; }
    el.classList.remove('is-in');
    el.classList.add('is-out');
    var reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var wait = reduced ? 0 : EXIT_MS;
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, wait);
  }

  function schedule(el, ms) {
    if (el._mtTimer) clearTimeout(el._mtTimer);
    el._mtTimer = null;
    if (!ms || ms <= 0) return;
    el._mtTimer = setTimeout(function () { dismiss(el); }, ms);
  }

  function show(text, options) {
    var d = doc();
    if (!d) return null;
    var opts = options || {};
    var type = opts.type === 'bad' || opts.type === 'ok' ? opts.type : 'info';
    var box = region();
    if (!box) return null;

    var el = d.createElement('div');
    el.className = 'ui-toast' + (type === 'ok' ? ' ui-toast--ok' : type === 'bad' ? ' ui-toast--bad' : '');
    el.setAttribute('role', type === 'bad' ? 'alert' : 'status');

    var span = d.createElement('span');
    span.className = 'ui-toast-text';
    span.textContent = String(text == null ? '' : text);
    el.appendChild(span);

    var close = d.createElement('button');
    close.className = 'ui-toast-close';
    close.type = 'button';
    close.setAttribute('aria-label', 'Закрыть уведомление');
    close.textContent = '×';
    close.addEventListener('click', function () { dismiss(el); });
    el.appendChild(close);

    el.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') dismiss(el);
    });
    el.addEventListener('mouseenter', function () { if (el._mtTimer) { clearTimeout(el._mtTimer); el._mtTimer = null; } });
    el.addEventListener('mouseleave', function () { schedule(el, opts.duration || DURATION); });
    el.addEventListener('focusin', function () { if (el._mtTimer) { clearTimeout(el._mtTimer); el._mtTimer = null; } });

    box.appendChild(el);
    var all = box.querySelectorAll('.ui-toast');
    if (all.length > MAX_TOASTS) dismiss(all[0]);

    var reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) el.classList.add('is-in');
    else if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { el.classList.add('is-in'); });
    else el.classList.add('is-in');

    schedule(el, opts.duration == null ? DURATION : opts.duration);
    return el;
  }

  function dismissAll() {
    toastElements().forEach(dismiss);
  }

  /* Демо в каталоге компонентов: кнопка [data-ui-toast-demo] показывает пример. */
  function bindDemo() {
    var d = doc();
    if (!d || !d.querySelector) return;
    var btn = d.querySelector('[data-ui-toast-demo]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      show('Материал сохранён для офлайна — откроется без сети', { type: 'ok' });
    });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindDemo);
    else bindDemo();
  }

  return { show: show, dismiss: dismiss, dismissAll: dismissAll };
});
