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

// Greetings for every kind of day: neutral to warm, never consoling. The Sanctuary holds the gentler words.
export const GREETINGS = {
  morning: [
    'Good morning{n}. Bismillah — one small step.',
    'Good morning{n}. A fresh page today.',
    "Morning{n}. What's the one thing that matters today?",
    "Good morning{n}. Let's make today a good one.",
    'Rise and shine{n}. The day is yours to shape.',
    'Good morning{n}. Start where you are.',
    'Good morning{n}. Ready when you are.',
  ],
  afternoon: [
    "Good afternoon{n}. How's the day going?",
    'Good afternoon{n}. Keep the momentum going.',
    'Afternoon{n}. A good moment for the next small thing.',
    'Good afternoon{n}. Water, a stretch, and on we go.',
    "Hello{n}. What's next on the list?",
    'Good afternoon{n}. Plenty of day left to enjoy.',
    'Good afternoon{n}. Nice to see you here.',
  ],
  evening: [
    'Good evening{n}. Time to soften the day.',
    'Good evening{n}. What went well today?',
    'Evening{n}. Wind down at your own pace.',
    'Good evening{n}. Enjoy the quiet hours.',
    'Good evening{n}. A good time to tie up loose ends.',
  ],
  late: [
    "It's late, love. The work will still be there tomorrow.",
    "It's late{n}. Sleep is part of the plan.",
    'Late night{n}. Tomorrow will thank you for resting.',
  ],
  gentle: ['Gently today{n}. The floor version counts.', 'An easy pace today{n}. Small still counts.'],
};

/** Which set of greetings fits this moment. */
export function greetingPeriod(date = new Date(), { clockedOut = false, lowEnergy = false } = {}) {
  const h = date.getHours();
  if (clockedOut || h >= 23 || h < 4) return 'late';
  if (lowEnergy) return 'gentle';
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

/**
 * The greeting on top of every screen. Changes with the time of day and her day mode,
 * and rotates through a few lines: a new one each day, and another whenever `shuffle` changes.
 */
export function greeting(name, date = new Date(), { clockedOut = false, lowEnergy = false, shuffle = 0 } = {}) {
  const n = name ? `, ${name}` : '';
  const lines = GREETINGS[greetingPeriod(date, { clockedOut, lowEnergy })];
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  const i = (((day + shuffle) % lines.length) + lines.length) % lines.length;
  return lines[i].replace('{n}', n);
}
