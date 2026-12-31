/* Шторка помощника лабораторной: кнопка «Помощник» и нативный <dialog> с навигацией по этапам. */
(function () {
  'use strict';
  var doc = document;
  if (!doc.querySelector('.lab-static')) return;
  if (doc.querySelector('.lab-assist-btn')) return;
  var toc = doc.querySelector('.lab-toc');
  var links = toc ? Array.prototype.slice.call(toc.querySelectorAll('a')) : [];
  var btn = doc.createElement('button');
  btn.type = 'button';
  btn.className = 'lab-assist-btn';
  btn.textContent = 'Помощник';
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.setAttribute('aria-controls', 'lab-assist-dialog');
  var dialog = doc.createElement('dialog');
  dialog.className = 'lab-assist';
  dialog.id = 'lab-assist-dialog';
  dialog.setAttribute('aria-labelledby', 'lab-assist-title');
  var head = doc.createElement('div');
  head.className = 'lab-assist-head';
  var title = doc.createElement('h2');
  title.id = 'lab-assist-title';
  title.textContent = 'Помощник по работе';
  var close = doc.createElement('button');
  close.type = 'button';
  close.className = 'lab-assist-close';
  close.setAttribute('aria-label', 'Закрыть помощника');
  close.textContent = '×';
  head.appendChild(title);
  head.appendChild(close);
  var body = doc.createElement('div');
  body.className = 'lab-assist-body';
  var tip = doc.createElement('p');
  tip.textContent = 'Не получается с командой? Откройте шпаргалку или бриф, затем вернитесь к бэклогу. Проверьте себя в тесте перед сдачей.';
  body.appendChild(tip);
  if (links.length) {
    var nav = doc.createElement('nav');
    nav.className = 'lab-assist-nav';
    nav.setAttribute('aria-label', 'Этапы работы');
    links.forEach(function (link) {
      var a = doc.createElement('a');
      a.href = link.getAttribute('href') || '#';
      a.textContent = link.textContent || 'Раздел';
      a.addEventListener('click', function () { if (dialog.open) dialog.close(); });
      nav.appendChild(a);
    });
    body.appendChild(nav);
  }
  dialog.appendChild(head);
  dialog.appendChild(body);
  var heroAside = doc.querySelector('.lab-hero-aside');
  (heroAside || doc.body).appendChild(btn);
  doc.body.appendChild(dialog);
  btn.addEventListener('click', function () { if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', ''); });
  close.addEventListener('click', function () { if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open'); });
  dialog.addEventListener('click', function (event) { if (event.target === dialog) { if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open'); } });
})();
