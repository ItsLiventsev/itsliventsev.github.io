/* Сетевая студия — интерпретаторы CLI: EcoRouter, ALT Linux, Open vSwitch. */
import {
  ipToInt, parseCidr, intToIp, sameSubnet, getIfaces, routesFor, computeOspf, ping, tcpCheck,
  normPath, fsList, fsRead, fsWrite, readSshPort, openPorts, serviceStatus
} from './engine.js';

export function createCliState() { return { mode: 'exec', ctx: {}, history: [] }; }

const R_MODES = { exec: '> ', priv: '# ', config: '(config)# ', iface: '(config-if)# ', tunnel: '(config-if-tunnel)# ', port: '(config-port)# ', service: '(config-service-instance)# ', router: '(config-router)# ', user: '(config-user)# ', dhcp: '(config-dhcp-server)# ', dhcpPool: '(config-dhcp-server-pool)# ' };

export function promptFor(dev, st) {
  const host = (dev.cfg.hostname || dev.name || 'device').replace(/\.au-team\.irpo$/, '');
  if (dev.type === 'ecorouter') return host + (R_MODES[st.mode] || '> ');
  return 'root@' + host + ':~# ';
}

function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function stripQuotes(s) { return String(s || '').trim().replace(/^["«»'“”]+|["«»'“”]+$/g, ''); }
function ensureIf(dev, name) {
  if (!dev.cfg.ifaces[name]) dev.cfg.ifaces[name] = { desc: '', ip: null, nat: null, dhcpServer: null, ospfAuth: false, ospfKey: null, tunnel: null };
  return dev.cfg.ifaces[name];
}
function ospfObj(dev) {
  if (!dev.cfg.ospf) dev.cfg.ospf = { id: 1, routerId: '', passiveDefault: false, passiveExcept: [], passive: [], networks: [] };
  return dev.cfg.ospf;
}

export function renderRunningConfig(dev) {
  const L = [];
  const c = dev.cfg;
  L.push('hostname ' + (c.hostname || dev.name));
  if (c.domain) L.push('ip domain-name ' + c.domain);
  if (c.timezone) L.push('ntp timezone ' + c.timezone);
  (c.nameServers || []).forEach((n) => L.push('ip name-server ' + n));
  (c.ntpServers || []).forEach((n) => L.push('ntp server ' + n));
  (c.users || []).forEach((u) => { L.push('username ' + u.name); L.push(' password ' + (u.password || '')); L.push(' role ' + (u.role || 'user')); L.push('!'); });
  (c.pools || []).forEach((p) => L.push('ip pool ' + p.name + ' ' + p.start + '-' + p.end));
  (c.dhcpServers || []).forEach((ds) => {
    L.push('dhcp-server ' + ds.id);
    Object.keys(ds.pools || {}).forEach((pn) => {
      const p = ds.pools[pn];
      L.push(' pool ' + pn + ' ' + ds.id);
      if (p.mask != null) L.push('  mask ' + p.mask);
      if (p.gateway) L.push('  gateway ' + p.gateway);
      if (p.dns) L.push('  dns ' + p.dns);
      if (p.domain) L.push('  domain-name ' + p.domain);
      L.push(' !');
    });
  });
  (c.nat.pools || []).forEach((p) => L.push('ip nat pool ' + p.name + ' ' + p.start + '-' + p.end));
  (c.nat.dynamic || []).forEach((r) => L.push('ip nat source dynamic inside-to-outside pool ' + r.pool + ' overload interface ' + r.iface));
  (c.nat.statics || []).forEach((r) => L.push('ip nat source static ' + r.proto + ' ' + r.outIp + ' ' + r.outPort + ' ' + r.inIp + ' ' + r.inPort));
  (c.routes || []).forEach((r) => L.push('ip route ' + r.network + ' ' + r.nh));
  Object.keys(c.ports || {}).forEach((pn) => {
    const inst = c.ports[pn].instances || {};
    if (!Object.keys(inst).length) return;
    L.push('port ' + pn);
    Object.keys(inst).forEach((iname) => {
      const i = inst[iname];
      L.push(' service-instance ' + iname);
      if (i.enc) L.push('  encapsulation ' + (i.enc.type === 'untagged' ? 'untagged' : 'dot1q ' + i.enc.vlan + ' exact'));
      if (i.rewritePop) L.push('  rewrite pop 1');
      if (i.connect) L.push('  connect ip interface ' + i.connect);
      L.push(' !');
    });
  });
  Object.keys(c.ifaces || {}).forEach((iname) => {
    const i = c.ifaces[iname];
    L.push('interface ' + iname);
    if (i.desc) L.push(' description "' + i.desc + '"');
    if (i.ip) L.push(' ip address ' + i.ip);
    if (i.nat) L.push(' ip nat ' + i.nat);
    if (i.tunnel) L.push(' ip tunnel ' + i.tunnel.local + ' ' + i.tunnel.remote + ' mode ' + i.tunnel.mode);
    if (i.ospfAuth) L.push(' ip ospf authentication message-digest');
    if (i.ospfKey) L.push(' ip ospf message-digest-key ' + i.ospfKey.id + ' md5 ' + i.ospfKey.md5);
    if (i.dhcpServer) L.push(' dhcp-server ' + i.dhcpServer);
    if (i.connectPort) L.push(' connect port ' + i.connectPort + ' service-instance ' + (i.connectInst || ''));
    L.push('!');
  });
  if (c.ospf) {
    L.push('router ospf ' + c.ospf.id);
    if (c.ospf.routerId) L.push(' ospf router-id ' + c.ospf.routerId);
    if (c.ospf.passiveDefault) L.push(' passive-interface default');
    (c.ospf.passiveExcept || []).forEach((p) => L.push(' no passive-interface ' + p));
    (c.ospf.passive || []).forEach((p) => L.push(' passive-interface ' + p));
    (c.ospf.networks || []).forEach((n) => L.push(' network ' + n.network + ' area ' + n.area));
  }
  L.push('!', 'end');
  return L;
}

function showCmd(proj, dev, st, cmd) {
  const c = dev.cfg;
  const [base, inc] = cmd.split('|').map((s) => s.trim());
  const filter = inc && /^include\s+/i.test(inc) ? inc.replace(/^include\s+/i, '') : null;
  const out = [];
  if (base === 'show hostname' || base === 'sh hostname') out.push('hostname ' + (c.hostname || dev.name));
  else if (base === 'show running-config' || base === 'sh running-config' || base === 'show run') out.push(...renderRunningConfig(dev));
  else if (base === 'show port' || base === 'show port brief' || base === 'sh port') {
    out.push('Port      Link   Service-instances');
    Object.keys(c.ports || {}).forEach((p) => {
      const inst = Object.keys(c.ports[p].instances || {});
      const linked = proj.links.some((l) => (l.a.d === dev.id && l.a.p === p) || (l.b.d === dev.id && l.b.p === p));
      out.push(p.padEnd(9) + ' ' + (linked ? 'up' : 'down').padEnd(6) + ' ' + (inst.join(', ') || '—'));
    });
  } else if (base === 'show ip route' || base === 'sh ip route') {
    out.push('Codes: C - connected, S - static, O - OSPF');
    routesFor(proj, dev, computeOspf(proj)).forEach((r) => {
      out.push(' ' + r.type + '  ' + r.network.padEnd(18) + (r.nh ? 'via ' + r.nh + ' ' : '') + (r.iface ? '[' + r.iface + ']' : ''));
    });
  } else if (base === 'show ip interface' || base === 'show interface' || base === 'show ip int' || base === 'sh ip int') {
    getIfaces(proj, dev).forEach((i) => {
      out.push(i.name + ' is ' + (i.up ? 'UP' : 'administratively DOWN') + ', ip ' + i.ip + '/' + i.prefix + (i.nat ? ', nat ' + i.nat : '') + (i.tunnel ? ', tunnel ' + i.tunnel.local + ' → ' + i.tunnel.remote + ' (' + i.tunnel.mode + ')' : ''));
    });
    if (!out.length) out.push('Интерфейсы не настроены.');
  } else if (base === 'show arp') {
    if (!c.arpTable || !c.arpTable.length) out.push('ARP-таблица пуста (выполни ping, чтобы наполнить).');
    else { out.push('Protocol  IP address        MAC address       Interface'); c.arpTable.forEach((a) => out.push('ip        ' + a.ip.padEnd(17) + a.mac + '   ' + a.iface)); }
  } else if (base === 'show ospf neighbor' || base === 'show ip ospf neighbor') {
    const nb = computeOspf(proj).neighbors.get(dev.id) || [];
    if (!nb.length) out.push('Соседей OSPF нет (проверь network, passive-interface и GRE/сегмент).');
    else {
      out.push('Neighbor ID     Address         Interface   State');
      nb.forEach((n) => out.push(n.id.padEnd(15) + ' ' + n.addr.padEnd(15) + ' ' + n.iface.padEnd(11) + ' ' + n.state));
    }
  } else if (base === 'show ip nat translations') {
    if (!c.natLog || !c.natLog.length) out.push('Трансляций NAT пока нет (выполни ping из внутренней сети).');
    else c.natLog.forEach((t) => out.push(t.proto + '  ' + t.origSrc + ' → ' + t.transSrc + '   dst ' + t.dst));
  } else if (base === 'show ip dhcp binding') {
    if (!c.bindingLog || !c.bindingLog.length) out.push('Выданных DHCP-адресов пока нет (клиент с BOOTPROTO=dhcp получит адрес при проверке связи).');
    else { out.push('IP address        MAC address        Client'); c.bindingLog.forEach((b) => out.push(b.ip.padEnd(17) + b.mac + '   ' + b.name)); }
  } else if (base === 'show version' || base === 'show ver') {
    out.push('EcoRouter virtual 1.0 (учебная модель)', 'CLI-совместимость: примеры CSV ПК8 и docs.ecorouter.ru');
  } else if (base === 'show users') {
    (c.users || []).forEach((u) => out.push(u.name + '  role=' + (u.role || 'user')));
    if (!out.length) out.push('Пользователи не созданы.');
  } else if (base === 'show nat') {
    out.push(...(c.nat.dynamic || []).map((r) => 'dynamic pool ' + r.pool + ' overload ' + r.iface));
    out.push(...(c.nat.statics || []).map((r) => 'static ' + r.proto + ' ' + r.outIp + ':' + r.outPort + ' → ' + r.inIp + ':' + r.inPort));
  } else { out.push('% Invalid input detected at \'^\' marker.'); return out; }
  if (filter) {
    const re = new RegExp(filter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'i');
    return out.filter((l) => re.test(l));
  }
  return out;
}

function execRouter(proj, dev, st, line) {
  const c = dev.cfg;
  const cmd = clean(line);
  if (!cmd) return { lines: [] };
  const low = cmd.toLowerCase();
  if (low === 'enable' || low === 'en') { if (st.mode === 'exec') st.mode = 'priv'; return { lines: [] }; }
  if (low === 'disable') { st.mode = 'exec'; return { lines: [] }; }
  if ((low === 'configure terminal' || low === 'conf t' || low === 'conf') && (st.mode === 'priv' || st.mode === 'exec')) { st.mode = 'config'; return { lines: ['Enter configuration commands, one per line. End with CNTL/Z.'] }; }
  if (low === 'end' || low === 'return') { st.mode = 'priv'; return { lines: [] }; }
  if (low === 'exit' || low === 'ex' || low === 'quit') {
    if (st.mode === 'exec' || st.mode === 'priv') return { lines: [] };
    if (st.mode === 'service') { st.mode = 'port'; delete st.ctx.inst; }
    else if (st.mode === 'dhcpPool') { st.mode = 'dhcp'; delete st.ctx.pool; }
    else if (st.mode === 'iface' || st.mode === 'tunnel' || st.mode === 'port' || st.mode === 'router' || st.mode === 'user' || st.mode === 'dhcp') { st.mode = 'config'; st.ctx = {}; }
    else { st.mode = 'priv'; st.ctx = {}; }
    return { lines: [] };
  }
  if (low === 'write memory' || low === 'wr mem' || low === 'write' || low === 'copy running-config startup-config') return { lines: ['Building configuration...', '[OK]'] };
  if (low === 'help' || low === '?') return { lines: ['Режимы: enable → configure terminal → interface/port/router/dhcp-server; write memory; show running-config, show ip route, show port, show ospf neighbor, show arp, show ip nat translations, show ip dhcp binding.'] };
  if (low.startsWith('show ') || low.startsWith('sh ')) {
    if (st.mode === 'config' || st.mode.endsWith('iface') || st.mode === 'port' || st.mode === 'service') return { lines: ['% Переключись в привилегированный режим: end, затем show ...'] };
    return { lines: showCmd(proj, dev, st, low) };
  }
  // глобальный конфиг
  if (st.mode === 'priv' || st.mode === 'exec') return { lines: ['% Unknown command. Войди: enable → configure terminal (или help).'] };

  if (st.mode === 'config') {
    let m;
    if ((m = cmd.match(/^hostname\s+(\S+)$/i))) { c.hostname = m[1]; return { lines: [] }; }
    if ((m = cmd.match(/^ip domain-name\s+(\S+)$/i))) { c.domain = m[1]; return { lines: [] }; }
    if ((m = cmd.match(/^ntp timezone\s+(\S+)$/i))) { c.timezone = m[1]; return { lines: [] }; }
    if ((m = cmd.match(/^ntp server\s+(\d+\.\d+\.\d+\.\d+)$/i))) { c.ntpServers.push(m[1]); return { lines: [] }; }
    if ((m = cmd.match(/^ip name-server\s+(\d+\.\d+\.\d+\.\d+)$/i))) { c.nameServers.push(m[1]); return { lines: [] }; }
    if ((m = cmd.match(/^ip route\s+(\d+\.\d+\.\d+\.\d+\/\d+)\s+(\d+\.\d+\.\d+\.\d+)$/i))) {
      if (!parseCidr(m[1]) || ipToInt(m[2]) === null) return { lines: ['% Неверный адрес сети или next-hop'] };
      c.routes = c.routes.filter((r) => r.network !== m[1]); c.routes.push({ network: m[1], nh: m[2] }); return { lines: [] };
    }
    if ((m = cmd.match(/^no ip route\s+(\S+)\s+(\S+)$/i))) { c.routes = c.routes.filter((r) => !(r.network === m[1] && r.nh === m[2])); return { lines: [] }; }
    if ((m = cmd.match(/^interface\s+(\S+)$/i))) {
      const name = m[1].toLowerCase();
      ensureIf(dev, name);
      st.ctx.iface = name;
      st.mode = name.startsWith('tunnel.') ? 'tunnel' : 'iface';
      return { lines: [] };
    }
    if ((m = cmd.match(/^port\s+(ge\d+)$/i))) {
      const p = m[1].toLowerCase();
      if (!c.ports[p]) c.ports[p] = { instances: {} };
      st.ctx.port = p; st.mode = 'port'; return { lines: [] };
    }
    if (/^router ospf\s+\d+$/i.test(cmd)) { ospfObj(dev); st.mode = 'router'; return { lines: [] }; }
    if ((m = cmd.match(/^ip pool\s+(\S+)\s+(\d+\.\d+\.\d+\.\d+)-(\d+\.\d+\.\d+\.\d+)$/i))) {
      if (ipToInt(m[2]) === null || ipToInt(m[3]) === null) return { lines: ['% Неверный диапазон пула'] };
      c.pools = c.pools.filter((p) => p.name !== m[1]); c.pools.push({ name: m[1], start: m[2], end: m[3] }); return { lines: [] };
    }
    if ((m = cmd.match(/^no ip pool\s+(\S+)$/i))) { c.pools = c.pools.filter((p) => p.name !== m[1]); return { lines: [] }; }
    if ((m = cmd.match(/^dhcp-server\s+(\d+)$/i))) {
      const id = Number(m[1]);
      if (!c.dhcpServers.some((d) => d.id === id)) c.dhcpServers.push({ id, pools: {} });
      st.ctx.dhcp = id; st.mode = 'dhcp'; return { lines: [] };
    }
    if ((m = cmd.match(/^username\s+(\S+)$/i))) {
      if (!c.users.some((u) => u.name === m[1])) c.users.push({ name: m[1], password: '', role: 'user' });
      st.ctx.user = m[1]; st.mode = 'user'; return { lines: [] };
    }
    if ((m = cmd.match(/^ip nat pool\s+(\S+)\s+(\d+\.\d+\.\d+\.\d+)-(\d+\.\d+\.\d+\.\d+)$/i))) {
      if (ipToInt(m[2]) === null || ipToInt(m[3]) === null) return { lines: ['% Неверный диапазон NAT-пула'] };
      c.nat.pools = c.nat.pools.filter((p) => p.name !== m[1]); c.nat.pools.push({ name: m[1], start: m[2], end: m[3] }); return { lines: [] };
    }
    if ((m = cmd.match(/^ip nat source dynamic inside-to-outside pool\s+(\S+)\s+overload\s+interface\s+(\S+)$/i))) {
      const pool = c.nat.pools.find((p) => p.name === m[1]);
      if (!pool) return { lines: ['% Пул ' + m[1] + ' не найден (сначала ip nat pool)'] };
      if (!c.nat.dynamic.some((r) => r.pool === m[1] && r.iface === m[2])) c.nat.dynamic.push({ pool: m[1], iface: m[2] });
      return { lines: [] };
    }
    if ((m = cmd.match(/^ip nat source static (tcp|udp)\s+(\d+\.\d+\.\d+\.\d+)\s+(\d+)\s+(\d+\.\d+\.\d+\.\d+)\s+(\d+)$/i))) {
      c.nat.statics = c.nat.statics.filter((s) => !(s.outIp === m[2] && Number(s.outPort) === Number(m[3]) && s.proto === m[1]));
      c.nat.statics.push({ proto: m[1], outIp: m[2], outPort: Number(m[3]), inIp: m[4], inPort: Number(m[5]) });
      return { lines: [] };
    }
    return { lines: ['% Invalid input detected at \'^\' marker.'] };
  }

  if (st.mode === 'iface' || st.mode === 'tunnel') {
    const name = st.ctx.iface; const i = ensureIf(dev, name);
    let m;
    if ((m = cmd.match(/^description\s+(.+)$/i))) { i.desc = stripQuotes(m[1]); return { lines: [] }; }
    if ((m = cmd.match(/^ip address\s+(\S+)$/i))) {
      const cc = parseCidr(m[1]); if (!cc) return { lines: ['% Неверный формат: нужен A.B.C.D/маска'] };
      i.ip = m[1]; return { lines: [] };
    }
    if ((m = cmd.match(/^no ip address$/i))) { i.ip = null; return { lines: [] }; }
    if ((m = cmd.match(/^ip nat (inside|outside)$/i))) { i.nat = m[1].toLowerCase(); return { lines: [] }; }
    if (/^no ip nat$/i.test(cmd)) { i.nat = null; return { lines: [] }; }
    if ((m = cmd.match(/^ip tunnel\s+(\d+\.\d+\.\d+\.\d+)\s+(\d+\.\d+\.\d+\.\d+)\s+mode\s+gre$/i))) {
      if (ipToInt(m[1]) === null || ipToInt(m[2]) === null) return { lines: ['% Неверный адрес туннеля'] };
      i.tunnel = { local: m[1], remote: m[2], mode: 'gre' }; return { lines: [] };
    }
    if (/^ip ospf authentication message-digest$/i.test(cmd)) { i.ospfAuth = true; return { lines: [] }; }
    if ((m = cmd.match(/^ip ospf message-digest-key\s+(\d+)\s+md5\s+(\S+)$/i))) { i.ospfKey = { id: Number(m[1]), md5: m[2] }; return { lines: [] }; }
    if ((m = cmd.match(/^dhcp-server\s+(\d+)$/i))) { i.dhcpServer = Number(m[1]); return { lines: [] }; }
    if ((m = cmd.match(/^connect port\s+(ge\d+)\s+service-instance\s+(\S+)$/i))) {
      const port = m[1].toLowerCase(), iname = m[2];
      if (!c.ports[port]) c.ports[port] = { instances: {} };
      if (!c.ports[port].instances[iname]) c.ports[port].instances[iname] = { enc: { type: 'untagged' }, connect: name };
      else c.ports[port].instances[iname].connect = name;
      i.connectPort = port; i.connectInst = iname; return { lines: [] };
    }
    return { lines: ['% Invalid input detected at \'^\' marker.'] };
  }

  if (st.mode === 'port') {
    const port = st.ctx.port;
    let m;
    if ((m = cmd.match(/^service-instance\s+(\S+)$/i))) {
      if (!c.ports[port].instances[m[1]]) c.ports[port].instances[m[1]] = { enc: null, connect: null, rewritePop: false };
      st.ctx.inst = m[1]; st.mode = 'service'; return { lines: [] };
    }
    return { lines: ['% Invalid input detected at \'^\' marker.'] };
  }

  if (st.mode === 'service') {
    const port = st.ctx.port; const inst = c.ports[port].instances[st.ctx.inst];
    let m;
    if (/^encapsulation untagged$/i.test(cmd)) { inst.enc = { type: 'untagged' }; return { lines: [] }; }
    if ((m = cmd.match(/^encapsulation dot1q\s+(\d+)(?:\s+exact)?$/i))) {
      const v = Number(m[1]); if (v < 1 || v > 4094) return { lines: ['% VLAN вне диапазона 1–4094'] };
      inst.enc = { type: 'dot1q', vlan: v }; return { lines: [] };
    }
    if (/^rewrite pop 1$/i.test(cmd)) { inst.rewritePop = true; return { lines: [] }; }
    if ((m = cmd.match(/^connect ip interface\s+(\S+)$/i))) {
      const ifn = m[1].toLowerCase();
      if (!c.ifaces[ifn]) return { lines: ['% Интерфейс ' + ifn + ' не создан (сначала interface ' + ifn + ')'] };
      inst.connect = ifn; return { lines: [] };
    }
    return { lines: ['% Invalid input detected at \'^\' marker.'] };
  }

  if (st.mode === 'router') {
    const o = ospfObj(dev); let m;
    if ((m = cmd.match(/^ospf router-id\s+(\d+\.\d+\.\d+\.\d+)$/i))) { o.routerId = m[1]; return { lines: [] }; }
    if (/^passive-interface default$/i.test(cmd)) { o.passiveDefault = true; return { lines: [] }; }
    if ((m = cmd.match(/^no passive-interface\s+(\S+)$/i))) { o.passiveExcept = o.passiveExcept.filter((x) => x !== m[1]); if (!o.passiveExcept.includes(m[1])) o.passiveExcept.push(m[1]); o.passive = (o.passive || []).filter((x) => x !== m[1]); return { lines: [] }; }
    if ((m = cmd.match(/^passive-interface\s+(\S+)$/i))) { o.passive = (o.passive || []); if (!o.passive.includes(m[1])) o.passive.push(m[1]); o.passiveExcept = o.passiveExcept.filter((x) => x !== m[1]); return { lines: [] }; }
    if ((m = cmd.match(/^network\s+(\d+\.\d+\.\d+\.\d+\/\d+)\s+area\s+(\d+)$/i))) {
      if (!parseCidr(m[1])) return { lines: ['% Неверная сеть'] };
      o.networks = o.networks.filter((n) => n.network !== m[1]); o.networks.push({ network: m[1], area: m[2] }); return { lines: [] };
    }
    return { lines: ['% Invalid input detected at \'^\' marker.'] };
  }

  if (st.mode === 'user') {
    const u = c.users.find((x) => x.name === st.ctx.user); if (!u) { st.mode = 'config'; return { lines: ['% Пользователь потерян'] }; }
    let m;
    if ((m = cmd.match(/^password\s+(\S+)$/i))) { u.password = m[1]; return { lines: [] }; }
    if ((m = cmd.match(/^role\s+(admin|user)$/i))) { u.role = m[1].toLowerCase(); return { lines: [] }; }
    return { lines: ['% Invalid input detected at \'^\' marker.'] };
  }

  if (st.mode === 'dhcp') {
    const ds = c.dhcpServers.find((d) => d.id === st.ctx.dhcp); let m;
    if ((m = cmd.match(/^pool\s+(\S+)\s+(\d+)$/i))) {
      const pn = m[1];
      if (!c.pools.some((p) => p.name === pn)) return { lines: ['% Пул ' + pn + ' не объявлен (ip pool ' + pn + ' start-end)'] };
      if (!ds.pools[pn]) ds.pools[pn] = { mask: 24, gateway: '', dns: '', domain: '' };
      st.ctx.pool = pn; st.mode = 'dhcpPool'; return { lines: [] };
    }
    return { lines: ['% Invalid input detected at \'^\' marker.'] };
  }
  if (st.mode === 'dhcpPool') {
    const ds = c.dhcpServers.find((d) => d.id === st.ctx.dhcp); const p = ds.pools[st.ctx.pool]; let m;
    if ((m = cmd.match(/^mask\s+(\d+)$/i))) { p.mask = Number(m[1]); return { lines: [] }; }
    if ((m = cmd.match(/^gateway\s+(\d+\.\d+\.\d+\.\d+)$/i))) { p.gateway = m[1]; return { lines: [] }; }
    if ((m = cmd.match(/^dns\s+(\d+\.\d+\.\d+\.\d+)$/i))) { p.dns = m[1]; return { lines: [] }; }
    if ((m = cmd.match(/^domain-name\s+(\S+)$/i))) { p.domain = m[1]; return { lines: [] }; }
    return { lines: ['% Invalid input detected at \'^\' marker.'] };
  }
  return { lines: [] };
}

/* ---------------- ALT Linux shell ---------------- */
function ovsRun(dev, cmd, st) {
  const ovs = dev.cfg.ovs || (dev.cfg.ovs = { bridges: [] });
  const tokens = cmd.replace(/^ovs-vsctl\s+/i, '').trim().split(/\s+/);
  const op = tokens[0];
  const findBr = (n) => ovs.bridges.find((b) => b.name === n);
  if (op === 'add-br') {
    const n = tokens[1]; if (!n) return ['ovs-vsctl: missing bridge name'];
    if (!findBr(n)) ovs.bridges.push({ name: n, ports: [] });
    return ['+ создан мост ' + n];
  }
  if (op === 'del-br') { ovs.bridges = ovs.bridges.filter((b) => b.name !== tokens[1]); return ['+ мост удалён']; }
  if (op === 'add-port') {
    const br = findBr(tokens[1]); const port = tokens[2];
    if (!br) return ['ovs-vsctl: no bridge named ' + tokens[1]];
    if (!port) return ['ovs-vsctl: missing port name'];
    const opts = tokens.slice(3);
    let tag = null, trunk = null, native = null;
    opts.forEach((o) => {
      let m;
      if ((m = o.match(/^tag=(\d+)$/))) tag = Number(m[1]);
      if ((m = o.match(/^trunk=([\d,]+)$/))) trunk = m[1].split(',').map(Number);
      if ((m = o.match(/^native-tag=(\d+)$/))) native = Number(m[1]);
    });
    const existing = br.ports.find((p) => p.name === port);
    if (existing) return ['ovs-vsctl: port already exists on ' + br.name];
    br.ports.push(tag !== null ? { name: port, mode: 'access', tag } : trunk ? { name: port, mode: 'trunk', allowed: trunk, native } : { name: port, mode: 'trunk', allowed: [], native: null });
    return ['+ порт ' + port + ' добавлен в мост ' + br.name];
  }
  if (op === 'del-port') {
    const br = findBr(tokens[1]); const port = tokens[2] || tokens[1];
    if (br) br.ports = br.ports.filter((p) => p.name !== port);
    return ['+ порт удалён'];
  }
  if (op === 'set' && tokens[1] === 'port') {
    const port = tokens[2]; const opts = tokens.slice(3);
    let changed = false;
    ovs.bridges.forEach((b) => b.ports.forEach((p) => {
      if (p.name !== port) return;
      opts.forEach((o) => {
        let m;
        if ((m = o.match(/^tag=(\d+)$/))) { p.mode = 'access'; p.tag = Number(m[1]); delete p.allowed; changed = true; }
        if ((m = o.match(/^trunk=([\d,]+)$/))) { p.mode = 'trunk'; p.allowed = m[1].split(',').map(Number); delete p.tag; changed = true; }
        if ((m = o.match(/^native-tag=(\d+)$/))) { p.native = Number(m[1]); changed = true; }
        if (/^trunk=\[\]$/.test(o)) { p.allowed = []; p.mode = 'trunk'; delete p.tag; changed = true; }
      });
    }));
    return [changed ? '+ настройки порта обновлены' : 'ovs-vsctl: port ' + port + ' not found'];
  }
  if (op === 'clear' && tokens[1] === 'port') {
    ovs.bridges.forEach((b) => b.ports.forEach((p) => { if (p.name === tokens[2]) { p.mode = 'trunk'; p.allowed = []; delete p.tag; } }));
    return ['+ порт сброшен'];
  }
  if (op === 'list-br' || op === 'show') {
    const out = [];
    if (op === 'list-br') ovs.bridges.forEach((b) => out.push(b.name));
    else ovs.bridges.forEach((b) => {
      out.push('Bridge ' + b.name);
      out.push('  Port ' + b.name);
      out.push('    Interface ' + b.name);
      b.ports.forEach((p) => {
        out.push('  Port ' + p.name + ' (' + (p.mode === 'access' ? 'tag=' + p.tag : 'trunk=' + (p.allowed || []).join(',')) + ')');
        out.push('    Interface ' + p.name);
      });
    });
    if (!out.length) out.push('Нет мостов. Создай: ovs-vsctl add-br SW');
    return out;
  }
  if (op === 'list-ports') {
    const br = findBr(tokens[1]); if (!br) return ['ovs-vsctl: no bridge named ' + tokens[1]];
    return [br.ports.map((p) => p.name).join(' ') || '(портов нет)'];
  }
  if (op === 'show' || op === 'version') return ['ovs-vsctl (Open vSwitch) 3.3.0 (учебная модель)'];
  return ['ovs-vsctl: неизвестная команда. Примеры: add-br SW, add-port SW ens4 tag=100, add-port SW ens3 trunk=100,200,999, show.'];
}

function namedCheck(dev) {
  const fs = dev.cfg.fs || {}; const out = [];
  const conf = fs['/etc/bind/options.conf'];
  if (!conf) return ['named-checkconf: /etc/bind/options.conf: No such file or directory'];
  let bal = 0; for (const ch of conf) { if (ch === '{') bal++; if (ch === '}') bal--; if (bal < 0) break; }
  if (bal !== 0) return ['named-checkconf: /etc/bind/options.conf: несбалансированные скобки { }'];
  const zones = Object.keys(fs).filter((k) => k.startsWith('/var/lib/bind/etc/zone/'));
  if (!zones.length) return ['named-checkconf: зоны не найдены в /var/lib/bind/etc/zone/'];
  zones.forEach((z) => {
    const txt = fs[z];
    if (!/SOA/i.test(txt) || !/\bNS\b/i.test(txt)) out.push('dns_rdata_fromtext: ' + z + ': нет SOA или NS');
    else {
      const origin = (txt.match(/\bNS\s+(\S+)\./) || [])[1] || 'zone';
      out.push('zone ' + z.split('/').pop() + '/IN: loaded serial ' + ((txt.match(/SOA[\s\S]*?\(?\s*(\d+)\s*;/) || [])[1] || '2026010101'));
    }
  });
  return out.length ? out : ['named-checkconf: OK'];
}

function installService(dev, svc) {
  const sv = dev.cfg.services || (dev.cfg.services = {});
  if (!sv[svc]) return false;
  return true;
}

function execAlt(proj, dev, st, line) {
  const c = dev.cfg; const raw = String(line || '').trim();
  const cmd = clean(raw);
  if (!cmd) return { lines: [] };
  const low = cmd.toLowerCase();
  const out = [];
  if (low === 'help' || low === '?') return { lines: ['Команды стенда: ls, cat, mcedit, echo "..." > файл, mkdir, rm, ip a, ip r, ping <ip>, ssh -p <port> user@ip, systemctl status|restart|start|enable --now <служба>, journalctl -xe, named-checkconf -z, hostnamectl, timedatectl, ovs-vsctl ..., apt-get update|install, help.'] };
  if (low === 'pwd') return { lines: [st.cwd || '/root'] };
  if (low === 'ls' || low.startsWith('ls ')) {
    const dir = normPath(cmd.slice(2).trim() || '.', st.cwd || '/root');
    const l = fsList(c.fs, dir);
    return { lines: [l.dirs.concat(l.files).join('  ') || '(пусто)'] };
  }
  if (low.startsWith('cd')) {
    const dir = normPath(cmd.slice(2).trim() || '/root', st.cwd || '/root');
    if (dir === '/root' || fsList(c.fs, dir).dirs.length || fsList(c.fs, dir).files.length || Object.keys(c.fs).some((k) => k.startsWith(dir + '/'))) st.cwd = dir;
    else return { lines: ['bash: cd: ' + dir + ': No such file or directory'] };
    return { lines: [] };
  }
  if (low.startsWith('cat ')) {
    const p = normPath(cmd.slice(3).trim(), st.cwd || '/root');
    const t = fsRead(c.fs, p);
    return { lines: t === null ? ['cat: ' + p + ': No such file or directory'] : t.replace(/\n$/, '').split('\n') };
  }
  if (low.startsWith('mcedit ')) {
    const p = normPath(cmd.slice(6).trim(), st.cwd || '/root');
    if (fsRead(c.fs, p) === null) c.fs[p] = '';
    return { lines: ['Открываю mcedit: ' + p], editor: p };
  }
  let m;
  if ((m = raw.match(/^echo\s+(.+?)\s*>\s*(\S+)$/))) {
    const p = normPath(m[2], st.cwd || '/root');
    fsWrite(dev, p, m[1].replace(/^["']|["']$/g, '') + '\n');
    return { lines: [] };
  }
  if ((m = cmd.match(/^mkdir\s+(-p\s+)?(\S+)$/i))) {
    const p = normPath(m[2], st.cwd || '/root');
    if (!Object.keys(c.fs).some((k) => k.startsWith(p + '/'))) c.fs[p + '/.keep'] = '';
    return { lines: [] };
  }
  if ((m = cmd.match(/^rm\s+(\S+)$/i))) {
    const p = normPath(m[1], st.cwd || '/root');
    if (!Object.prototype.hasOwnProperty.call(c.fs, p)) return { lines: ['rm: cannot remove ' + p + ': No such file or directory'] };
    delete c.fs[p]; return { lines: [] };
  }
  if (low.startsWith('ip a') || low === 'ip addr' || low === 'ip address' || low === 'ip link' || low === 'ip l') {
    const ifs = getIfaces(proj, dev);
    if (!ifs.length) out.push('Интерфейсы не настроены: проверь /etc/net/ifaces/ensN/options и ipv4address');
    ifs.forEach((i) => {
      out.push((i.name === ifs[0].name ? '1' : '2') + ': ' + i.name + ': <BROADCAST,MULTICAST,' + (i.up ? 'UP' : 'DOWN') + '> state ' + (i.up ? 'UP' : 'DOWN'));
      if (low !== 'ip link' && low !== 'ip l') out.push('    inet ' + i.ip + '/' + i.prefix + ' scope global ' + i.name);
    });
    if (low === 'ip link' || low === 'ip l') out.push('(подробный вывод скрыт: используй ip a)');
    return { lines: out };
  }
  if (low === 'ip r' || low === 'ip route' || low === 'ip ro') {
    routesFor(proj, dev).forEach((r) => out.push((r.nh ? r.network + ' via ' + r.nh + ' dev ' + (r.iface || '?') : r.network + ' dev ' + r.iface + ' proto kernel scope link src ' + ((getIfaces(proj, dev).find((i) => i.name === r.iface) || {}).ip || ''))));
    if (!out.length) out.push('Маршрутов нет');
    return { lines: out };
  }
  if (low === 'hostname') return { lines: [c.hostname || dev.name] };
  if ((m = cmd.match(/^hostnamectl\s+set-hostname\s+(\S+)$/i))) { c.hostname = m[1]; c.fs['/etc/hostname'] = m[1] + '\n'; return { lines: [] }; }
  if (low === 'timedatectl' || low.startsWith('timedatectl')) return { lines: ['               Local time: ' + new Date().toLocaleString('ru-RU'), '           Time zone: Europe/Moscow (MSK, +0300)', 'System clock synchronized: yes'] };
  if (low.startsWith('ping ')) {
    const ip = cmd.split(/\s+/)[1];
    const r = ping(proj, dev.id, ip);
    return { lines: r.log.concat(r.trace ? ['— трасса:'] : [], r.trace || []) };
  }
  if (low.startsWith('traceroute ')) {
    const ip = cmd.split(/\s+/)[1];
    const r = ping(proj, dev.id, ip);
    return { lines: ['traceroute to ' + ip + ':'] .concat(r.trace || [], r.log) };
  }
  if (low.startsWith('ssh ')) {
    const mm = cmd.match(/^ssh\s+(?:-p\s+(\d+)\s+)?(\w+)@(\d+\.\d+\.\d+\.\d+)$/i);
    if (!mm) return { lines: ['usage: ssh [-p port] user@host'] };
    const port = Number(mm[1] || 22); const host = mm[3];
    const r = tcpCheck(proj, dev.id, host, port);
    if (!r.ok) return { lines: ['ssh: connect to host ' + host + ' port ' + port + ': Connection refused'] };
    const target = proj.devices.find((d) => d.id === dev.id); // find by ping delivery would need target; simplify: find device with host ip
    const tgt = proj.devices.find((d) => getIfaces(proj, d).some((i) => i.ip === host));
    return { lines: [(tgt && tgt.cfg.fs && tgt.cfg.fs['/etc/openssh/banner']) ? String(tgt.cfg.fs['/etc/openssh/banner']).trim() : 'Authorized access only', mm[2] + '@' + host + ': подключение установлено (учебная симуляция SSH, порт ' + port + ')'] };
  }
  if (low.startsWith('systemctl')) {
    const parts = cmd.split(/\s+/).slice(1);
    const flag = parts.includes('--now'); const action = parts.filter((p) => !p.startsWith('-'))[0] || 'list'; const svcRaw = parts.filter((p) => !p.startsWith('-'))[1] || '';
    const svc = svcRaw.replace(/\.service$/, '');
    if (!svcRaw) {
      serviceStatus(dev).forEach((s) => out.push((s.active ? '● ' : '○ ') + s.name + '.service — ' + (s.active ? 'active (running)' : 'inactive (dead)') + (s.enabled ? ' · enabled' : ' · disabled')));
      return { lines: out };
    }
    if (!installService(dev, svc)) return { lines: ['Failed to ' + action + ' ' + svc + '.service: Unit ' + svc + '.service not found.'] };
    const sv = c.services[svc];
    if (action === 'status') {
      out.push((sv.active ? '● ' : '○ ') + svc + '.service — ' + (sv.active ? 'active (running)' : (sv.enabled ? 'inactive (dead)' : 'inactive (dead)')));
      out.push('   Loaded: loaded (/usr/lib/systemd/system/' + svc + '.service; ' + (sv.enabled ? 'enabled' : 'disabled') + ')');
      out.push('   Active: ' + (sv.active ? 'active (running)' : 'inactive (dead)'));
      return { lines: out };
    }
    if (action === 'start') { sv.active = true; c.journal.push('systemd: started ' + svc); return { lines: [] }; }
    if (action === 'stop') { sv.active = false; c.journal.push('systemd: stopped ' + svc); return { lines: [] }; }
    if (action === 'restart') { sv.active = true; c.journal.push('systemd: restarted ' + svc); out.push('+ ' + svc + '.service перезапущен'); if (svc === 'network') out.push('Сеть перечитана из /etc/net/ifaces и /etc/resolv.conf'); return { lines: out }; }
    if (action === 'enable') { sv.enabled = true; if (flag) sv.active = true; c.journal.push('systemd: enabled ' + svc); return { lines: ['Created symlink /etc/systemd/system/multi-user.target.wants/' + svc + '.service → /usr/lib/systemd/system/' + svc + '.service.'] }; }
    if (action === 'disable') { sv.enabled = false; return { lines: [] }; }
    return { lines: [] };
  }
  if (low.startsWith('journalctl')) {
    if (/^journalctl\s+-u\s+(\S+)/i.test(cmd)) {
      const svc = cmd.match(/^journalctl\s+-u\s+(\S+)/i)[1];
      const lines = (c.journal || []).filter((l) => l.includes(svc));
      return { lines: lines.length ? lines : ['-- No entries for ' + svc + ' --'] };
    }
    return { lines: (c.journal || []).slice(-12) };
  }
  if (low === 'named-checkconf -z' || low === 'named-checkconf') return { lines: namedCheck(dev) };
  if (low.startsWith('ovs-vsctl')) return { lines: ovsRun(dev, cmd, st) };
  if (low.startsWith('apt-get') || low.startsWith('apt ')) {
    const mm = cmd.match(/(?:install|update)\s*(.*)$/i);
    if (/update/i.test(cmd)) return { lines: ['Чтение списков пакетов... Готово', 'Построение дерева зависимостей... Готово'] };
    const pkgs = (mm ? mm[1] : '').split(/\s+/).filter(Boolean);
    if (!pkgs.length) return { lines: ['E: Не указаны пакеты для установки'] };
    pkgs.forEach((p) => { if (!c.packages.includes(p)) c.packages.push(p); });
    return { lines: ['Будут установлены пакеты: ' + pkgs.join(', '), 'Настройка ' + pkgs.join(', ') + ' ... Готово'] };
  }
  if ((m = cmd.match(/^useradd\s+(?:-u\s+(\d+)\s+)?(\S+)$/i))) {
    c.users = c.users || [];
    if (!c.users.some((u) => u.name === m[2])) c.users.push({ name: m[2], uid: m[1] ? Number(m[1]) : null, groups: [] });
    return { lines: [] };
  }
  if ((m = cmd.match(/^passwd\s+(\S+)$/i))) return { lines: ['Changing password for user ' + m[1] + '.', 'passwd: all authentication tokens updated successfully.'] };
  if ((m = cmd.match(/^usermod\s+-aG\s+(\S+)\s+(\S+)$/i))) {
    const u = (c.users || []).find((x) => x.name === m[2]); if (u) { u.groups = u.groups || []; if (!u.groups.includes(m[1])) u.groups.push(m[1]); }
    return { lines: [] };
  }
  if (low.startsWith('ss ') || low.startsWith('netstat')) {
    const ps = openPorts(dev);
    if (!ps.length) return { lines: ['Слушающих TCP-портов нет'] };
    return { lines: ps.map((p) => 'LISTEN 0 128 0.0.0.0:' + p + ' 0.0.0.0:*') };
  }
  // apt-like «установка» не обязательна: служба существует в systemd-каталоге
  return { lines: ['bash: ' + cmd.split(' ')[0] + ': command not found'] };
}

export function execCli(proj, dev, st, line) {
  const res = dev.type === 'ecorouter' ? execRouter(proj, dev, st, line) : execAlt(proj, dev, st, line);
  const cmd = String(line || '').trim();
  if (cmd && cmd !== 'clear') {
    st.history = st.history || []; st.history.push(cmd);
    dev.cfg.journal = dev.cfg.journal || []; if (dev.type !== 'ecorouter') dev.cfg.journal.push('shell: ' + cmd);
  }
  if (cmd.toLowerCase() === 'clear') return { lines: [], clear: true };
  return res;
}
