/* ==========================================================================
   progress.js (v2) — единое хранилище прогресса без регистрации.
   Схема progress/2: версия, миграция старых ключей без потерь, резервная
   копия, экспорт/импорт и сводка для кабинетов/хабов. Ноль зависимостей.
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.MTProgress = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SCHEMA = 'progress/2';
  var VERSION = 2;
  var STORAGE_KEY = 'itsliventsev-progress-v2';
  var BACKUP_KEY = 'itsliventsev-progress-backup-v1';
  var PREFIXES = ['ai-v1:', 'stands-', 'league-', 'office-', 'ops-', 'formulyar.', 'itsliventsev-theory-v1'];

  function doc() { return typeof document !== 'undefined' ? document : null; }
  function store() {
    try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (error) { return null; }
  }
  function matches(key) { return PREFIXES.some(function (p) { return key.indexOf(p) === 0; }); }
  function readRaw(key) {
    var ls = store();
    if (!ls) return null;
    try { return ls.getItem(key); } catch (error) { return null; }
  }
  function writeRaw(key, value) {
    var ls = store();
    if (!ls) return false;
    try { ls.setItem(key, value); return true; } catch (error) { return false; }
  }
  function collect() {
    var ls = store();
    var data = {};
    if (!ls) return data;
    Object.keys(ls).forEach(function (key) {
      if (!matches(key)) return;
      var value = readRaw(key);
      if (typeof value === 'string') data[key] = value;
    });
    return data;
  }
  function fresh(extra) {
    var state = { version: VERSION, schema: SCHEMA, updatedAt: new Date().toISOString(), data: {} };
    if (extra) Object.keys(extra).forEach(function (k) { state[k] = extra[k]; });
    return state;
  }
  function isValid(state) {
    return !!(state && typeof state === 'object' && state.schema === SCHEMA && state.version === VERSION
      && state.data && typeof state.data === 'object');
  }
  function migrate() {
    var existing = readRaw(STORAGE_KEY);
    if (existing) {
      try {
        var parsed = JSON.parse(existing);
        if (isValid(parsed)) return parsed;
      } catch (error) { /* пересоберём из старых ключей */ }
    }
    var oldData = collect();
    var hasOld = Object.keys(oldData).length > 0;
    if (hasOld) writeRaw(BACKUP_KEY, JSON.stringify({ schema: 'progress-backup/1', createdAt: new Date().toISOString(), data: oldData }));
    var state = fresh({ migratedFrom: hasOld ? 'localStorage-v1' : null });
    state.data = oldData;
    writeRaw(STORAGE_KEY, JSON.stringify(state));
    return state;
  }
  function load() { return migrate(); }
  function emit() {
    try {
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        window.dispatchEvent(new CustomEvent('mtprogresschange', { detail: summary() }));
      }
    } catch (error) { /* старый браузер */ }
  }
  function save(state) {
    var next = isValid(state) ? state : fresh({ data: {} });
    next.updatedAt = new Date().toISOString();
    writeRaw(STORAGE_KEY, JSON.stringify(next));
    emit();
    return next;
  }
  function exportData() {
    var state = load();
    return {
      version: VERSION,
      schema: SCHEMA,
      exportedAt: new Date().toISOString(),
      data: state.data,
      legacy: collect()
    };
  }
  function importData(payload) {
    var source = payload && payload.data && typeof payload.data === 'object' ? payload.data : payload;
    if (!source || typeof source !== 'object') return { ok: false, imported: 0 };
    var legacy = {};
    Object.keys(source).forEach(function (key) {
      if (typeof source[key] === 'string' && (matches(key) || key === STORAGE_KEY)) legacy[key] = source[key];
    });
    if (!Object.keys(legacy).length) return { ok: false, imported: 0 };
    var current = collect();
    if (Object.keys(current).length) writeRaw(BACKUP_KEY, JSON.stringify({ schema: 'progress-backup/1', createdAt: new Date().toISOString(), data: current }));
    var imported = 0;
    Object.keys(legacy).forEach(function (key) {
      if (key === STORAGE_KEY) return;
      if (writeRaw(key, legacy[key])) imported += 1;
    });
    var state = fresh();
    state.data = collect();
    save(state);
    emit();
    return { ok: true, imported: imported };
  }
  function parse(value, fallback) {
    try { var parsed = JSON.parse(value); return parsed == null ? fallback : parsed; } catch (error) { return fallback; }
  }
  function summary() {
    var state = load();
    var data = state.data || {};
    var works = {};
    var xp = 0;
    var labs = {};
    Object.keys(data).forEach(function (key) {
      if (key.indexOf('ai-v1:lab:') === 0) {
        var lab = parse(data[key], null);
        var id = key.slice('ai-v1:lab:'.length);
        var done = 0;
        if (lab && lab.quiz) done += Object.keys(lab.quiz).length;
        if (lab && lab.tasks) done += Object.keys(lab.tasks).filter(function (k) { return lab.tasks[k] && lab.tasks[k].passed && lab.tasks[k].passed.pass; }).length;
        if (lab && lab.done && lab.done.quiz) done += 1;
        labs[id] = done;
      }
      var ledger = parse(data[key], null);
      if (Array.isArray(ledger)) ledger.forEach(function (event) {
        if (!event || typeof event !== 'object') return;
        if (event.standId) works[event.standId] = true;
        if (typeof event.xp === 'number') xp += event.xp;
      });
    });
    var workCount = Object.keys(works).length;
    return {
      schema: SCHEMA, version: VERSION, migratedFrom: state.migratedFrom || null,
      works: workCount, xp: xp, labs: Object.keys(labs).length, labProgress: Object.keys(labs).length,
      average: workCount ? Math.round(xp / workCount) : 0, keys: Object.keys(data).length,
      updatedAt: state.updatedAt || null
    };
  }
  function render() {
    var d = doc();
    if (!d) return;
    var s = summary();
    Array.prototype.forEach.call(d.querySelectorAll('[data-progress-status]'), function (node) {
      node.textContent = 'Прогресс ' + s.schema + ' · работ: ' + s.works + ' · XP: ' + s.xp +
        ' · записей: ' + s.keys + (s.migratedFrom ? ' · старые данные перенесены' : '');
    });
    Array.prototype.forEach.call(d.querySelectorAll('[data-progress-dashboard]'), function (host) {
      var pct = Math.min(100, s.works ? Math.round(s.works / 15 * 100) : 0);
      host.innerHTML =
        '<div class="prog-dash-grid">' +
          '<div class="prog-stat"><b data-progress-stat="works">' + s.works + '</b><span>работ в прогрессе</span></div>' +
          '<div class="prog-stat"><b>' + s.xp + '</b><span>опыт, XP</span></div>' +
          '<div class="prog-stat"><b>' + s.labs + '</b><span>ИИ-модулей</span></div>' +
          '<div class="prog-stat"><b>' + s.keys + '</b><span>записей v2</span></div>' +
        '</div>' +
        '<div class="prog-ring-wrap"><progress class="prog-ring" max="100" value="' + pct + '" aria-label="Прогресс по работам: ' + pct + '%"></progress><span class="prog-ring-label">' + pct + '%</span></div>' +
        '<div class="prog-matrix"><span class="hub-hint">Навыки</span><progress max="100" value="' + pct + '" aria-label="Практика"></progress><progress max="100" value="' + Math.min(100, s.labs * 12) + '" aria-label="ИИ-лаборатория"></progress></div>' +
        '<p class="hub-hint">Схема <code>' + s.schema + '</code> · резервная копия старых ключей сохранена автоматически.</p>';
    });
  }
  function init() {
    load();
    render();
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('storage', function (event) {
        if (!event || event.key === null || event.key === STORAGE_KEY) { load(); render(); }
      });
    }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
  return {
    SCHEMA: SCHEMA, VERSION: VERSION, STORAGE_KEY: STORAGE_KEY, BACKUP_KEY: BACKUP_KEY,
    load: load, migrate: migrate, save: save, summary: summary,
    exportData: exportData, importData: importData, collect: collect, render: render, sync: function () { load(); render(); }
  };
});
