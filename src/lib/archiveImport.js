// Reads journal archive files (JSON, CSV, Markdown or plain text) into archive entries.
// Everything happens on this device; nothing is uploaded until she imports it into her account.

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEADING = /^(?:#{1,6}\s*)?(\d{4}-\d{2}-\d{2})(?:[ \t]+(?:[-–—:]\s*)?(.*))?\s*$/;

const list = (v) => (Array.isArray(v) ? v : String(v || '').split(/[;|,]/)).map((x) => String(x).trim()).filter(Boolean);
const bool = (v) => v === true || /^(true|yes|1|private)$/i.test(String(v || '').trim());

/** One clean entry, or null when there is no usable date or text. */
export function normalizeEntry(e, fallbackSource = '') {
  const date = String(e?.date || '').slice(0, 10);
  const body = String(e?.body ?? e?.text ?? e?.content ?? '').trim();
  if (!DATE.test(date) || !body) return null;
  return {
    importId: e.id ? String(e.id) : null,
    date,
    time: e.time ? String(e.time) : '',
    title: String(e.title || '').trim(),
    body,
    source: String(e.source || fallbackSource || '').trim(),
    era: String(e.era || '').trim(),
    themes: list(e.themes),
    mood: e.mood == null || e.mood === '' ? '' : String(e.mood),
    private: bool(e.private),
    // Writing for other people: { type: "letter", to: ["Ammu", "Rafi"], toSelf: true }.
    type: /^letter$/i.test(String(e.type || e.kind || '')) ? 'letter' : 'journal',
    to: list(e.to ?? e.recipients),
    toSelf: bool(e.toSelf ?? e.to_self),
    // The journal compiler marks dates it had to guess, so the app keeps showing "date guessed".
    dateGuessed: bool(e.dateGuessed),
    dateHow: bool(e.dateGuessed) ? String(e.dateHow || '').trim() : '',
  };
}

/** A tiny CSV reader that understands quotes and newlines inside quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [head = [], ...rest] = rows.filter((r) => r.some((x) => x.trim()));
  const keys = head.map((h) => h.trim().toLowerCase());
  return rest.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ''])));
}

/** Splits text on date headings such as "2023-08-22" or "## 2023-08-22 A title". */
export function splitByDates(text, source = '') {
  const out = [];
  let cur = null;
  for (const line of String(text).split(/\r?\n/)) {
    const m = line.match(HEADING);
    if (m) {
      if (cur) out.push(cur);
      cur = { date: m[1], title: (m[2] || '').trim(), body: '', source };
    } else if (cur) cur.body += `${line}\n`;
  }
  if (cur) out.push(cur);
  return out;
}

export function parseArchiveFile(text, filename = '') {
  const name = filename.toLowerCase();
  let raw;
  if (name.endsWith('.json') || /^\s*[[{]/.test(text)) {
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error("This file isn't readable JSON. Try saving it again, or use CSV or Markdown.");
    }
    raw = Array.isArray(json) ? json : json.entries || json.archive || [];
  } else if (name.endsWith('.csv')) raw = parseCsv(text);
  else raw = splitByDates(text, '');
  const entries = raw.map((e) => normalizeEntry(e)).filter(Boolean);
  return { entries, skipped: raw.length - entries.length };
}

/** The same entry imported twice is recognised and skipped. */
export const entryKey = (e) => e.importId || `${e.date}|${(e.title || '').slice(0, 40)}|${e.body.slice(0, 80)}`;
