'use strict';
/* Парсер теоретических .md: markdown -> безопасный HTML, извлечение
   квизов, чек-листов, пар для мини-игр и метаданных темы. Без зависимостей. */

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function escAttr(value) {
  return esc(value).replace(/'/g, '&#39;');
}
function stripTags(html) {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
function stripComments(text) {
  const value = Array.isArray(text) ? text.join('\n') : (text == null ? '' : text);
  return String(value).replace(/<!--[\s\S]*?-->/g, '');
}
function truncate(text, max) {
  const clean = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return (space > max * 0.55 ? cut.slice(0, space) : cut).replace(/[.,;:!?—-]+$/, '') + '…';
}
/* Описание для meta: только целые предложения без обрыва на «…».
   Сниппет поисковика обрезает многоточие само, а «Пока нет…» посреди фразы
   читается как сломанный текст. Собираем предложения, пока влезают в лимит. */
function completeSentences(text, max) {
  const clean = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= max) return clean;
  const sentences = clean.match(/[^.!?…]+(?:[.!?…]+["»)]*)?/g) || [clean];
  let out = '';
  for (const sentence of sentences) {
    const next = (out + ' ' + sentence).trim();
    if (!out) {
      if (sentence.trim().length > max) break;
      out = sentence.trim();
    } else if (next.length <= max) {
      out = next;
    } else {
      break;
    }
  }
  return out.trim();
}
function hashSeed(value) {
  let hash = 2166136261;
  for (const ch of String(value)) {
    hash ^= ch.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function shuffle(list, seed) {
  const out = list.slice();
  let state = seed || 1;
  for (let i = out.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function sanitizeUrl(url) {
  const value = String(url || '').trim();
  if (/^(https?:\/\/|mailto:|\/|\.\/|\.\.\/|#)/i.test(value)) return value;
  if (/^www\./i.test(value)) return 'https://' + value;
  return '#';
}
function decorate(html) {
  const pattern = /\b(?:RFC\s*\d+[A-Z]?|(?:IEEE\s*)?802\.\d+[a-z]?|ISO(?:\/IEC)?\s*\d+(?:-\d+)?(?::\d{4})?|ECMA[-\s]\d+|(?:19|20)\d{2})\b/gi;
  return String(html).split(/(<[^>]+>)/g).map((part) => {
    if (!part || part.startsWith('<')) return part;
    return part.replace(pattern, (match) => `<span class="ex-mark">${match}</span>`);
  }).join('');
}
function inline(text, decorateIt) {
  let source = String(text == null ? '' : text);
  const shouldDecorate = decorateIt !== false;
  const codeStash = [];
  const linkStash = [];
  source = source.replace(/`([^`\n]+)`/g, (_, code) => {
    codeStash.push(`<code>${esc(code)}</code>`);
    return `\u0001C${codeStash.length - 1}\u0001`;
  });
  source = source.replace(/\[([^\]]+)\]\(((?:[^()\s]+|\([^()\s]*\))+)\)/g, (_, label, url) => {
    const href = sanitizeUrl(url);
    const external = /^https?:\/\//i.test(href);
    linkStash.push(`<a href="${escAttr(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inline(label, false)}</a>`);
    return `\u0001L${linkStash.length - 1}\u0001`;
  });
  let html = esc(source);
  html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[\s(«"„—–-])\*([^*\n]+)\*(?=$|[\s.,;:!?)\]»"…])/g, '$1<em>$2</em>');
  html = html.replace(/\u0001L(\d+)\u0001/g, (_, index) => linkStash[Number(index)] || '');
  if (shouldDecorate) html = decorate(html);
  html = html.replace(/\u0001C(\d+)\u0001/g, (_, index) => codeStash[Number(index)] || '');
  return html;
}
function plainCell(value) {
  return String(value || '').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/\s+/g, ' ').trim();
}
function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}
function isTableSep(line) {
  return Boolean(line && line.includes('|') && /^\s*\|?\s*:?-{3,}/.test(line));
}
function isTableStart(lines, index) {
  return Boolean(lines[index] && lines[index].includes('|') && isTableSep(lines[index + 1]));
}
function isBlockStart(lines, index) {
  const line = lines[index] || '';
  if (!line.trim()) return true;
  if (/^\s*```/.test(line) || /^#{2,6}\s+/.test(line.trim())) return true;
  if (/^\s*>/.test(line)) return true;
  if (/^\s*(?:[-*+]|\d+[.)])\s+/.test(line)) return true;
  if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) return true;
  return isTableStart(lines, index);
}
function renderList(lines, start, ordered) {
  const items = [];
  const pattern = ordered ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*+]\s+(.*)$/;
  let i = start;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) break;
    const match = line.match(pattern);
    if (match) { items.push(match[1].trim()); i += 1; continue; }
    if (items.length && /^\s+/.test(line) && !isBlockStart(lines, i)) {
      items[items.length - 1] += ' ' + line.trim();
      i += 1;
      continue;
    }
    break;
  }
  const tag = ordered ? 'ol' : 'ul';
  const cls = ordered ? 'ex-list ex-list--num' : 'ex-list';
  const body = items.map((item) => `<li>${inline(item)}</li>`).join('');
  return { html: `<${tag} class="${cls}">${body}</${tag}>`, next: i };
}
function renderTable(lines, start) {
  const header = splitRow(lines[start]);
  let i = start + 2;
  const rows = [];
  while (i < lines.length && lines[i].trim() && lines[i].includes('|') && !/^#{2,6}\s+/.test(lines[i].trim()) && !/^```/.test(lines[i].trim())) {
    rows.push(splitRow(lines[i]));
    i += 1;
  }
  const head = header.map((cell) => `<th scope="col">${inline(cell)}</th>`).join('');
  const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join('')}</tr>`).join('');
  return {
    html: `<div class="ex-table-wrap"><table class="ex-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`,
    next: i
  };
}
function renderBlocks(raw) {
  const text = stripComments(raw).replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }
    const fence = line.match(/^\s*```([\w-]*)\s*$/);
    if (fence) {
      const code = [];
      i += 1;
      while (i < lines.length && !/^\s*```/.test(lines[i])) { code.push(lines[i]); i += 1; }
      if (i < lines.length) i += 1;
      out.push(`<pre class="ex-code" tabindex="0"><code>${esc(code.join('\n'))}</code></pre>`);
      continue;
    }
    const heading = line.match(/^(#{3,6})\s+(.+)$/);
    if (heading) {
      const level = Math.min(4, Math.max(3, heading[1].length));
      out.push(`<h${level} class="ex-h${level}">${inline(heading[2].trim())}</h${level}>`);
      i += 1;
      continue;
    }
    if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) { i += 1; continue; }
    if (isTableStart(lines, i)) {
      const table = renderTable(lines, i);
      out.push(table.html);
      i = table.next;
      continue;
    }
    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote class="ex-quote">${renderBlocks(quote.join('\n'))}</blockquote>`);
      continue;
    }
    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const list = renderList(lines, i, ordered);
      out.push(list.html);
      i = list.next;
      continue;
    }
    const paragraph = [line.trim()];
    i += 1;
    while (i < lines.length && !isBlockStart(lines, i)) { paragraph.push(lines[i].trim()); i += 1; }
    out.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }
  return out.join('\n').replace(/<p>(<strong>(?:Почему|Как правильно|Важно|Метод|Числовой ориентир|Зачем агрегация)[^<]*<\/strong>)/g, '<p class="ex-note">$1');
}
function parseSections(src) {
  const lines = String(src).replace(/\r\n?/g, '\n').split('\n');
  let title = '';
  let meta = '';
  let seenSection = false;
  const sections = [];
  let current = null;
  for (const line of lines) {
    if (!title && /^#\s+/.test(line)) { title = line.replace(/^#\s+/, '').trim(); continue; }
    if (!meta && !seenSection && /^\*[^*\s].*\*$/.test(line.trim())) {
      meta = line.trim().replace(/^\*|\*$/g, '').trim();
      continue;
    }
    if (/^##\s+/.test(line)) {
      seenSection = true;
      if (current) sections.push(current);
      current = { title: line.replace(/^##\s+/, '').trim(), raw: [] };
      continue;
    }
    if (current) current.raw.push(line);
  }
  if (current) sections.push(current);
  return { title, meta, sections };
}
function extractMarkers(src) {
  const out = [];
  for (const match of String(src).matchAll(/<!--\s*([A-Z][A-Z0-9-]*)\s*(?::\s*([\s\S]*?))?\s*-->/g)) {
    out.push({ type: match[1], text: (match[2] || '').trim() });
  }
  return out;
}
function parsePairs(raw) {
  const lines = stripComments(raw).replace(/\r\n?/g, '\n').split('\n');
  const pairs = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!isTableStart(lines, i)) continue;
    let j = i + 2;
    while (j < lines.length && lines[j].trim() && lines[j].includes('|')) {
      const cells = splitRow(lines[j]).map(plainCell);
      if (cells.length >= 2 && cells[0] && cells[1]) pairs.push({ term: cells[0], value: cells.slice(1).join(' — ') });
      j += 1;
    }
    i = j - 1;
  }
  const seen = new Set();
  return pairs.filter((pair) => {
    const key = pair.term + '\u0000' + pair.value;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
/* Формулировки вопроса чередуются по хэшу «тема + термин»: один и тот же
   термин в разных темах (SLA в инцидентах и запуске, DNS в двух темах)
   получает разные вопросы, а не дословный повтор «Что означает …?». */
const QUIZ_TEMPLATES = [
  (term) => `Что означает «${term}»?`,
  (term) => `Как в этой теме раскрывается «${term}»?`,
  (term) => `Выберите верное определение: «${term}».`,
  (term) => `Какой смысл у термина «${term}»?`
];
function buildQuiz(pairs, seed) {
  const usable = pairs.filter((pair) => pair.term && pair.value);
  const count = Math.min(4, usable.length);
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const pair = usable[i];
    const others = usable.filter((item, index) => index !== i && item.value !== pair.value).map((item) => item.value);
    const distractors = shuffle(others, hashSeed(seed + ':q:' + i)).slice(0, 3);
    const options = shuffle([pair.value, ...distractors], hashSeed(seed + ':o:' + i));
    const template = QUIZ_TEMPLATES[hashSeed(seed + ':qt:' + pair.term) % QUIZ_TEMPLATES.length];
    items.push({ q: template(pair.term), term: pair.term, answer: pair.value, options });
  }
  return items;
}
function buildGamePairs(pairs) {
  return pairs.filter((pair) => pair.term && pair.value).slice(0, 4).map((pair) => ({
    term: truncate(pair.term, 54),
    value: truncate(pair.value, 76)
  }));
}
function extractChecklist(markers) {
  const items = [];
  for (const marker of markers) {
    if (marker.type !== 'CHECK' || !marker.text) continue;
    for (const part of marker.text.split(/[;\n]+/)) {
      const item = part.replace(/[✔✓]/g, '').replace(/^[\s•*\-–—]+/, '').replace(/\s+/g, ' ').trim();
      if (item && item.length <= 140) items.push(item);
    }
  }
  return [...new Set(items)].slice(0, 6);
}
function extractIdeas(raw) {
  const lines = stripComments(raw).replace(/\r\n?/g, '\n').split('\n').filter((line) => {
    const text = line.trim();
    if (!text) return true;
    if (/^>/.test(text) && /(пожелани|сборщик|оформ)/i.test(text)) return false;
    return true;
  });
  const cleaned = lines.join('\n').trim();
  return cleaned ? renderBlocks(cleaned) : '';
}
function sectionBaseId(title) {
  const lower = String(title).toLowerCase();
  if (lower.startsWith('зачем')) return 'why';
  if (lower.startsWith('история')) return 'history';
  if (lower.startsWith('определение')) return 'definition';
  if (lower.startsWith('ключевые люди')) return 'people';
  if (lower.startsWith('как работает')) return 'how';
  if (lower.startsWith('формулы') || lower.startsWith('числа и ориентиры')) return 'formulas';
  if (lower.startsWith('частые ошибки')) return 'mistakes';
  if (lower.startsWith('worked example')) return 'example';
  if (lower.startsWith('проверочная таблица')) return 'check-table';
  if (lower.startsWith('источники')) return 'sources';
  return '';
}
function cleanPlain(text) {
  return String(text || '')
    .replace(/\s+([,.;:!?)\]])/g, '$1')
    .replace(/([(\[])\s+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
function extractTimeline(section) {
  if (!section) return [];
  const text = cleanPlain(stripTags(renderBlocks(section.raw.join('\n'))));
  const sentences = text.split(/(?<=[.!?])\s+(?=[А-ЯA-ZЁ«(])/);
  const out = [];
  const seen = new Set();
  for (const sentence of sentences) {
    const match = sentence.match(/\b(1[5-9]\d{2}|20\d{2})\b/);
    if (!match) continue;
    const year = match[1];
    if (seen.has(year)) continue;
    seen.add(year);
    out.push({ year, text: truncate(cleanPlain(sentence), 140) });
    if (out.length === 5) break;
  }
  return out;
}
function parseTopicFile(file, src) {
  const match = file.match(/^(seti|ofis|ops|ai)-(\d+)-([a-z0-9-]+)\.md$/i);
  if (!match) throw new Error('Неожиданное имя файла темы: ' + file);
  const dir = match[1].toLowerCase();
  const num = match[2];
  const slug = match[3].toLowerCase();
  const parsed = parseSections(src);
  const metaParts = parsed.meta.split(' · ').map((part) => part.trim()).filter(Boolean);
  const phaseRaw = metaParts[1] || '';
  const phase = phaseRaw.replace(/^фаза\s+/i, '');
  const duration = metaParts.filter((part) => /\d\s*ч/.test(part) && !/по программе/.test(part)).pop() || '';
  const why = parsed.sections.find((section) => /^Зачем/i.test(section.title));
  const whyText = why ? cleanPlain(stripTags(renderBlocks(why.raw))) : '';
  const definition = parsed.sections.find((section) => /^Определение/i.test(section.title));
  const definitionText = definition ? cleanPlain(stripTags(renderBlocks(definition.raw))) : '';
  const history = parsed.sections.find((section) => /^История/i.test(section.title));
  const timeline = extractTimeline(history);
  const checkTable = parsed.sections.find((section) => /^Проверочная таблица/i.test(section.title));
  const pairs = checkTable ? parsePairs(checkTable.raw) : [];
  const markers = extractMarkers(src);
  const sources = parsed.sections.find((section) => /^Источники/i.test(section.title));
  const sourceCount = sources ? Math.max((sources.raw.join('\n').match(/\[[^\]]+\]\([^)]+\)/g) || []).length, (sources.raw.join('\n').match(/^\s*\d+\./gm) || []).length) : 0;
  const totalWords = parsed.sections
    .filter((section) => !/^Ed-форматы/i.test(section.title))
    .map((section) => stripComments(section.raw.join(' ')))
    .join(' ').split(/\s+/).filter(Boolean).length;
  const ideas = parsed.sections.find((section) => /^Хотелки/i.test(section.title));
  const usedIds = new Map();
  const sections = parsed.sections.map((section, index) => {
    const skipped = /^Ed-форматы/i.test(section.title);
    const special = /^Хотелки/i.test(section.title);
    let base = sectionBaseId(section.title) || `section-${index + 1}`;
    const seen = usedIds.get(base) || 0;
    usedIds.set(base, seen + 1);
    if (seen) base += '-' + (seen + 1);
    return { ...section, id: base, skipped, special };
  });
  return {
    file, dir, num, slug,
    id: `${dir}-${num}-${slug}`,
    path: `explainers/${dir}/${num}-${slug}.html`,
    title: parsed.title,
    metaParts,
    phase,
    duration,
    whyText,
    definitionText,
    timeline,
    totalWords,
    readingMin: Math.max(3, Math.round(totalWords / 160)),
    pairs,
    quiz: buildQuiz(pairs, file),
    gamePairs: buildGamePairs(pairs),
    checklist: extractChecklist(markers),
    ideasHtml: ideas ? extractIdeas(ideas.raw) : '',
    sourceCount,
    sections
  };
}
module.exports = {
  esc, escAttr, inline, renderBlocks, parseSections, stripComments, stripTags,
  extractMarkers, parseTopicFile, buildQuiz, buildGamePairs, truncate, completeSentences, plainCell
};
