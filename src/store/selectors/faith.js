// Faith selectors: Quran charts, juz grid and khatm, prayer check-ins, sunnah fasting,
// Ramadan, Friday and dhikr history. Everything is worked out from records; nothing is stored twice.
import { isLive } from '../records.js';
import { hijriParts } from '../../lib/hijri.js';
import { fromKey, shiftKey, weekStartKey, weekdayOf, rangeKeys, daysBetween } from '../../lib/days.js';
import { HIFZ_RHYTHMS } from '../../data/seed/memorise.js';
import { format } from 'date-fns';

/** Pages can be decimals (1.5, 0.25): sums are kept to two places so 0.1 + 0.2 shows as 0.3. */
export const round2 = (n) => Math.round(n * 100) / 100;

const live = (byId) => Object.values(byId || {}).filter(isLive);
const byDate = (a, b) => (a.date === b.date ? String(a.createdAt).localeCompare(String(b.createdAt)) : a.date < b.date ? -1 : 1);

export const PRAYERS = [
  { key: 'fajr', name: 'Fajr' },
  { key: 'dhuhr', name: 'Dhuhr' },
  { key: 'asr', name: 'Asr' },
  { key: 'maghrib', name: 'Maghrib' },
  { key: 'isha', name: 'Isha' },
];

export const PRAYER_STATUSES = [
  { value: 'onTime', label: 'On time' },
  { value: 'late', label: 'Late' },
  { value: 'qada', label: 'Qada' },
];

// ---------- Quran ----------

export function quranLogs(collections) {
  return live(collections.quranLog).sort(byDate);
}

/** Pages read in each of the last `weeks` weeks (Monday starts), oldest first. */
export function pagesPerWeek(collections, today, weeks = 8) {
  const thisWeek = weekStartKey(today);
  const starts = Array.from({ length: weeks }, (_, i) => shiftKey(thisWeek, -7 * (weeks - 1 - i)));
  const totals = new Map(starts.map((s) => [s, { pages: 0, minutes: 0 }]));
  for (const q of quranLogs(collections)) {
    const w = totals.get(weekStartKey(q.date));
    if (!w) continue;
    w.pages = round2(w.pages + (Number(q.pages) || 0));
    w.minutes += Number(q.minutes) || 0;
  }
  return starts.map((s) => ({ weekStart: s, label: format(fromKey(s), 'd MMM'), ...totals.get(s) }));
}

/**
 * The juz grid and khatm progress. A juz counts once she marks it finished in a log.
 * When all 30 are finished a khatm is complete, and the grid starts fresh for the next one.
 */
export function khatmProgress(collections) {
  let current = new Map(); // juz → the log that finished it
  const khatms = [];
  for (const q of quranLogs(collections)) {
    const juz = Number(q.juz);
    if (!q.juzDone || !(juz >= 1 && juz <= 30)) continue;
    if (!current.has(juz)) current.set(juz, q);
    if (current.size === 30) {
      khatms.push({ completedOn: q.date });
      current = new Map();
    }
  }
  const cells = Array.from({ length: 30 }, (_, i) => ({ juz: i + 1, done: current.has(i + 1), log: current.get(i + 1) || null }));
  return { cells, done: current.size, fraction: current.size / 30, khatms };
}

export function quranTotals(collections, today) {
  const logs = quranLogs(collections);
  const week = weekStartKey(today);
  const thisWeek = logs.filter((q) => q.date >= week && q.date <= today);
  return {
    pagesThisWeek: round2(thisWeek.reduce((n, q) => n + (Number(q.pages) || 0), 0)),
    minutesThisWeek: thisWeek.reduce((n, q) => n + (Number(q.minutes) || 0), 0),
    daysThisWeek: new Set(thisWeek.map((q) => q.date)).size,
    readToday: logs.some((q) => q.date === today),
  };
}

// ---------- Prayers ----------

/** Her check-ins for one day: { fajr: 'onTime', … }. */
export function prayersOn(collections, date) {
  const out = {};
  for (const p of live(collections.prayerLog)) if (p.date === date && p.status) out[p.prayer] = p.status;
  return out;
}

// ---------- Hijri, fasting, Ramadan, Friday ----------

const noon = (key) => {
  const d = fromKey(key);
  d.setHours(12, 0, 0, 0);
  return d;
};

/** The sunnah fasting markers for a day, using her Hijri adjustment. */
export function sunnahFor(key, offset = 0, ramadanMode = 'auto') {
  const wd = weekdayOf(key);
  const h = hijriParts(noon(key), offset) || {};
  const ramadan = ramadanMode === 'on' || (ramadanMode === 'auto' && h.month === 9);
  const ayyamBid = !ramadan && h.day >= 13 && h.day <= 15;
  const weekday = wd === 1 ? 'monday' : wd === 4 ? 'thursday' : null;
  const labels = [];
  if (ramadan) labels.push('Ramadan');
  if (ayyamBid) labels.push(`Ayyam al-Bid (${h.day}th)`);
  if (weekday && !ramadan) labels.push(weekday === 'monday' ? 'Monday sunnah' : 'Thursday sunnah');
  return { weekday, ayyamBid, ramadan, hijriDay: h.day, hijriMonth: h.month, labels, sunnah: !!(ayyamBid || weekday) && !ramadan };
}

/** What kind of fast a day's fast is, for the fast log. */
export function fastTypeFor(key, offset = 0, ramadanMode = 'auto') {
  const s = sunnahFor(key, offset, ramadanMode);
  if (s.ramadan) return 'ramadan';
  if (s.ayyamBid) return 'ayyamBid';
  return s.weekday || 'other';
}

export const FAST_LABELS = { ramadan: 'Ramadan', ayyamBid: 'Ayyam al-Bid', monday: 'Monday', thursday: 'Thursday', other: 'Voluntary' };

/** The next sunnah fasting days, from today. */
export function upcomingSunnah(today, offset = 0, days = 14, ramadanMode = 'auto') {
  return rangeKeys(today, shiftKey(today, days - 1))
    .map((k) => ({ date: k, ...sunnahFor(k, offset, ramadanMode) }))
    .filter((d) => d.sunnah);
}

export function fastsIn(collections, from, to) {
  return live(collections.fastLog)
    .filter((f) => f.kept !== false && f.date >= from && f.date <= to)
    .sort(byDate);
}

/** Ramadan: today's day number and a 30-cell view of the fasts kept this Ramadan. */
export function ramadanView(collections, today, offset = 0) {
  const h = hijriParts(noon(today), offset);
  if (!h || h.month !== 9) return null;
  const start = shiftKey(today, -(h.day - 1));
  const kept = new Set(fastsIn(collections, start, today).map((f) => f.date));
  const cells = Array.from({ length: 30 }, (_, i) => {
    const date = shiftKey(start, i);
    return { day: i + 1, date, kept: kept.has(date), future: date > today };
  });
  return { day: h.day, cells, kept: kept.size };
}

/** Jumu'ah begins at Maghrib on Thursday and lasts through Friday. */
export function isFridayWindow(now, maghribThursday) {
  const wd = now.getDay();
  if (wd === 5) return true;
  return wd === 4 && !!maghribThursday && now >= maghribThursday;
}

/** The Gregorian day that a Friday window belongs to (Thursday evening counts toward Friday). */
export function fridayKeyFor(today) {
  return weekdayOf(today) === 4 ? shiftKey(today, 1) : today;
}

export function readKahf(collections, fridayKey) {
  const thursday = shiftKey(fridayKey, -1);
  return quranLogs(collections).some((q) => Number(q.surah) === 18 && (q.date === fridayKey || (q.date === thursday && q.kahf)));
}

// ---------- Dhikr ----------

/** Total dhikr counted each day for the last `days` days, oldest first. */
export function dhikrHistory(collections, today, days = 7) {
  const totals = new Map();
  for (const c of live(collections.dhikrCount)) totals.set(c.date, (totals.get(c.date) || 0) + (Number(c.total) || 0));
  return rangeKeys(shiftKey(today, -(days - 1)), today).map((d) => ({ date: d, label: format(fromKey(d), 'EEE'), total: totals.get(d) || 0 }));
}

export function dhikrToday(collections, today) {
  return live(collections.dhikrCount).filter((c) => c.date === today);
}

/** Which step of a preset she is on, given the counts so far. */
export function dhikrStepIndex(preset, counts = []) {
  const steps = preset?.steps || [];
  for (let i = 0; i < steps.length; i++) {
    const t = Number(steps[i].target) || 0;
    if (!t || (counts[i] || 0) < t) return i;
  }
  return Math.max(0, steps.length - 1);
}

// ---------- Memorisation (99 Names, prayer recitations, Quran pieces) ----------

/**
 * Where today sits in her memorisation rhythm. Derived from the rhythm and its start date only.
 * Returns { kind: 'new' | 'revise', dayInCycle, cycle, rhythm, nextNewIn }.
 */
export function hifzDay(hifz = {}, today) {
  const rhythmKey = HIFZ_RHYTHMS[hifz.rhythm] ? hifz.rhythm : 'everyOther';
  const rhythm = HIFZ_RHYTHMS[rhythmKey];
  const start = hifz.startedOn || today;
  const n = Math.max(0, daysBetween(start, today));
  const dayInCycle = (n % rhythm.cycle) + 1;
  return { kind: dayInCycle === 1 ? 'new' : 'revise', dayInCycle, cycle: rhythm.cycle, rhythm: rhythmKey, label: rhythm.label, nextNewIn: dayInCycle === 1 ? 0 : rhythm.cycle - dayInCycle + 1 };
}

/** Counts for the 99 Names and the prayer recitations. */
export function memoryProgress(collections) {
  const items = Object.values(collections.memoryItem || {}).filter(isLive);
  const names = items.filter((i) => i.kind === 'name');
  const salah = items.filter((i) => i.kind === 'salah');
  return {
    names: { done: names.filter((n) => n.memorised).length, total: names.length },
    salah: {
      recited: salah.filter((x) => x.recited).length,
      understood: salah.filter((x) => x.understood).length,
      both: salah.filter((x) => x.recited && x.understood).length,
      total: salah.length,
    },
  };
}

export const HIFZ_STAGES = ['Learning', 'Perfecting', 'Solid'];

/** Quran pieces, newest first, with how long since each was last revised. */
export function hifzPieces(collections, today) {
  return Object.values(collections.hifzPiece || {})
    .filter(isLive)
    .map((p) => {
      const last = (p.revisions || []).at(-1) || p.startedOn;
      return { ...p, lastRevised: last, sinceRevised: last ? daysBetween(last, today) : null };
    })
    .sort((a, b) => String(b.startedOn || '').localeCompare(String(a.startedOn || '')));
}

/** The piece that most needs revising today: still learning or perfecting, longest untouched first. */
export function revisionPick(collections, today) {
  const open = hifzPieces(collections, today).filter((p) => p.stage !== 'Solid' && !(p.revisions || []).includes(today));
  return open.sort((a, b) => (b.sinceRevised ?? 0) - (a.sinceRevised ?? 0))[0] || null;
}
