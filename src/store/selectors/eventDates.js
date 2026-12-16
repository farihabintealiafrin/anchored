// When her calendar events happen, repeating ones included. Kept apart from calendar.js
// (which reads upcomingDeadlines) so Today's selectors can use it without a loop.
// Nothing here is stored: each repeat is worked out from the one event record.
import { isLive } from '../records.js';
import { daysBetween, shiftKey, fromKey } from '../../lib/days.js';

export const REPEATS = [
  { id: 'none', label: 'Doesn’t repeat' },
  { id: 'weekly', label: 'Every week' },
  { id: 'biweekly', label: 'Every 2 weeks' },
  { id: 'monthly', label: 'Every month (same date)' },
];

const validDate = (k) => /^\d{4}-\d{2}-\d{2}$/.test(String(k || ''));
export const repeatsOf = (e) => (REPEATS.some((r) => r.id === e?.repeat) ? e.repeat : 'none');
export const isRepeating = (e) => repeatsOf(e) !== 'none';

export function repeatLabelOf(e) {
  const r = repeatsOf(e);
  if (r === 'none') return '';
  const base = { weekly: 'Every week', biweekly: 'Every 2 weeks', monthly: 'Every month' }[r];
  return e.repeatUntil ? `${base} until ${e.repeatUntil}` : base;
}

/** Done for this date: a repeating event keeps a list of done dates, a single one a flag. */
export const isDoneOn = (e, date) => (isRepeating(e) ? (e.doneDates || []).includes(date) : !!e.done);

/** The dates an event happens on between `from` and `to` (inclusive, YYYY-MM-DD). */
export function datesOf(e, from, to) {
  if (!validDate(e?.date)) return [];
  const r = repeatsOf(e);
  if (r === 'none') return e.date >= from && e.date <= to ? [e.date] : [];
  const end = validDate(e.repeatUntil) && e.repeatUntil < to ? e.repeatUntil : to;
  const skip = new Set(e.skipDates || []);
  const out = [];
  if (r === 'monthly') {
    const day = Number(e.date.slice(8));
    const cur = fromKey(`${e.date.slice(0, 7)}-01`);
    for (let i = 0; i < 1200; i++) {
      const ym = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`;
      const k = `${ym}-${String(day).padStart(2, '0')}`;
      if (k > end) break;
      // A month without that date (the 31st in June) is skipped, as most calendars do.
      if (validDate(k) && fromKey(k).getDate() === day && k >= from && !skip.has(k)) out.push(k);
      cur.setMonth(cur.getMonth() + 1);
    }
    return out;
  }
  const step = r === 'weekly' ? 7 : 14;
  // Jump straight to the first repeat on or after `from`.
  const gap = Math.max(0, daysBetween(e.date, from));
  let k = shiftKey(e.date, Math.ceil(gap / step) * step);
  for (; k <= end; k = shiftKey(k, step)) if (!skip.has(k)) out.push(k);
  return out;
}

/**
 * Each time her events happen between `from` and `to`, as event-shaped objects: the record
 * with `date` set to that day, `done` for that day, and `seriesDate` keeping the first date.
 */
export function eventOccurrences(collections, from, to) {
  const out = [];
  for (const e of Object.values(collections?.event || {})) {
    if (!isLive(e)) continue;
    for (const date of datesOf(e, from, to)) out.push({ ...e, date, seriesDate: e.date, done: isDoneOn(e, date) });
  }
  return out;
}
