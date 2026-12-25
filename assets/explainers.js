'use strict';
/* ==========================================================================
   Движок интерактивных объяснений (слой explainers, ноль зависимостей).

   Прогрессивное улучшение: разметка страницы читается и без этого скрипта —
   шаги, таблица и квиз видны всегда, управление скрыто атрибутом hidden.
   Скрипт берёт модель под контроль (data-ex-ready), показывает активный шаг
   и ведёт живую подпись «что изменилось».

   Модели:
     scrubber — ползунок длины префикса: биты, маска, сеть, broadcast, хосты;
     player   — проигрыватель шагов (DHCP DORA): play/пауза, точки-переходы;
     stepper  — пошаговый маршрут (путь пакета): назад/вперёд, узлы и таблица.
   ========================================================================== */
(function () {
  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

  function readConfig(root) {
    var node = $('script[data-ex-config]', root);
    if (!node) return {};
    try { return JSON.parse(node.textContent); } catch (error) { return {}; }
  }

  /* ——— скраббер: подсети ——— */
  function initScrubber(root) {
    var input = $('[data-ex-prefix]', root);
    var bitsBox = $('[data-ex-bits]', root);
    var caption = $('[data-ex-caption]', root);
    var cfg = readConfig(root);
    if (!input || !bitsBox) return;
    /* Диапазон ползунка задаёт конфиг страницы (min/max), а не только разметка:
       так модель объяснения и подписи не расходятся. */
    if (Number.isFinite(Number(cfg.min))) input.min = String(cfg.min);
    if (Number.isFinite(Number(cfg.max))) input.max = String(cfg.max);

    var ipInt = String(cfg.ip || '0.0.0.0').split('.').reduce(function (sum, octet) {
      return sum * 256 + Number(octet);
    }, 0);

    function intToIp(int) {
      return [24, 16, 8, 0].map(function (shift) { return Math.floor(int / Math.pow(2, shift)) % 256; }).join('.');
    }

    function render() {
      var prefix = Number(input.value);
      var mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
      var network = (ipInt & mask) >>> 0;
      var broadcast = (network | (~mask >>> 0)) >>> 0;
      // Диапазон UI ограничен cfg.min..cfg.max (8..30), где broadcast и два служебных адреса есть всегда
      var hosts = Math.pow(2, 32 - prefix) - 2;

      var outs = {
        cidr: '/' + prefix,
        mask: intToIp(mask),
        network: intToIp(network),
        broadcast: intToIp(broadcast),
        hosts: String(hosts)
      };
      Object.keys(outs).forEach(function (key) {
        var node = $('[data-ex-out="' + key + '"]', root);
        if (node) node.textContent = outs[key];
      });

      var cells = $$('.ex-bit', bitsBox);
      cells.forEach(function (cell, index) {
        cell.classList.toggle('is-net', index < prefix);
      });
      bitsBox.setAttribute('aria-label', '32 бита адреса ' + (cfg.ip || '') + ', первые ' + prefix + ' — адрес сети');

      if (caption && cfg.captions) {
        var entry = null;
        for (var i = 0; i < cfg.captions.length; i += 1) {
          if (prefix <= cfg.captions[i].max) { entry = cfg.captions[i]; break; }
        }
        if (!entry) entry = cfg.captions[cfg.captions.length - 1];
        if (entry) caption.textContent = entry.text;
      }
    }

    input.addEventListener('input', render);
    root.setAttribute('data-ex-ready', 'true');
    render();
  }

  /* ——— общее: активный шаг, подпись, прогресс ——— */
  function initSteps(root, options) {
    var steps = $$('[data-ex-step]', root);
    if (!steps.length) return;
    var cfg = readConfig(root);
    var captions = cfg.captions || [];
    var caption = $('[data-ex-caption]', root);
    var progress = $('[data-ex-progress]', root);
    var hops = $$('[data-ex-hop]', root);
    var rows = $$('[data-ex-row]', root);
    var dots = $$('[data-ex-goto]', root);
    var index = 0;
    var timer = null;

    function show(next) {
      index = (next + steps.length) % steps.length;
      steps.forEach(function (step, position) {
        if (position === index) step.setAttribute('data-active', '');
        else step.removeAttribute('data-active');
      });
      hops.forEach(function (hop, position) {
        if (position === index) hop.setAttribute('data-active', '');
        else hop.removeAttribute('data-active');
      });
      rows.forEach(function (row, position) {
        if (position === index) row.setAttribute('data-active', '');
        else row.removeAttribute('data-active');
      });
      dots.forEach(function (dot, position) {
        if (position === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      if (caption && captions[index]) caption.textContent = captions[index];
      if (progress) progress.textContent = 'Шаг ' + (index + 1) + ' из ' + steps.length;
    }

    root.setAttribute('data-ex-ready', 'true');
    show(0);

    var play = $('[data-ex-play]', root);
    if (play) {
      var stop = function () {
        if (timer) { window.clearInterval(timer); timer = null; }
        play.textContent = 'Играть';
      };
      play.addEventListener('click', function () {
        if (timer) { stop(); return; }
        if (index === steps.length - 1) show(0);
        play.textContent = 'Пауза';
        timer = window.setInterval(function () {
          if (index >= steps.length - 1) { stop(); return; }
          show(index + 1);
        }, 2200);
      });
    }

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        if (timer) { stop(); }
        show(Number(dot.getAttribute('data-ex-goto')) || 0);
      });
    });

    var prev = $('[data-ex-prev]', root);
    var next = $('[data-ex-next]', root);
    if (prev) prev.addEventListener('click', function () { show(index - 1); });
    if (next) next.addEventListener('click', function () { show(index + 1); });
  }

  function boot() {
    $$('[data-ex-model]').forEach(function (root) {
      var type = root.getAttribute('data-ex-model');
      if (type === 'scrubber') initScrubber(root);
      else if (type === 'player') initSteps(root, { play: true });
      else if (type === 'stepper') initSteps(root, {});
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
