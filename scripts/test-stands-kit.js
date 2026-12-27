'use strict';
// Общий kit виртуальных стендов (assets/stands-kit.js): движки DHCP и OVS
// используют один раннер автотестов и одну legacy-обёртку runCommand.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const kit = require('../assets/stands-kit.js');
assert.equal(typeof kit.createRunner, 'function', 'stands-kit: нет createRunner');
assert.equal(typeof kit.createLegacyRunCommand, 'function', 'stands-kit: нет createLegacyRunCommand');

// Раннер: упавший тест не роняет остальные и попадает в отчёт с причиной.
const runner = kit.createRunner(() => ({ ok: true }));
runner.t('a', 'ok', () => ({ ok: true, actual: '1', expected: '1' }));
runner.t('b', 'fail', () => { throw new Error('бум'); });
const summary = runner.finish();
assert.equal(summary.total, 2);
assert.equal(summary.passed, 1);
assert.equal(summary.score, 50);
assert.match(summary.results[1].actual, /исключение: бум/);

for (const [file, globalName] of [['assets/stands-dhcp.js', 'DHCP'], ['assets/stands-ovs.js', 'OVS']]) {
  const source = read(file);
  assert(source.includes("require('./stands-kit.js')"), file + ': движок не подключает stands-kit.js');
  assert(source.includes('StandsKit.createRunner(createWorld)'), file + ': раннер тестов не из kit');
  assert(source.includes('StandsKit.createLegacyRunCommand'), file + ': legacy runCommand не из kit');
  assert(!/function t\(id, title, fn\)/.test(source), file + ': дубль раннера остался в движке');
  const engine = require(path.join(ROOT, file));
  assert(engine && typeof engine.createWorld === 'function', file + ': нет createWorld');
  const result = engine.runAutotests();
  assert(result.total >= 8 && result.passed === result.total, file + ': автотесты стенда не все зелёные (' + result.passed + '/' + result.total + ')');
  const cmd = engine.runCommand(file.includes('dhcp') ? 'cat /etc/dhcp/dhcpd.conf' : 'ovs-vsctl show');
  assert(cmd && typeof cmd.out === 'string' && typeof cmd.code === 'number', file + ': legacy runCommand не вернул результат команды');
  console.log(globalName + ': автотесты ' + result.passed + '/' + result.total + ', kit подключён');
}
const htmlFiles = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
  const rel = dir + '/' + entry.name;
  return entry.isDirectory() ? htmlFiles(rel) : entry.name.endsWith('.html') ? [rel] : [];
});
let enginePages = 0;
for (const page of htmlFiles('stands')) {
  const html = read(page);
  const engineAt = Math.max(html.indexOf('/assets/stands-dhcp.js'), html.indexOf('/assets/stands-ovs.js'));
  if (engineAt === -1) continue;
  enginePages++;
  const kitAt = html.indexOf('/assets/stands-kit.js');
  const osAt = html.indexOf('/assets/os-engine.js');
  assert(kitAt !== -1 && kitAt < engineAt, page + ': stands-kit.js должен идти до движка стенда');
  assert(osAt !== -1 && osAt < engineAt, page + ': os-engine.js должен идти до движка стенда');
}
assert(enginePages >= 2, 'не найдены страницы с движками стендов');
console.log('Stands kit: DHCP 8/8, OVS 8/8, дублей раннера нет, kit и os-engine грузятся раньше движков (' + enginePages + ' стр.)');
