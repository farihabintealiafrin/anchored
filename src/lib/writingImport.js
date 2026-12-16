// Gathers writing from other places (Word, Google Docs, Google Keep, Penzu, Dabble Me, pasted text)
// into pieces she can check before importing. Everything is read on this device.
import { readDocx } from './docx.js';
import { parseArchiveFile, splitByDates } from './archiveImport.js';

const ISO = /(\d{4})-(\d{2})-(\d{2})/;
const valid = (y, m, d) => {
  const t = new Date(`${y}-${m}-${d}T12:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.getUTCMonth() + 1 === Number(m) ? `${y}-${m}-${d}` : '';
};

/** A date from the file name or the first lines (2023-08-22, 22/08/2023 or 22 August 2023). */
export function guessDate(text = '', filename = '') {
  for (const src of [filename, String(text).split('\n').slice(0, 3).join(' ')]) {
    const iso = src.match(ISO);
    if (iso && valid(iso[1], iso[2], iso[3])) return valid(iso[1], iso[2], iso[3]);
    const dmy = src.match(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/);
    if (dmy && valid(dmy[3], dmy[2].padStart(2, '0'), dmy[1].padStart(2, '0'))) return valid(dmy[3], dmy[2].padStart(2, '0'), dmy[1].padStart(2, '0'));
    const long = src.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})\b/i);
    if (long) {
      const m = String(new Date(`${long[2]} 1, 2000`).getMonth() + 1).padStart(2, '0');
      const d = valid(long[3], m, long[1].padStart(2, '0'));
      if (d) return d;
    }
  }
  return '';
}

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
const monthNum = (name) => String(new Date(`${name} 1, 2000`).getMonth() + 1).padStart(2, '0');

/**
 * When a piece carries no clear date, makes a best guess and says where it came from.
 * Returns { date, guessed, how }. `guessed` is false only for a date written at the top or in the
 * file name. Order: a full date anywhere in the text → "Month YYYY" in the text → when the Word
 * file was created → when the file was last saved → a year mentioned in the text → today.
 */
export function estimateDate({ text = '', filename = '', created = '', modified = '', today = '' } = {}) {
  const sure = guessDate(text, filename);
  if (sure) return { date: sure, guessed: false, how: '' };
  const body = String(text);
  // guessDate reads only the first lines, so read the whole text as one line.
  const anywhere = guessDate(body.replace(/\n/g, ' '), '');
  if (anywhere) return { date: anywhere, guessed: true, how: 'a date in the text' };
  const my = body.match(new RegExp(`\\b(${MONTHS})\\s+(\\d{4})\\b`, 'i'));
  if (my) {
    const d = valid(my[2], monthNum(my[1]), '15');
    if (d && (!today || d <= today)) return { date: d, guessed: true, how: `"${my[1]} ${my[2]}" in the text` };
  }
  if (created) return { date: created, guessed: true, how: 'when the Word file was created' };
  if (modified && modified !== today) return { date: modified, guessed: true, how: 'when the file was last saved' };
  const nowYear = Number((today || new Date().toISOString()).slice(0, 4));
  const year = [...body.matchAll(/\b(19[89]\d|20[0-4]\d)\b/g)].map((m) => Number(m[1])).find((y) => y <= nowYear);
  if (year) return { date: `${year}-07-01`, guessed: true, how: `the year ${year} in the text` };
  if (modified) return { date: modified, guessed: true, how: 'when the file was last saved' };
  return { date: today, guessed: !!today, how: today ? "today's date (nothing else to go on)" : '' };
}

const SELF = /^(me|myself|self|future me|past me|younger me|my(?:\s+\w+)?\s+self)$/i;

/**
 * Reads a greeting like "Dear Ammu," to suggest a letter and who it's for.
 * "Dear me" or her own name means it is (also) to herself.
 */
export function guessLetter(body = '', selfName = '') {
  const m = String(body).trim().match(/^(?:dear(?:est)?|to|my dear(?:est)?)\s+([^,\n:!]{1,40})[,\n:!]/i);
  if (!m) return { type: 'journal', to: [], toSelf: false };
  const names = m[1].split(/\s*(?:,|&|\band\b)\s*/i).map((x) => x.trim()).filter(Boolean);
  const isSelf = (n) => SELF.test(n) || (selfName && n.toLowerCase() === selfName.trim().toLowerCase());
  return { type: 'letter', to: names.filter((n) => !isSelf(n)), toSelf: names.some(isSelf) };
}

const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const titleFrom = (filename) => String(filename || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(ISO, '').trim();

let seq = 0;
const piece = (fields, selfName) => {
  const body = String(fields.body || '').trim();
  const guess = fields.type ? { type: fields.type, to: fields.to || [], toSelf: !!fields.toSelf } : guessLetter(body, selfName);
  return {
    key: `w${Date.now().toString(36)}${(seq++).toString(36)}`,
    title: fields.title || '',
    body,
    date: fields.date || '',
    dateGuessed: !!fields.dateGuessed,
    dateHow: fields.dateHow || '',
    source: fields.source || '',
    themes: fields.themes || [],
    private: !!fields.private,
    era: fields.era || '',
    time: fields.time || '',
    mood: fields.mood ? String(fields.mood) : '',
    ...guess,
  };
};

/** Google Keep (Takeout) note JSON → one piece, or null for trashed or empty notes. */
export function keepNote(note, selfName) {
  if (!note || note.isTrashed) return null;
  const list = (note.listContent || []).map((i) => `${i.isChecked ? '[x]' : '[ ]'} ${i.text}`).join('\n');
  const body = [note.textContent, list].filter(Boolean).join('\n');
  if (!body.trim()) return null;
  const usec = Number(note.createdTimestampUsec || note.userEditedTimestampUsec) || 0;
  const date = usec ? new Date(usec / 1000).toISOString().slice(0, 10) : '';
  return piece({ title: note.title || '', body, date, source: 'Google Keep', themes: (note.labels || []).map((l) => l.name).filter(Boolean) }, selfName);
}

const isKeep = (j) => j && typeof j === 'object' && !Array.isArray(j) && ('textContent' in j || 'listContent' in j) && ('userEditedTimestampUsec' in j || 'createdTimestampUsec' in j);

/**
 * Turns text into pieces. With `split`, date headings ("2023-08-22") start a new piece,
 * which suits one long journal export; otherwise the whole text is one piece.
 */
export function piecesFromText(text, { filename = '', source = '', split = true, selfName = '', fallbackDate = '', created = '', modified = '', today = '' } = {}) {
  if (split) {
    const parts = splitByDates(text, source).filter((p) => p.body.trim());
    if (parts.length > 1 || (parts.length === 1 && /^\s*(?:#{1,6}\s*)?\d{4}-\d{2}-\d{2}/.test(text))) return parts.map((p) => piece({ ...p, source }, selfName));
  }
  const body = String(text).trim();
  if (!body) return [];
  const firstLine = body.split('\n')[0].trim();
  const title = titleFrom(filename) || (firstLine.length <= 60 && !/^(dear|to)\b/i.test(firstLine) ? firstLine : '');
  const est = estimateDate({ text: body, filename, created, modified, today: today || fallbackDate });
  return [piece({ title, body, date: est.date, dateGuessed: est.guessed, dateHow: est.how, source }, selfName)];
}

export const sourceForFile = (name = '') => (/\.docx$/i.test(name) ? 'Word' : '');

/** Reads one file into pieces: .docx, Google Keep .json, archive .json/.csv, or .txt/.md. */
export async function piecesFromFile(file, opts = {}) {
  const name = file.name || '';
  const selfName = opts.selfName || '';
  const modified = file.lastModified ? localDay(new Date(file.lastModified)) : '';
  if (/\.docx$/i.test(name)) {
    const { text, created } = await readDocx(await file.arrayBuffer());
    return piecesFromText(text, { ...opts, filename: name, source: opts.source || 'Word', created, modified });
  }
  if (/\.doc$/i.test(name)) throw new Error(`${name} is an older Word file. Open it in Word or Google Docs and save it as .docx first.`);
  if (/\.pdf$/i.test(name)) throw new Error(`${name} is a PDF. Copy its text and paste it in instead.`);
  if (/\.html?$/i.test(name)) {
    const doc = new DOMParser().parseFromString(await file.text(), 'text/html');
    doc.querySelectorAll('br').forEach((b) => b.replaceWith('\n'));
    doc.querySelectorAll('p, div, li, h1, h2, h3').forEach((b) => b.append('\n'));
    const title = doc.querySelector('.title, title')?.textContent?.trim() || '';
    const body = (doc.querySelector('.content') || doc.body)?.textContent || '';
    return piecesFromText(body, { ...opts, filename: title || name, split: false, modified });
  }
  const text = await file.text();
  if (/\.json$/i.test(name) || /^\s*[[{]/.test(text)) {
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`${name} isn't readable JSON.`);
    }
    if (isKeep(json)) return [keepNote(json, selfName)].filter(Boolean);
    if (Array.isArray(json) && json.length && isKeep(json[0])) return json.map((n) => keepNote(n, selfName)).filter(Boolean);
  }
  if (/\.(json|csv)$/i.test(name) || /^\s*[[{]/.test(text)) {
    const { entries } = parseArchiveFile(text, name);
    return entries.map((e) => piece({ ...e, source: e.source || opts.source }, selfName));
  }
  return piecesFromText(text, { ...opts, filename: name, modified });
}

/** Ready for importEntries: a date and text are required. */
export function piecesToEntries(pieces, today) {
  return pieces
    .filter((p) => p.include !== false && p.body.trim())
    .map((p) => ({
      date: p.date || today,
      // A guessed date is kept, but marked so the app shows it as estimated until she sets it.
      dateGuessed: !p.date || !!p.dateGuessed,
      time: p.time || '',
      title: p.title.trim(),
      body: p.body.trim(),
      source: p.source,
      era: p.era || '',
      themes: p.themes || [],
      mood: p.mood || '',
      private: !!p.private,
      type: p.type,
      to: p.type === 'letter' ? p.to : [],
      toSelf: p.type === 'letter' && !!p.toSelf,
      importId: null,
    }));
}
