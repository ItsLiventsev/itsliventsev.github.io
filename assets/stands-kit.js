/* ==========================================================================
   Виртуальные стенды · общий kit для движков DHCP и Open vSwitch.
   Здесь только то, что дублировалось в обоих движках:
     - раннер автотестов стенда (t(id, title, fn) + finish()) — каждый тест
       получает свежий мир createWorld(), ошибка теста не роняет остальные;
     - обёртка runCommand для совместимости со старым вызовом (эфемерная
       виртуальная машина + применение контекста).
   UMD: браузер (window.StandsKit) и Node (require('./stands-kit.js')).
   Подключается на стендах ДО stands-dhcp.js / stands-ovs.js.
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.StandsKit = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Раннер автотестов: возвращает { t, finish }. */
  function createRunner(createWorld) {
    var results = [];
    function t(id, title, fn) {
      var world = createWorld();
      var actual = '', expected = '', ok = false;
      try {
        var r = fn(world) || {};
        ok = !!r.ok;
        actual = r.actual || '';
        expected = r.expected || '';
      } catch (e) {
        actual = 'исключение: ' + e.message;
        expected = 'без исключений';
      }
      results.push({ id: id, title: title, ok: ok, actual: actual, expected: expected });
    }
    function finish() {
      var passed = results.filter(function (r) { return r.ok; }).length;
      return {
        results: results,
        passed: passed,
        total: results.length,
        score: results.length ? Math.round(passed / results.length * 100) : 0
      };
    }
    return { t: t, finish: finish };
  }

  /* Старый вызов runCommand(line, ctx) на эфемерной машине стенда. */
  function createLegacyRunCommand(createWorld, applyCtx) {
    var legacy = null;
    return function runCommand(line, ctx) {
      if (!legacy) legacy = createWorld();
      if (ctx && applyCtx) applyCtx(legacy, ctx);
      return legacy.run(line);
    };
  }

  return {
    createRunner: createRunner,
    createLegacyRunCommand: createLegacyRunCommand
  };
});
