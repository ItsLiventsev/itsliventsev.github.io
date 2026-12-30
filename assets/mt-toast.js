/* MT-TOAST · уведомления (паттерн Sonner):
   MTToast.show(text, { id, type, duration, action }), update(id, options),
   promise(promise, options), dismiss(id|el), dismissAll().
   Очередь до 3 видимых, пауза при скрытой вкладке и hover/focus,
   aria-live=polite, F6 переводит фокус в регион уведомлений. UMD. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.MTToast = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_TOASTS = 3;
  var DURATION = 4000;
  var EXIT_MS = 200;
  var seq = 0;
  var queue = [];
  var globalsBound = false;

  function doc() { return typeof document !== 'undefined' ? document : null; }
  function hidden() { var d = doc(); return !!(d && d.visibilityState === 'hidden'); }
  function reduced() {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function region() {
    var d = doc();
    if (!d) return null;
    var el = d.querySelector('[data-ui-toast-region]');
    if (!el) {
      el = d.createElement('div');
      el.className = 'ui-toast-region';
      el.setAttribute('data-ui-toast-region', '');
      el.setAttribute('role', 'region');
      el.setAttribute('aria-label', 'Уведомления');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'false');
      el.setAttribute('tabindex', '-1');
      (d.body || d.documentElement).appendChild(el);
    }
    if (el.getAttribute('aria-live') !== 'polite') el.setAttribute('aria-live', 'polite');
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    return el;
  }

  function allToasts() {
    var d = doc();
    return d ? Array.prototype.slice.call(d.querySelectorAll('.ui-toast')) : [];
  }

  function clearTimer(el) {
    if (el._mtTimer) { clearTimeout(el._mtTimer); el._mtTimer = null; }
  }

  function startTimer(el, ms) {
    clearTimer(el);
    el._mtRemaining = typeof ms === 'number' ? ms : 0;
    el._mtStarted = Date.now();
    if (!(el._mtRemaining > 0) || hidden() || el._mtClosing) return;
    el._mtTimer = setTimeout(function () { el._mtTimer = null; dismiss(el); }, el._mtRemaining);
  }

  function pauseTimer(el) {
    if (!el._mtTimer) return;
    clearTimer(el);
    var elapsed = Date.now() - (el._mtStarted || Date.now());
    el._mtRemaining = Math.max(0, (el._mtRemaining || 0) - elapsed);
  }

  function resumeTimer(el) {
    if (el._mtClosing || el._mtQueued || !(el._mtRemaining > 0) || hidden()) return;
    startTimer(el, el._mtRemaining);
  }

  function syncVisibility() {
    allToasts().forEach(function (el) { if (hidden()) pauseTimer(el); else resumeTimer(el); });
  }

  function bindGlobals() {
    if (globalsBound) return;
    var d = doc();
    if (!d) return;
    globalsBound = true;
    d.addEventListener('visibilitychange', syncVisibility);
    d.addEventListener('keydown', function (event) {
      if (event.key !== 'F6') return;
      var active = allToasts().filter(function (el) { return !el._mtClosing; });
      if (!active.length) return;
      event.preventDefault();
      var last = active[active.length - 1];
      var target = last.querySelector('.ui-toast-action, .ui-toast-close') || last;
      if (target && typeof target.focus === 'function') target.focus();
    });
  }

  function setRole(el, type) {
    el.setAttribute('role', type === 'bad' ? 'alert' : 'status');
  }

  function applyType(el, type) {
    el.classList.remove('ui-toast--ok', 'ui-toast--bad');
    if (type === 'ok') el.classList.add('ui-toast--ok');
    if (type === 'bad') el.classList.add('ui-toast--bad');
    setRole(el, type);
  }

  function renderAction(el, action) {
    var old = el.querySelector('.ui-toast-action');
    if (old) old.remove();
    if (!action || typeof action !== 'object') return;
    var label = action.label || (typeof action.text === 'string' ? action.text : '');
    if (!label) return;
    var button = el.ownerDocument.createElement('button');
    button.type = 'button';
    button.className = 'ui-toast-action';
    button.textContent = label;
    button.addEventListener('click', function () {
      if (typeof action.onClick === 'function') action.onClick(el);
      if (!action.keepOpen) dismiss(el);
    });
    var close = el.querySelector('.ui-toast-close');
    if (close) el.insertBefore(button, close); else el.appendChild(button);
  }

  function build(text, options) {
    var d = doc();
    var opts = options || {};
    var type = opts.type === 'bad' || opts.type === 'ok' ? opts.type : 'info';
    var el = d.createElement('div');
    var id = opts.id == null ? '' : String(opts.id);
    el.className = 'ui-toast' + (type === 'ok' ? ' ui-toast--ok' : type === 'bad' ? ' ui-toast--bad' : '');
    el.id = 'ui-toast-' + (id || (++seq));
    if (id) { el.setAttribute('data-ui-toast-id', id); el._mtId = id; }
    setRole(el, type);

    var span = d.createElement('span');
    span.className = 'ui-toast-text';
    span.textContent = String(text == null ? '' : text);
    el.appendChild(span);
    renderAction(el, opts.action);

    var close = d.createElement('button');
    close.className = 'ui-toast-close';
    close.type = 'button';
    close.setAttribute('aria-label', 'Закрыть уведомление');
    close.textContent = '×';
    close.addEventListener('click', function () { dismiss(el); });
    el.appendChild(close);

    el._mtOptions = opts;
    el.addEventListener('keydown', function (event) { if (event.key === 'Escape') dismiss(el); });
    el.addEventListener('mouseenter', function () { pauseTimer(el); });
    el.addEventListener('mouseleave', function () { resumeTimer(el); });
    el.addEventListener('focusin', function () { pauseTimer(el); });
    el.addEventListener('focusout', function () { resumeTimer(el); });
    return el;
  }

  function mount(el) {
    var box = region();
    if (!box) return;
    el._mtQueued = false;
    box.appendChild(el);
    if (reduced()) el.classList.add('is-in');
    else if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { el.classList.add('is-in'); });
    else el.classList.add('is-in');
    var opts = el._mtOptions || {};
    var duration = opts.duration == null ? DURATION : opts.duration;
    if (duration > 0) startTimer(el, duration);
  }

  function flush() {
    while (queue.length && allToasts().filter(function (el) { return !el._mtClosing; }).length < MAX_TOASTS) {
      var next = queue.shift();
      mount(next);
    }
  }

  function show(text, options) {
    var d = doc();
    if (!d) return null;
    var opts = options || {};
    var el = build(text, opts);
    el._mtQueued = false;
    var active = allToasts().filter(function (item) { return !item._mtClosing; });
    if (active.length >= MAX_TOASTS) {
      el._mtQueued = true;
      queue.push(el);
      return el;
    }
    bindGlobals();
    var box = region();
    if (!box) return null;
    box.appendChild(el);
    if (reduced()) el.classList.add('is-in');
    else if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { el.classList.add('is-in'); });
    else el.classList.add('is-in');
    var duration = opts.duration == null ? DURATION : opts.duration;
    if (duration > 0) startTimer(el, duration);
    return el;
  }

  function find(id) {
    var key = String(id);
    return allToasts().concat(queue).filter(function (el) {
      return el._mtId === key || el.id === 'ui-toast-' + key || el.id === key || el.getAttribute('data-ui-toast-id') === key;
    })[0] || null;
  }

  function update(id, options) {
    var el = find(id);
    if (!el) return null;
    var prev = el._mtOptions || {};
    var opts = {};
    Object.keys(prev).forEach(function (k) { opts[k] = prev[k]; });
    Object.keys(options || {}).forEach(function (k) { opts[k] = options[k]; });
    el._mtOptions = opts;
    if (opts.text != null) {
      var text = el.querySelector('.ui-toast-text');
      if (text) text.textContent = String(opts.text);
    }
    applyType(el, opts.type === 'ok' || opts.type === 'bad' ? opts.type : 'info');
    if (Object.prototype.hasOwnProperty.call(options || {}, 'action')) renderAction(el, opts.action);
    if (!el._mtQueued) {
      if (!el._mtClosing) startTimer(el, opts.duration == null ? DURATION : opts.duration);
    }
    return el;
  }

  function dismiss(target) {
    var el = typeof target === 'string' ? find(target) : target;
    if (!el) return;
    if (el._mtQueued) {
      var idx = queue.indexOf(el);
      if (idx >= 0) queue.splice(idx, 1);
      el._mtQueued = false;
      var queuedOpts = el._mtOptions || {};
      if (typeof queuedOpts.onDismiss === 'function') queuedOpts.onDismiss(el);
      return;
    }
    if (el.getAttribute('data-ui-toast-closing') === 'true' || el._mtClosing) return;
    el._mtClosing = true;
    clearTimer(el);
    el.classList.remove('is-in');
    el.classList.add('is-out');
    var wait = reduced() ? 0 : EXIT_MS;
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
      var opts = el._mtOptions || {};
      if (typeof opts.onDismiss === 'function') opts.onDismiss(el);
      flush();
    }, wait);
    if (el._mtTimer) { clearTimeout(el._mtTimer); el._mtTimer = null; }
  }

  function dismissAll() {
    allToasts().forEach(dismiss);
    queue.slice().forEach(dismiss);
    queue.length = 0;
  }

  function promise(p, options) {
    var opts = options || {};
    var id = opts.id == null ? 'promise-' + (++seq) : String(opts.id);
    var loading = typeof opts.loading === 'string' ? opts.loading : 'Выполняется…';
    show(loading, { id: id, duration: 0, type: 'info', action: opts.action });
    return Promise.resolve(p).then(function (value) {
      var text = typeof opts.success === 'function' ? opts.success(value) : (opts.success || 'Готово');
      update(id, { text: text, type: 'ok', duration: opts.duration == null ? DURATION : opts.duration });
      return value;
    }, function (error) {
      var text = typeof opts.error === 'function' ? opts.error(error) : (opts.error || 'Ошибка');
      update(id, { text: text, type: 'bad', duration: opts.duration == null ? DURATION : opts.duration });
      throw error;
    });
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
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { bindGlobals(); bindDemo(); });
    else { bindGlobals(); bindDemo(); }
  }

  return {
    show: show, dismiss: dismiss, dismissAll: dismissAll,
    update: update, promise: promise, find: find
  };
});
