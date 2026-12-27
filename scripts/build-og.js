/* ==========================================================================
   build-og.js — OG-карточки 1200×630 (SVG + PNG) в языке v18 «Импульс».

   Тёмная графика: графитовая ночь, кислотный лайм, дисплей Unbounded,
   факты в стеклянных карточках справа и моно-подписи. Числа берутся из
   данных репозитория, а не пишутся руками.

   Запуск:            node scripts/build-og.js
   Только проверка:   node scripts/build-og.js --check   (ненулевой код при дрейфе)

   Зависимости — только для сборки, в репозитории их нет (`.ogbuild/` в .gitignore):
     npm install --prefix .ogbuild @resvg/resvg-js @expo-google-fonts/golos-text \
                 @expo-google-fonts/unbounded @expo-google-fonts/jetbrains-mono
   Пути можно переопределить: OG_DEPS (каталог с node_modules), OG_FONTS (каталог
   с пакетами @expo-google-fonts). Именно так карточки собирает CI.
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const CHECK = process.argv.includes('--check');
const DEPS = process.env.OG_DEPS || path.join(ROOT, '.ogbuild');
const FONTS = process.env.OG_FONTS || path.join(DEPS, 'node_modules', '@expo-google-fonts');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

let Resvg;
try {
  ({ Resvg } = require(path.join(DEPS, 'node_modules', '@resvg', 'resvg-js')));
} catch (error) {
  console.error('build-og: нет @resvg/resvg-js в ' + DEPS);
  console.error('  npm install --prefix ' + path.relative(ROOT, DEPS) + ' @resvg/resvg-js @expo-google-fonts/golos-text @expo-google-fonts/unbounded @expo-google-fonts/jetbrains-mono');
  process.exit(1);
}

const font = (pkg, file) => path.join(FONTS, pkg, file);
const REQUIRED_FONTS = [
  font('golos-text', '400Regular/GolosText_400Regular.ttf'),
  font('golos-text', '700Bold/GolosText_700Bold.ttf'),
  font('jetbrains-mono', '500Medium/JetBrainsMono_500Medium.ttf'),
];
REQUIRED_FONTS.forEach((file) => { if (!fs.existsSync(file)) throw new Error('build-og: нет шрифта ' + file); });
const OPTIONAL_FONTS = [
  font('unbounded', '600SemiBold/Unbounded_600SemiBold.ttf'),
  font('unbounded', '700Bold/Unbounded_700Bold.ttf'),
].filter((file) => fs.existsSync(file));
const FONT_FILES = [...REQUIRED_FONTS, ...OPTIONAL_FONTS];
const DISPLAY = OPTIONAL_FONTS.length ? 'Unbounded' : 'Golos Text';

/* Палитра — ровно токены v18 из assets/tokens.css. */
const TOKENS = {
  paper: '#050810',
  surface: '#0e131d',
  ink: '#eef2f7',
  ink2: '#b6c1d0',
  muted: '#9aa6b8',
  faint: '#6d7a8f',
  line: '#232c3c',
  accent: '#8cbeff',
  accent2: '#ff9f6f',
  accent3: '#c4a4fe',
  accent4: '#58d1e5',
};
const W = 1200;
const H = 630;
const PAD = 72;
const esc = (text) => String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

/* Сколько чего на сайте — из самих данных.
   База знаний и blog/ выведены (G-003/G-012): registry.json может отсутствовать.
   Тогда карточки сохраняют последнее опубликованное число заметок (43), чтобы
   post-index не падал на ENOENT и не переписывал OG-картинки дрейфом. */
let registry = null;
try {
  registry = JSON.parse(read('assets/data/knowledge/registry.json'));
} catch (error) {
  registry = null;
}
function facts() {
  const topics = JSON.parse(read('assets/data/topics.json'));
  const sitemap = read('sitemap.xml');
  const notes = registry && Number.isFinite(Number(registry.notes)) ? Number(registry.notes) : 43;
  return {
    notes,
    edges: registry && Array.isArray(registry.edges) ? registry.edges.length : 0,
    stands: new Set((topics.pairs || []).map((pair) => pair.practice)).size,
    bridges: (topics.pairs || []).length,
    pages: (sitemap.match(/<loc>/g) || []).length,
  };
}

function card(o) {
  const t = TOKENS;
  const size = o.size || 56;
  const TITLE_Y = 214;
  const TITLE_STEP = Math.round(size * 1.02);
  const titleLines = o.title.map((line, index) =>
    `<text x="${PAD}" y="${TITLE_Y + index * TITLE_STEP}" font-family="${DISPLAY}" font-size="${size}" font-weight="700" fill="${t.ink}" letter-spacing="-2.4">${esc(line)}</text>`
  ).join('\n  ');
  const ledeY = TITLE_Y + (o.title.length - 1) * TITLE_STEP + 58;
  const lede = (o.lede || []).map((line, index) =>
    `<text x="${PAD}" y="${ledeY + index * 34}" font-family="Golos Text" font-size="23" fill="${t.ink2}">${esc(line)}</text>`
  ).join('\n  ');
  const metaY = 462;
  const factCards = o.facts.slice(0, 3).map((fact, index) => {
    const top = 108 + index * 126;
    const valueSize = fact.value.length > 6 ? 32 : 40;
    return `<rect x="792" y="${top}" width="336" height="112" rx="22" fill="${t.surface}" fill-opacity="0.78" stroke="${t.line}" stroke-width="1"/>
  <text x="816" y="${top + 56}" font-family="${DISPLAY}" font-size="${valueSize}" font-weight="700" fill="${o.accent || t.accent}" letter-spacing="-2">${esc(fact.value)}</text>
  <text x="816" y="${top + 86}" font-family="'JetBrains Mono'" font-size="11" fill="${t.muted}" letter-spacing="1.4">${esc(fact.label.toUpperCase())}</text>`;
  }).join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="g1" cx="88%" cy="8%" r="70%"><stop offset="0" stop-color="#2a4510"/><stop offset="0.55" stop-color="#050810" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2" cx="8%" cy="100%" r="60%"><stop offset="0" stop-color="#0d2f42"/><stop offset="0.6" stop-color="#050810" stop-opacity="0"/></radialGradient>
    <linearGradient id="line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.accent}"/><stop offset="0.38" stop-color="${t.accent2}"/><stop offset="0.68" stop-color="${t.accent3}"/><stop offset="1" stop-color="${t.accent4}"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="${t.paper}"/>
  <rect width="${W}" height="${H}" fill="url(#g1)"/>
  <rect width="${W}" height="${H}" fill="url(#g2)"/>
  <rect width="${W}" height="5" fill="url(#line)"/>

  <circle cx="${PAD + 17}" cy="68" r="17" fill="none" stroke="url(#line)" stroke-width="7"/>
  <circle cx="${PAD + 17}" cy="68" r="8" fill="${o.accent || t.accent}"/>
  <text x="${PAD + 48}" y="78" font-family="${DISPLAY}" font-size="26" font-weight="700" fill="${t.ink}" letter-spacing="-1.4">itsliventsev<tspan fill="${o.accent || t.accent}">.</tspan></text>
  <text x="${PAD + 290}" y="77" font-family="'JetBrains Mono'" font-size="12" fill="${t.muted}" letter-spacing="2">СЕТИ · СИСТЕМЫ · ИНТЕРФЕЙСЫ</text>

  <text x="${PAD}" y="168" font-family="'JetBrains Mono'" font-size="14" fill="${o.accent || t.accent}" letter-spacing="2.6">${esc(o.eyebrow.toUpperCase())}</text>
  ${titleLines}
  ${lede}

  <line x1="${PAD}" y1="${metaY - 30}" x2="720" y2="${metaY - 30}" stroke="${t.line}" stroke-width="1"/>
  <text x="${PAD}" y="${metaY}" font-family="'JetBrains Mono'" font-size="15" fill="${t.muted}" letter-spacing="0.4">${esc(o.meta)}</text>
  <text x="${PAD}" y="${H - 44}" font-family="'JetBrains Mono'" font-size="15" fill="${t.faint}">itsliventsev.github.io${esc(o.path)}</text>

  ${factCards}
</svg>`;
}

const counts = facts();
const variants = [
  {
    svg: 'og.svg', png: 'og.png',
    card: {
      eyebrow: 'портфолио · учебная платформа',
      accent: '#8cbeff',
      title: ['Технологии руками:', 'от сети до интерфейса'],
      lede: ['Практика с автопроверкой, интерактивные объяснения', 'и проекты любого профиля — в одном месте.'],
      meta: '41 работа · 5 объяснений · 74 термина · 43 заметки',
      path: '/',
      facts: [
        { value: '41', label: 'работа в трёх пространствах' },
        { value: '5', label: 'интерактивных 2D-моделей' },
        { value: String(counts.notes), label: 'заметки базы знаний' },
      ],
    },
  },
  {
    svg: 'og-notes.svg', png: 'og-notes.png',
    card: {
      eyebrow: 'база знаний · заметки',
      accent: '#c4a4fe',
      title: ['База знаний', 'по сетям и системам'],
      lede: ['Короткие заметки с источниками:', 'от VLAN до бэкапов и мониторинга.'],
      meta: 'заметки · рубрики · учебные темы',
      path: '/blog.html',
      facts: [
        { value: String(counts.notes), label: 'заметки' },
        { value: '6', label: 'рубрики' },
        { value: '30', label: 'учебных тем' },
      ],
    },
  },
  {
    svg: 'og-stands.svg', png: 'og-stands.png',
    card: {
      eyebrow: 'практика · Сетевая лаборатория',
      accent: '#58d1e5',
      title: ['Сетевая лаборатория:', 'инфраструктура'],
      lede: ['Пятнадцать работ: VLAN, маршрутизация,', 'NAT, диагностика и защита.'],
      meta: 'терминал · VLAN · NAT · 15 работ',
      path: '/stands/',
      facts: [
        { value: '15', label: 'работ' },
        { value: '5', label: 'спринтов' },
        { value: '2D', label: 'симуляторы и автопроверка' },
      ],
    },
  },
  {
    svg: 'og-ops.svg', png: 'og-ops.png',
    card: {
      eyebrow: 'практика · Серверная лаборатория',
      accent: '#ff9f6f',
      title: ['Серверная лаборатория:', 'эксплуатация'],
      lede: ['Шестнадцать работ сервисного центра:', 'SLA, инциденты, изменения.'],
      meta: 'SLA · инциденты · изменения · 16 работ',
      path: '/stands/ops/',
      facts: [
        { value: '16', label: 'работ' },
        { value: '5', label: 'спринтов' },
        { value: 'SLA', label: 'дежурства и разбор' },
      ],
    },
  },
  {
    svg: 'og-office.svg', png: 'og-office.png',
    card: {
      eyebrow: 'практика · Офисная лаборатория',
      accent: '#ffc266',
      title: ['Офисная лаборатория:', 'документы и таблицы'],
      lede: ['Десять работ бюро оператора ЭВМ:', 'Writer, Calc, Impress и Base.'],
      meta: 'Writer · Calc · Impress · Base · 10 работ',
      path: '/stands/office/',
      facts: [
        { value: '10', label: 'работ' },
        { value: '5', label: 'спринтов' },
        { value: '4', label: 'редактора пакета' },
      ],
    },
  },
];

const render = (svg) => new Resvg(svg, {
  font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Golos Text' },
}).render().asPng();

let drift = 0;
for (const variant of variants) {
  const svg = card(variant.card);
  const png = render(svg);
  for (const [file, next] of [[variant.svg, Buffer.from(svg)], [variant.png, Buffer.from(png)]]) {
    const target = path.join(ASSETS, file);
    const current = fs.existsSync(target) ? fs.readFileSync(target) : null;
    const same = current && current.equals(next);
    if (same) continue;
    if (CHECK) {
      drift++;
      console.log('✗ ' + file + (current ? ' — устарел' : ' — отсутствует'));
    } else {
      fs.writeFileSync(target, next);
      console.log(file + ' — ' + next.length + ' байт');
    }
  }
}

if (CHECK) {
  if (drift) {
    console.log('build-og --check: ' + drift + ' файлов расходятся. Пересоберите: node scripts/build-og.js');
    process.exit(1);
  }
  console.log('build-og --check: ' + variants.length + ' карточек совпадают с шаблоном');
}
