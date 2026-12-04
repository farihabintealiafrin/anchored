// Small date helpers that work on "YYYY-MM-DD" keys.
import { addDays, format, parseISO, startOfWeek, differenceInCalendarDays } from 'date-fns';

export const toKey = (d) => format(d, 'yyyy-MM-dd');
export const fromKey = (k) => parseISO(k);
export const shiftKey = (k, n) => toKey(addDays(fromKey(k), n));
export const weekdayOf = (k) => fromKey(k).getDay(); // 0 = Sunday
export const weekStartKey = (k) => toKey(startOfWeek(fromKey(k), { weekStartsOn: 1 }));
export const monthOf = (k) => k.slice(0, 7);
export const daysBetween = (a, b) => differenceInCalendarDays(fromKey(b), fromKey(a));

/** Every date key from `from` to `to`, inclusive. */
export function rangeKeys(from, to) {
  const out = [];
  if (from > to) return out;
  for (let k = from; k <= to; k = shiftKey(k, 1)) out.push(k);
  return out;
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
