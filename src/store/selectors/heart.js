// Heart: letters, well-being and the archive, all worked out from her own records.
import { liveValues } from '../records.js';
import { weekStartKey, daysBetween } from '../../lib/days.js';

const live = (coll) => liveValues(coll);

// ---------- Letters ----------

export const words = (text) => (String(text || '').trim().match(/\S+/g) || []).length;

/** A letter to Future Fariha she has sealed stays closed until its open-on day. */
export const isSealed = (letter, today) => letter.kind === 'future' && !!letter.sealed && !!letter.openOn && letter.openOn > today;

export function lettersSorted(collections) {
  return live(collections.letter).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

/** When she last wrote to each person (by the letter's last change). */
export function lastWrittenTo(collections) {
  const out = {};
  for (const l of live(collections.letter)) {
    const d = String(l.sentOn || l.writtenOn || l.updatedAt || '').slice(0, 10);
    for (const p of l.personIds || []) if (!out[p] || d > out[p]) out[p] = d;
  }
  return out;
}

/** This week's gentle nudge: someone she hasn't written to in a while (never-written first). */
export function someoneToWriteTo(collections, today) {
  const people = live(collections.person).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  if (!people.length) return null;
  const last = lastWrittenTo(collections);
  const ranked = people
    .map((p) => ({ person: p, last: last[p.id] || null, days: last[p.id] ? daysBetween(last[p.id], today) : Infinity }))
    .filter((x) => x.days >= 14)
    .sort((a, b) => b.days - a.days);
  if (!ranked.length) return null;
  // The same suggestion all week, moving gently through the longest-quiet few.
  const week = Math.floor(daysBetween('2024-01-01', weekStartKey(today)) / 7);
  const pool = ranked.filter((x) => x.days === ranked[0].days || ranked.indexOf(x) < 3);
  return pool[week % pool.length];
}

/** The appreciation post as one piece of text she can copy. */
export function composePost(post) {
  const lines = (post.lines || []).filter((l) => l.name?.trim() || l.why?.trim()).map((l) => `${l.name?.trim() || 'Someone'}: ${l.why?.trim() || ''}`.trim());
  return [post.intro?.trim(), lines.join('\n\n'), post.outro?.trim()].filter(Boolean).join('\n\n');
}

// ---------- Well-being ----------

export function entriesOn(collections, date, kind) {
  return live(collections.wellbeingEntry).filter((w) => w.date === date && w.kind === kind).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

export function recentEntries(collections, kind, n = 10) {
  return live(collections.wellbeingEntry)
    .filter((w) => w.kind === kind)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, n);
}

/**
 * The Science of Well-Being "rewirements" for one day, read from the logs she already keeps,
 * so nothing is entered twice.
 */
export function rewirements(collections, date) {
  const day = live(collections.dayLog).find((d) => d.date === date) || {};
  const worked = live(collections.workout).some((w) => w.date === date && w.done !== false);
  const habits = live(collections.habit);
  const entries = live(collections.habitEntry).filter((e) => e.date === date && e.level && e.level !== 'none');
  const habitDone = (re) => entries.some((e) => re.test(habits.find((h) => h.id === e.habitId)?.name || ''));
  const dhikr = live(collections.dhikrCount).some((d) => d.date === date && Number(d.total) > 0);
  const quran = live(collections.quranLog).some((q) => q.date === date);
  const reached = live(collections.connectionNudge).some((c) => c.date === date && c.done);
  const has = (kind) => live(collections.wellbeingEntry).some((w) => w.date === date && w.kind === kind);
  return [
    { key: 'gratitude', label: 'Gratitude', done: has('goodThing'), from: '3 good things' },
    { key: 'savouring', label: 'Savouring', done: has('savouring'), from: 'Savouring' },
    { key: 'kindness', label: 'Kindness', done: has('kindness'), from: 'Acts of kindness' },
    { key: 'connection', label: 'Connection', done: reached, from: 'Connection check-in' },
    { key: 'exercise', label: 'Exercise', done: worked || habitDone(/walk|gym|workout|exercise|stretch/i) || Number(day.steps) >= 7000, from: 'Workouts, steps' },
    { key: 'sleep', label: 'Sleep', done: Number(day.sleep) >= 7 || habitDone(/sleep/i), from: 'Check-in sleep' },
    { key: 'meditation', label: 'Meditation', done: dhikr || quran || habitDone(/medit|breath|mindful|dhikr|quran/i), from: 'Dhikr, Quran, breathing habits' },
  ];
}

export const weekOf = (date) => weekStartKey(date);

// ---------- Archive ----------

export function archiveSorted(collections, order = 'asc') {
  const list = live(collections.archiveEntry).sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));
  return order === 'asc' ? list : list.reverse();
}

export function archiveFacets(entries) {
  const set = (fn) => [...new Set(entries.flatMap(fn).filter(Boolean))].sort();
  return {
    years: set((e) => [e.date.slice(0, 4)]),
    sources: set((e) => [e.source]),
    eras: set((e) => [e.era]),
    themes: set((e) => e.themes || []),
    moods: set((e) => [e.mood ? String(e.mood) : '']),
  };
}

export function filterArchive(entries, f = {}) {
  return entries.filter(
    (e) =>
      (!f.year || e.date.startsWith(f.year)) &&
      (!f.source || e.source === f.source) &&
      (!f.era || e.era === f.era) &&
      (!f.theme || (e.themes || []).includes(f.theme)) &&
      (!f.mood || String(e.mood) === String(f.mood))
  );
}

/** Groups by year for the timeline. */
export function byYear(entries) {
  const out = [];
  for (const e of entries) {
    const y = e.date.slice(0, 4);
    if (out.at(-1)?.year !== y) out.push({ year: y, entries: [] });
    out.at(-1).entries.push(e);
  }
  return out;
}

// ---------- All my writing ----------

export const WRITING_TYPES = [
  { id: 'journal', label: 'Journal' },
  { id: 'reflection', label: 'Reflections' },
  { id: 'rambling', label: 'Ramblings' },
  { id: 'checkin', label: 'Check-ins' },
  { id: 'letter', label: 'Letters' },
  { id: 'faith', label: 'Faith reflections' },
  { id: 'note', label: 'Notes from past me' },
  { id: 'private', label: 'Private' },
];

const hhmm = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const dayOf = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso).slice(0, 10) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const uniq = (list) => [...new Set(list.filter(Boolean).map((t) => String(t).trim()).filter(Boolean))];

/**
 * Everything she has written in Anchored, in one list: journal archive entries, reflections,
 * ramblings, letters, Faith reflections and Notes from past me. Private Journal entries join
 * only when `privateEntries` is given (the journal is unlocked and she chose to include them);
 * they come from memory, already decrypted, and are marked private. A sealed letter shows
 * only its title until its open-on day. Worked out each time; never stored.
 */
export function allWriting(collections, today, privateEntries = null) {
  const people = collections.person || {};
  const out = [];
  const push = (x) => out.push({ tags: [], images: [], private: false, ...x, time: x.time || '', date: x.date || '' });
  for (const e of live(collections.archiveEntry)) {
    if (e.private) continue;
    push({ key: `archiveEntry:${e.id}`, collection: 'archiveEntry', id: e.id, type: 'journal', date: e.date, time: e.time || hhmm(e.createdAt), title: e.title, body: e.body, rich: e.rich, tags: uniq(e.themes || []), images: e.images || [], dateGuessed: !!e.dateGuessed, source: e.source, era: e.era, thenNow: e.thenNow || [], processLater: !!e.processLater, to: '/heart/archive' });
  }
  for (const r of live(collections.reflection)) {
    const type = r.kind === 'rambling' ? 'rambling' : r.kind === 'checkin' ? 'checkin' : 'reflection';
    push({ key: `reflection:${r.id}`, collection: 'reflection', id: r.id, type, date: r.date || dayOf(r.createdAt), time: hhmm(r.createdAt), title: r.title || r.prompt || '', body: r.body, rich: r.rich, tags: uniq(r.tags || []), reaction: r.reaction || '', processLater: !!r.processLater, to: '/heart/reflections' });
  }
  for (const l of live(collections.letter)) {
    const sealed = isSealed(l, today);
    const names = (l.personIds || []).map((id) => people[id]?.name).filter(Boolean);
    push({
      key: `letter:${l.id}`,
      collection: 'letter',
      id: l.id,
      type: 'letter',
      date: l.writtenOn || dayOf(l.createdAt),
      time: hhmm(l.createdAt),
      title: l.title || (names.length ? `For ${names.join(', ')}` : 'A letter'),
      body: sealed ? '' : l.body,
      rich: sealed ? '' : l.rich,
      sealed,
      openOn: l.openOn,
      tags: uniq([...(l.themes || []), ...(l.groups || []), ...names, ...(l.toSelf ? ['To myself'] : [])]),
      dateGuessed: !!l.dateGuessed,
      to: `/heart?l=${l.id}`,
    });
  }
  for (const r of live(collections.islamicReflection)) {
    push({ key: `islamicReflection:${r.id}`, collection: 'islamicReflection', id: r.id, type: 'faith', date: r.date || dayOf(r.createdAt), time: hhmm(r.createdAt), title: r.title, body: r.text, tags: uniq(['Faith', r.kind === 'khutbah' ? 'Khutbah' : r.kind === 'moved' ? 'Moved me' : 'Lesson']), to: '/faith/reflections' });
  }
  for (const n of live(collections.noteFromPastMe)) {
    if (!String(n.text || '').trim()) continue;
    push({ key: `noteFromPastMe:${n.id}`, collection: 'noteFromPastMe', id: n.id, type: 'note', date: dayOf(n.createdAt), time: hhmm(n.createdAt), title: '', body: n.text, tags: ['For a hard day'], to: '/heart/reflections' });
  }
  for (const v of Object.values(privateEntries || {})) {
    if (v.unreadable) continue;
    push({
      key: `vault:${v.id}`,
      collection: 'vault',
      id: v.id,
      type: 'private',
      privateKind: v.kind,
      date: v.date || dayOf(v.savedAt),
      time: v.time || hhmm(v.savedAt),
      title: v.title || (v.to ? `For ${v.to}` : ''),
      body: v.body,
      rich: v.rich,
      tags: uniq(v.themes || []),
      images: v.images || [],
      dateGuessed: !!v.dateGuessed,
      private: true,
      to: '/private',
    });
  }
  return out.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
}

/** Narrows the list: by type (none chosen = all), year and month. */
export function filterWriting(items, { types = [], year = '', month = '' } = {}) {
  return items.filter((x) => (!types.length || types.includes(x.type)) && (!year || x.date.startsWith(year)) && (!month || x.date.slice(5, 7) === month));
}

/** How many of each type, for the filter chips. */
export function writingCounts(items) {
  const out = {};
  for (const x of items) out[x.type] = (out[x.type] || 0) + 1;
  return out;
}

/** Pieces she pinned to come back to (or quick stubs), oldest first: the "Process Later" drawer. */
export function processLaterList(collections) {
  const out = [];
  for (const e of live(collections.archiveEntry)) if (e.processLater && !e.private) out.push({ collection: 'archiveEntry', id: e.id, date: e.date || dayOf(e.createdAt), title: e.title || '', body: e.body || '' });
  for (const r of live(collections.reflection)) if (r.processLater) out.push({ collection: 'reflection', id: r.id, date: r.date || dayOf(r.createdAt), title: r.title || r.prompt || '', body: r.body || '' });
  return out.sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

/** The 1-tap reactions (inspired by the Thyself habit): one word, one or two sentences, done. */
export const REACTIONS = ['Calm', 'Tired', 'Exhausted', 'Foggy', 'Grateful', 'Saddened', 'Hopeful', 'Speechless'];
