/* Сетевая студия — готовые шаблоны проектов «Демонстрационный экзамен 2027» (бета).
   Учебные топологии по мотивам демонстрационного экзамена ПК8:
   HQ/BR, EcoRouter, ALT Server, ALT + Open vSwitch и клиенты. */
import * as E from './engine.js';

export const TEMPLATE_LABEL = 'Демонстрационный экзамен 2027';

export const TEMPLATES = [
  {
    id: 'empty', label: 'Пустой проект', beta: false, defaultName: 'Новый проект',
    desc: 'Чистый холст: добавьте устройства из палитры и настройте их вручную.'
  },
  {
    id: 'demo2027-hq-br', label: TEMPLATE_LABEL, beta: true,
    short: 'HQ + BR', defaultName: TEMPLATE_LABEL + ' · HQ + BR',
    desc: 'Полная схема из 9 устройств: ISP, HQ-RTR и BR-RTR (EcoRouter), HQ-SW и BR-SW (ALT + Open vSwitch), HQ-SRV, BR-SRV, HQ-CLI, BR-CLI. Настроены адресация, VLAN 100/200/999, GRE-туннель 10.10.10.0/30, OSPF с MD5, NAT, DHCP для HQ-CLI, DNS на HQ-SRV и SSH на порту 2027. Доступны 8 сценариев-заданий с автопроверкой.'
  },
  {
    id: 'demo2027-hq', label: TEMPLATE_LABEL, beta: true,
    short: 'Офис HQ', defaultName: TEMPLATE_LABEL + ' · Офис HQ',
    desc: 'Офис HQ: HQ-RTR (EcoRouter), HQ-SW (Open vSwitch), HQ-SRV и HQ-CLI. Настроены VLAN 100/200/999, статические адреса, DHCP для VLAN 200, NAT и проброс портов 8080/2027, DNS на HQ-SRV и SSH 2027; канал в сторону ISP и GRE настроены в конфигурации HQ-RTR. Доступны 8 сценариев-заданий с автопроверкой.'
  },
  {
    id: 'demo2027-br', label: TEMPLATE_LABEL, beta: true,
    short: 'Филиал BR', defaultName: TEMPLATE_LABEL + ' · Филиал BR',
    desc: 'Филиал BR: BR-RTR (EcoRouter), BR-SW (Open vSwitch), BR-SRV и BR-CLI. Настроены LAN 192.168.0.0/28, NAT, проброс портов 8080/2027, SSH 2027 на BR-SRV и конфигурация GRE/OSPF для стыковки с HQ. Доступны сценарии-задания с автопроверкой.'
  }
];

export function templateById(id) { return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0]; }
export function templateTitle(id) { const t = templateById(id); return t.id === 'empty' ? '' : t.label + (t.beta ? ' · бета' : ''); }

function resetFsIfaces(dev) {
  ['ens3', 'ens4', 'ens5', 'ens6'].forEach((p) => {
    dev.cfg.fs['/etc/net/ifaces/' + p + '/options'] = 'BOOTPROTO=static\n';
    dev.cfg.fs['/etc/net/ifaces/' + p + '/ipv4address'] = '\n';
    dev.cfg.fs['/etc/net/ifaces/' + p + '/ipv4route'] = '\n';
  });
}

function setAltNet(dev, port, opt) {
  const fs = dev.cfg.fs;
  fs['/etc/net/ifaces/' + port + '/options'] = 'BOOTPROTO=' + (opt.boot || 'static') + '\n';
  fs['/etc/net/ifaces/' + port + '/ipv4address'] = opt.ip ? opt.ip + '\n' : '\n';
  fs['/etc/net/ifaces/' + port + '/ipv4route'] = opt.route ? opt.route + '\n' : '\n';
}

function setAltHost(dev, fqdn, resolv) {
  dev.cfg.hostname = fqdn;
  dev.cfg.domain = 'au-team.irpo';
  dev.cfg.fs['/etc/hostname'] = fqdn + '\n';
  dev.cfg.fs['/etc/resolv.conf'] = resolv || 'search au-team.irpo\nnameserver 192.168.100.2\n';
}

function enableSsh2027(dev) {
  dev.cfg.fs['/etc/openssh/sshd_config'] = 'Port 2027\nAllowUsers sshuser\nMaxAuthTries 2\nPermitRootLogin no\nBanner /etc/openssh/banner\n';
  dev.cfg.fs['/etc/openssh/banner'] = 'Authorized access only\n';
  dev.cfg.fs['/etc/sudoers.d/sshuser'] = 'sshuser ALL=(ALL:ALL) NOPASSWD: ALL\n';
  dev.cfg.services.sshd = { enabled: true, active: true };
  if (!dev.cfg.packages.includes('openssh-server')) dev.cfg.packages.push('openssh-server');
  dev.cfg.users = [{ name: 'sshuser', uid: 2027, password: 'P@ssw0rd', groups: ['wheel'] }];
  dev.cfg.journal.push('systemd: enabled sshd (Port 2027, AllowUsers sshuser, MaxAuthTries 2)');
}

function applyDns(dev) {
  const fs = dev.cfg.fs;
  fs['/etc/bind/options.conf'] = 'options {\n  directory "/var/lib/bind/etc";\n  listen-on port 53 { any; };\n  allow-query { any; };\n  recursion yes;\n  forwarders { 77.88.8.7; 77.88.8.3; };\n};\n' +
    'zone "au-team.irpo" {\n  type master;\n  file "/var/lib/bind/etc/zone/au-team.irpo";\n};\n' +
    'zone "100.168.192.in-addr.arpa" {\n  type master;\n  file "/var/lib/bind/etc/zone/100.168.192.in-addr.arpa";\n};\n' +
    'zone "0.168.192.in-addr.arpa" {\n  type master;\n  file "/var/lib/bind/etc/zone/0.168.192.in-addr.arpa";\n};\n';
  fs['/var/lib/bind/etc/zone/au-team.irpo'] = '$TTL 86400\n@ IN SOA ns.au-team.irpo. root.au-team.irpo. (\n  2027010101 ; serial\n  3600 ; refresh\n  900 ; retry\n  604800 ; expire\n  86400 ) ; minimum\n@ IN NS ns.au-team.irpo.\nns IN A 192.168.100.2\nhq-rtr IN A 192.168.100.1\nbr-rtr IN A 192.168.0.1\nbr-fw IN A 10.20.10.2\nhq-srv IN A 192.168.100.2\nhq-cli IN A 192.168.200.2\nbr-srv IN A 192.168.0.2\ndocker IN A 172.16.1.1\nweb IN A 172.16.2.1\n';
  fs['/var/lib/bind/etc/zone/100.168.192.in-addr.arpa'] = '$TTL 86400\n@ IN SOA ns.au-team.irpo. root.au-team.irpo. ( 2027010101 3600 900 604800 86400 )\n@ IN NS ns.au-team.irpo.\n1 IN PTR hq-rtr.au-team.irpo.\n2 IN PTR hq-srv.au-team.irpo.\n';
  fs['/var/lib/bind/etc/zone/0.168.192.in-addr.arpa'] = '$TTL 86400\n@ IN SOA ns.au-team.irpo. root.au-team.irpo. ( 2027010101 3600 900 604800 86400 )\n@ IN NS ns.au-team.irpo.\n1 IN PTR br-rtr.au-team.irpo.\n2 IN PTR br-srv.au-team.irpo.\n';
  dev.cfg.services.named = { enabled: true, active: true };
  ['bind', 'bind-utils'].forEach((p) => { if (!dev.cfg.packages.includes(p)) dev.cfg.packages.push(p); });
  dev.cfg.journal.push('systemd: enabled named (zone au-team.irpo, reverse 100.168.192 / 0.168.192)');
}

function addLink(proj, a, ap, b, bp) {
  proj.links.push({ id: E.uid('l'), a: { d: a.id, p: ap }, b: { d: b.id, p: bp } });
}

/* ---------------- EcoRouter ---------------- */
function iface(desc, ip, extra) {
  return Object.assign({ desc: desc || '', ip: ip || null, nat: null, dhcpServer: null, ospfAuth: false, ospfKey: null, tunnel: null }, extra || {});
}

function applyHqRtr(d) {
  const c = d.cfg;
  c.hostname = 'HQ-RTR'; c.domain = 'au-team.irpo'; c.timezone = 'utc+3';
  c.nameServers = ['192.168.100.2']; c.ntpServers = [];
  c.ifaces = {
    vl100: iface('VLAN 100', '192.168.100.1/27', { nat: 'inside' }),
    vl200: iface('VLAN 200', '192.168.200.1/28', { nat: 'inside', dhcpServer: 1 }),
    vl999: iface('VLAN 999', '192.168.99.1/29', { nat: 'inside' }),
    isp: iface('ISP', '172.16.1.2/28', { nat: 'outside' }),
    'tunnel.0': iface('GRE', '10.10.10.1/30', { ospfAuth: true, ospfKey: { id: 1, md5: 'P@ssw0rd' }, tunnel: { local: '172.16.1.2', remote: '172.16.2.2', mode: 'gre' } })
  };
  c.ports = { ge0: { instances: {} }, ge1: { instances: {} }, ge2: { instances: {} } };
  c.ports.ge0.instances['ge0/isp'] = { enc: { type: 'untagged' }, connect: 'isp', rewritePop: false };
  c.ports.ge1.instances['ge1/vl100'] = { enc: { type: 'dot1q', vlan: 100 }, connect: 'vl100', rewritePop: true };
  c.ports.ge1.instances['ge1/vl200'] = { enc: { type: 'dot1q', vlan: 200 }, connect: 'vl200', rewritePop: true };
  c.ports.ge1.instances['ge1/vl999'] = { enc: { type: 'dot1q', vlan: 999 }, connect: 'vl999', rewritePop: true };
  c.routes = [{ network: '0.0.0.0/0', nh: '172.16.1.1' }];
  c.pools = [{ name: 'VLAN200', start: '192.168.200.2', end: '192.168.200.14' }];
  c.dhcpServers = [{ id: 1, pools: { VLAN200: { mask: 28, gateway: '192.168.200.1', dns: '192.168.100.2', domain: 'au-team.irpo' } } }];
  c.nat = {
    pools: [
      { name: 'VLAN100', start: '192.168.100.1', end: '192.168.100.30' },
      { name: 'VLAN200', start: '192.168.200.1', end: '192.168.200.14' },
      { name: 'VLAN999', start: '192.168.99.1', end: '192.168.99.6' }
    ],
    dynamic: [
      { pool: 'VLAN100', iface: 'isp' }, { pool: 'VLAN200', iface: 'isp' }, { pool: 'VLAN999', iface: 'isp' }
    ],
    statics: [
      { proto: 'tcp', outIp: '172.16.1.2', outPort: 8080, inIp: '192.168.100.2', inPort: 8080 },
      { proto: 'tcp', outIp: '172.16.1.2', outPort: 2027, inIp: '192.168.100.2', inPort: 2027 }
    ]
  };
  c.ospf = {
    id: 1, routerId: '10.10.10.1', passiveDefault: true, passiveExcept: ['tunnel.0'], passive: [],
    networks: [
      { network: '10.10.10.0/30', area: '0' }, { network: '192.168.100.0/27', area: '0' },
      { network: '192.168.200.0/28', area: '0' }, { network: '192.168.99.0/29', area: '0' }
    ]
  };
  c.users = [{ name: 'net_admin', password: 'P@ssw0rd', role: 'admin' }];
}

function applyBrRtr(d) {
  const c = d.cfg;
  c.hostname = 'BR-RTR'; c.domain = 'au-team.irpo'; c.timezone = 'utc+3';
  c.nameServers = ['192.168.100.2']; c.ntpServers = ['172.16.2.1'];
  c.ifaces = {
    isp: iface('ISP', '172.16.2.2/28', { nat: 'outside' }),
    int1: iface('BR-Net', '192.168.0.1/28', { nat: 'inside', ospfAuth: true, ospfKey: { id: 1, md5: 'P@ssw0rd' } }),
    'tunnel.0': iface('GRE', '10.10.10.2/30', { ospfAuth: true, ospfKey: { id: 1, md5: 'P@ssw0rd' }, tunnel: { local: '172.16.2.2', remote: '172.16.1.2', mode: 'gre' } })
  };
  c.ports = { ge0: { instances: {} }, ge1: { instances: {} }, ge2: { instances: {} } };
  c.ports.ge0.instances['ge0/isp'] = { enc: { type: 'untagged' }, connect: 'isp', rewritePop: false };
  c.ports.ge1.instances['ge1/int1'] = { enc: { type: 'untagged' }, connect: 'int1', rewritePop: false };
  c.routes = [{ network: '0.0.0.0/0', nh: '172.16.2.1' }];
  c.pools = [];
  c.dhcpServers = [];
  c.nat = {
    pools: [{ name: 'BR-Net', start: '10.0.0.1', end: '10.254.254.254' }],
    dynamic: [{ pool: 'BR-Net', iface: 'isp' }],
    statics: [
      { proto: 'tcp', outIp: '172.16.2.2', outPort: 8080, inIp: '192.168.0.2', inPort: 8080 },
      { proto: 'tcp', outIp: '172.16.2.2', outPort: 2027, inIp: '192.168.0.2', inPort: 2027 }
    ]
  };
  c.ospf = {
    id: 1, routerId: '10.10.10.2', passiveDefault: true, passiveExcept: ['tunnel.0', 'int1'], passive: [],
    networks: [{ network: '10.10.10.0/30', area: '0' }, { network: '192.168.0.0/28', area: '0' }]
  };
  c.users = [{ name: 'net_admin', password: 'P@ssw0rd', role: 'admin' }];
}

/* ---------------- ALT / Open vSwitch ---------------- */
function applyIsp(d) {
  resetFsIfaces(d);
  setAltHost(d, 'ISP.au-team.irpo', 'nameserver 8.8.8.8\nnameserver 77.88.8.7\n');
  setAltNet(d, 'ens3', { boot: 'dhcp' });
  setAltNet(d, 'ens4', { boot: 'static', ip: '172.16.1.1/28' });
  setAltNet(d, 'ens5', { boot: 'static', ip: '172.16.2.1/28' });
  setAltNet(d, 'ens6', { boot: 'static' });
}

function applyHqSw(d) {
  setAltHost(d, 'HQ-SW.au-team.irpo');
  resetFsIfaces(d);
  d.cfg.ovs.bridges = [{
    name: 'SW',
    ports: [
      { name: 'ens3', mode: 'trunk', allowed: [100, 200, 999] },
      { name: 'ens4', mode: 'access', tag: 100 },
      { name: 'ens5', mode: 'access', tag: 200 },
      { name: 'ens6', mode: 'access', tag: 999 }
    ]
  }];
  d.cfg.journal.push('ovs-vsctl: bridge SW (trunk 100,200,999; access 100/200/999)');
}

function applyBrSw(d) {
  setAltHost(d, 'BR-SW.au-team.irpo');
  resetFsIfaces(d);
  d.cfg.ovs.bridges = [{
    name: 'SW',
    ports: [
      { name: 'ens3', mode: 'access', tag: 1 },
      { name: 'ens4', mode: 'access', tag: 1 },
      { name: 'ens5', mode: 'access', tag: 1 },
      { name: 'ens6', mode: 'access', tag: 1 }
    ]
  }];
  d.cfg.journal.push('ovs-vsctl: bridge SW (access VLAN 1)');
}

function applyHqSrv(d) {
  resetFsIfaces(d);
  setAltHost(d, 'HQ-SRV.au-team.irpo', 'search au-team.irpo\nnameserver 192.168.100.2\n');
  setAltNet(d, 'ens3', { boot: 'static', ip: '192.168.100.2/27', route: 'default via 192.168.100.1' });
  setAltNet(d, 'ens4', { boot: 'static', ip: '192.168.99.2/29' });
  enableSsh2027(d);
  applyDns(d);
  d.cfg.fs['/etc/net/sysctl.conf'] = 'net.ipv4.ip_forward = 1\n';
}

function applyBrSrv(d) {
  resetFsIfaces(d);
  setAltHost(d, 'BR-SRV.au-team.irpo', 'search au-team.irpo\nnameserver 192.168.100.2\n');
  setAltNet(d, 'ens3', { boot: 'static', ip: '192.168.0.2/28', route: 'default via 192.168.0.1' });
  enableSsh2027(d);
  d.cfg.ntpServers = [];
}

function applyHqCli(d) {
  resetFsIfaces(d);
  setAltHost(d, 'HQ-CLI.au-team.irpo', 'search au-team.irpo\nnameserver 192.168.100.2\n');
  setAltNet(d, 'ens3', { boot: 'dhcp' });
}

function applyBrCli(d) {
  resetFsIfaces(d);
  setAltHost(d, 'BR-CLI.au-team.irpo', 'search au-team.irpo\nnameserver 192.168.100.2\n');
  setAltNet(d, 'ens3', { boot: 'static', ip: '192.168.0.3/28', route: 'default via 192.168.0.1' });
}

function buildHq(proj, x, z, withIsp) {
  const hqR = E.addDevice(proj, 'ecorouter', 'HQ-RTR', x, z);
  applyHqRtr(hqR);
  const hqSw = E.addDevice(proj, 'ovs', 'HQ-SW', x, z + 8);
  applyHqSw(hqSw);
  const hqSrv = E.addDevice(proj, 'altserver', 'HQ-SRV', x - 6, z + 16);
  applyHqSrv(hqSrv);
  const hqCli = E.addDevice(proj, 'altclient', 'HQ-CLI', x + 5, z + 16);
  applyHqCli(hqCli);
  addLink(proj, hqR, 'ge1', hqSw, 'ens3');
  addLink(proj, hqSw, 'ens4', hqSrv, 'ens3');
  addLink(proj, hqSw, 'ens6', hqSrv, 'ens4');
  addLink(proj, hqSw, 'ens5', hqCli, 'ens3');
  let isp = null;
  if (withIsp) {
    isp = E.addDevice(proj, 'altserver', 'ISP', x, z - 7);
    applyIsp(isp);
    addLink(proj, hqR, 'ge0', isp, 'ens4');
  }
  return { hqR, hqSw, hqSrv, hqCli, isp };
}

function buildBr(proj, x, z, withIsp) {
  const brR = E.addDevice(proj, 'ecorouter', 'BR-RTR', x, z);
  applyBrRtr(brR);
  const brSw = E.addDevice(proj, 'ovs', 'BR-SW', x, z + 8);
  applyBrSw(brSw);
  const brSrv = E.addDevice(proj, 'altserver', 'BR-SRV', x - 6, z + 16);
  applyBrSrv(brSrv);
  const brCli = E.addDevice(proj, 'altclient', 'BR-CLI', x + 5, z + 16);
  applyBrCli(brCli);
  addLink(proj, brR, 'ge1', brSw, 'ens3');
  addLink(proj, brSw, 'ens4', brSrv, 'ens3');
  addLink(proj, brSw, 'ens5', brCli, 'ens3');
  let isp = null;
  if (withIsp) {
    isp = E.addDevice(proj, 'altserver', 'ISP', x, z - 7);
    applyIsp(isp);
    addLink(proj, brR, 'ge0', isp, 'ens5');
  }
  return { brR, brSw, brSrv, brCli, isp };
}

export function buildTemplateProject(id, name) {
  const tpl = templateById(id);
  const p = E.createProject(name || tpl.defaultName || 'Новый проект');
  p.template = tpl.id;
  if (tpl.id === 'demo2027-hq-br') {
    // ISP чуть выше и по центру: сначала создаём ISP, затем HQ и BR без дублирования
    const isp = E.addDevice(p, 'altserver', 'ISP', 0, -9);
    applyIsp(isp);
    const hq = buildHq(p, -10, -1, false);
    const br = buildBr(p, 10, -1, false);
    addLink(p, hq.hqR, 'ge0', isp, 'ens4');
    addLink(p, br.brR, 'ge0', isp, 'ens5');
  } else if (tpl.id === 'demo2027-hq') {
    buildHq(p, -5, -2, false);
  } else if (tpl.id === 'demo2027-br') {
    buildBr(p, 0, -2, false);
  }
  p.updated = new Date().toISOString();
  return p;
}
