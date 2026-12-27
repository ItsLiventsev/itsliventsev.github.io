/* Сетевая студия — интерфейс: каталог проектов, 3D-конструктор, панель устройства,
   консоль/CLI, виртуальные файлы (mcedit), проверка связи (PDU). */
import * as THREE from './vendor/three.module.js';
import * as E from './engine.js';
import { createCliState, promptFor, execCli } from './cli.js';
import { TEMPLATES, buildTemplateProject, templateById } from './templates.js';
import { tasksForTemplate, checkAllTasks } from './tasks.js';

const LS_KEY = 'netlab-v1:projects';
const LS_ACTIVE = 'netlab-v1:active';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

let projects = [];
let activeId = null;
let selectedId = null;
let pendingPort = null;
let cliStates = {};
let termOut = {};
let termDevId = null;
let fileDevId = null;
let filePath = null;
let viewMode = '3d';
let dock = 'console';
let undoStack = [];
let redoStack = [];
let sceneDeps = null;
let meshByDev = {};
let linkObjs = [];
let dragDev = null;
let dragOffset = { x: 0, z: 0 };
let dragMoved = false;
let snapshotBeforeDrag = null;
let raycaster = null;
let canvas, renderer, scene, camera3d, camera2d, activeCamera, canvasWrap;
const orbit = { theta: Math.PI / 4, phi: 0.95, radius: 24, tx: 0, tz: 0, zoom2d: 22 };
const pointer = { x: 0, y: 0, down: null, moved: false };

function safeParse(t, fb) { try { const v = JSON.parse(t); return v == null ? fb : v; } catch (e) { return fb; } }
function loadProjects() {
  const arr = safeParse(localStorage.getItem(LS_KEY) || '[]', []);
  projects = Array.isArray(arr) ? arr.filter((p) => p && p.id && Array.isArray(p.devices)) : [];
  activeId = localStorage.getItem(LS_ACTIVE) || null;
}
function persist() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(projects));
    if (activeId) localStorage.setItem(LS_ACTIVE, activeId); else localStorage.removeItem(LS_ACTIVE);
    const s = $('#nl-saved'); if (s) s.textContent = 'Сохранено ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  } catch (e) { const s = $('#nl-saved'); if (s) s.textContent = 'Хранилище недоступно — используй экспорт JSON'; }
}
function current() { return projects.find((p) => p.id === activeId) || null; }
function devById(id) { const p = current(); return p ? p.devices.find((d) => d.id === id) : null; }
function touch() { const p = current(); if (p) p.updated = new Date().toISOString(); }
function snapshot() { const p = current(); if (p) undoStack.push(JSON.stringify(p)); if (undoStack.length > 40) undoStack.shift(); redoStack = []; }
function undo() {
  const p = current(); if (!p || !undoStack.length) return;
  redoStack.push(JSON.stringify(p));
  const prev = JSON.parse(undoStack.pop());
  Object.keys(p).forEach((k) => { if (!(k in prev)) delete p[k]; });
  Object.assign(p, prev);
  if (selectedId && !devById(selectedId)) selectedId = null;
  persist(); renderWorkspace();
}
function redo() {
  const p = current(); if (!p || !redoStack.length) return;
  undoStack.push(JSON.stringify(p));
  const next = JSON.parse(redoStack.pop());
  Object.keys(p).forEach((k) => { if (!(k in next)) delete p[k]; });
  Object.assign(p, next);
  if (selectedId && !devById(selectedId)) selectedId = null;
  persist(); renderWorkspace();
}

/* ===================== Каталог проектов ===================== */
function renderCatalog() {
  const list = $('#nl-project-list'); if (!list) return;
  list.innerHTML = '';
  const empty = $('#nl-empty');
  if (empty) empty.hidden = projects.length > 0;
  const sorted = projects.slice().sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
  sorted.forEach((p) => {
    const card = h('article', 'nl-card');
    card.setAttribute('data-project', p.id);
    card.appendChild(h('h3', 'nl-card-title', p.name || 'Без названия'));
    if (p.template && p.template !== 'empty') {
      const tplMeta = templateById(p.template);
      if (tplMeta && tplMeta.id !== 'empty') {
        const tl = h('p', 'nl-card-template');
        tl.appendChild(document.createTextNode(tplMeta.label + (tplMeta.short ? ' · ' + tplMeta.short : '')));
        if (tplMeta.beta) tl.appendChild(h('span', 'nl-beta', 'бета'));
        card.appendChild(tl);
      }
    }
    const links = p.links ? p.links.length : 0;
    card.appendChild(h('p', 'nl-card-meta', 'Устройств: ' + p.devices.length + ' · связей: ' + links + ' · изменён ' + new Date(p.updated || p.created || Date.now()).toLocaleDateString('ru-RU')));
    const acts = h('div', 'nl-card-actions');
    const mk = (act, label, cls) => { const b = h('button', 'hn-btn hn-btn--sm ' + (cls || 'hn-btn--ghost'), label); b.type = 'button'; b.setAttribute('data-act', act); b.setAttribute('data-id', p.id); acts.appendChild(b); };
    mk('open', 'Открыть проект', 'hn-btn--accent');
    mk('export', 'Экспорт JSON');
    mk('duplicate', 'Дублировать');
    mk('rename', 'Переименовать');
    mk('delete', 'Удалить');
    card.appendChild(acts);
    list.appendChild(card);
  });
}

function createProject(name, templateId) {
  const p = buildTemplateProject(templateId || 'empty', name || 'Новый проект');
  projects.unshift(p); activeId = p.id; persist();
  return p;
}

function downloadJson(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function importProject(obj) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.devices) || !Array.isArray(obj.links)) return null;
  const p = { version: 1, id: E.uid('p'), name: (obj.name || 'Импортированный проект') + ' (импорт)', created: obj.created || new Date().toISOString(), updated: new Date().toISOString(), devices: obj.devices, links: obj.links };
  projects.unshift(p); activeId = p.id; persist();
  return p;
}

/* ===================== Переключение экранов ===================== */
function showView(name) {
  const cat = $('#nl-view-catalog'), ws = $('#nl-view-workspace');
  if (!cat || !ws) return;
  cat.hidden = name !== 'catalog';
  ws.hidden = name !== 'workspace';
  if (name === 'catalog') renderCatalog();
  if (name === 'workspace') renderWorkspace();
}

function openProject(id) {
  activeId = id; selectedId = null; pendingPort = null; undoStack = []; redoStack = []; cliStates = {}; termOut = {};
  const p = current(); if (!p) return;
  p.devices.forEach((d) => ensureDevState(d));
  if (p.devices.length) { selectedId = p.devices[0].id; termDevId = p.devices[0].id; fileDevId = p.devices[0].id; }
  persist();
  showView('workspace');
  if (location.hash !== '#workspace') history.replaceState(null, '', '#workspace');
}

function ensureDevState(dev) {
  if (!cliStates[dev.id]) cliStates[dev.id] = dev.type === 'ecorouter' ? createCliState() : { cwd: '/root', history: [] };
  if (!termOut[dev.id]) termOut[dev.id] = ['Сетевая студия: консоль ' + dev.name + ' (' + E.TYPES[dev.type].label + '). Введи help для списка команд.'];
}
function resetDeviceStates(proj) { proj.devices.forEach((d) => { ensureDevState(d); if (!('cwd' in cliStates[d.id])) cliStates[d.id].cwd = '/root'; }); }

/* ===================== Рабочая область ===================== */
function renderWorkspace() {
  const p = current();
  if (!p) { showView('catalog'); return; }
  resetDeviceStates(p);
  const nameInput = $('#nl-project-name'); if (nameInput && document.activeElement !== nameInput) nameInput.value = p.name;
  renderProps();
  renderDock();
  if (!sceneDeps) init3D();
  rebuildScene();
  updateToolbar();
  const hint = $('#nl-mode-hint');
  if (hint) hint.textContent = pendingPort ? 'Режим соединения: выберите второе устройство на схеме (Esc — отмена)' : (viewMode === '2d' ? 'Вид 2D: перетаскивайте устройства мышью, пустое место — панорама, колесо — масштаб' : 'Вид 3D: вращение — перетаскивание пустого места, колесо — масштаб, Shift+перетаскивание — сдвиг');
}

function updateToolbar() {
  const b2 = $('#nl-view-2d'), b3 = $('#nl-view-3d');
  if (b2) b2.classList.toggle('is-on', viewMode === '2d');
  if (b3) b3.classList.toggle('is-on', viewMode === '3d');
  const u = $('#nl-undo'), r = $('#nl-redo');
  if (u) u.disabled = !undoStack.length;
  if (r) r.disabled = !redoStack.length;
  const del = $('#nl-del-dev'); if (del) del.disabled = !selectedId;
}

function renderProps() {
  const box = $('#nl-props'); if (!box) return;
  const p = current(); box.innerHTML = '';
  if (!p) return;
  const dev = selectedId ? p.devices.find((d) => d.id === selectedId) : null;
  box.appendChild(h('h2', 'nl-panel-title', 'Устройство'));
  if (pendingPort) {
    const pend = h('p', 'nl-hint-line', 'Выберите на схеме устройство, к которому подключить порт ' + pendingPort.p + '.');
    box.appendChild(pend);
    const cancel = h('button', 'hn-btn hn-btn--ghost hn-btn--sm', 'Отменить соединение'); cancel.type = 'button';
    cancel.addEventListener('click', () => { pendingPort = null; renderWorkspace(); });
    box.appendChild(cancel);
  }
  if (!dev) {
    box.appendChild(h('p', 'nl-hint-line', 'Выберите устройство на схеме или добавьте новое из палитры слева. Затем настройте его в консоли и соедините порты.'));
    return;
  }
  const title = h('input', 'nl-input'); title.type = 'text'; title.value = dev.name; title.setAttribute('aria-label', 'Имя устройства');
  title.addEventListener('change', () => { snapshot(); dev.name = title.value.trim() || dev.name; if (dev.cfg) { if (dev.type === 'ecorouter') dev.cfg.hostname = dev.cfg.hostname === dev.name ? dev.name : dev.cfg.hostname; } touch(); persist(); rebuildScene(); renderDock(); });
  box.appendChild(title);
  const meta = E.TYPES[dev.type];
  box.appendChild(h('p', 'nl-dev-os', meta.label + ' · ' + meta.kind + ' · ' + meta.os));

  const actions = h('div', 'nl-row-actions');
  const cBtn = h('button', 'hn-btn hn-btn--accent hn-btn--sm', 'Открыть консоль'); cBtn.type = 'button';
  cBtn.addEventListener('click', () => { termDevId = dev.id; setDock('console'); });
  actions.appendChild(cBtn);
  if (meta.hasFs) {
    const fBtn = h('button', 'hn-btn hn-btn--ghost hn-btn--sm', 'Файлы устройства'); fBtn.type = 'button';
    fBtn.addEventListener('click', () => { fileDevId = dev.id; setDock('files'); });
    actions.appendChild(fBtn);
  }
  const dBtn = h('button', 'hn-btn hn-btn--ghost hn-btn--sm', 'Удалить устройство'); dBtn.type = 'button'; dBtn.id = 'nl-del-dev';
  dBtn.addEventListener('click', () => deleteDevice(dev.id));
  actions.appendChild(dBtn);
  box.appendChild(actions);

  // Интерфейсы
  box.appendChild(h('h3', 'nl-sub-title', 'Интерфейсы'));
  const ifs = E.getIfaces(p, dev);
  if (!ifs.length) box.appendChild(h('p', 'nl-hint-line', dev.type === 'ecorouter' ? 'Интерфейсы не настроены. В консоли: interface vl100 → ip address …' : 'IP-адреса не настроены: открой «Файлы» и заполни /etc/net/ifaces/ensN/ipv4address.'));
  else {
    const ul = h('ul', 'nl-if-list');
    ifs.forEach((i) => {
      const li = h('li', 'nl-if-item');
      li.appendChild(h('b', '', i.name));
      li.appendChild(h('span', 'nl-if-ip', i.ip + '/' + i.prefix));
      li.appendChild(h('em', 'nl-if-state ' + (i.up ? 'is-up' : 'is-down'), i.up ? 'UP' : 'DOWN'));
      if (i.nat) li.appendChild(h('small', '', 'nat ' + i.nat));
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  // Порты и связи
  box.appendChild(h('h3', 'nl-sub-title', 'Порты и соединения'));
  const linked = E.linkedPorts(p, dev.id);
  const plist = h('ul', 'nl-port-list');
  meta.ports.forEach((port) => {
    const li = h('li', 'nl-port-item');
    li.appendChild(h('code', '', port));
    if (linked[port]) {
      const peer = devById(linked[port].dev);
      li.appendChild(h('span', 'nl-port-peer', '→ ' + (peer ? peer.name : '?') + ':' + linked[port].port));
    } else {
      const b = h('button', 'nl-mini-btn', 'Соединить'); b.type = 'button';
      b.setAttribute('data-connect-port', port);
      b.addEventListener('click', () => { pendingPort = { d: dev.id, p: port }; renderWorkspace(); });
      li.appendChild(b);
    }
    plist.appendChild(li);
  });
  box.appendChild(plist);
  const links = p.links.filter((l) => l.a.d === dev.id || l.b.d === dev.id);
  if (links.length) {
    const lul = h('ul', 'nl-link-list');
    links.forEach((l) => {
      const da = devById(l.a.d), db = devById(l.b.d);
      const li = h('li', 'nl-link-item');
      li.appendChild(h('span', '', (da ? da.name : '?') + ':' + l.a.p + ' ↔ ' + (db ? db.name : '?') + ':' + l.b.p));
      const x = h('button', 'nl-mini-btn', 'Удалить связь'); x.type = 'button';
      x.addEventListener('click', () => { snapshot(); p.links = p.links.filter((k) => k.id !== l.id); touch(); persist(); renderWorkspace(); });
      li.appendChild(x);
      lul.appendChild(li);
    });
    box.appendChild(lul);
  }
}

function deleteDevice(id) {
  const p = current(); if (!p) return;
  snapshot();
  p.devices = p.devices.filter((d) => d.id !== id);
  p.links = p.links.filter((l) => l.a.d !== id && l.b.d !== id);
  if (selectedId === id) selectedId = p.devices.length ? p.devices[0].id : null;
  if (termDevId === id) termDevId = p.devices.length ? p.devices[0].id : null;
  if (fileDevId === id) fileDevId = selectedId;
  touch(); persist(); renderWorkspace();
}

function addDeviceToProject(type) {
  const p = current(); if (!p) return;
  snapshot();
  const n = p.devices.length;
  const dev = E.addDevice(p, type, null, (n % 4) * 6 - 9, Math.floor(n / 4) * 6 - 3);
  ensureDevState(dev);
  selectedId = dev.id; termDevId = dev.id; fileDevId = dev.id;
  touch(); persist(); renderWorkspace();
}

/* Модальное окно */
function openModal(title, content, onClose) {
  const modal = $('#nl-modal'); if (!modal) return;
  const box = $('.nl-modal-box', modal); box.innerHTML = '';
  const head = h('div', 'nl-modal-head');
  head.appendChild(h('h2', '', title));
  const x = h('button', 'hn-btn hn-btn--ghost hn-btn--sm', 'Закрыть'); x.type = 'button'; x.addEventListener('click', closeModal);
  head.appendChild(x); box.appendChild(head);
  const body = h('div', 'nl-modal-body'); body.appendChild(content); box.appendChild(body);
  modal.hidden = false; modal._onClose = onClose || null;
  const f = box.querySelector('textarea, input, button'); if (f) f.focus({ preventScroll: true });
}
function closeModal() {
  const modal = $('#nl-modal'); if (!modal || modal.hidden) return;
  modal.hidden = true; $('.nl-modal-box', modal).innerHTML = '';
  const cb = modal._onClose; modal._onClose = null; if (cb) cb();
}

function openLinkModal(targetDev) {
  const p = current(); if (!p || !pendingPort) return;
  const src = pendingPort;
  const box = h('div', 'nl-link-modal');
  box.appendChild(h('p', 'nl-hint-line', 'Устройство ' + targetDev.name + '. Выберите свободный порт для подключения к ' + (devById(src.d) || {}).name + ':' + src.p + '.'));
  const list = h('div', 'nl-port-choices');
  const busy = E.linkedPorts(p, targetDev.id);
  E.TYPES[targetDev.type].ports.forEach((port) => {
    const b = h('button', 'nl-choice-btn', port + (busy[port] ? ' · занят' : ' · свободен')); b.type = 'button'; b.disabled = !!busy[port];
    b.addEventListener('click', () => {
      snapshot();
      p.links.push({ id: E.uid('l'), a: { d: src.d, p: src.p }, b: { d: targetDev.id, p: port } });
      pendingPort = null; touch(); persist(); closeModal(); renderWorkspace();
    });
    list.appendChild(b);
  });
  box.appendChild(list);
  openModal('Новое соединение', box, () => { pendingPort = null; renderWorkspace(); });
}

/* ===================== Док: консоль, файлы, PDU, справка ===================== */
function setDock(name) {
  dock = name;
  $$('[data-dock-tab]').forEach((b) => { const on = b.getAttribute('data-dock-tab') === name; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); });
  $$('[data-dock-panel]').forEach((p) => { p.hidden = p.getAttribute('data-dock-panel') !== name; });
  renderDock();
  if (name === 'tasks') renderTasks();
}

function fillDeviceSelect(sel, p, currentVal) {
  if (!sel) return;
  sel.innerHTML = '';
  if (!p.devices.length) { const o = h('option', '', 'Нет устройств'); o.value = ''; sel.appendChild(o); return; }
  p.devices.forEach((d) => { const o = h('option', '', d.name + ' (' + E.TYPES[d.type].label + ')'); o.value = d.id; sel.appendChild(o); });
  if (currentVal && p.devices.some((d) => d.id === currentVal)) sel.value = currentVal; else sel.value = p.devices[0].id;
}

function renderDock() {
  const p = current(); if (!p) return;
  fillDeviceSelect($('#nl-term-dev'), p, termDevId);
  if (!termDevId || !p.devices.some((d) => d.id === termDevId)) termDevId = p.devices.length ? p.devices[0].id : null;
  renderTerm();
  fileDevId = fileDevId && p.devices.some((d) => d.id === fileDevId) ? fileDevId : termDevId;
  renderFiles();
  if ($('#nl-pdu-from')) fillDeviceSelect($('#nl-pdu-from'), p, $('#nl-pdu-from').value);
  if (dock === 'tasks') renderTasks();
}

function renderTerm() {
  const out = $('#nl-term-out'); if (!out) return;
  const dev = termDevId ? devById(termDevId) : null;
  const hint = $('#nl-term-prompt');
  if (!dev) { out.textContent = 'Добавьте устройство и выберите его для консоли.'; if (hint) hint.textContent = '$'; return; }
  ensureDevState(dev);
  out.textContent = (termOut[dev.id] || []).join('\n');
  out.scrollTop = out.scrollHeight;
  if (hint) hint.textContent = promptFor(dev, cliStates[dev.id]);
}

function runTermCommand(cmd) {
  const p = current(); const dev = termDevId ? devById(termDevId) : null;
  if (!p || !dev) return;
  ensureDevState(dev);
  const st = cliStates[dev.id];
  const line = String(cmd || '').trim();
  if (!line) return;
  if (!termOut[dev.id]) termOut[dev.id] = [];
  const arr = termOut[dev.id];
  arr.push(promptFor(dev, st) + line);
  const res = execCli(p, dev, st, line);
  if (res.clear) arr.length = 0;
  else (res.lines || []).forEach((l) => arr.push(l));
  if (arr.length > 400) arr.splice(0, arr.length - 400);
  touch(); persist();
  renderTerm();
  if (selectedId === dev.id) renderProps();
  if (dock === 'tasks') renderTasks();
  if (res.editor) openEditor(dev, res.editor);
}

function renderFiles() {
  const list = $('#nl-file-list'), view = $('#nl-file-view'), editBtn = $('#nl-file-edit'), label = $('#nl-file-dev-label');
  if (!list) return;
  const dev = fileDevId ? devById(fileDevId) : null;
  list.innerHTML = '';
  if (editBtn) editBtn.disabled = true;
  if (label) label.textContent = dev ? dev.name + ' · ' + E.TYPES[dev.type].label : '';
  if (!dev || !E.TYPES[dev.type].hasFs) {
    if (view) view.textContent = 'У выбранного устройства нет файловой системы: EcoRouter настраивается через CLI.';
    return;
  }
  const keys = Object.keys(dev.cfg.fs || {}).sort();
  if (!filePath || !keys.includes(filePath)) filePath = filePath && keys.includes(filePath) ? filePath : keys[0];
  keys.forEach((k) => {
    const b = h('button', 'nl-file-btn' + (k === filePath ? ' is-on' : ''), k); b.type = 'button';
    b.addEventListener('click', () => { filePath = k; renderFiles(); });
    list.appendChild(b);
  });
  if (view) view.textContent = filePath ? (dev.cfg.fs[filePath] || '(пустой файл)') : 'Файлов нет';
  if (editBtn) {
    editBtn.disabled = !filePath;
    editBtn.onclick = () => openEditor(dev, filePath);
  }
}

function openEditor(dev, path) {
  const wrap = h('div', 'nl-editor');
  wrap.appendChild(h('p', 'nl-hint-line', 'Файл ' + path + ' · встроенный аналог mcedit. После сохранения изменения сразу попадут в конфигурацию устройства.'));
  const ta = h('textarea', 'nl-editor-area'); ta.value = dev.cfg.fs[path] || ''; ta.rows = 16; ta.spellcheck = false; ta.setAttribute('aria-label', 'Содержимое файла ' + path);
  wrap.appendChild(ta);
  const row = h('div', 'nl-row-actions');
  const save = h('button', 'hn-btn hn-btn--accent hn-btn--sm', 'Сохранить файл'); save.type = 'button';
  save.addEventListener('click', () => {
    snapshot();
    E.fsWrite(dev, path, ta.value);
    dev.cfg.journal.push('mcedit: ' + path + ' обновлён');
    if (dev.cfg.leases) delete dev.cfg.leases; // перечитать DHCP при изменении options
    touch(); persist(); closeModal();
    const arr = termOut[dev.id] || (termOut[dev.id] = []); arr.push('mcedit: ' + path + ' сохранён (' + ta.value.length + ' симв.)');
    renderWorkspace();
  });
  const cancel = h('button', 'hn-btn hn-btn--ghost hn-btn--sm', 'Отмена'); cancel.type = 'button'; cancel.addEventListener('click', closeModal);
  row.appendChild(save); row.appendChild(cancel);
  wrap.appendChild(row);
  openModal('mcedit · ' + path, wrap);
}

function runPdu() {
  const p = current(); const out = $('#nl-pdu-out'); if (!p || !out) return;
  const from = $('#nl-pdu-from').value;
  const ip = ($('#nl-pdu-ip').value || '').trim();
  const proto = $('#nl-pdu-proto').value;
  const port = Number($('#nl-pdu-port').value || 0);
  const dev = devById(from);
  if (!dev) { out.textContent = 'Сначала добавьте устройство.'; return; }
  const r = proto === 'icmp' ? E.ping(p, from, ip) : E.tcpCheck(p, from, ip, port);
  const lines = r.log.concat(r.trace && r.trace.length ? ['— журнал прохождения:'] : [], r.trace || []);
  out.textContent = (r.ok ? '✓ ' : '✗ ') + lines.join('\n');
  persist(); renderProps();
  if (r.ok && proto === 'icmp') rebuildScene();
}

/* ===================== Сценарии-задания (автопроверка) ===================== */
function renderTasks() {
  const list = $('#nl-tasks-list'); const summary = $('#nl-tasks-summary'); const fill = $('#nl-tasks-fill');
  if (!list) return;
  const p = current(); list.innerHTML = '';
  if (!p) { if (summary) summary.textContent = 'Нет активного проекта.'; return; }
  const tasks = tasksForTemplate(p.template || 'empty');
  if (!tasks.length) {
    if (summary) summary.textContent = 'Сценарии-задания доступны в шаблонах «Демонстрационный экзамен 2027». Создайте проект из шаблона, чтобы пройти автопроверку по адресации, VLAN, GRE, OSPF, NAT, DHCP, DNS и SSH 2027.';
    if (fill) fill.style.setProperty('--v', '0%');
    return;
  }
  const all = checkAllTasks(p);
  if (summary) {
    summary.textContent = 'Проект «' + (p.name || '') + '»: выполнено ' + all.done + ' из ' + all.total + ' заданий. Нажмите «Проверить всё» после изменений в конфигурации.';
  }
  if (fill) fill.style.setProperty('--v', Math.round(all.done / Math.max(1, all.total) * 100) + '%');
  all.results.forEach((r) => {
    const card = h('article', 'nl-task' + (r.done ? ' is-done' : ''));
    const head = h('div', 'nl-task-head');
    head.appendChild(h('h3', 'nl-task-title', r.title));
    head.appendChild(h('span', 'nl-task-badge ' + (r.done ? 'is-ok' : 'is-wait'), r.done ? 'выполнено' : r.passed + '/' + r.total));
    card.appendChild(head);
    if (r.goal) card.appendChild(h('p', 'nl-task-goal', r.goal));
    if (r.steps && r.steps.length) {
      const det = h('details', 'nl-task-details');
      det.appendChild(h('summary', '', 'Что нужно настроить'));
      const ul = h('ul', 'nl-task-steps');
      r.steps.forEach((s) => ul.appendChild(h('li', '', s)));
      det.appendChild(ul); card.appendChild(det);
    }
    const ul = h('ul', 'nl-task-checks');
    r.items.forEach((it) => ul.appendChild(h('li', it.ok ? 'is-ok' : 'is-fail', (it.ok ? '✓ ' : '✕ ') + it.label)));
    card.appendChild(ul);
    list.appendChild(card);
  });
}

/* ===================== 3D-сцена (Three.js) ===================== */
function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }

function init3D() {
  canvas = $('#nl-canvas'); canvasWrap = $('#nl-canvas-wrap');
  if (!canvas || !canvasWrap) return;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    const fb = $('#nl-fallback'); if (fb) fb.hidden = false;
    if (canvas) canvas.hidden = true;
    sceneDeps = { failed: true, root: null }; return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera3d = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 400);
  camera2d = new THREE.OrthographicCamera(-20, 20, 12, -12, 0.1, 400);
  activeCamera = camera3d;
  raycaster = new THREE.Raycaster();
  const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.25); scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xffffff, 1.5); dir.position.set(9, 16, 11); scene.add(dir);
  sceneDeps = { root: new THREE.Group(), failed: false };
  scene.add(sceneDeps.root);

  canvas.addEventListener('pointerdown', onCanvasDown);
  canvas.addEventListener('pointermove', onCanvasMove);
  canvas.addEventListener('pointerup', onCanvasUp);
  canvas.addEventListener('pointercancel', onCanvasUp);
  canvas.addEventListener('wheel', onCanvasWheel, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => updateCamera()).observe(canvasWrap);
  window.addEventListener('resize', updateCamera);
  const themeBtn = document.querySelector('[data-hn-theme]');
  if (themeBtn) themeBtn.addEventListener('click', () => setTimeout(() => { if (current()) rebuildScene(); }, 60));

  function tick() { if (sceneDeps && !sceneDeps.failed) { updateCamera(); renderer.render(scene, activeCamera); } requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
}

function updateCamera() {
  if (!sceneDeps || sceneDeps.failed || !canvas) return;
  const w = Math.max(1, canvas.clientWidth || canvasWrap.clientWidth || 800);
  const h = Math.max(1, canvas.clientHeight || canvasWrap.clientHeight || 460);
  if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
    renderer.setSize(w, h, false);
  }
  if (viewMode === '2d') {
    const aspect = w / h; const half = orbit.zoom2d / 2;
    camera2d.left = -half * aspect; camera2d.right = half * aspect; camera2d.top = half; camera2d.bottom = -half;
    camera2d.updateProjectionMatrix();
    camera2d.position.set(orbit.tx, 80, orbit.tz + 0.001); camera2d.up.set(0, 0, -1); camera2d.lookAt(orbit.tx, 0, orbit.tz);
    activeCamera = camera2d;
  } else {
    camera3d.aspect = w / h; camera3d.updateProjectionMatrix();
    const sp = Math.sin(orbit.phi), cp = Math.cos(orbit.phi);
    camera3d.position.set(orbit.tx + orbit.radius * sp * Math.sin(orbit.theta), orbit.radius * cp + 1.2, orbit.tz + orbit.radius * sp * Math.cos(orbit.theta));
    camera3d.up.set(0, 1, 0); camera3d.lookAt(orbit.tx, 0.4, orbit.tz);
    activeCamera = camera3d;
  }
}

function disposeGroup(group) {
  if (!group) return;
  group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
    }
  });
  while (group.children.length) group.remove(group.children[0]);
}

function makeLabel(dev, meta) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  const dark = isDark();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 40px "Golos Text", Arial, sans-serif';
  ctx.fillStyle = dark ? '#f4f4f1' : '#161616';
  ctx.fillText(String(dev.name).slice(0, 22), 256, 44);
  ctx.font = '500 24px "JetBrains Mono", Consolas, monospace';
  ctx.fillStyle = dark ? '#b9b9b4' : '#5c5c5c';
  ctx.fillText(meta.label + ' · ' + meta.kind, 256, 90);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(5.4, 1.35, 1); sprite.position.set(0, 2.35, 0);
  return sprite;
}

function rebuildScene() {
  if (!sceneDeps || sceneDeps.failed) return;
  const p = current(); if (!p) return;
  const root = sceneDeps.root;
  disposeGroup(root);
  meshByDev = {}; linkObjs = [];
  const dark = isDark();
  const grid = new THREE.GridHelper(64, 32, dark ? 0x5c5c5c : 0xb9b6ad, dark ? 0x333333 : 0xe1dfd8);
  grid.material.transparent = true; grid.material.opacity = 0.55; grid.position.y = 0.01; root.add(grid);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.MeshBasicMaterial({ color: dark ? 0x1b1b1b : 0xf4f3ee, transparent: true, opacity: 0.55 }));
  plane.rotation.x = -Math.PI / 2; plane.position.y = 0; root.add(plane);

  p.devices.forEach((dev) => {
    const meta = E.TYPES[dev.type] || E.TYPES.ecorouter;
    const g = new THREE.Group(); g.position.set(Number(dev.x) || 0, 0, Number(dev.z) || 0);
    const geo = new THREE.BoxGeometry(2.6, 1.1, 1.8);
    const mat = new THREE.MeshStandardMaterial({ color: meta.color, roughness: 0.55, metalness: 0.15 });
    const box = new THREE.Mesh(geo, mat); box.position.y = 0.55; g.add(box);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: dark ? 0xffffff : 0xffffff, transparent: true, opacity: 0.28 }));
    edges.position.y = 0.55; g.add(edges);
    // «передняя панель»: ряд портов-индикаторов
    meta.ports.forEach((pt, i) => {
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.06), new THREE.MeshBasicMaterial({ color: E.portActive(p, dev, pt) ? 0x7fe0a8 : 0x555555 }));
      dot.position.set(-0.9 + i * 0.45, 0.95, 0.91); g.add(dot);
    });
    g.add(makeLabel(dev, meta));
    if (selectedId === dev.id) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.4, 40), new THREE.MeshBasicMaterial({ color: 0x58d1e5, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
    }
    g.userData.devId = dev.id;
    meshByDev[dev.id] = g; root.add(g);
  });

  p.links.forEach((l) => {
    const a = p.devices.find((d) => d.id === l.a.d), b = p.devices.find((d) => d.id === l.b.d);
    if (!a || !b) return;
    const pts = [new THREE.Vector3(Number(a.x) || 0, 0.58, Number(a.z) || 0), new THREE.Vector3(Number(b.x) || 0, 0.58, Number(b.z) || 0)];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const on = E.linkUp(p, l);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: on ? 0x2c9f5b : 0x8a8f98 }));
    linkObjs.push({ link: l, line });
    root.add(line);
  });
  updateCamera();
}

function refreshLinkLines() {
  const p = current(); if (!p || !linkObjs.length) return;
  linkObjs.forEach(({ link, line }) => {
    const a = p.devices.find((d) => d.id === link.a.d), b = p.devices.find((d) => d.id === link.b.d);
    if (!a || !b) return;
    const pos = line.geometry.attributes.position;
    pos.setXYZ(0, Number(a.x) || 0, 0.58, Number(a.z) || 0);
    pos.setXYZ(1, Number(b.x) || 0, 0.58, Number(b.z) || 0);
    pos.needsUpdate = true;
    line.material.color.setHex(E.linkUp(p, link) ? 0x2c9f5b : 0x8a8f98);
  });
}

function ndcFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
}
function pickDevice(e) {
  if (!activeCamera || !raycaster) return null;
  raycaster.setFromCamera(ndcFromEvent(e), activeCamera);
  const groups = Object.values(meshByDev);
  const hits = raycaster.intersectObjects(groups, true);
  for (const hit of hits) {
    let o = hit.object;
    while (o && !o.userData.devId) o = o.parent;
    if (o && o.userData.devId) return o.userData.devId;
  }
  return null;
}
function planePoint(e) {
  raycaster.setFromCamera(ndcFromEvent(e), activeCamera);
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const vec = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(plane, vec)) return vec;
  return null;
}

function onCanvasDown(e) {
  if (!current() || !sceneDeps || sceneDeps.failed) return;
  pointer.down = { x: e.clientX, y: e.clientY, moved: false, mode: null };
  const hit = pickDevice(e);
  if (hit) {
    if (pendingPort && pendingPort.d !== hit) { openLinkModal(devById(hit)); pointer.down = null; return; }
    selectedId = hit;
    const dev = devById(hit);
    if (dev && e.button === 0) {
      dragDev = hit; dragMoved = false; snapshotBeforeDrag = JSON.stringify(current());
      const pt = planePoint(e);
      if (pt) dragOffset = { x: (Number(dev.x) || 0) - pt.x, z: (Number(dev.z) || 0) - pt.z };
      pointer.down.mode = 'device';
    }
    renderProps(); updateToolbar();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    rebuildScene();
    return;
  }
  pointer.down.mode = (e.shiftKey || viewMode === '2d' || e.button === 2) ? 'pan' : 'orbit';
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
}

function onCanvasMove(e) {
  if (!pointer.down || !current()) return;
  const dx = e.clientX - pointer.down.x, dy = e.clientY - pointer.down.y;
  if (Math.abs(dx) + Math.abs(dy) > 3) pointer.down.moved = true;
  pointer.down.x = e.clientX; pointer.down.y = e.clientY;
  if (pointer.down.mode === 'device' && dragDev) {
    const pt = planePoint(e);
    const dev = devById(dragDev);
    if (pt && dev) {
      dev.x = Math.round((pt.x + (dragOffset ? dragOffset.x : 0)) * 2) / 2;
      dev.z = Math.round((pt.z + (dragOffset ? dragOffset.z : 0)) * 2) / 2;
      const g = meshByDev[dragDev]; if (g) g.position.set(dev.x, 0, dev.z);
      refreshLinkLines(); dragMoved = true;
    }
  } else if (pointer.down.mode === 'orbit' && viewMode === '3d') {
    orbit.theta -= dx * 0.008;
    orbit.phi = Math.max(0.18, Math.min(1.42, orbit.phi - dy * 0.006));
  } else if (pointer.down.mode === 'pan') {
    const k = (viewMode === '2d' ? orbit.zoom2d : orbit.radius) * 0.0016;
    const ct = Math.cos(orbit.theta), st = Math.sin(orbit.theta);
    if (viewMode === '2d') { orbit.tx -= dx * k * 1.4; orbit.tz -= dy * k * 1.4; }
    else { orbit.tx -= (dx * ct - dy * st) * k; orbit.tz -= (dx * st + dy * ct) * k; }
  }
}

function onCanvasUp(e) {
  if (!pointer.down) return;
  const mode = pointer.down.mode; const moved = pointer.down.moved;
  pointer.down = null;
  try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  if (mode === 'device' && dragDev) {
    const dev = devById(dragDev);
    if (dragDev === selectedId && dev) { /* остаётся выбранным */ }
    if (dragMoved && snapshotBeforeDrag && current() && JSON.stringify(current()) !== snapshotBeforeDrag) {
      undoStack.push(snapshotBeforeDrag); if (undoStack.length > 40) undoStack.shift();
      redoStack = [];
      touch(); persist();
    }
    dragDev = null; dragMoved = false; snapshotBeforeDrag = null;
    renderProps(); updateToolbar();
  } else if (mode && !moved) {
    if (selectedId) { selectedId = null; renderProps(); updateToolbar(); rebuildScene(); }
  }
}

function onCanvasWheel(e) {
  e.preventDefault();
  if (viewMode === '2d') orbit.zoom2d = Math.max(8, Math.min(60, orbit.zoom2d * Math.exp(e.deltaY * 0.0012)));
  else orbit.radius = Math.max(7, Math.min(70, orbit.radius * Math.exp(e.deltaY * 0.0012)));
  updateCamera();
}

function setViewMode(mode) {
  viewMode = mode === '2d' ? '2d' : '3d';
  updateToolbar(); updateCamera();
  const hint = $('#nl-mode-hint');
  if (hint) hint.textContent = viewMode === '2d' ? 'Вид 2D: перетаскивайте устройства мышью, пустое место — панорама, колесо — масштаб' : 'Вид 3D: вращение — перетаскивание пустого места, колесо — масштаб, Shift+перетаскивание — сдвиг';
}

/* ===================== Инициализация и события ===================== */
function newProjectFromForm() {
  const inp = $('#nl-new-name');
  const tplEl = $('#nl-template');
  const tplId = tplEl ? tplEl.value : 'empty';
  const tpl = templateById(tplId);
  const name = (inp && inp.value.trim()) || tpl.defaultName || 'Новый проект';
  const p = createProject(name, tplId);
  if (inp) { inp.value = ''; inp.placeholder = 'Например: Сеть офиса HQ'; }
  if (tplEl) tplEl.value = 'empty';
  updateTemplateNote();
  openProject(p.id);
}

function updateTemplateNote() {
  const tplEl = $('#nl-template'); const desc = $('#nl-template-desc'); const inp = $('#nl-new-name');
  if (!tplEl || !desc) return;
  const t = templateById(tplEl.value);
  desc.textContent = '';
  if (t.id !== 'empty') {
    if (t.beta) desc.appendChild(h('span', 'nl-beta', 'бета'));
    desc.appendChild(document.createTextNode(' ' + t.label + (t.short ? ' · ' + t.short : '') + ': ' + t.desc));
  } else {
    desc.textContent = 'Выберите готовый шаблон или создайте пустой проект и соберите схему вручную.';
  }
  if (inp) inp.placeholder = t.id !== 'empty' ? t.defaultName : 'Например: Сеть офиса HQ';
}

function initApp() {
  loadProjects();
  // Каталог
  const newBtn = $('#nl-new-btn'); if (newBtn) newBtn.addEventListener('click', newProjectFromForm);
  const nameInp = $('#nl-new-name'); if (nameInp) nameInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); newProjectFromForm(); } });
  const tpl = $('#nl-template');
  if (tpl) tpl.addEventListener('change', updateTemplateNote);
  updateTemplateNote();
  const importBtn = $('#nl-import-btn'), importFile = $('#nl-import-file');
  if (importBtn && importFile) {
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', () => {
      const f = importFile.files && importFile.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const p = importProject(safeParse(String(reader.result), null));
        importFile.value = '';
        const msg = $('#nl-import-msg');
        if (p) { if (msg) msg.textContent = 'Импортирован проект «' + p.name + '».'; renderCatalog(); }
        else if (msg) msg.textContent = 'Не удалось импортировать: ожидается JSON проекта с полями devices и links.';
      };
      reader.readAsText(f);
    });
  }
  const list = $('#nl-project-list');
  if (list) list.addEventListener('click', (e) => {
    const btn = e.target.closest ? e.target.closest('[data-act]') : null; if (!btn) return;
    const id = btn.getAttribute('data-id'); const p = projects.find((x) => x.id === id); if (!p) return;
    const act = btn.getAttribute('data-act');
    if (act === 'open') openProject(id);
    else if (act === 'export') downloadJson(p, (p.name || 'netlab-project').replace(/[^\wа-яё -]+/gi, '').trim() + '.json');
    else if (act === 'duplicate') {
      const copy = JSON.parse(JSON.stringify(p)); copy.id = E.uid('p'); copy.name = p.name + ' (копия)'; copy.updated = new Date().toISOString();
      projects.unshift(copy); persist(); renderCatalog();
    } else if (act === 'rename') {
      const nn = window.prompt('Новое название проекта', p.name); if (nn && nn.trim()) { p.name = nn.trim(); p.updated = new Date().toISOString(); persist(); renderCatalog(); }
    } else if (act === 'delete') {
      if (window.confirm('Удалить проект «' + p.name + '»? Это действие нельзя отменить.')) {
        projects = projects.filter((x) => x.id !== id);
        if (activeId === id) activeId = null;
        persist(); renderCatalog();
      }
    }
  });

  // Рабочая область
  const back = $('#nl-back'); if (back) back.addEventListener('click', () => { persist(); showView('catalog'); if (location.hash) history.replaceState(null, '', location.pathname + location.search); });
  const pname = $('#nl-project-name');
  if (pname) pname.addEventListener('change', () => { const p = current(); if (p) { p.name = pname.value.trim() || p.name; touch(); persist(); } });
  const exp = $('#nl-export'); if (exp) exp.addEventListener('click', () => { const p = current(); if (p) downloadJson(p, (p.name || 'netlab-project').replace(/[^\wа-яё -]+/gi, '').trim() + '.json'); });
  const b2 = $('#nl-view-2d'), b3 = $('#nl-view-3d');
  if (b2) b2.addEventListener('click', () => setViewMode('2d'));
  if (b3) b3.addEventListener('click', () => setViewMode('3d'));
  const u = $('#nl-undo'); if (u) u.addEventListener('click', undo);
  const r = $('#nl-redo'); if (r) r.addEventListener('click', redo);

  const palette = $('#nl-palette');
  if (palette) palette.addEventListener('click', (e) => {
    const btn = e.target.closest ? e.target.closest('[data-add-device]') : null; if (!btn) return;
    addDeviceToProject(btn.getAttribute('data-add-device'));
  });

  $$('[data-dock-tab]').forEach((b) => b.addEventListener('click', () => setDock(b.getAttribute('data-dock-tab'))));
  const termDev = $('#nl-term-dev'); if (termDev) termDev.addEventListener('change', () => { termDevId = termDev.value; renderTerm(); });
  const termForm = $('#nl-term-form'), termIn = $('#nl-term-in');
  if (termForm && termIn) {
    termForm.addEventListener('submit', (e) => { e.preventDefault(); const v = termIn.value; termIn.value = ''; runTermCommand(v); });
    termIn.addEventListener('keydown', (e) => {
      const dev = termDevId ? devById(termDevId) : null; if (!dev || !cliStates[dev.id]) return;
      const hist = cliStates[dev.id].history || [];
      if (e.key === 'ArrowUp') { if (!hist.length) return; cliStates[dev.id].hpos = Math.max(0, (cliStates[dev.id].hpos == null ? hist.length : cliStates[dev.id].hpos) - 1); termIn.value = hist[cliStates[dev.id].hpos] || ''; e.preventDefault(); }
      else if (e.key === 'ArrowDown') { const cur = cliStates[dev.id].hpos; if (cur == null) return; cliStates[dev.id].hpos = Math.min(hist.length, cur + 1); termIn.value = cliStates[dev.id].hpos >= hist.length ? '' : (hist[cliStates[dev.id].hpos] || ''); e.preventDefault(); }
    });
  }
  const pduRun = $('#nl-pdu-run'); if (pduRun) pduRun.addEventListener('click', runPdu);
  const tasksCheck = $('#nl-tasks-check'); if (tasksCheck) tasksCheck.addEventListener('click', renderTasks);
  const pduProto = $('#nl-pdu-proto'), pduPort = $('#nl-pdu-port');
  if (pduProto && pduPort) {
    const sync = () => { pduPort.disabled = pduProto.value !== 'tcp'; };
    pduProto.addEventListener('change', sync); sync();
  }

  // Модальные окна
  const modal = $('#nl-modal');
  if (modal) {
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (modal && !modal.hidden) closeModal(); else if (pendingPort) { pendingPort = null; renderWorkspace(); } }
  });

  // Стартовый экран
  if (location.hash === '#workspace' && activeId && current()) openProject(activeId);
  else { showView('catalog'); }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp); else initApp();

/* Небольшой мост для отладки и автотестов страницы (не влияет на работу интерфейса) */
window.__netlab = {
  project: current,
  projects: () => projects,
  tasks: () => checkAllTasks(current() || { template: 'empty', devices: [], links: [] }),
  select(id) {
    const d = devById(id); if (!d) return;
    if (pendingPort && pendingPort.d !== id) { openLinkModal(d); return; }
    selectedId = id; renderProps(); updateToolbar(); rebuildScene();
  }
};

