/* Сетевая студия — сценарии-задания с автопроверкой «Демонстрационный экзамен 2027» (бета).
   По мотивам КИМ 09.02.06-1-2027 (задание 1): адресация, VLAN, GRE, OSPF, NAT, DHCP, DNS, SSH 2027. */
import * as E from './engine.js';

const byName = (proj, name) => proj.devices.find((d) => d.name.toLowerCase() === name.toLowerCase());
const ifaceOf = (proj, dev, name) => (dev ? E.getIfaces(proj, dev).find((i) => i.name === name) : null);
const ifaceCidr = (proj, dev, name) => { const i = ifaceOf(proj, dev, name); return i ? i.ip + '/' + i.prefix : ''; };
const fsText = (dev, path) => String((dev && dev.cfg.fs && dev.cfg.fs[path]) || '');
const hasDefault = (proj, dev) => {
  if (!dev) return false;
  const ip = fsText(dev, '/etc/net/ifaces/ens3/ipv4route') || fsText(dev, '/etc/net/ifaces/ens4/ipv4route');
  if (dev.type !== 'ecorouter') return E.deviceInIfaces(proj, dev).some((r) => r.network === '0.0.0.0/0');
  return (dev.cfg.routes || []).some((r) => r.network === '0.0.0.0/0');
};
const defaultVia = (proj, dev, gw) => dev && E.deviceInIfaces(proj, dev).some((r) => r.network === '0.0.0.0/0' && r.nh === gw);
const isPrivate = (ip) => {
  const n = E.ipToInt(ip); if (n === null) return false;
  const a = n >>> 24, b = (n >>> 16) & 255;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
};
const linkHas = (proj, aName, ap, bName, bp) => {
  const a = byName(proj, aName), b = byName(proj, bName); if (!a || !b) return false;
  return proj.links.some((l) => (l.a.d === a.id && l.a.p === ap && l.b.d === b.id && l.b.p === bp) || (l.a.d === b.id && l.a.p === bp && l.b.d === a.id && l.b.p === ap));
};
const instOf = (dev, port) => (dev && dev.cfg.ports && dev.cfg.ports[port] && dev.cfg.ports[port].instances) || {};
const hasDot1q = (dev, port, vlan, ifaceName) => Object.values(instOf(dev, port)).some((i) => i.enc && i.enc.type === 'dot1q' && i.enc.vlan === vlan && i.connect === ifaceName);
const ospfNet = (dev, cidr) => !!dev && !!dev.cfg.ospf && (dev.cfg.ospf.networks || []).some((n) => n.network === cidr);
const natStaticHas = (dev, outIp, outPort, inIp, inPort) => !!dev && ((dev.cfg.nat && dev.cfg.nat.statics) || []).some((s) => s.proto === 'tcp' && s.outIp === outIp && Number(s.outPort) === outPort && s.inIp === inIp && Number(s.inPort) === inPort);

/* Разбор файлов зон BIND из виртуальной ФС HQ-SRV */
function dnsData(dev) {
  const fs = (dev && dev.cfg.fs) || {};
  const zones = Object.keys(fs).filter((k) => k.startsWith('/var/lib/bind/etc/zone/') && !k.endsWith('/empty'));
  const a = {}; const ptrs = []; let soa = false, ns = false;
  zones.forEach((path) => {
    fs[path].split(/\n/).forEach((raw) => {
      const line = raw.replace(/;.*$/, '').trim(); if (!line) return;
      if (/\bSOA\b/i.test(line)) soa = true;
      if (/\bNS\b/i.test(line) && !/\bSOA\b/i.test(line)) ns = true;
      const ma = line.match(/^(\S+)\s+(?:IN\s+)?A\s+(\d+\.\d+\.\d+\.\d+)\s*$/i);
      if (ma) a[ma[1].toLowerCase().replace(/\.$/, '')] = ma[2];
      const mp = line.match(/^(\d+)\s+(?:IN\s+)?PTR\s+(\S+)\s*$/i);
      if (mp && path.includes('in-addr.arpa')) ptrs.push({ octet: mp[1], host: mp[2].toLowerCase().replace(/\.$/, ''), zone: path.split('/').pop() });
    });
  });
  return { a, ptrs, soa, ns, zones };
}

const TASKS = [
  {
    id: 'addressing', title: '1 · Базовая настройка и IP-адресация',
    goal: 'Настройте имена устройств по таблице 3 (FQDN с доменом au-team.irpo), приватную IPv4-адресацию и размеры подсетей по КИМ 2027: VLAN 100 — не более 32 адресов, VLAN 200 — не более 16, VLAN 999 — не более 8, LAN BR-SRV — не более 16; транспортные сети 172.16.1.0/28 и 172.16.2.0/28.',
    steps: [
      'Имена: hq-rtr / br-rtr / hq-srv / br-srv / hq-cli / br-cli / isp + домен au-team.irpo.',
      'VLAN 100: 192.168.100.0/27; VLAN 200: 192.168.200.0/28; VLAN 999: 192.168.99.0/29.',
      'Филиал BR: 192.168.0.0/28 (BR-RTR .1, BR-SRV .2, BR-CLI .3).',
      'Транспорт: HQ-RTR isp 172.16.1.2/28, BR-RTR isp 172.16.2.2/28, ISP ens4 172.16.1.1/28, ISP ens5 172.16.2.1/28.',
      'Шлюзы по умолчанию: HQ-SRV → 192.168.100.1, HQ-CLI → 192.168.200.1 (DHCP), BR-SRV/BR-CLI → 192.168.0.1.'
    ],
    checks: [
      { label: 'Все устройства шаблона присутствуют', run: (p, t) => {
        const need = t === 'demo2027-hq-br' ? ['ISP','HQ-RTR','BR-RTR','HQ-SW','BR-SW','HQ-SRV','BR-SRV','HQ-CLI','BR-CLI'] : t === 'demo2027-hq' ? ['HQ-RTR','HQ-SW','HQ-SRV','HQ-CLI'] : t === 'demo2027-br' ? ['BR-RTR','BR-SW','BR-SRV','BR-CLI'] : [];
        return need.length > 0 && need.every((n) => !!byName(p, n));
      } },
      { label: 'Имена устройств с доменом au-team.irpo настроены', run: (p, t) => {
        const list = p.devices || [];
        if (!list.length) return false;
        return list.every((d) => {
          const nm = d.name.toLowerCase();
          if (d.type === 'ecorouter') return String(d.cfg.domain || '').toLowerCase() === 'au-team.irpo' && String(d.cfg.hostname || '').toLowerCase() === nm;
          return String(d.cfg.hostname || '').toLowerCase() === nm + '.au-team.irpo' || String(d.cfg.hostname || '').toLowerCase().endsWith('.' + nm + '.au-team.irpo') || String(d.cfg.hostname || '').toLowerCase() === (nm === 'isp' ? 'isp.au-team.irpo' : nm + '.au-team.irpo');
        });
      } },
      { label: 'Все IPv4-адреса интерфейсов из приватных диапазонов', run: (p) => {
        let ok = false;
        p.devices.forEach((d) => {
          E.getIfaces(p, d).forEach((i) => { ok = true; if (!isPrivate(i.ip)) ok = false; });
          if (d.type === 'ecorouter') Object.values(d.cfg.ifaces || {}).forEach((i) => { if (i.ip) { ok = true; if (!isPrivate(String(i.ip).split('/')[0])) ok = false; } });
        });
        return ok;
      } },
      { label: 'HQ: VLAN 100 ≤/27 (192.168.100.1/27 и HQ-SRV 192.168.100.2/27)', run: (p) => {
        const r = byName(p, 'HQ-RTR'), s = byName(p, 'HQ-SRV'); if (!r || !s) return true;
        return ifaceCidr(p, r, 'vl100') === '192.168.100.1/27' && ifaceCidr(p, s, 'ens3') === '192.168.100.2/27';
      } },
      { label: 'HQ: VLAN 200 ≤/28 (HQ-RTR 192.168.200.1/28, HQ-CLI в 192.168.200.0/28)', run: (p) => {
        const r = byName(p, 'HQ-RTR'), c = byName(p, 'HQ-CLI'); if (!r || !c) return true;
        const ci = ifaceOf(p, c, 'ens3');
        return ifaceCidr(p, r, 'vl200') === '192.168.200.1/28' && !!ci && ci.prefix === 28 && E.inCidr(ci.ip, '192.168.200.0/28');
      } },
      { label: 'VLAN 999: 192.168.99.0/29 (HQ-RTR .1, HQ-SRV ens4 .2)', run: (p) => {
        const r = byName(p, 'HQ-RTR'), s = byName(p, 'HQ-SRV'); if (!r || !s) return true;
        return ifaceCidr(p, r, 'vl999') === '192.168.99.1/29' && ifaceCidr(p, s, 'ens4') === '192.168.99.2/29';
      } },
      { label: 'BR: LAN 192.168.0.0/28 (BR-RTR .1, BR-SRV .2, BR-CLI .3)', run: (p) => {
        const r = byName(p, 'BR-RTR'), s = byName(p, 'BR-SRV'), c = byName(p, 'BR-CLI'); if (!r) return true;
        return ifaceCidr(p, r, 'int1') === '192.168.0.1/28' && (!s || ifaceCidr(p, s, 'ens3') === '192.168.0.2/28') && (!c || ifaceCidr(p, c, 'ens3') === '192.168.0.3/28');
      } },
      { label: 'Транспортные сети 172.16.1.0/28 и 172.16.2.0/28 настроены', run: (p) => {
        const hq = byName(p, 'HQ-RTR'), br = byName(p, 'BR-RTR'), isp = byName(p, 'ISP');
        return (!hq || ifaceCidr(p, hq, 'isp') === '172.16.1.2/28') && (!br || ifaceCidr(p, br, 'isp') === '172.16.2.2/28') && (!isp || (ifaceCidr(p, isp, 'ens4') === '172.16.1.1/28' && ifaceCidr(p, isp, 'ens5') === '172.16.2.1/28'));
      } },
      { label: 'Шлюзы по умолчанию настроены на серверах и клиентах', run: (p) => {
        const hs = byName(p, 'HQ-SRV'), hc = byName(p, 'HQ-CLI'), bs = byName(p, 'BR-SRV'), bc = byName(p, 'BR-CLI');
        return (!hs || defaultVia(p, hs, '192.168.100.1')) && (!hc || defaultVia(p, hc, '192.168.200.1')) && (!bs || defaultVia(p, bs, '192.168.0.1')) && (!bc || defaultVia(p, bc, '192.168.0.1'));
      } }
    ]
  },
  {
    id: 'vlan', title: '2 · Коммутация и VLAN в сегменте HQ',
    goal: 'Настройте HQ-SW (Open vSwitch) и HQ-RTR так, чтобы HQ-SRV был в VLAN 100, HQ-CLI — в VLAN 200, управление — в VLAN 999, а маршрутизация всех VLAN шла через один порт HQ-RTR ge1.',
    steps: [
      'HQ-SW: ovs-vsctl add-br SW; ens3 — trunk=100,200,999; ens4 — tag=100; ens5 — tag=200; ens6 — tag=999.',
      'HQ-RTR: port ge1 с service-instance ge1/vl100 (dot1q 100 exact, connect ip interface vl100), аналогично vl200 и vl999.',
      'HQ-SRV ens4 подключён к HQ-SW ens6 и имеет 192.168.99.2/29 для управления.',
      'Проверьте связь HQ-SRV → 192.168.99.1 по VLAN 999.'
    ],
    checks: [
      { label: 'HQ-SW: мост SW и VLAN-порты настроены (trunk 100,200,999; access 100/200/999)', run: (p) => {
        const sw = byName(p, 'HQ-SW'); if (!sw) return false;
        const br = ((sw.cfg.ovs && sw.cfg.ovs.bridges) || []).find((b) => b.name === 'SW'); if (!br) return false;
        const port = (n) => br.ports.find((x) => x.name === n);
        const tr = port('ens3'), a4 = port('ens4'), a5 = port('ens5'), a6 = port('ens6');
        return !!tr && tr.mode === 'trunk' && [100,200,999].every((v) => (tr.allowed || []).includes(v)) &&
          !!a4 && a4.mode === 'access' && a4.tag === 100 && !!a5 && a5.mode === 'access' && a5.tag === 200 && !!a6 && a6.mode === 'access' && a6.tag === 999;
      } },
      { label: 'Соединения HQ-RTR, HQ-SW, HQ-SRV и HQ-CLI подключены к нужным портам', run: (p) => linkHas(p, 'HQ-RTR', 'ge1', 'HQ-SW', 'ens3') && linkHas(p, 'HQ-SW', 'ens4', 'HQ-SRV', 'ens3') && linkHas(p, 'HQ-SW', 'ens5', 'HQ-CLI', 'ens3') && linkHas(p, 'HQ-SW', 'ens6', 'HQ-SRV', 'ens4') },
      { label: 'HQ-RTR: router-on-a-stick на ge1 (dot1q 100→vl100, 200→vl200, 999→vl999)', run: (p) => {
        const r = byName(p, 'HQ-RTR'); if (!r) return false;
        return hasDot1q(r, 'ge1', 100, 'vl100') && hasDot1q(r, 'ge1', 200, 'vl200') && hasDot1q(r, 'ge1', 999, 'vl999');
      } },
      { label: 'L3-интерфейсы vl100, vl200, vl999 настроены с адресами', run: (p) => {
        const r = byName(p, 'HQ-RTR'); if (!r) return false;
        return ifaceCidr(p, r, 'vl100') === '192.168.100.1/27' && ifaceCidr(p, r, 'vl200') === '192.168.200.1/28' && ifaceCidr(p, r, 'vl999') === '192.168.99.1/29';
      } },
      { label: 'VLAN 999 работает: ping HQ-SRV (192.168.99.2) → HQ-RTR (192.168.99.1)', run: (p) => {
        const s = byName(p, 'HQ-SRV'); if (!s) return false;
        return ifaceCidr(p, s, 'ens4') === '192.168.99.2/29' && E.ping(p, s.id, '192.168.99.1').ok;
      } }
    ]
  },
  {
    id: 'gre', title: '3 · GRE-туннель между офисами',
    goal: 'Поднимите GRE-туннель между HQ-RTR и BR-RTR в сети 10.10.10.0/24 с минимально возможной маской (/30): HQ-RTR — 10.10.10.1/30, BR-RTR — 10.10.10.2/30; внешние адреса 172.16.1.2 и 172.16.2.2.',
    steps: [
      'HQ-RTR: interface tunnel.0 → ip address 10.10.10.1/30 → ip tunnel 172.16.1.2 172.16.2.2 mode gre.',
      'BR-RTR: interface tunnel.0 → ip address 10.10.10.2/30 → ip tunnel 172.16.2.2 172.16.1.2 mode gre.',
      'В полной схеме проверьте ping 10.10.10.1 ↔ 10.10.10.2.'
    ],
    checks: [
      { label: 'HQ-RTR: tunnel.0 GRE 10.10.10.1/30 (local 172.16.1.2, remote 172.16.2.2)', run: (p) => {
        const r = byName(p, 'HQ-RTR'); if (!r) return true;
        const i = r.cfg.ifaces && r.cfg.ifaces['tunnel.0']; const c = i && E.parseCidr(i.ip);
        return !!i && !!c && c.prefix >= 30 && E.inCidr(c.ip, '10.10.10.0/24') && i.tunnel && i.tunnel.mode === 'gre' && i.tunnel.local === '172.16.1.2' && i.tunnel.remote === '172.16.2.2' && c.ip === '10.10.10.1';
      } },
      { label: 'BR-RTR: tunnel.0 GRE 10.10.10.2/30 (local 172.16.2.2, remote 172.16.1.2)', run: (p) => {
        const r = byName(p, 'BR-RTR'); if (!r) return true;
        const i = r.cfg.ifaces && r.cfg.ifaces['tunnel.0']; const c = i && E.parseCidr(i.ip);
        return !!i && !!c && c.prefix >= 30 && E.inCidr(c.ip, '10.10.10.0/24') && i.tunnel && i.tunnel.mode === 'gre' && i.tunnel.local === '172.16.2.2' && i.tunnel.remote === '172.16.1.2' && c.ip === '10.10.10.2';
      } },
      { label: 'Туннель отвечает: ping 10.10.10.1 ↔ 10.10.10.2 (в схеме HQ + BR)', run: (p) => {
        const hq = byName(p, 'HQ-RTR'), br = byName(p, 'BR-RTR'); if (!hq || !br) return true;
        return E.ping(p, hq.id, '10.10.10.2').ok && E.ping(p, br.id, '10.10.10.1').ok;
      } }
    ]
  },
  {
    id: 'ospf', title: '4 · Динамическая маршрутизация OSPF',
    goal: 'Настройте OSPF на HQ-RTR и BR-RTR: анонсируйте сети офисов и туннеля, включите OSPF только на интерфейсе туннеля (passive-interface default), используйте аутентификацию MD5 с ключом 1 и паролем P@ssw0rd. Сети одного офиса должны быть доступны из другого.',
    steps: [
      'HQ-RTR: router ospf 1 → router-id 10.10.10.1 → passive-interface default → no passive-interface tunnel.0 → network 10.10.10.0/30 / 192.168.100.0/27 / 192.168.200.0/28 / 192.168.99.0/29 area 0.',
      'BR-RTR: router ospf 1 → router-id 10.10.10.2 → passive-interface default → no passive-interface tunnel.0 → no passive-interface int1 → network 10.10.10.0/30 и 192.168.0.0/28 area 0.',
      'interface tunnel.0: ip ospf authentication message-digest; ip ospf message-digest-key 1 md5 P@ssw0rd.',
      'Проверьте show ospf neighbor и ping HQ-SRV ↔ BR-SRV.'
    ],
    checks: [
      { label: 'HQ-RTR: OSPF process 1, router-id 10.10.10.1, passive-interface default, активен tunnel.0, сети офиса анонсированы', run: (p) => {
        const r = byName(p, 'HQ-RTR'); if (!r) return true;
        const o = r.cfg.ospf;
        return !!o && o.routerId === '10.10.10.1' && o.passiveDefault === true && (o.passiveExcept || []).includes('tunnel.0') &&
          ospfNet(r, '10.10.10.0/30') && ospfNet(r, '192.168.100.0/27') && ospfNet(r, '192.168.200.0/28') && ospfNet(r, '192.168.99.0/29');
      } },
      { label: 'BR-RTR: OSPF process 1, router-id 10.10.10.2, активны tunnel.0 и int1, сети 10.10.10.0/30 и 192.168.0.0/28 анонсированы', run: (p) => {
        const r = byName(p, 'BR-RTR'); if (!r) return true;
        const o = r.cfg.ospf;
        return !!o && o.routerId === '10.10.10.2' && o.passiveDefault === true && (o.passiveExcept || []).includes('tunnel.0') && (o.passiveExcept || []).includes('int1') && ospfNet(r, '10.10.10.0/30') && ospfNet(r, '192.168.0.0/28');
      } },
      { label: 'Аутентификация OSPF MD5: ключ 1, пароль P@ssw0rd на интерфейсах туннеля', run: (p) => {
        const hq = byName(p, 'HQ-RTR'), br = byName(p, 'BR-RTR');
        const ok = (r) => { if (!r) return true; const i = r.cfg.ifaces && r.cfg.ifaces['tunnel.0']; return !!i && i.ospfAuth === true && i.ospfKey && Number(i.ospfKey.id) === 1 && i.ospfKey.md5 === 'P@ssw0rd'; };
        return ok(hq) && ok(br);
      } },
      { label: 'Соседство OSPF установлено (10.10.10.1 ↔ 10.10.10.2) и маршруты других офисов изучены', run: (p) => {
        const hq = byName(p, 'HQ-RTR'), br = byName(p, 'BR-RTR'); if (!hq || !br) return true;
        const ospf = E.computeOspf(p);
        const nh = ospf.neighbors.get(hq.id) || [], nb = ospf.neighbors.get(br.id) || [];
        const nr = ospf.routes.get(hq.id) || [], nr2 = ospf.routes.get(br.id) || [];
        return nh.some((n) => n.id === '10.10.10.2' && /^FULL/i.test(n.state)) && nb.some((n) => n.id === '10.10.10.1' && /^FULL/i.test(n.state)) &&
          nr.some((r) => r.network === '192.168.0.0/28' && r.nh === '10.10.10.2') && nr2.some((r) => r.network === '192.168.100.0/27' && r.nh === '10.10.10.1');
      } },
      { label: 'Сети офисов доступны насквозь: ping HQ-SRV → BR-SRV и BR-SRV → HQ-SRV', run: (p) => {
        const hs = byName(p, 'HQ-SRV'), bs = byName(p, 'BR-SRV'); if (!hs || !bs) return true;
        return E.ping(p, hs.id, '192.168.0.2').ok && E.ping(p, bs.id, '192.168.100.2').ok;
      } }
    ]
  },
  {
    id: 'nat', title: '5 · NAT и проброс портов',
    goal: 'Настройте динамическую трансляцию адресов на HQ-RTR и BR-RTR в сторону ISP, а также статический проброс портов 8080 и 2027 с внешних адресов 172.16.1.2 / 172.16.2.2 на HQ-SRV (192.168.100.2) и BR-SRV (192.168.0.2).',
    steps: [
      'HQ-RTR: ip nat outside на isp, inside на vl100/vl200/vl999; ip nat pool VLAN100/VLAN200/VLAN999; ip nat source dynamic inside-to-outside pool … overload interface isp.',
      'BR-RTR: ip nat outside на isp, inside на int1; ip nat pool BR-Net 10.0.0.1-10.254.254.254; dynamic overload interface isp.',
      'Статический проброс: ip nat source static tcp 172.16.1.2 8080 192.168.100.2 8080 и 2027 → 2027; аналогично 172.16.2.2 → 192.168.0.2 на BR-RTR.',
      'Проверка: TCP-запрос на 172.16.1.2:2027 с HQ-CLI и на 172.16.2.2:2027 с BR-CLI должен доходить до SSH-сервера.'
    ],
    checks: [
      { label: 'NAT inside/outside размечен на HQ-RTR и BR-RTR', run: (p) => {
        const hq = byName(p, 'HQ-RTR'), br = byName(p, 'BR-RTR');
        const hqOk = !hq || (['vl100','vl200','vl999'].every((n) => hq.cfg.ifaces[n] && hq.cfg.ifaces[n].nat === 'inside') && hq.cfg.ifaces.isp && hq.cfg.ifaces.isp.nat === 'outside');
        const brOk = !br || ((br.cfg.ifaces.int1 && br.cfg.ifaces.int1.nat === 'inside') && br.cfg.ifaces.isp && br.cfg.ifaces.isp.nat === 'outside');
        return hqOk && brOk;
      } },
      { label: 'Динамический NAT: пулы и правила overload в сторону isp настроены', run: (p) => {
        const hq = byName(p, 'HQ-RTR'), br = byName(p, 'BR-RTR');
        const hqOk = !hq || ((hq.cfg.nat.pools || []).length > 0 && (hq.cfg.nat.dynamic || []).some((r) => r.iface === 'isp' && !!r.pool));
        const brOk = !br || ((br.cfg.nat.pools || []).some((r) => r.name === 'BR-Net') && (br.cfg.nat.dynamic || []).some((r) => r.iface === 'isp' && r.pool === 'BR-Net'));
        return hqOk && brOk;
      } },
      { label: 'Статический NAT: порты 8080 и 2027 на HQ-RTR (172.16.1.2 → 192.168.100.2) и BR-RTR (172.16.2.2 → 192.168.0.2)', run: (p) => {
        const hq = byName(p, 'HQ-RTR'), br = byName(p, 'BR-RTR');
        const hqOk = !hq || (natStaticHas(hq, '172.16.1.2', 8080, '192.168.100.2', 8080) && natStaticHas(hq, '172.16.1.2', 2027, '192.168.100.2', 2027));
        const brOk = !br || (natStaticHas(br, '172.16.2.2', 8080, '192.168.0.2', 8080) && natStaticHas(br, '172.16.2.2', 2027, '192.168.0.2', 2027));
        return hqOk && brOk;
      } },
      { label: 'Проброс порта 2027 работает: TCP-проверка через внешний адрес доходит до сервера', run: (p) => {
        const hc = byName(p, 'HQ-CLI'), bc = byName(p, 'BR-CLI'); let ok = true;
        if (hc && byName(p, 'HQ-SRV')) ok = ok && E.tcpCheck(p, hc.id, '172.16.1.2', 2027).ok;
        if (bc && byName(p, 'BR-SRV')) ok = ok && E.tcpCheck(p, bc.id, '172.16.2.2', 2027).ok;
        return ok;
      } },
      { label: 'Выход в Интернет через динамический NAT (HQ-CLI → 172.16.2.2, схема HQ + BR)', run: (p, t) => {
        if (t !== 'demo2027-hq-br') return true;
        const hc = byName(p, 'HQ-CLI'), bc = byName(p, 'BR-CLI');
        return (!hc || E.ping(p, hc.id, '172.16.2.2').ok) && (!bc || E.ping(p, bc.id, '172.16.1.2').ok);
      } }
    ]
  },
  {
    id: 'dhcp', title: '6 · DHCP для HQ-CLI',
    goal: 'Настройте DHCP-сервер на HQ-RTR для сети VLAN 200 (192.168.200.0/28): пул 192.168.200.2–192.168.200.14, шлюз 192.168.200.1 (исключён из выдачи), DNS 192.168.100.2, суффикс au-team.irpo. Клиент HQ-CLI должен получать адрес по DHCP.',
    steps: [
      'HQ-RTR: ip pool VLAN200 192.168.200.2-192.168.200.14; dhcp-server 1; pool VLAN200 1; mask 28; gateway 192.168.200.1; dns 192.168.100.2; domain-name au-team.irpo.',
      'Интерфейс vl200: dhcp-server 1.',
      'HQ-CLI: BOOTPROTO=dhcp на ens3; systemctl restart network.',
      'Проверьте ip a / ip r на HQ-CLI и связь с HQ-SRV.'
    ],
    checks: [
      { label: 'HQ-RTR: пул VLAN200 (192.168.200.2–192.168.200.14) и параметры DHCP (mask 28, gateway .1, DNS 192.168.100.2, domain au-team.irpo)', run: (p) => {
        const r = byName(p, 'HQ-RTR'); if (!r) return false;
        const pool = (r.cfg.pools || []).find((x) => x.name === 'VLAN200');
        const ds = (r.cfg.dhcpServers || []).find((x) => x.id === 1);
        const dp = ds && ds.pools && ds.pools.VLAN200;
        return !!pool && pool.start === '192.168.200.2' && pool.end === '192.168.200.14' && !!dp && Number(dp.mask) === 28 && dp.gateway === '192.168.200.1' && dp.dns === '192.168.100.2' && dp.domain === 'au-team.irpo';
      } },
      { label: 'DHCP включён на интерфейсе vl200 и исключает адрес шлюза 192.168.200.1', run: (p) => {
        const r = byName(p, 'HQ-RTR'); if (!r) return false;
        const i = r.cfg.ifaces && r.cfg.ifaces.vl200; if (!i || Number(i.dhcpServer) !== 1) return false;
        const pool = (r.cfg.pools || []).find((x) => x.name === 'VLAN200'); if (!pool) return false;
        const a = E.ipToInt(pool.start), b = E.ipToInt(pool.end), gw = E.ipToInt('192.168.200.1');
        return a !== null && b !== null && gw < a && b <= E.ipToInt('192.168.200.14');
      } },
      { label: 'HQ-CLI получает адрес по DHCP из 192.168.200.0/28, шлюз 192.168.200.1, DNS 192.168.100.2', run: (p) => {
        const c = byName(p, 'HQ-CLI'), r = byName(p, 'HQ-RTR'); if (!c || !r) return false;
        const opts = fsText(c, '/etc/net/ifaces/ens3/options');
        const ci = ifaceOf(p, c, 'ens3');
        return /BOOTPROTO=dhcp/i.test(opts) && !!ci && ci.prefix === 28 && E.inCidr(ci.ip, '192.168.200.0/28') && ci.ip !== '192.168.200.1' && defaultVia(p, c, '192.168.200.1') && /nameserver\s+192\.168\.100\.2/.test(fsText(c, '/etc/resolv.conf'));
      } },
      { label: 'HQ-CLI выходит в сеть офиса: ping HQ-SRV (192.168.100.2)', run: (p) => {
        const c = byName(p, 'HQ-CLI'), s = byName(p, 'HQ-SRV'); if (!c || !s) return false;
        return E.ping(p, c.id, '192.168.100.2').ok;
      } }
    ]
  },
  {
    id: 'dns', title: '7 · DNS-инфраструктура офисов',
    goal: 'Настройте основной DNS-сервер BIND на HQ-SRV: прямая зона au-team.irpo с A-записями по таблице 3 и обратные зоны с PTR для HQ-SRV и BR-SRV, пересылка на публичные DNS (77.88.8.7 / 77.88.8.3). HQ-CLI должен использовать HQ-SRV как DNS.',
    steps: [
      'HQ-SRV: systemctl enable --now named; /etc/bind/options.conf: recursion yes, forwarders { 77.88.8.7; 77.88.8.3; }, описания зон.',
      'Прямая зона /var/lib/bind/etc/zone/au-team.irpo: hq-rtr, br-rtr, br-fw, hq-srv, hq-cli, br-srv, docker, web (A).',
      'Обратные зоны 100.168.192.in-addr.arpa и 0.168.192.in-addr.arpa: PTR для hq-srv.au-team.irpo и br-srv.au-team.irpo.',
      'Проверьте named-checkconf -z на HQ-SRV и resolv.conf на HQ-CLI.'
    ],
    checks: [
      { label: 'HQ-SRV: служба named активна и включена, порт 53 слушается', run: (p) => {
        const s = byName(p, 'HQ-SRV'); if (!s) return false;
        const sv = s.cfg.services && s.cfg.services.named;
        return !!sv && !!sv.active && !!sv.enabled && E.openPorts(s).includes(53);
      } },
      { label: 'options.conf: recursion yes, forwarders 77.88.8.7 / 77.88.8.3, описана зона au-team.irpo', run: (p) => {
        const s = byName(p, 'HQ-SRV'); if (!s) return false;
        const conf = fsText(s, '/etc/bind/options.conf');
        const bal = (conf.match(/\{/g) || []).length === (conf.match(/\}/g) || []).length;
        return bal && /recursion\s+yes/i.test(conf) && /forwarders/i.test(conf) && (conf.includes('77.88.8.7') || conf.includes('77.88.8.3')) && /zone\s+"au-team\.irpo"/i.test(conf);
      } },
      { label: 'Прямая зона: SOA/NS и A-записи hq-rtr, br-rtr, br-fw, hq-srv, hq-cli, br-srv, docker, web', run: (p) => {
        const s = byName(p, 'HQ-SRV'); if (!s) return false;
        const z = dnsData(s);
        const want = { 'hq-rtr': '192.168.100.1', 'br-rtr': '192.168.0.1', 'br-fw': '10.20.10.2', 'hq-srv': '192.168.100.2', 'hq-cli': '192.168.200.2', 'br-srv': '192.168.0.2', 'docker': '172.16.1.1', 'web': '172.16.2.1' };
        return z.zones.length > 0 && z.soa && z.ns && Object.keys(want).every((name) => String(z.a[name] || '') === want[name]);
      } },
      { label: 'Обратные зоны: PTR для hq-srv.au-team.irpo и br-srv.au-team.irpo', run: (p) => {
        const s = byName(p, 'HQ-SRV'); if (!s) return false;
        const z = dnsData(s);
        const has = (host, zonePart) => z.ptrs.some((x) => x.host === host && x.octet === '2' && x.zone.includes(zonePart));
        return has('hq-srv.au-team.irpo', '100.168.192') && has('br-srv.au-team.irpo', '0.168.192');
      } },
      { label: 'HQ-CLI использует DNS-сервер HQ-SRV (192.168.100.2) в resolv.conf', run: (p) => {
        const c = byName(p, 'HQ-CLI'); if (!c) return false;
        return /nameserver\s+192\.168\.100\.2/.test(fsText(c, '/etc/resolv.conf'));
      } }
    ]
  },
  {
    id: 'ssh', title: '8 · Безопасный удалённый доступ SSH 2027',
    goal: 'Настройте SSH на HQ-SRV и BR-SRV: порт 2027, вход только для sshuser, не более двух попыток входа, баннер «Authorized access only». Пользователь sshuser: UID 2027, пароль P@ssw0rd, sudo без ввода пароля.',
    steps: [
      'sshd_config: Port 2027, AllowUsers sshuser, MaxAuthTries 2, Banner /etc/openssh/banner.',
      '/etc/openssh/banner: Authorized access only.',
      'useradd sshuser -u 2027; passwd sshuser (P@ssw0rd); /etc/sudoers.d/sshuser: sshuser ALL=(ALL:ALL) NOPASSWD: ALL.',
      'systemctl enable --now sshd; проверьте ss -ltn и подключение ssh -p 2027 sshuser@192.168.100.2.'
    ],
    checks: [
      { label: 'sshd: порт 2027, AllowUsers sshuser, MaxAuthTries 2, баннер «Authorized access only», служба активна', run: (p) => {
        const servers = [byName(p, 'HQ-SRV'), byName(p, 'BR-SRV')].filter(Boolean); if (!servers.length) return true;
        return servers.every((s) => {
          const cfg = fsText(s, '/etc/openssh/sshd_config'); const ban = fsText(s, '/etc/openssh/banner'); const sv = s.cfg.services && s.cfg.services.sshd;
          return /^\s*Port\s+2027\s*$/m.test(cfg) && /^\s*AllowUsers\s+.*\bsshuser\b/m.test(cfg) && /^\s*MaxAuthTries\s+2\s*$/m.test(cfg) && /Authorized access only/i.test(ban) && !!sv && !!sv.active && !!sv.enabled && E.openPorts(s).includes(2027);
        });
      } },
      { label: 'Пользователь sshuser: UID 2027, пароль P@ssw0rd, sudo NOPASSWD', run: (p) => {
        const servers = [byName(p, 'HQ-SRV'), byName(p, 'BR-SRV')].filter(Boolean); if (!servers.length) return true;
        return servers.every((s) => {
          const u = (s.cfg.users || []).find((x) => x.name === 'sshuser');
          const sudo = Object.keys(s.cfg.fs || {}).filter((k) => k.startsWith('/etc/sudoers')).some((k) => {
            const txt = s.cfg.fs[k]; return /sshuser/.test(txt) && /NOPASSWD/.test(txt);
          });
          return !!u && Number(u.uid) === 2027 && u.password === 'P@ssw0rd' && sudo;
        });
      } },
      { label: 'SSH-порт 2027 доступен: TCP-проверка HQ-CLI → HQ-SRV и BR-CLI → BR-SRV', run: (p) => {
        const pairs = [[byName(p, 'HQ-CLI'), byName(p, 'HQ-SRV'), '192.168.100.2'], [byName(p, 'BR-CLI'), byName(p, 'BR-SRV'), '192.168.0.2']].filter((x) => x[0] && x[1]);
        if (!pairs.length) return false;
        return pairs.every(([c, , ip]) => E.tcpCheck(p, c.id, ip, 2027).ok);
      } }
    ]
  }
];

const APPLICABLE = {
  'demo2027-hq-br': ['addressing', 'vlan', 'gre', 'ospf', 'nat', 'dhcp', 'dns', 'ssh'],
  'demo2027-hq': ['addressing', 'vlan', 'gre', 'ospf', 'nat', 'dhcp', 'dns', 'ssh'],
  'demo2027-br': ['addressing', 'gre', 'ospf', 'nat', 'ssh']
};

export function tasksForTemplate(tpl) {
  const ids = APPLICABLE[tpl] || [];
  return ids.map((id) => TASKS.find((t) => t.id === id)).filter(Boolean);
}

export function checkTask(proj, task) {
  const tpl = proj.template || 'empty';
  const items = task.checks.map((c) => {
    let ok = false; try { ok = !!c.run(proj, tpl); } catch (e) { ok = false; }
    return { label: c.label, ok };
  });
  const passed = items.filter((i) => i.ok).length;
  return { id: task.id, title: task.title, goal: task.goal, steps: task.steps || [], items, passed, total: items.length, done: passed === items.length };
}

export function checkAllTasks(proj) {
  const list = tasksForTemplate(proj.template || 'empty');
  const results = list.map((t) => checkTask(proj, t));
  return { results, done: results.filter((r) => r.done).length, total: results.length };
}
