// Heart: letters, well-being and the archive, all worked out from her own records.
import { weekStartKey, daysBetween } from '../../lib/days.js';

const live = (coll) => Object.values(coll || {}).filter((r) => !r.deletedAt);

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
