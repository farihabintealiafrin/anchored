// A small, dependency-free reader for RSS 2.0 and Atom feeds.
// Used by scripts/fetch-news.mjs (in GitHub Actions) and by tests. It keeps only
// what the News tab shows: title, link, date and a short plain-text summary.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };

export function decodeEntities(s) {
  return String(s || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

function unwrap(s) {
  const t = String(s || '').trim();
  const cdata = t.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  return cdata ? cdata[1] : decodeEntities(t);
}

/** Plain text from a bit of feed HTML: tags dropped, entities decoded, spaces tidied. */
export function plainText(html, max = 280) {
  const text = decodeEntities(String(html || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? unwrap(m[1]) : '';
}

function atomLink(block) {
  const links = [...block.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1]);
  const pick = links.find((a) => /rel=["']alternate["']/i.test(a)) || links.find((a) => !/rel=/i.test(a)) || links[0];
  const href = pick && pick.match(/href=["']([^"']+)["']/i);
  return href ? decodeEntities(href[1]) : '';
}

function safeUrl(u) {
  try {
    const url = new URL(String(u).trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

function isoDate(s) {
  const t = Date.parse(String(s || '').trim());
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

/** Google News titles end in " - Publisher"; the publisher is shown separately. */
function tidyTitle(title, sourceName) {
  let t = plainText(title, 300);
  if (sourceName) {
    const tail = ` - ${sourceName}`;
    if (t.endsWith(tail)) t = t.slice(0, -tail.length);
  }
  return t.replace(/\s+-\s+(Reuters|CNN|The Daily Star|The Financial Express|Investing\.com|BBC|Al Jazeera)$/i, '');
}

/** Reads an RSS or Atom document into [{ title, url, published, summary }]. */
export function parseFeed(xml, { sourceName = '', limit = 30 } = {}) {
  const doc = String(xml || '');
  const blocks = [...doc.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map((m) => ({ b: m[1], atom: false }));
  if (!blocks.length) blocks.push(...[...doc.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)].map((m) => ({ b: m[1], atom: true })));
  const out = [];
  for (const { b, atom } of blocks) {
    const url = safeUrl(atom ? atomLink(b) : tag(b, 'link') || tag(b, 'guid'));
    let title = tidyTitle(tag(b, 'title'), sourceName);
    // Google News adds " - Publisher" to every title; the publisher is shown separately.
    if (url.startsWith('https://news.google.com/')) title = title.replace(/\s+-\s+[^-]{2,40}$/, '');
    if (!title || !url) continue;
    const published = isoDate(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'));
    const summary = plainText(tag(b, 'description') || tag(b, 'summary') || tag(b, 'content'));
    out.push({ title, url, published, summary: summary === title ? '' : summary });
    if (out.length >= limit) break;
  }
  return out;
}
