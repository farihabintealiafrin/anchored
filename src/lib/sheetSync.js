// Her Google Sheet is the main copy of the plan. Anchored never signs in to Google: she downloads
// the sheet as a CSV (File → Download → Comma-separated values), and "Refresh from my sheet"
// reads it here on her device. "Download for my sheet" writes the same columns back out.
// Nothing about her plan lives in the code; these are only column names.
import { format } from 'date-fns';
import { toKey, fromKey } from './days.js';
import { isLive } from '../store/records.js';
import { stepTier } from '../store/selectors/plan.js';

/** Header words we understand, first match wins. Lower-case, trimmed. */
const COLUMNS = {
  id: ['id', 'key', 'ref', '#'],
  text: ['item', 'task', 'to-do', 'todo', 'to do', 'action', 'what', 'step', 'title'],
  opportunity: ['opportunity', 'programme', 'program', 'project'],
  category: ['category', 'type', 'kind', 'area', 'section', 'group'],
  tier: ['tier', 'priority', 'priority tier'],
  deadline: ['deadline', 'due', 'due date', 'date', 'by', 'when'],
  month: ['month'],
  status: ['status', 'state', 'progress'],
  next: ['next action', 'next step', 'next'],
  notes: ['notes', 'note', 'comments', 'details'],
  link: ['link', 'links', 'url', 'source'],
  basis: ['date basis', 'basis', 'confirmed', 'verified', 'date confirmed', 'date status'],
};

export function findColumns(headers) {
  const hs = headers.map((h) => String(h).trim().toLowerCase());
  const out = {};
  for (const [field, names] of Object.entries(COLUMNS)) {
    const hit = names.map((n) => hs.find((h) => h === n)).find(Boolean) || names.map((n) => hs.find((h) => h.startsWith(n))).find(Boolean);
    if (hit && !Object.values(out).includes(hit)) out[field] = hit;
  }
  return out;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const pad = (n) => String(n).padStart(2, '0');

/**
 * Reads a date the way people type it in a sheet: 2027-01-27, 27/01/2027, 27 Jan 2027,
 * "~28 Feb", "Jan 2027", "late Feb". Returns { date, month, approx }. A day with no year
 * takes the next one on or after `today`.
 */
export function readDate(raw, today) {
  const s = String(raw || '').trim();
  if (!s) return { date: '', month: '', approx: false };
  const approx = /~|approx|around|about|expected|pattern|\?|early|mid|late|tbc|tba/i.test(s);
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return { date: `${m[1]}-${pad(m[2])}-${pad(m[3])}`, month: `${m[1]}-${pad(m[2])}`, approx };
  m = s.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/); // day/month/year, as in Bangladesh
  if (m) return { date: `${m[3]}-${pad(m[2])}-${pad(m[1])}`, month: `${m[3]}-${pad(m[2])}`, approx };
  const year = (s.match(/\b(20\d\d)\b/) || [])[1];
  m = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*[–-]?\s*(?:\d{1,2}\s*)?([A-Za-z]{3,})/);
  const monthOf = (word) => MONTHS.indexOf(String(word).slice(0, 3).toLowerCase()) + 1;
  const pickYear = (mo, day) => {
    if (year) return Number(year);
    const y = Number(today.slice(0, 4));
    return `${y}-${pad(mo)}-${pad(day || 28)}` < today.slice(0, 10) ? y + 1 : y;
  };
  if (m && monthOf(m[2])) {
    const mo = monthOf(m[2]);
    const y = pickYear(mo, Number(m[1]));
    return { date: `${y}-${pad(mo)}-${pad(m[1])}`, month: `${y}-${pad(mo)}`, approx };
  }
  m = s.match(/\b([A-Za-z]{3,})\b/g);
  const word = (m || []).find((w) => monthOf(w));
  if (word) {
    const mo = monthOf(word);
    const y = pickYear(mo, 1);
    return { date: '', month: `${y}-${pad(mo)}`, approx: true };
  }
  return { date: '', month: '', approx };
}

export function readTier(raw) {
  const m = String(raw || '').match(/[1-4]/);
  return m ? Number(m[0]) : null;
}

const DONE = /^(done|complete|completed|finished|submitted|sent|✓|✔|yes|y|true)\b/i;
const SKIPPED = /^(skipped|skip|dropped|not this time|n\/a)\b/i;
const isDoneStatus = (s) => DONE.test(String(s || '').trim());

function hash(obj) {
  const s = JSON.stringify(obj);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

/** Splits CSV text into rows of cells; understands quotes and new lines inside quotes. */
export function csvRows(text) {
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
  return rows.filter((r) => r.some((x) => String(x).trim()));
}

const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/**
 * Works out what a sheet refresh would do, without writing anything.
 * The sheet is the main copy: a row that changed since the last refresh updates its step, even
 * if it was edited here. A row that hasn't changed leaves the step alone. A step she removed
 * here is never brought back. `idFor(collection, key)` gives stable ids.
 */
export function sheetRefresh(collections, csvText, idFor, today = toKey(new Date())) {
  const grid = csvRows(String(csvText || '').replace(/^\uFEFF/, ''));
  if (!grid.length) return { problem: 'That sheet looks empty. Is it the CSV download of your tracker?' };
  // The header is the first row that names a task column; title and summary lines above it are skipped.
  const at = grid.findIndex((r) => findColumns(r).text);
  if (at < 0) return { problem: 'I couldn’t find an Item or Task column. Name one column “Item” and try again.' };
  const head = grid[at].map((h) => String(h).trim().toLowerCase());
  const cols = findColumns(head);
  const rows = grid.slice(at + 1).map((r) => Object.fromEntries(head.map((h, j) => [h, r[j] ?? ''])));

  const steps = Object.values(collections.opportunityStep || {});
  const opps = Object.values(collections.opportunity || {}).filter(isLive);
  const byTitle = new Map(opps.map((o) => [o.title.trim().toLowerCase(), o]));
  const bySheet = new Map(steps.filter((s) => s.sheetKey).map((s) => [s.sheetKey, s]));
  const byPlan = new Map(steps.filter((s) => s.planKey).map((s) => [s.planKey, s]));
  // With no ID column, a row whose task reads the same as a step already here is that step.
  const norm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const byText = new Map(steps.filter((s) => !s.sheetKey).map((s) => [norm(s.text), s]));

  const add = [];
  const update = [];
  let same = 0;
  let removedHere = 0;
  const seen = new Set();
  const matched = new Set();
  rows.forEach((row, i) => {
    const text = String(row[cols.text] || '').trim();
    if (!text) return;
    const key = String((cols.id && row[cols.id]) || '').trim() || `${slug(text)}`;
    if (seen.has(key)) return;
    seen.add(key);
    const when = readDate(cols.deadline ? row[cols.deadline] : '', today);
    const monthCol = cols.month ? readDate(row[cols.month], today).month : '';
    const status = cols.status ? String(row[cols.status] || '').trim() : '';
    const oppName = String((cols.opportunity && row[cols.opportunity]) || '').trim().toLowerCase();
    const opp = byTitle.get(oppName);
    const basis = cols.basis ? String(row[cols.basis] || '').trim() : '';
    const tier = readTier(cols.tier && row[cols.tier]);
    // Summary lines in the sheet ("Open Tier 1 items: 20") have no tier and no deadline: not steps.
    if (!tier && !when.date && !when.month && !status) return;
    const link = cols.link ? String(row[cols.link] || '').trim() : '';
    const fields = {
      text,
      date: when.date,
      month: when.month || monthCol,
      when: when.date ? '' : String(row[cols.deadline] || '').trim(),
      tier,
      sheetStatus: status,
      done: isDoneStatus(status),
      skipped: SKIPPED.test(status),
      nextAction: cols.next ? String(row[cols.next] || '').trim() : '',
      notes: cols.notes ? String(row[cols.notes] || '').trim() : '',
      category: cols.category ? String(row[cols.category] || '').trim() : '',
      dateBasis: basis,
      expected: when.approx || /pattern|estimate|expected|^no$/i.test(basis),
      order: i,
    };
    if (opp) fields.opportunityId = opp.id;
    // A CSV download keeps only a link's words, so only a real address replaces the links here.
    if (/^https?:\/\//.test(link)) fields.links = link;
    const rowHash = hash(row);
    const hasId = !!(cols.id && String(row[cols.id] || '').trim());
    const cur = bySheet.get(key) || byPlan.get(key) || collections.opportunityStep?.[idFor('opportunityStep', `sheet:${key}`)] || (!hasId ? byText.get(norm(text)) : undefined);
    if (cur) matched.add(cur.id);
    if (cur?.deletedAt) return void removedHere++;
    if (!cur) add.push({ collection: 'opportunityStep', id: idFor('opportunityStep', `sheet:${key}`), fields: { ...fields, sheetKey: key, sheetHash: rowHash, doneOn: fields.done ? today : null } });
    else if (cur.sheetHash === rowHash) same++;
    else {
      const patch = { ...fields, sheetKey: key, sheetHash: rowHash };
      if (!opp) delete patch.opportunityId;
      if (patch.done && !cur.done) patch.doneOn = today;
      update.push({ collection: 'opportunityStep', id: cur.id, fields: patch });
    }
  });
  const onlyHere = steps.filter((s) => isLive(s) && !matched.has(s.id)).length;
  return { columns: cols, rows: rows.length, add, update, same, removedHere, onlyHere };
}

const cell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const TIER_WORDS = { 1: 'T1 Core', 2: 'T2 High', 3: 'T3 Opportunistic', 4: 'T4 Nice to have' };
export const SHEET_HEADERS = ['ID', 'Item', 'Tier', 'Deadline', 'Status', 'Next action', 'Area', 'Date basis', 'Opportunity', 'Notes', 'Link'];
const sheetDate = (d) => (d ? format(fromKey(d), 'd MMM yyyy') : '');

/** Every live step as CSV rows in the sheet's columns, with Done for what she ticked here. */
export function sheetExport(collections) {
  const opps = Object.fromEntries(Object.values(collections.opportunity || {}).filter(isLive).map((o) => [o.id, o]));
  const steps = Object.values(collections.opportunityStep || {})
    .filter(isLive)
    .sort((a, b) => String(a.month || a.date || '9999').localeCompare(String(b.month || b.date || '9999')) || (a.order ?? 0) - (b.order ?? 0));
  const lines = [SHEET_HEADERS.join(',')];
  for (const s of steps) {
    const status = s.done ? (s.sheetStatus === 'Submitted' ? 'Submitted' : 'Done') : s.skipped ? 'Skipped' : s.sheetStatus && !isDoneStatus(s.sheetStatus) ? s.sheetStatus : 'Not started';
    lines.push(
      [s.sheetKey || s.planKey || s.id, s.text, TIER_WORDS[stepTier(s, opps)], sheetDate(s.date) || s.when || s.month || '', status, s.nextAction || '', s.category || '', s.dateBasis || '', opps[s.opportunityId]?.title || '', s.notes || '', s.links || '']
        .map(cell)
        .join(',')
    );
  }
  return lines.join('\r\n');
}
