import { format } from 'date-fns';

/** Local date as YYYY-MM-DD (the key for a day's log). */
export function dayKey(date = new Date()) {
  return format(date, 'yyyy-MM-dd');
}

export function gregorianLabel(date = new Date()) {
  return format(date, 'EEEE, d MMMM yyyy');
}

/** "09:30 PM"-style time from "21:30". */
export function timeLabel(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return format(d, 'h:mm a');
}

/** Minutes from now until today's HH:MM (negative if it has passed). */
export function minutesUntil(hhmm, now = new Date()) {
  const [h, m] = String(hhmm).split(':').map(Number);
  const t = new Date(now);
  t.setHours(h, m, 0, 0);
  return Math.round((t - now) / 60000);
}

/** "in 2 h 5 min" / "in 12 min" */
export function countdownLabel(ms) {
  const mins = Math.max(0, Math.round(ms / 60000));
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `in ${h} h ${m} min` : `in ${h} h`;
}

/** Gentle "6 days ago" for the backup reminder. */
export function daysAgo(iso, now = new Date()) {
  if (!iso) return null;
  return Math.floor((now - new Date(iso)) / 86400000);
}

/**
 * The greeting on top of every screen. Changes with the time of day
 * (and later, in Phase 2, with her day mode).
 */
export function greeting(name, date = new Date(), { clockedOut = false, lowEnergy = false } = {}) {
  const n = name ? `, ${name}` : '';
  const h = date.getHours();
  if (clockedOut || h >= 23 || h < 4) return `It's late, love. The work will still be there tomorrow.`;
  if (lowEnergy) return `Gently today${n}. The floor version counts.`;
  if (h < 12) return `Good morning${n}. Bismillah — one small step.`;
  if (h < 17) return `Good afternoon${n}. You're doing better than you think.`;
  return `Good evening${n}. Time to soften the day.`;
}
