<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>itsliventsev — launch storyboard</title>
<style>
  @font-face { font-family: "Golos Text"; src: url("/assets/fonts/golos-text-cyrillic-wght-normal.woff2") format("woff2"); font-weight: 400 700; font-display: swap; }
  @font-face { font-family: "Unbounded"; src: url("/assets/fonts/unbounded-cyrillic-wght.woff2") format("woff2"); font-weight: 400 700; font-display: swap; }
  @font-face { font-family: "JetBrains Mono"; src: url("/assets/fonts/jetbrains-mono-cyrillic-wght.woff2") format("woff2"); font-weight: 400 700; font-display: swap; }
  :root { --bg: #f4f1ea; --paper: #ffffff; --ink: #161616; --ink-2: #3a3a3a; --muted: #626262; --line: #d8d4ca; --tone: #a8421c; --tone-soft: #f7e3d7; }
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 100%; height: 100%; background: var(--bg); color: var(--ink); font-family: "Golos Text", Arial, sans-serif; }
  body { display: grid; place-items: center; overflow: hidden; }
  #stage { position: relative; width: 1280px; height: 720px; padding: 52px 64px 48px; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 24px; background: var(--bg); overflow: hidden; }
  #stage::before { content: ""; position: absolute; inset: 0; background-image: linear-gradient(rgba(22,22,22,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(22,22,22,.045) 1px, transparent 1px); background-size: 40px 40px; mask-image: linear-gradient(120deg, #000, transparent 78%); pointer-events: none; }
  .top, .foot { position: relative; z-index: 1; display: flex; justify-content: space-between; align-items: center; gap: 24px; }
  .brand { font-family: "JetBrains Mono", monospace; font-size: 14px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
  .brand b { color: var(--tone); }
  .counter { font-family: "JetBrains Mono", monospace; font-size: 12.5px; letter-spacing: .1em; color: var(--muted); text-transform: uppercase; }
  .scene { position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, 1.06fr) minmax(0, .94fr); gap: 48px; align-items: center; }
  .copy { opacity: var(--copy-in, 1); transform: translateY(var(--copy-y, 0px)); min-width: 0; }
  .eyebrow { display: inline-flex; align-items: center; gap: 8px; margin: 0 0 18px; padding: 6px 12px 6px 10px; border-radius: 8px; background: var(--tone); color: #fff; font-family: "JetBrains Mono", monospace; font-size: 12px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; }
  .eyebrow::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: .85; }
  h1 { margin: 0; max-width: 11ch; font-family: "Unbounded", "Golos Text", sans-serif; font-size: 56px; line-height: 1.03; letter-spacing: -.045em; font-weight: 700; text-wrap: balance; }
  .sub { margin: 22px 0 0; max-width: 44ch; font-size: 20px; line-height: 1.42; color: var(--ink-2); }
  .visual { opacity: var(--visual-in, 1); transform: translateY(var(--visual-y, 0px)) scale(var(--visual-s, 1)); min-width: 0; }
  .panel { display: grid; gap: 14px; padding: 24px; border: 1px solid var(--line); border-radius: 24px; background: var(--paper); box-shadow: 0 24px 60px -28px rgba(22,22,22,.28); }
  .panel-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
  .mono { font-family: "JetBrains Mono", monospace; font-size: 11.5px; letter-spacing: .07em; text-transform: uppercase; color: var(--muted); }
  .big { font-family: "Unbounded", sans-serif; font-size: 82px; line-height: .95; letter-spacing: -.05em; font-weight: 700; color: var(--tone); }
  .huge { font-family: "Unbounded", sans-serif; font-size: 40px; line-height: 1.05; letter-spacing: -.04em; font-weight: 700; }
  .space-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .space { padding: 14px; border: 1px solid var(--line); border-radius: 16px; background: var(--bg); display: grid; gap: 6px; }
  .space b { font-family: "Unbounded", sans-serif; font-size: 20px; letter-spacing: -.03em; }
  .space span { font-size: 12.5px; line-height: 1.35; color: var(--muted); }
  .bar { height: 9px; border-radius: 99px; background: var(--tone-soft); overflow: hidden; }
  .bar i { display: block; height: 100%; width: var(--w, 60%); border-radius: inherit; background: var(--tone); }
  .toc { display: grid; gap: 9px; }
  .toc-row { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg); font-size: 14px; }
  .toc-row b { color: var(--tone); font-family: "JetBrains Mono", monospace; font-size: 12px; }
  .toc-row span:last-child { font-family: "JetBrains Mono", monospace; font-size: 11px; color: var(--muted); }
  .swatches { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; }
  .swatch { height: 52px; border-radius: 12px; border: 1px solid rgba(22,22,22,.12); }
  .searchbox { display: grid; gap: 12px; }
  .searchbar { display: flex; align-items: center; gap: 10px; padding: 13px 15px; border: 1px solid var(--ink); border-radius: 14px; background: var(--paper); font-size: 15px; }
  .searchbar kbd { margin-left: auto; padding: 3px 7px; border: 1px solid var(--line); border-radius: 6px; font-family: "JetBrains Mono", monospace; font-size: 12px; color: var(--muted); }
  .result { display: flex; justify-content: space-between; gap: 12px; padding: 11px 13px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg); font-size: 14px; }
  .result small { color: var(--muted); font-family: "JetBrains Mono", monospace; font-size: 11px; }
  .cta-panel { text-align: left; }
  .cta-panel .huge { font-size: 30px; overflow-wrap: anywhere; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { display: inline-flex; align-items: center; min-height: 32px; padding: 6px 11px; border: 1px solid var(--line); border-radius: 99px; background: var(--bg); font-size: 12.5px; color: var(--ink-2); }
  .timeline { flex: 1; height: 4px; border-radius: 99px; background: rgba(22,22,22,.12); overflow: hidden; }
  .timeline i { display: block; height: 100%; width: var(--p, 0%); background: var(--tone); }
  .time { font-family: "JetBrains Mono", monospace; font-size: 11.5px; color: var(--muted); min-width: 80px; text-align: right; }
  .dots { display: flex; gap: 6px; }
  .dots i { width: 6px; height: 6px; border-radius: 50%; background: rgba(22,22,22,.18); }
  .dots i.on { background: var(--tone); }
</style>
</head>
<body>
<div id="stage" aria-label="Сториборд launch-ролика itsliventsev">
  <div class="top"><span class="brand">its<b>liventsev</b></span><span class="counter" id="counter"></span></div>
  <main class="scene"><div class="copy" id="copy"></div><div class="visual" id="visual"></div></main>
  <div class="foot"><span class="mono" id="scene-id"></span><div class="timeline"><i id="progress"></i></div><div class="dots" id="dots"></div><span class="time" id="time"></span></div>
</div>
<script>
(function () {
  var data, stage = document.getElementById('stage');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function visualHtml(kind) {
    if (kind === 'spaces') return '<div class="panel"><div class="panel-row"><span class="mono">пространства</span><span class="mono">3</span></div><div class="space-grid"><div class="space"><span class="mono">сеть</span><b>14</b><span>стендов и работ</span></div><div class="space"><span class="mono">офис</span><b>10</b><span>работ и кейсов</span></div><div class="space"><span class="mono">серверы</span><b>17</b><span>работ и операций</span></div></div><div class="bar"><i style="--w:68%"></i></div><div class="panel-row"><span class="mono">прогресс v2</span><span class="mono">68%</span></div></div>';
    if (kind === 'stats') return '<div class="panel"><div class="panel-row"><span class="mono">работ в практике</span><span class="mono">живой прогресс</span></div><div class="big">41</div><div class="bar"><i style="--w:64%"></i></div><div class="panel-row"><span class="mono">сеть · офис · серверы</span><span class="mono">3 лаборатории</span></div><div class="space-grid"><div class="space"><b>14</b><span>сеть</span></div><div class="space"><b>10</b><span>офис</span></div><div class="space"><b>17</b><span>серверы</span></div></div></div>';
    if (kind === 'theory') return '<div class="panel"><div class="panel-row"><span class="mono">теория</span><span class="mono">42 темы · 4 направления</span></div><div class="toc">' + [['01','Как работает сеть','6 мин'],['02','DHCP и DNS','9 мин'],['03','Маршрутизация','8 мин'],['04','SSH и sudoers','7 мин']].map(function (r) { return '<div class="toc-row"><b>' + r[0] + '</b><span>' + r[1] + '</span><span>' + r[2] + '</span></div>'; }).join('') + '</div><div class="bar"><i style="--w:42%"></i></div></div>';
    if (kind === 'system') return '<div class="panel"><div class="panel-row"><span class="mono">палитра</span><span class="mono">7 тонов</span></div><div class="swatches">' + ['#a8421c','#5a6a12','#2f5b74','#8b3a62','#8a5a00','#55447a','#2c7450'].map(function (c) { return '<span class="swatch" style="background:' + c + '"></span>'; }).join('') + '</div><div class="panel-row"><span class="mono">motion 2.0</span><span class="mono">8 ступеней · 120–1100 ms</span></div><div class="bar"><i style="--w:74%"></i></div><div class="panel-row"><span class="mono">контраст</span><span class="mono">axe 161 × 2 · 0 нарушений</span></div></div>';
    if (kind === 'search') return '<div class="panel"><div class="searchbox"><div class="searchbar"><span>Найти: прогресс, DHCP, словарь…</span><kbd>Ctrl K</kbd></div><div class="result"><span>Продолжить: DHCP и DNS</span><small>теория</small></div><div class="result"><span>Словарь: SLA</span><small>словарь</small></div><div class="result"><span>Материалы: сборка стенда</span><small>материалы</small></div></div></div>';
    return '<div class="panel cta-panel"><span class="mono">следующий шаг</span><div class="huge">itsliventsev.github.io</div><div class="chips"><span class="chip">Практика</span><span class="chip">Теория</span><span class="chip">Материалы</span><span class="chip">Проекты</span><span class="chip">Лента</span></div><div class="bar"><i style="--w:100%"></i></div></div>';
  }
  function sceneAt(t) {
    var s = data.scenes;
    for (var i = 0; i < s.length; i++) if (t >= s[i].start && t < s[i].end) return { scene: s[i], index: i };
    return { scene: s[s.length - 1], index: s.length - 1 };
  }
  function renderFrame(t) {
    var at = sceneAt(t), s = at.scene;
    stage.style.setProperty('--tone', ({ clay: '#a8421c', olive: '#5a6a12', steel: '#2f5b74', plum: '#8b3a62', ochre: '#8a5a00', ink: '#161616' })[s.tone] || '#161616');
    stage.style.setProperty('--tone-soft', ({ clay: '#f7e3d7', olive: '#eef0d2', steel: '#e1ecf1', plum: '#f3e0ea', ochre: '#f5e8c6', ink: '#ecece8' })[s.tone] || '#ecece8');
    document.getElementById('counter').textContent = String(at.index + 1).padStart(2, '0') + ' / ' + String(data.scenes.length).padStart(2, '0');
    document.getElementById('scene-id').textContent = s.eyebrow;
    document.getElementById('copy').innerHTML = '<p class="eyebrow">' + esc(s.eyebrow) + '</p><h1>' + esc(s.title) + '</h1><p class="sub">' + esc(s.subtitle) + '</p>';
    document.getElementById('visual').innerHTML = visualHtml(s.visual);
    var local = (t - s.start) / (s.end - s.start);
    var ease = Math.min(1, Math.max(0, local));
    var enter = Math.min(1, ease / 0.14);
    var leave = Math.min(1, (1 - ease) / 0.12);
    var alpha = Math.min(enter, leave);
    var y = (1 - enter) * 14 - (1 - leave) * 8;
    stage.style.setProperty('--copy-in', alpha.toFixed(3));
    stage.style.setProperty('--copy-y', y.toFixed(2) + 'px');
    stage.style.setProperty('--visual-in', (alpha * 0.96 + 0.04).toFixed(3));
    stage.style.setProperty('--visual-y', (y * 0.6).toFixed(2) + 'px');
    stage.style.setProperty('--visual-s', (0.985 + alpha * 0.015).toFixed(4));
    document.getElementById('progress').style.width = ((t / data.duration) * 100).toFixed(2) + '%';
    document.getElementById('time').textContent = '00:' + String(Math.floor(t)).padStart(2, '0') + ' / 00:' + String(data.duration).padStart(2, '0');
    document.getElementById('dots').innerHTML = data.scenes.map(function (x, i) { return '<i class="' + (i === at.index ? 'on' : '') + '"></i>'; }).join('');
  }
  window.renderFrame = renderFrame;
  window.storyboardReady = (window.STORYBOARD_DATA ? Promise.resolve(window.STORYBOARD_DATA) : fetch('storyboard.json').then(function (r) { return r.json(); })).then(function (json) {
    data = json;
    var q = new URLSearchParams(location.search);
    renderFrame(Number(q.get('t') || 0));
    return document.fonts.ready.then(function () { return document.fonts.ready; });
  });
})();
</script>
</body>
</html>
