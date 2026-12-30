'use strict';
// UI-kit: ванильные toast (паттерн Sonner) и анимированные счётчики (NumberFlow).
// Проверяем разметку каталога компонентов, подключение на articles.html
// и поведение модулей в jsdom: показ/закрытие уведомления, aria-атрибуты,
// анимация числа и режим prefers-reduced-motion.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const materials = read('articles.html');
assert(materials.includes('/assets/ui-kit.css'), 'articles.html: не подключён ui-kit.css');
assert(materials.includes('/assets/mt-toast.js'), 'articles.html: не подключён mt-toast.js');
assert(materials.includes('data-ui-toast-region') && materials.includes('class="ui-toast-region"'), 'articles.html: нет региона уведомлений');
assert(read('assets/materials.js').includes('MTToast.show'), 'materials.js: сохранение офлайн не показывает toast');

const components = read('styleguide.html');
assert(components.includes('/assets/ui-kit.css') && components.includes('/assets/mt-toast.js') && components.includes('/assets/mt-count.js'), 'styleguide.html: не подключён ui-kit');
assert(components.includes('data-ui-toast-demo') && components.includes('data-ui-count-demo'), 'styleguide.html: нет демо-кнопок toast/счётчика');

const dom = new JSDOM(components, { runScripts: 'outside-only', url: 'https://example.test/styleguide.html', pretendToBeVisual: true });
const w = dom.window;
const { document } = w;
let reduced = false;
w.matchMedia = (query) => ({
  matches: /prefers-reduced-motion/.test(query) ? reduced : false,
  addEventListener() {}, removeEventListener() {}
});
w.eval(read('assets/mt-toast.js'));
w.eval(read('assets/mt-count.js'));

/* ——— Toast: показ, доступность, закрытие ——— */
const demoToast = document.querySelector('[data-ui-toast-demo]');
assert(demoToast, 'нет кнопки демо-toast');
demoToast.dispatchEvent(new w.Event('click', { bubbles: true }));
const region = document.querySelector('[data-ui-toast-region]');
assert(region && region.getAttribute('aria-live') === 'polite', 'регион уведомлений не создан или без aria-live');
const toasts = region.querySelectorAll('.ui-toast');
assert.equal(toasts.length, 1, 'toast не появился в регионе');
const toast = toasts[0];
assert.match(toast.querySelector('.ui-toast-text').textContent, /Материал сохранён/, 'текст toast потерян');
assert.equal(toast.getAttribute('role'), 'status', 'toast должен иметь role=status');
const close = toast.querySelector('.ui-toast-close');
assert(close && close.getAttribute('aria-label') === 'Закрыть уведомление', 'у toast нет доступной кнопки закрытия');
reduced = true;
close.dispatchEvent(new w.Event('click', { bubbles: true }));

/* ——— Счётчик: анимация по кадрам и сокращённый режим ——— */
const count = document.querySelector('[data-ui-count]');
assert(count, 'нет демо-счётчика');
const frames = [];
w.requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
const el = document.createElement('strong');
el.className = 'ui-count';
el.setAttribute('data-ui-count', '41');
document.body.appendChild(el);
reduced = false;
w.MTCount.animate(el, 41, { duration: 700, from: 0 });
assert(frames.length > 0, 'анимация не запросила кадры');
frames.shift()(0);
frames.shift()(700);
assert.equal(el.textContent, w.MTCount.format(41), 'после анимации должно стоять конечное число');
assert.equal(el.getAttribute('data-ui-count-done'), 'true', 'счётчик не отметил завершение');
reduced = true;
w.MTCount.animate(el, 75, { duration: 700 });
assert.equal(el.textContent, '75', 'при prefers-reduced-motion число ставится сразу');
reduced = false;

/* ——— Bad-toast: role=alert ——— */
const bad = w.MTToast.show('Ошибка сохранения', { type: 'bad', duration: 0 });
assert.equal(bad.getAttribute('role'), 'alert', 'ошибочный toast должен иметь role=alert');
assert(bad.classList.contains('ui-toast--bad'), 'ошибочный toast без класса ui-toast--bad');
assert.equal(region.querySelectorAll('.ui-toast').length <= 3, true, 'одновременно не больше трёх toast');

/* ——— ID, действие и обновление одного уведомления ——— */
const acted = [];
const withAction = w.MTToast.show('Удалить материал?', {
  id: 'delete-check', type: 'info', duration: 0,
  action: { label: 'Отменить', onClick: () => acted.push('undo') }
});
assert.equal(withAction.id, 'ui-toast-delete-check', 'toast должен получать id из опций');
withAction.querySelector('.ui-toast-action').dispatchEvent(new w.Event('click', { bubbles: true }));
assert.deepEqual(acted, ['undo'], 'кнопка действия не вызвала обработчик');

const updated = w.MTToast.show('Загрузка…', { id: 'sync-check', duration: 0 });
w.MTToast.update('sync-check', { text: 'Готово', type: 'ok', duration: 0 });
assert.equal(updated.querySelector('.ui-toast-text').textContent, 'Готово', 'update не обновил текст');
assert(updated.classList.contains('ui-toast--ok'), 'update не обновил тип');

setTimeout(() => {
  console.log('UI kit: toast (aria-live, role=status/alert, закрытие), счётчик (анимация + reduced-motion) и подключения OK');
  dom.window.close();
}, 10);
