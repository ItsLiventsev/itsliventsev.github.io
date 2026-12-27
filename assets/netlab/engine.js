/* Сетевая студия — модель устройств, виртуальная ФС и сетевая симуляция.
   Учебная модель: L2 (access/trunk, VLAN), L3 (connected/static/OSPF, GRE),
   DHCP-пулы, NAT, TCP-порты. Без зависимостей. */

export const TYPES = {
  ecorouter: { label: 'EcoRouter', kind: 'Маршрутизатор', os: 'EcoRouter (CLI в стиле CSV и docs.ecorouter.ru)', color: 0x2f5b74, ports: ['ge0', 'ge1', 'ge2'], hasFs: false },
  altserver: { label: 'ALT Server', kind: 'Сервер', os: 'ALT Linux (файлы /etc/net/ifaces, systemd)', color: 0x5a6a12, ports: ['ens3', 'ens4', 'ens5', 'ens6'], hasFs: true },
  altclient: { label: 'ALT Client', kind: 'Клиент', os: 'ALT Linux (рабочая станция)', color: 0x8a5a00, ports: ['ens3', 'ens4', 'ens5', 'ens6'], hasFs: true },
  ovs: { label: 'ALT + Open vSwitch', kind: 'Коммутатор', os: 'ALT Linux + Open vSwitch (ovs-vsctl)', color: 0x8b3a62, ports: ['ens3', 'ens4', 'ens5', 'ens6'], hasFs: true }
};

export function uid(p) { return p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3); }

export function ipToInt(ip) {
  const m = String(ip || '').trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const p = m.slice(1).map(Number);
  if (p.some((n) => n > 255)) return null;
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}
export function intToIp(n) {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}
export function maskFromPrefix(p) {
  p = Number(p);
  if (!Number.isInteger(p) || p < 0 || p > 32) return null;
  return p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
}
export function parseCidr(s) {
  const m = String(s || '').trim().match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/);
  if (!m) return null;
  const ip = ipToInt(m[1]); const prefix = Number(m[2]);
  if (ip === null || prefix < 0 || prefix > 32) return null;
  const mask = maskFromPrefix(prefix);
  return { ip: m[1], int: ip, prefix, mask, net: (ip & mask) >>> 0 };
}
export function sameSubnet(ipA, ipB, prefix) {
  const a = ipToInt(ipA), b = ipToInt(ipB), mask = maskFromPrefix(prefix);
  if (a === null || b === null || mask === null) return false;
  return ((a & mask) >>> 0) === ((b & mask) >>> 0);
}
export function inCidr(ip, cidr) {
  const c = parseCidr(cidr); const a = ipToInt(ip);
  if (!c || a === null) return false;
  return ((a & c.mask) >>> 0) === c.net;
}

export function createProject(name) {
  const now = new Date().toISOString();
  return { version: 1, id: uid('p'), name: name || 'Новый проект', created: now, updated: now, devices: [], links: [] };
}

export function defaultFs(type, name) {
  const fs = {};
  fs['/etc/hostname'] = name + '\n';
  fs['/etc/resolv.conf'] = 'nameserver 192.168.100.2\n';
  fs['/etc/chrony.conf'] = 'server 172.16.2.1 iburst\n';
  fs['/etc/openssh/sshd_config'] = 'Port 22\n#Port 2027\nPermitRootLogin yes\nBanner /etc/openssh/banner\n';
  fs['/etc/openssh/banner'] = 'Authorized access only\n';
  fs['/etc/fstab'] = '# <file system> <mount point> <type> <options> <dump> <pass>\n';
  fs['/etc/exports'] = '# /raid/nfs 192.168.100.0/27(rw,sync,no_subtree_check)\n';
  fs['/etc/net/sysctl.conf'] = 'net.ipv4.ip_forward = 0\n';
  fs['/etc/bind/options.conf'] = 'options {\n  directory "/var/lib/bind/etc";\n  listen-on port 53 { any; };\n  allow-query { any; };\n  recursion yes;\n};\n';
  fs['/etc/default/atop'] = 'LOGINTERVAL=600\nLOGPATH=/var/log/atop\nLOGGENERATIONS=28\n';
  TYPES[type].ports.forEach((p, i) => {
    fs['/etc/net/ifaces/' + p + '/options'] = 'BOOTPROTO=' + (type === 'altclient' ? 'dhcp' : 'static') + '\n';
    fs['/etc/net/ifaces/' + p + '/ipv4address'] = i === 0 && type !== 'altclient' ? '192.168.100.2/27\n' : '\n';
    fs['/etc/net/ifaces/' + p + '/ipv4route'] = i === 0 && type !== 'altclient' ? 'default via 192.168.100.1\n' : '\n';
  });
  return fs;
}

export function addDevice(proj, type, customName, x, z) {
  const t = TYPES[type] || TYPES.ecorouter;
  const n = customName || (t.label + ' ' + (proj.devices.filter((d) => d.type === type).length + 1));
  const dev = { id: uid('d'), type, name: n, x: x || 0, z: z || 0, cfg: {} };
  if (type === 'ecorouter') {
    dev.cfg = {
      hostname: n, domain: '', timezone: 'utc+3', nameServers: [], ntpServers: [],
      ifaces: {}, ports: { ge0: { instances: {} }, ge1: { instances: {} }, ge2: { instances: {} } },
      routes: [], users: [], pools: [], dhcpServers: [], nat: { pools: [], dynamic: [], statics: [] },
      ospf: null, arpTable: [], natLog: []
    };
  } else {
    dev.cfg = {
      hostname: n, domain: 'au-team.irpo', fs: defaultFs(type, n),
      services: { network: { enabled: true, active: true }, sshd: { enabled: false, active: false }, chronyd: { enabled: false, active: false }, named: { enabled: false, active: false }, dhcpd: { enabled: false, active: false }, fail2ban: { enabled: false, active: false }, atop: { enabled: false, active: false }, 'nfs-server': { enabled: false, active: false }, httpd2: { enabled: false, active: false }, mariadb: { enabled: false, active: false }, 'ovs-vswitchd': { enabled: true, active: true }, 'ovsdb-server': { enabled: true, active: true } },
      packages: ['iproute2', 'network'], users: [], journal: ['systemd: network started'], ovs: { bridges: [] }
    };
    if (type === 'ovs') {
      // коммутатор: ens3..ens6 под управлением Open vSwitch, по умолчанию без моста
      dev.cfg.ovs = { bridges: [] };
    }
  }
  proj.devices.push(dev);
  proj.updated = new Date().toISOString();
  return dev;
}

export function linkedPorts(proj, devId) {
  const map = {};
  proj.links.forEach((l) => {
    if (l.a.d === devId) map[l.a.p] = { dev: l.b.d, port: l.b.p };
    if (l.b.d === devId) map[l.b.p] = { dev: l.a.d, port: l.a.p };
  });
  return map;
}

export function portActive(proj, dev, port) {
  if (!dev) return false;
  if (dev.type === 'ovs') {
    const b = (dev.cfg.ovs && dev.cfg.ovs.bridges) || [];
    return b.some((br) => br.ports.some((p) => p.name === port));
  }
  if (dev.type === 'ecorouter') {
    const p = dev.cfg.ports && dev.cfg.ports[port];
    if (!p) return false;
    if (p.instances && Object.keys(p.instances).length) return true;
    return Object.values(dev.cfg.ifaces || {}).some((i) => i.port === port);
  }
  return TYPES[dev.type].ports.includes(port);
}

export function linkUp(proj, link) {
  const da = proj.devices.find((d) => d.id === link.a.d);
  const db = proj.devices.find((d) => d.id === link.b.d);
  return !!(da && db && portActive(proj, da, link.a.p) && portActive(proj, db, link.b.p));
}

/* ---------------- виртуальная ФС ALT ---------------- */
export function normPath(p, cwd) {
  p = String(p || '').trim();
  if (!p) return cwd || '/';
  if (!p.startsWith('/')) p = (cwd || '/') + '/' + p;
  const parts = [];
  p.split('/').forEach((s) => { if (!s || s === '.') return; if (s === '..') parts.pop(); else parts.push(s); });
  return '/' + parts.join('/');
}
export function fsList(fs, dir) {
  const base = dir === '/' ? '/' : dir.replace(/\/+$/, '') + '/';
  const dirs = new Set(); const files = [];
  Object.keys(fs).forEach((k) => {
    if (!k.startsWith(base)) return;
    const rest = k.slice(base.length);
    if (!rest) return;
    const i = rest.indexOf('/');
    if (i === -1) files.push(rest); else dirs.add(rest.slice(0, i));
  });
  return { dirs: [...dirs].sort(), files: files.sort() };
}
export function fsRead(fs, path) { return Object.prototype.hasOwnProperty.call(fs, path) ? fs[path] : null; }
export function fsWrite(dev, path, text) {
  dev.cfg.fs[path] = text;
  if (path === '/etc/hostname') {
    const h = String(text).trim().split(/\s+/)[0];
    if (h) dev.cfg.hostname = h;
  }
  dev.cfg.journal.push('mcedit: сохранён ' + path);
}

export function ifaceBindings(dev, ifname) {
  // куда физически «воткнут» L3-интерфейс роутера
  const out = [];
  const ports = dev.cfg.ports || {};
  Object.keys(ports).forEach((port) => {
    const inst = ports[port].instances || {};
    Object.keys(inst).forEach((iname) => {
      const i = inst[iname];
      if (i.connect === ifname) out.push({ port, enc: i.enc || { type: 'untagged' }, inst: iname });
    });
  });
  const li = dev.cfg.ifaces[ifname];
  if (li && li.connectPort && !out.some((o) => o.port === li.connectPort)) {
    out.push({ port: li.connectPort, enc: { type: 'untagged' }, inst: li.connectInst || '' });
  }
  return out;
}

export function readSshPort(dev) {
  const f = dev.cfg.fs && dev.cfg.fs['/etc/openssh/sshd_config'];
  if (!f) return 22;
  const m = f.match(/^\s*Port\s+(\d+)/m);
  return m ? Number(m[1]) : 22;
}

export function openPorts(dev) {
  const ports = [];
  if (dev.type === 'ecorouter') { return [22]; }
  const sv = dev.cfg.services || {};
  const s = (n) => sv[n] && sv[n].active;
  if (s('sshd')) ports.push(readSshPort(dev));
  if (s('named')) ports.push(53);
  if (s('httpd2')) ports.push(80);
  if (s('mariadb')) ports.push(3306);
  return ports;
}

/* ---------------- DHCP ---------------- */
function resolveDhcp(proj, client, ifname) {
  const dev = client;
  if (!dev.cfg.leases) dev.cfg.leases = {};
  if (dev.cfg.leases[ifname]) return dev.cfg.leases[ifname];
  const eps = broadcastDomain(proj, dev, ifname);
  for (const ep of eps) {
    const srv = ep.dev;
    if (srv.type !== 'ecorouter' || !ep.iface) continue;
    const li = srv.cfg.ifaces[ep.iface];
    if (!li || !li.dhcpServer) continue;
    const ds = srv.cfg.dhcpServers.find((d) => d.id === li.dhcpServer);
    if (!ds) continue;
    const poolName = Object.keys(ds.pools || {})[0];
    if (!poolName) continue;
    const gp = srv.cfg.pools.find((p) => p.name === poolName);
    const dp = ds.pools[poolName];
    if (!gp || !dp) continue;
    const a = ipToInt(gp.start), b = ipToInt(gp.end);
    if (a === null || b === null || b < a) continue;
    srv.cfg.bindingLog = srv.cfg.bindingLog || [];
    const used = new Set(srv.cfg.bindingLog.filter((x) => x.dev !== dev.id).map((x) => x.ip));
    let pick = a;
    while (pick <= b && used.has(intToIp(pick))) pick += 1;
    if (pick > b) pick = a;
    const ip = intToIp(pick);
    const lease = { ip, prefix: dp.mask || 24, gateway: dp.gateway || '', dns: dp.dns || '', domain: dp.domain || '', server: srv.id, iface: ep.iface };
    dev.cfg.leases[ifname] = lease;
    srv.cfg.bindingLog = srv.cfg.bindingLog || [];
    if (!srv.cfg.bindingLog.some((x) => x.ip === ip && x.dev === dev.id)) srv.cfg.bindingLog.push({ ip, mac: macFor(dev.id, ifname), dev: dev.id, name: dev.name });
    dev.cfg.fs['/etc/resolv.conf'] = 'nameserver ' + (lease.dns || '8.8.8.8') + '\n';
    return lease;
  }
  return null;
}

/* ---------------- L2: домен широковещания ---------------- */
export function macFor(devId, port) {
  const s = String(devId + port).split('').reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 7);
  return '02:00:' + [(s >>> 16) & 255, (s >>> 8) & 255, s & 255].map((x) => x.toString(16).padStart(2, '0')).join(':');
}

function ovsPortCfg(dev, port) {
  const b = (dev.cfg.ovs && dev.cfg.ovs.bridges) || [];
  for (const br of b) { const p = br.ports.find((x) => x.name === port); if (p) return { bridge: br, port: p }; }
  return null;
}

/* Передаёт кадр с порта dev/port наружу по всем линкам, ведущим с этого порта. */
function emitFrame(proj, dev, port, frame, out, visited, trace) {
  const links = proj.links.filter((l) => (l.a.d === dev.id && l.a.p === port) || (l.b.d === dev.id && l.b.p === port));
  links.forEach((l) => {
    const peer = l.a.d === dev.id ? l.b : l.a;
    if (trace) trace.push(dev.name + ':' + port + (frame.vlan ? ' [tag ' + frame.vlan + ']' : ' [untagged]') + ' → ' + (proj.devices.find((d) => d.id === peer.d) || {}).name + ':' + peer.p);
    ingressFrame(proj, peer.d, peer.p, frame, out, visited, trace);
  });
}

function ingressFrame(proj, devId, port, frame, out, visited, trace) {
  const key = devId + '|' + port + '|' + (frame.vlan || 0);
  if (visited.has(key)) return;
  visited.add(key);
  const dev = proj.devices.find((d) => d.id === devId);
  if (!dev) return;

  if (dev.type === 'ovs') {
    const pc = ovsPortCfg(dev, port);
    if (!pc) return;
    const p = pc.port; const br = pc.bridge;
    let vlan = null;
    if (p.mode === 'trunk') {
      if (frame.vlan && p.allowed && p.allowed.includes(frame.vlan)) vlan = frame.vlan;
      else if (!frame.vlan && p.native && p.allowed && p.allowed.includes(p.native)) vlan = p.native;
      else return;
    } else if (p.mode === 'access') {
      if (frame.vlan) return;
      vlan = p.tag;
    } else return;
    // MAC-таблица
    if (!dev.cfg.macTable) dev.cfg.macTable = {};
    if (frame.srcMac) dev.cfg.macTable[frame.srcMac] = port;
    if (trace) trace.push('  OVS ' + br.name + ': ' + port + ' vlan ' + vlan);
    br.ports.forEach((op) => {
      if (op.name === port) return;
      if (op.mode === 'access' && op.tag === vlan) {
        emitFrame(proj, dev, op.name, { srcMac: frame.srcMac, vlan: null }, out, visited, trace);
      } else if (op.mode === 'trunk' && op.allowed && op.allowed.includes(vlan)) {
        emitFrame(proj, dev, op.name, { srcMac: frame.srcMac, vlan }, out, visited, trace);
      }
    });
    return;
  }

  if (dev.type === 'ecorouter') {
    const pcfg = dev.cfg.ports && dev.cfg.ports[port];
    if (!pcfg) return;
    Object.keys(pcfg.instances || {}).forEach((iname) => {
      const inst = pcfg.instances[iname];
      const enc = inst.enc || { type: 'untagged' };
      let match = false;
      if (enc.type === 'untagged' && !frame.vlan) match = true;
      if (enc.type === 'dot1q' && frame.vlan === enc.vlan) match = true;
      if (match && inst.connect && dev.cfg.ifaces[inst.connect]) {
        out.push({ dev, iface: inst.connect, port, side: 'router' });
        if (trace) trace.push('  ' + dev.name + ' ' + port + ' → интерфейс ' + inst.connect);
      }
    });
    return;
  }

  // ALT Linux: принимает нетегированный кадр на физический интерфейс
  if (!frame.vlan && TYPES[dev.type].ports.includes(port)) {
    out.push({ dev, iface: port, port, side: 'host' });
    if (trace) trace.push('  ' + dev.name + ' ' + port + ' принял кадр');
  }
}

/* Возвращает список L3-точек (устройство + интерфейс), достижимых по L2 с интерфейса ifname. */
export function broadcastDomain(proj, dev, ifname) {
  const out = []; const visited = new Set();
  const emits = [];
  if (dev.type === 'ecorouter') {
    ifaceBindings(dev, ifname).forEach((b) => emits.push({ port: b.port, vlan: b.enc.type === 'dot1q' ? b.enc.vlan : null }));
    // tunnel — не L2-домен
  } else if (TYPES[dev.type].ports.includes(ifname)) {
    emits.push({ port: ifname, vlan: null });
  }
  emits.forEach((e) => emitFrame(proj, dev, e.port, { srcMac: macFor(dev.id, e.port), vlan: e.vlan }, out, visited, null));
  // собственный интерфейс тоже в домене (для local delivery)
  out.push({ dev, iface: ifname, port: emits[0] ? emits[0].port : '', side: dev.type });
  return out;
}

/* ---------------- L3: интерфейсы и маршруты ---------------- */
export function getIfaces(proj, dev) {
  const res = [];
  if (dev.type === 'ecorouter') {
    Object.keys(dev.cfg.ifaces || {}).forEach((name) => {
      const i = dev.cfg.ifaces[name];
      const c = parseCidr(i.ip);
      if (!c) return;
      const bind = ifaceBindings(dev, name);
      const up = name.startsWith('tunnel.') || bind.length > 0;
      res.push({ name, ip: c.ip, prefix: c.prefix, int: c.int, net: c.net, up, ports: bind.map((b) => b.port), nat: i.nat || null, tunnel: i.tunnel || null, desc: i.desc || '', dhcpServer: i.dhcpServer || null, ospfAuth: !!i.ospfAuth, ospfKey: i.ospfKey || null });
    });
    return res;
  }
  if (dev.type === 'ovs') return [];
  // ALT: конфигурация из /etc/net/ifaces/<iface>/
  const fs = dev.cfg.fs || {};
  const names = new Set();
  Object.keys(fs).forEach((k) => { const m = k.match(/^\/etc\/net\/ifaces\/([^/]+)\//); if (m) names.add(m[1]); });
  names.forEach((name) => {
    const opts = fs['/etc/net/ifaces/' + name + '/options'] || '';
    const boot = (opts.match(/BOOTPROTO=(\w+)/) || [])[1] || 'static';
    let ip = '', prefix = 0, gateway = '', routes = [];
    if (boot === 'dhcp') {
      const lease = resolveDhcp(proj, dev, name);
      if (lease) { ip = lease.ip; prefix = lease.prefix; gateway = lease.gateway; }
    } else {
      const addr = (fs['/etc/net/ifaces/' + name + '/ipv4address'] || '').trim().split(/\s+/)[0];
      const c = parseCidr(addr);
      if (c) { ip = c.ip; prefix = c.prefix; }
      (fs['/etc/net/ifaces/' + name + '/ipv4route'] || '').split(/\n/).forEach((line) => {
        const m = line.trim().match(/^default\s+via\s+(\d+\.\d+\.\d+\.\d+)/i);
        if (m) gateway = m[1];
      });
    }
    const c = parseCidr(ip + '/' + prefix);
    if (!c) return;
    const up = TYPES[dev.type].ports.includes(name);
    res.push({ name, ip: c.ip, prefix: c.prefix, int: c.int, net: c.net, up, ports: [name], nat: null, tunnel: null, desc: boot, gateway });
  });
  return res;
}

export function deviceInIfaces(proj, dev) {
  // ALT: маршруты из ipv4route
  const out = [];
  if (dev.type === 'ecorouter') {
    (dev.cfg.routes || []).forEach((r) => out.push({ ...r, type: 'S' }));
  } else if (dev.cfg.fs) {
    const fs = dev.cfg.fs;
    Object.keys(fs).forEach((k) => {
      const m = k.match(/^\/etc\/net\/ifaces\/([^/]+)\/ipv4route$/);
      if (!m) return;
      fs[k].split(/\n/).forEach((line) => {
        const s = line.trim(); if (!s || s.startsWith('#')) return;
        let mm = s.match(/^default\s+via\s+(\d+\.\d+\.\d+\.\d+)/i);
        if (mm) { out.push({ network: '0.0.0.0/0', nh: mm[1], iface: m[1], type: 'S' }); return; }
        mm = s.match(/^(\d+\.\d+\.\d+\.\d+\/\d+)\s+via\s+(\d+\.\d+\.\d+\.\d+)/i);
        if (mm) out.push({ network: mm[1], nh: mm[2], iface: m[1], type: 'S' });
      });
    });
    // DHCP-клиент получает шлюз по DHCP — добавляем default-маршрут из аренды
    const names = new Set();
    Object.keys(fs).forEach((k) => { const mm = k.match(/^\/etc\/net\/ifaces\/([^/]+)\/options$/); if (mm) names.add(mm[1]); });
    names.forEach((name) => {
      const opts = fs['/etc/net/ifaces/' + name + '/options'] || '';
      if (!/BOOTPROTO=dhcp/i.test(opts)) return;
      const lease = resolveDhcp(proj, dev, name);
      if (lease && lease.gateway && !out.some((r) => r.network === '0.0.0.0/0' && r.iface === name)) {
        out.push({ network: '0.0.0.0/0', nh: lease.gateway, iface: name, type: 'S' });
      }
    });
  }
  return out;
}

export function computeOspf(proj) {
  const routers = proj.devices.filter((d) => d.type === 'ecorouter' && d.cfg.ospf);
  const infos = new Map();
  const activeIfaces = (dev) => {
    const o = dev.cfg.ospf; const res = [];
    getIfaces(proj, dev).forEach((i) => {
      if (!i.up) return;
      const match = (o.networks || []).some((n) => inCidr(i.ip, n.network));
      if (!match) return;
      let passive = !!o.passiveDefault;
      if ((o.passiveExcept || []).includes(i.name)) passive = false;
      if ((o.passive || []).includes(i.name)) passive = true;
      if (passive) return;
      const area = ((o.networks || []).find((n) => inCidr(i.ip, n.network)) || {}).area || '0';
      res.push({ iface: i, area });
    });
    return res;
  };
  // пассивные интерфейсы не образуют соседств, но их сети всё равно анонсируются в OSPF
  const advIfaces = (dev) => {
    const o = dev.cfg.ospf; const res = [];
    getIfaces(proj, dev).forEach((i) => {
      if (!i.up) return;
      const n = (o.networks || []).find((x) => inCidr(i.ip, x.network));
      if (n) res.push({ iface: i, area: n.area || '0' });
    });
    return res;
  };
  routers.forEach((r) => infos.set(r.id, activeIfaces(r)));
  const advertised = new Map();
  routers.forEach((r) => advertised.set(r.id, advIfaces(r)));
  const adj = new Map(routers.map((r) => [r.id, []]));
  const authOk = (a, b) => {
    const aa = a.iface.ospfAuth, ba = b.iface.ospfAuth;
    if (!aa && !ba) return true;
    if (!aa || !ba) return false;
    if (!a.iface.ospfKey || !b.iface.ospfKey) return false;
    return a.iface.ospfKey.md5 === b.iface.ospfKey.md5 && String(a.iface.ospfKey.id) === String(b.iface.ospfKey.id);
  };
  for (let i = 0; i < routers.length; i++) {
    for (let j = i + 1; j < routers.length; j++) {
      const a = routers[i], b = routers[j];
      const ai = infos.get(a.id), bi = infos.get(b.id);
      let linked = false, aif = null, bif = null;
      // GRE-туннель
      for (const x of ai) {
        if (!x.iface.tunnel) continue;
        for (const y of bi) {
          if (!y.iface.tunnel) continue;
          if (x.iface.tunnel.local === y.iface.tunnel.remote && x.iface.tunnel.remote === y.iface.tunnel.local && authOk(x, y)) {
            linked = true; aif = x; bif = y; break;
          }
        }
        if (linked) break;
      }
      // общий L2-домен
      if (!linked) {
        for (const x of ai) {
          const dom = broadcastDomain(proj, a, x.iface.name);
          for (const y of bi) {
            if (!authOk(x, y)) continue;
            if (dom.some((e) => e.dev.id === b.id && e.iface === y.iface.name)) { linked = true; aif = x; bif = y; break; }
          }
          if (linked) break;
        }
      }
      if (linked) {
        adj.get(a.id).push({ to: b.id, nextHop: bif.iface.ip, iface: aif.iface.name, rin: bif.iface.name });
        adj.get(b.id).push({ to: a.id, nextHop: aif.iface.ip, iface: bif.iface.name, rin: aif.iface.name });
      }
    }
  }
  const routes = new Map(routers.map((r) => [r.id, []]));
  const neighbors = new Map();
  routers.forEach((r) => {
    const seen = new Set([r.id]);
    const q = [];
    adj.get(r.id).forEach((e) => { seen.add(e.to); q.push({ cur: e.to, first: e, hops: 1 }); });
    const nb = [];
    adj.get(r.id).forEach((e) => {
      const peer = routers.find((x) => x.id === e.to);
      nb.push({ id: peer.cfg.ospf.routerId || '0.0.0.0', addr: e.nextHop, iface: e.rin, state: 'FULL/DR' });
    });
    neighbors.set(r.id, nb);
    while (q.length) {
      const item = q.shift();
      const target = routers.find((x) => x.id === item.cur);
      if (!target) continue;
      advertised.get(target.id).forEach((ni) => {
        const c = parseCidr(ni.iface.ip + '/' + ni.iface.prefix);
        routes.get(r.id).push({ network: intToIp(c.net) + '/' + c.prefix, nh: item.first.nextHop, iface: item.first.iface, type: 'O', metric: item.hops * 10 });
      });
      adj.get(item.cur).forEach((e) => {
        if (seen.has(e.to) || e.to === r.id) return;
        seen.add(e.to);
        q.push({ cur: e.to, first: item.first, hops: item.hops + 1 });
      });
    }
  });
  return { neighbors, routes, adj };
}

export function routesFor(proj, dev, ospfCache) {
  const list = [];
  getIfaces(proj, dev).forEach((i) => {
    if (!i.up) return;
    const c = parseCidr(intToIp(i.net) + '/' + i.prefix);
    if (c) list.push({ network: intToIp(c.net) + '/' + c.prefix, nh: null, iface: i.name, type: 'C', metric: 0 });
  });
  deviceInIfaces(proj, dev).forEach((r) => list.push({ network: r.network, nh: r.nh, iface: r.iface || null, type: r.type || 'S', metric: 10 }));
  if (dev.type === 'ecorouter' && dev.cfg.ospf) {
    const cache = ospfCache || computeOspf(proj);
    (cache.routes.get(dev.id) || []).forEach((r) => {
      if (r.network !== '0.0.0.0/0') list.push(r);
    });
  }
  return list;
}

function lookupRoute(routes, dstIp) {
  let best = null;
  routes.forEach((r) => {
    const c = parseCidr(r.network);
    if (!c) return;
    const a = ipToInt(dstIp); if (a === null) return;
    if (((a & c.mask) >>> 0) !== c.net) return;
    if (!best || c.prefix > best.prefix || (c.prefix === best.prefix && r.type === 'C' && best.route.type !== 'C')) best = { route: r, prefix: c.prefix };
  });
  return best ? best.route : null;
}

function ifaceByPort(proj, dev, ifname) {
  return getIfaces(proj, dev).find((i) => i.name === ifname);
}

/* ARP через L2: ищет в broadcast-домене интерфейса владельца IP. */
function resolveArp(proj, dev, ifname, targetIp, ctx, trace) {
  const dom = broadcastDomain(proj, dev, ifname);
  const hit = dom.find((e) => e.dev.id !== dev.id && getIfaces(proj, e.dev).some((i) => i.name === e.iface && i.ip === targetIp && i.up));
  if (hit) {
    if (trace) trace.push('ARP: ' + dev.name + ' ' + ifname + ': ' + targetIp + ' → ' + macFor(hit.dev.id, hit.port));
    if (!dev.cfg.arpTable) dev.cfg.arpTable = [];
    if (dev.type === 'ecorouter' && !dev.cfg.arpTable.some((x) => x.ip === targetIp)) dev.cfg.arpTable.push({ ip: targetIp, mac: macFor(hit.dev.id, hit.port), iface: ifname });
    return hit;
  }
  return null;
}

function findTunnelPeer(proj, dev, ifname) {
  const me = dev.cfg.ifaces[ifname];
  if (!me || !me.tunnel) return null;
  for (const d of proj.devices) {
    if (d.id === dev.id || d.type !== 'ecorouter') continue;
    for (const [n, i] of Object.entries(d.cfg.ifaces || {})) {
      if (i.tunnel && i.tunnel.local === me.tunnel.remote && i.tunnel.remote === me.tunnel.local && parseCidr(i.ip)) {
        return { dev: d, iface: n };
      }
    }
  }
  return null;
}

/* Пересылка IP-пакета: возвращает {ok, delivered:{dev, iface}, log, packet, failedAt} */
function routePacket(proj, dev, packet, ctx, depth) {
  const trace = ctx.trace;
  if (depth > 15) { trace.push('TTL истёк'); return { ok: false, reason: 'TTL exceeded' }; }
  if (packet.ttl === undefined) packet.ttl = 32;
  packet.ttl -= 1;

  // DNAT (проброс портов) на входе в маршрутизатор
  if (dev.type === 'ecorouter') {
    const nat = dev.cfg.nat || {};
    for (const st of nat.statics || []) {
      if ((packet.proto === 'tcp' || packet.proto === 'udp') && st.outIp === packet.dstIp && Number(st.outPort) === Number(packet.dstPort)) {
        trace.push('NAT (DNAT) на ' + dev.name + ': ' + st.outIp + ':' + st.outPort + ' → ' + st.inIp + ':' + st.inPort);
        packet.dstIp = st.inIp; packet.dstPort = Number(st.inPort);
      }
    }
    // обратная трансляция динамического NAT
    if (ctx.nat && ctx.nat[dev.id]) {
      for (const tr of ctx.nat[dev.id]) {
        if (tr.transSrc === packet.dstIp && tr.toDst === packet.srcIp) {
          trace.push('NAT (reverse) на ' + dev.name + ': ' + tr.transSrc + ' → ' + tr.origSrc);
          packet.dstIp = tr.origSrc;
          break;
        }
      }
    }
  }

  // Локальная доставка
  const locals = getIfaces(proj, dev).filter((i) => i.up && i.ip === packet.dstIp);
  if (locals.length) {
    trace.push('доставлено: ' + dev.name + ' (' + locals[0].name + ')');
    return { ok: true, delivered: { dev, iface: locals[0].name } };
  }

  const ospf = ctx.ospf || computeOspf(proj);
  const routes = routesFor(proj, dev, ospf);
  const route = lookupRoute(routes, packet.dstIp);
  if (!route) { trace.push('нет маршрута до ' + packet.dstIp + ' на ' + dev.name); return { ok: false, reason: 'no route' }; }

  let outIfaceName = route.iface;
  let nh = route.nh;
  const ifs = getIfaces(proj, dev);
  if (route.type === 'C') {
    const own = ifs.find((i) => i.name === route.iface && i.up);
    if (!own) { trace.push('интерфейс ' + route.iface + ' недоступен на ' + dev.name); return { ok: false, reason: 'iface down' }; }
    nh = packet.dstIp;
  } else if (!outIfaceName) {
    // маршрут без интерфейса (типичный default): ищем connected-интерфейс с подсетью next-hop
    const own = ifs.find((i) => i.up && nh && sameSubnet(i.ip, nh, i.prefix));
    if (!own) { trace.push('next-hop ' + nh + ' недоступен на ' + dev.name); return { ok: false, reason: 'no interface' }; }
    outIfaceName = own.name;
  } else {
    const own = ifs.find((i) => i.name === outIfaceName && i.up);
    if (own && nh && !sameSubnet(own.ip, nh, own.prefix)) {
      // рекурсивный поиск: next-hop за пределами интерфейса
      const r2 = lookupRoute(routes.filter((r) => r.type === 'C' || r.type === 'S'), nh);
      if (r2 && r2.type === 'C') outIfaceName = r2.iface;
    }
  }
  const outIface = ifs.find((i) => i.name === outIfaceName && i.up);
  if (!outIface) { trace.push('интерфейс ' + outIfaceName + ' недоступен на ' + dev.name); return { ok: false, reason: 'iface down' }; }

  // NAT dynamic inside→outside
  if (dev.type === 'ecorouter' && outIface.nat === 'outside') {
    const nat = dev.cfg.nat || {};
    if ((nat.dynamic || []).some((r) => r.iface === outIfaceName)) {
      if (!ctx.nat) ctx.nat = {};
      if (!ctx.nat[dev.id]) ctx.nat[dev.id] = [];
      let tr = ctx.nat[dev.id].find((x) => x.origSrc === packet.srcIp && x.toDst === packet.dstIp);
      if (!tr) {
        tr = { origSrc: packet.srcIp, transSrc: outIface.ip, toDst: packet.dstIp };
        ctx.nat[dev.id].push(tr);
        trace.push('NAT (SNAT) на ' + dev.name + ': ' + packet.srcIp + ' → ' + outIface.ip);
        if (trace) dev.cfg.natLog = (dev.cfg.natLog || []).concat([{ proto: packet.proto, origSrc: packet.srcIp, transSrc: outIface.ip, dst: packet.dstIp }]).slice(-20);
      }
      packet.srcIp = tr.transSrc;
    }
  }

  // GRE-туннель
  if (outIface.tunnel) {
    const peer = findTunnelPeer(proj, dev, outIfaceName);
    if (!peer) { trace.push('туннель ' + outIfaceName + ' на ' + dev.name + ': нет удалённой стороны'); return { ok: false, reason: 'tunnel down' }; }
    trace.push('GRE ' + dev.name + ' ' + outIfaceName + ' → ' + peer.dev.name + ' ' + peer.iface);
    return routePacket(proj, peer.dev, packet, ctx, depth + 1);
  }

  // ARP и передача по L2
  const target = resolveArp(proj, dev, outIfaceName, nh, ctx, trace);
  if (!target) { trace.push('ARP: ' + nh + ' не отвечает в сегменте ' + outIfaceName + ' на ' + dev.name); return { ok: false, reason: 'ARP timeout' }; }
  trace.push(dev.name + ' (' + outIfaceName + ') → ' + nh + ' [' + target.dev.name + ']');
  // если next-hop — сам целевой хост/интерфейс, доставляем на его устройство
  return routePacket(proj, target.dev, packet, ctx, depth + 1);
}

export function pickSourceIp(proj, dev, dstIp) {
  const ifs = getIfaces(proj, dev).filter((i) => i.up && i.ip);
  if (!ifs.length) return null;
  const ospf = computeOspf(proj);
  const route = lookupRoute(routesFor(proj, dev, ospf), dstIp);
  if (route) {
    const own = ifs.find((i) => i.name === route.iface) || ifs.find((i) => sameSubnet(i.ip, dstIp, i.prefix));
    if (own) return own;
  }
  // если маршрут через другой интерфейс — берём его IP
  if (route) {
    const own = ifs.find((i) => i.name === route.iface);
    if (own) return own;
  }
  return ifs[0];
}

export function ping(proj, devId, dstIp) {
  const src = proj.devices.find((d) => d.id === devId);
  const trace = [];
  if (!src) return { ok: false, log: ['Устройство не найдено'] };
  if (!ipToInt(dstIp)) return { ok: false, log: ['Некорректный IP-адрес: ' + dstIp] };
  const sif = pickSourceIp(proj, src, dstIp);
  if (!sif) return { ok: false, log: ['На устройстве ' + src.name + ' нет IP-адресов на поднятых интерфейсах'] };
  // собственный IP
  if (sif.ip === dstIp) return { ok: true, log: ['PING ' + dstIp + ' с ' + src.name + ' (' + sif.ip + '): 0.1 ms — это собственный адрес'], trace };
  const ctx = { trace, nat: {}, ospf: computeOspf(proj) };
  const packet = { srcIp: sif.ip, dstIp, proto: 'icmp', ttl: 32 };
  const fwd = routePacket(proj, src, packet, ctx, 0);
  if (!fwd.ok) return { ok: false, log: ['PING ' + dstIp + ' с ' + src.name + ' (' + sif.ip + '): НЕДОСТУПЕН — ' + fwd.reason], trace, reason: fwd.reason };
  const dstDev = fwd.delivered.dev;
  trace.push('эхо-ответ: ' + dstDev.name + ' → ' + packet.srcIp);
  const reply = { srcIp: dstIp, dstIp: packet.srcIp, proto: 'icmp', ttl: 32 };
  const back = routePacket(proj, dstDev, reply, ctx, 0);
  if (!back.ok) return { ok: false, log: ['PING ' + dstIp + ' с ' + src.name + ' (' + sif.ip + '): запрос дошёл, но ответ не вернулся (' + back.reason + ')'], trace };
  if (back.delivered.dev.id !== src.id) return { ok: false, log: ['PING: ответ доставлен не на исходное устройство'], trace };
  return { ok: true, log: ['PING ' + dstIp + ' с ' + src.name + ' (' + sif.ip + '): 64 bytes, ttl=63, time=0.8 ms — ОТВЕТ ПОЛУЧЕН'], trace };
}

export function tcpCheck(proj, devId, dstIp, port) {
  const src = proj.devices.find((d) => d.id === devId);
  const trace = [];
  if (!src || !ipToInt(dstIp) || !(Number(port) >= 1 && Number(port) <= 65535)) return { ok: false, log: ['Укажи устройство, IP и порт 1–65535'] };
  const sif = pickSourceIp(proj, src, dstIp);
  if (!sif) return { ok: false, log: ['Нет IP на поднятых интерфейсах'] };
  const ctx = { trace, nat: {}, ospf: computeOspf(proj) };
  const packet = { srcIp: sif.ip, dstIp, proto: 'tcp', srcPort: 40000, dstPort: Number(port), ttl: 32 };
  const fwd = routePacket(proj, src, packet, ctx, 0);
  if (!fwd.ok) return { ok: false, log: ['TCP ' + dstIp + ':' + port + ': НЕДОСТУПЕН — ' + fwd.reason], trace };
  const target = fwd.delivered.dev;
  const open = openPorts(target).map(Number);
  if (!open.includes(Number(port))) {
    trace.push('хост ' + target.name + ' ответил RST (порт ' + port + ' закрыт)');
    return { ok: false, log: ['TCP ' + dstIp + ':' + port + ': порт закрыт на ' + target.name], trace };
  }
  const reply = { srcIp: dstIp, dstIp: packet.srcIp, proto: 'tcp', srcPort: Number(port), dstPort: 40000, ttl: 32 };
  const back = routePacket(proj, target, reply, ctx, 0);
  if (!back.ok) return { ok: false, log: ['TCP ' + dstIp + ':' + port + ': SYN-ACK не вернулся (' + back.reason + ')'], trace };
  return { ok: true, log: ['TCP ' + dstIp + ':' + port + ' на ' + target.name + ': ОТКРЫТ (соединение установлено)'], trace };
}

export function serviceStatus(dev) {
  if (!dev.cfg.services) return [];
  return Object.keys(dev.cfg.services).map((n) => ({ name: n, ...dev.cfg.services[n] }));
}
