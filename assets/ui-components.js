/* Интерактив витрины ui-components: нативные dialog/drawer и тосты без зависимостей. */
(function () {
  'use strict';
  var doc = document;
  if (window.__uiComponentsInit) return;
  window.__uiComponentsInit = true;

  function openLayer(selector) {
    var el = doc.querySelector(selector);
    if (!el) return;
    if (typeof el.showModal === 'function') el.showModal();
    else el.setAttribute('open', '');
    var focusable = el.querySelector('button, [href], input, select, textarea');
    if (focusable) focusable.focus();
  }
  function closeLayer(el) {
    if (!el) return;
    if (typeof el.close === 'function') el.close();
    else el.removeAttribute('open');
  }
  doc.addEventListener('click', function (event) {
    var opener = event.target.closest('[data-dialog-open], [data-drawer-open]');
    if (opener) {
      var target = opener.getAttribute('data-dialog-open') || opener.getAttribute('data-drawer-open');
      if (target) openLayer(target);
      return;
    }
    var closer = event.target.closest('[data-layer-close]');
    if (closer) {
      var layer = closer.closest('dialog');
      closeLayer(layer);
      return;
    }
    var toastBtn = event.target.closest('[data-toast-demo]');
    if (toastBtn) {
      var toastText = toastBtn.getAttribute('data-toast-text') || 'Изменения сохранены';
      if (window.MTToast && typeof window.MTToast.show === 'function') {
        window.MTToast.show(toastText, { type: 'ok' });
        return;
      }
      var region = doc.querySelector('[data-toast-region]');
      if (!region) {
        region = doc.createElement('div');
        region.className = 'toast-region';
        region.setAttribute('data-toast-region', '');
        region.setAttribute('role', 'region');
        region.setAttribute('aria-live', 'polite');
        region.setAttribute('aria-atomic', 'false');
        doc.body.appendChild(region);
      }
      var toast = doc.createElement('div');
      toast.className = 'toast toast--success is-in';
      toast.setAttribute('role', 'status');
      var text = doc.createElement('span');
      text.className = 'toast__text';
      text.textContent = toastText;
      var close = doc.createElement('button');
      close.type = 'button';
      close.className = 'toast__close';
      close.setAttribute('aria-label', 'Закрыть уведомление');
      close.textContent = '×';
      close.addEventListener('click', function () { toast.remove(); });
      toast.appendChild(text);
      toast.appendChild(close);
      region.appendChild(toast);
      window.setTimeout(function () { if (toast.isConnected) toast.remove(); }, 4000);
    }
    var toasterClose = event.target.closest('.toast__close');
    if (toasterClose) {
      var parent = toasterClose.closest('.toast');
      if (parent) parent.remove();
    }
  });
  doc.addEventListener('click', function (event) {
    var dialog = event.target;
    if (dialog && dialog.tagName === 'DIALOG' && (dialog.classList.contains('dialog') || dialog.classList.contains('drawer'))) {
      if (event.target === dialog) closeLayer(dialog);
    }
  });
})();
