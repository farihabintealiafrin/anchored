// Formatting for her writing (letters, reflections, journal entries).
//
// A formatted piece keeps two fields: `body`, the plain words (what search, word counts, CSV
// exports, previews and sync conflict checks read), and `rich`, a small, cleaned piece of HTML
// with her bold, italics, lists, fonts and sizes. Every editor writes both together.
// Anything outside the short allow-list below is dropped, so pasted web pages or imported
// files can never bring scripts, links or styles in with them.

/** Fonts she can choose. `face` is what the editor writes; the class is what is kept. */
export const RICH_FONTS = [
  { id: 'serif', label: 'Serif', face: 'Cormorant Garamond' },
  { id: 'sans', label: 'Sans', face: 'Nunito Sans' },
  { id: 'hand', label: 'Handwritten', face: 'Caveat' },
  { id: 'type', label: 'Typewriter', face: 'Courier New' },
];

/** Sizes, as the browser's 1–7 scale. 3 is normal. */
export const RICH_SIZES = [
  { id: '2', label: 'Small' },
  { id: '3', label: 'Normal' },
  { id: '5', label: 'Large' },
  { id: '6', label: 'Huge' },
];

const BLOCKS = new Set(['P', 'DIV', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H2', 'H3']);
const INLINE = { B: 'strong', STRONG: 'strong', I: 'em', EM: 'em', U: 'u', S: 's', STRIKE: 's', DEL: 's', BR: 'br' };
const KEEP = { P: 'p', DIV: 'p', UL: 'ul', OL: 'ol', LI: 'li', BLOCKQUOTE: 'blockquote', H1: 'h2', H2: 'h2', H3: 'h3', H4: 'h3' };
const DROP_WITH_CONTENT = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'HEAD', 'TITLE', 'META', 'LINK', 'BUTTON', 'SELECT', 'TEXTAREA', 'INPUT', 'FORM', 'IMG', 'VIDEO', 'AUDIO', 'CANVAS']);
const FONT_CLASS = Object.fromEntries(RICH_FONTS.map((f) => [f.face.toLowerCase(), `rt-font-${f.id}`]));
const SIZE_CLASS = { 1: 'rt-size-2', 2: 'rt-size-2', 4: 'rt-size-5', 5: 'rt-size-5', 6: 'rt-size-6', 7: 'rt-size-6' };
const CLASSES = new Set([...RICH_FONTS.map((f) => `rt-font-${f.id}`), 'rt-size-2', 'rt-size-5', 'rt-size-6']);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function parse(html) {
  if (typeof DOMParser === 'undefined') return null;
  return new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
}

/** The classes a <font>/<span> carries over: only known fonts and sizes. */
function classesFor(el) {
  const out = [];
  const face = (el.getAttribute('face') || '').split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
  if (FONT_CLASS[face]) out.push(FONT_CLASS[face]);
  const size = Number(el.getAttribute('size'));
  if (SIZE_CLASS[size]) out.push(SIZE_CLASS[size]);
  for (const c of (el.getAttribute('class') || '').split(/\s+/)) if (CLASSES.has(c)) out.push(c);
  return [...new Set(out)];
}

function clean(node) {
  let out = '';
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      out += esc(child.nodeValue);
      continue;
    }
    if (child.nodeType !== 1) continue;
    const tag = child.tagName.toUpperCase();
    if (DROP_WITH_CONTENT.has(tag)) continue;
    const inner = clean(child);
    if (tag === 'BR') out += '<br>';
    else if (INLINE[tag]) out += inner ? `<${INLINE[tag]}>${inner}</${INLINE[tag]}>` : '';
    else if (KEEP[tag]) out += `<${KEEP[tag]}>${inner}</${KEEP[tag]}>`;
    else if (tag === 'FONT' || tag === 'SPAN') {
      const cls = classesFor(child);
      out += cls.length && inner ? `<span class="${cls.join(' ')}">${inner}</span>` : inner;
    } else out += inner; // Any other tag: keep its words, lose the tag.
  }
  return out;
}

/** Keeps only safe, simple formatting. Returns '' for empty input. */
export function sanitizeRich(html) {
  if (!html) return '';
  const body = parse(String(html));
  if (!body) return '';
  return clean(body)
    .replace(/<p><\/p>/g, '') // empty shells the browser leaves around lists (a real blank line keeps its <br>)
    .trim();
}

/** Plain words from formatted HTML, keeping line breaks and list bullets. */
export function richToText(html) {
  if (!html) return '';
  const body = parse(String(html));
  if (!body) return String(html).replace(/<[^>]+>/g, '');
  const lines = [];
  let line = '';
  const flush = () => {
    lines.push(line);
    line = '';
  };
  const walk = (node, list) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) {
        line += child.nodeValue;
        continue;
      }
      if (child.nodeType !== 1) continue;
      const tag = child.tagName.toUpperCase();
      if (DROP_WITH_CONTENT.has(tag)) continue;
      if (tag === 'BR') {
        flush();
        continue;
      }
      if (tag === 'UL' || tag === 'OL') {
        if (line) flush();
        walk(child, { ordered: tag === 'OL', n: 0 });
        continue;
      }
      if (tag === 'LI') {
        if (line) flush();
        list = list || { ordered: false, n: 0 };
        list.n += 1;
        line += list.ordered ? `${list.n}. ` : '• ';
        walk(child, null);
        flush();
        continue;
      }
      if (BLOCKS.has(tag) || KEEP[tag]) {
        if (line) flush();
        walk(child, null);
        flush();
        continue;
      }
      walk(child, list);
    }
  };
  walk(body, null);
  if (line) flush();
  return lines
    .join('\n')
    .replace(/ /g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Plain text as editor HTML: one paragraph per line. */
export function textToRich(text) {
  const t = String(text || '');
  if (!t) return '';
  return t
    .split('\n')
    .map((l) => `<p>${l ? esc(l) : '<br>'}</p>`)
    .join('');
}

/** True when the HTML holds real formatting (not just paragraphs and line breaks). */
export function hasFormatting(html) {
  return /<(strong|em|u|s|ul|ol|blockquote|h2|h3|span)\b/i.test(String(html || ''));
}

/**
 * What an editor saves: { body, rich }. When nothing is formatted, `rich` is '' so the
 * piece stays plain text everywhere.
 */
export function fromEditor(html) {
  const rich = sanitizeRich(html);
  return { body: richToText(rich), rich: hasFormatting(rich) ? rich : '' };
}

/** The HTML to show or edit for a record: its formatting when it has some, else its plain words. */
export function richOf(record) {
  return showsRich(record) ? sanitizeRich(record.rich) : textToRich(record?.body || '');
}

/**
 * Whether a record's formatting is current. If its words were changed somewhere that only
 * edits plain text, the plain words win, so nothing she wrote is ever hidden.
 */
export function showsRich(record) {
  if (!record?.rich || !hasFormatting(record.rich)) return false;
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  return norm(richToText(sanitizeRich(record.rich))) === norm(record.body);
}
