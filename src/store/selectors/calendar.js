// Calendar & meetings: her `event` records, plus the dates that already live in other rooms
// (application deadlines, exam dates, decision reviews…), shown once, where they live.
// Countdowns, month grids, agendas and reminder times are all worked out here; nothing is stored.
import { isLive } from '../records.js';
import { dayKey } from '../../lib/dates.js';
import { daysBetween, shiftKey, fromKey } from '../../lib/days.js';
import { upcomingDeadlines } from './today.js';
import { cleanTime } from './reminders.js';
import { eventOccurrences, isRepeating, repeatsOf } from './eventDates.js';

export { REPEATS, repeatLabelOf, isRepeating, isDoneOn, datesOf, eventOccurrences } from './eventDates.js';

/**
 * The four kinds of event. Each has a shape as well as a colour token, so the kinds stay
 * easy to tell apart in every theme, including the greys-only Lights Out.
 */
export const EVENT_CATEGORIES = [
  { id: 'Meeting', shape: 'circle', tone: 'accent', icon: 'Users' },
  { id: 'Deadline', shape: 'diamond', tone: 'accent2', icon: 'Hourglass' },
  { id: 'Exam', shape: 'square', tone: 'ink', icon: 'GraduationCap' },
  { id: 'Personal', shape: 'ring', tone: 'muted', icon: 'Heart' },
];
export const categoryOf = (id) => EVENT_CATEGORIES.find((c) => c.id === id) || EVENT_CATEGORIES[3];

/** How long before an event its reminders can ring. */
export const REMINDER_OFFSETS = [
  { id: '0', label: 'At the start', minutes: 0 },
  { id: '15m', label: '15 min before', minutes: 15 },
  { id: '1h', label: '1 hour before', minutes: 60 },
  { id: '1d', label: '1 day before', minutes: 1440 },
  { id: '1w', label: '1 week before', minutes: 10080 },
];

export const DEFAULT_OFFSETS = { Meeting: ['1d', '1h'], Deadline: ['1w', '1d'], Exam: ['1w', '1d'], Personal: ['1h'] };

/** All-day events ring at gentle hours instead of midnight. */
export const ALL_DAY_DAY_OF = '08:00';
export const ALL_DAY_BEFORE = '09:00';

// Where each other-room date opens when she taps it on the calendar.
export const SOURCE_INFO = {
  application: { label: 'Application', to: '/mind/applications', category: 'Deadline' },
  programme: { label: "Master's Compass", to: '/mind/compass', category: 'Deadline' },
  testPlan: { label: 'Prep & tests', to: '/mind', category: 'Exam' },
  decision: { label: 'Decision Desk', to: '/courage/decisions', category: 'Personal' },
  lifeDirection: { label: 'Life directions', to: '/courage/directions', category: 'Personal' },
  mentor: { label: 'Mentors', to: '/mind/mentors', category: 'Meeting' },
  opportunity: { label: 'Opportunities', to: '/mind/opportunities', category: 'Deadline' },
  opportunityStep: { label: 'Opportunities', to: '/mind/opportunities', category: 'Personal' },
};

const at = (key, hhmm) => {
  const d = fromKey(key);
  const [h, m] = hhmm.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
};

const validDate = (k) => /^\d{4}-\d{2}-\d{2}$/.test(String(k || ''));

export const isAllDay = (e) => !cleanTime(e?.startTime);

/** When an event starts (all-day events: the start of that day). */
export function eventStart(e) {
  return at(e.date, cleanTime(e.startTime) || '00:00');
}

/** When it ends: its end time, else an hour after the start, else the end of the day. */
export function eventEnd(e) {
  if (isAllDay(e)) return at(e.date, '23:59');
  const end = cleanTime(e.endTime);
  if (end && end > cleanTime(e.startTime)) return at(e.date, end);
  return new Date(eventStart(e).getTime() + 60 * 60000);
}

/** Her events that are live and have a real date, earliest first. */
export function eventList(collections) {
  return Object.values(collections?.event || {})
    .filter((e) => isLive(e) && validDate(e.date))
    .sort((a, b) => eventStart(a) - eventStart(b) || String(a.title).localeCompare(String(b.title)));
}

/** The reminder offsets an event uses (her choice, else the kind's default). */
export function offsetsOf(e) {
  const list = Array.isArray(e.reminderOffsets) ? e.reminderOffsets : DEFAULT_OFFSETS[categoryOf(e.category).id];
  return list.filter((id) => REMINDER_OFFSETS.some((o) => o.id === id));
}

/** When one of an event's reminders rings. All-day: 8 am on the day, or 9 am the days before. */
export function offsetFireTime(e, offsetId) {
  const off = REMINDER_OFFSETS.find((o) => o.id === offsetId);
  if (!off) return null;
  if (isAllDay(e)) {
    if (off.minutes < 1440) return at(e.date, ALL_DAY_DAY_OF);
    return at(shiftKey(e.date, -Math.round(off.minutes / 1440)), ALL_DAY_BEFORE);
  }
  return new Date(eventStart(e).getTime() - off.minutes * 60000);
}

function reminderTitle(e, offsetId) {
  const name = e.title || 'Your event';
  if (isAllDay(e)) {
    if (offsetId === '1w') return `In a week: ${name}`;
    if (offsetId === '1d') return `Tomorrow: ${name}`;
    return `Today: ${name}`;
  }
  return { 0: `Starting now: ${name}`, '15m': `In 15 minutes: ${name}`, '1h': `In an hour: ${name}`, '1d': `Tomorrow: ${name}`, '1w': `In a week: ${name}` }[offsetId];
}

/**
 * Event reminders that ring on `date`, in the same shape as remindersOn() uses, so they ring
 * in the app, as device notifications and through closed-app push with no extra code.
 * The key carries the event's date and time, so moving an event lets it ring again.
 */
export function eventRemindersOn(collections, date = new Date()) {
  const day = dayKey(date);
  const out = [];
  // Reminders reach at most a week ahead, so only the next 8 days of events can ring today.
  for (const e of eventOccurrences(collections, day, shiftKey(day, 8))) {
    if (e.done || !validDate(e.date)) continue;
    const seen = new Set();
    for (const id of offsetsOf(e)) {
      const t = offsetFireTime(e, id);
      if (!t || dayKey(t) !== day) continue;
      const stamp = t.getTime();
      if (seen.has(stamp)) continue; // all-day "at the start", 15 min and 1 hour all ring once
      seen.add(stamp);
      const when = isAllDay(e) ? '' : `${cleanTime(e.startTime)}`;
      out.push({
        key: `event:${e.id}:${id}:${e.date}T${when}`,
        id: e.id,
        at: t,
        title: reminderTitle(e, id),
        body: [e.location || '', e.meetingLink ? 'Meeting link is in Anchored.' : ''].filter(Boolean).join(' · '),
        route: '/calendar',
        kind: 'event',
      });
    }
  }
  return out;
}

/** A gentle countdown: "Now", "In 25 min", "In 3 hours", "Today", "Tomorrow", "In 7 days", "Passed". */
export function countdown(e, now = new Date()) {
  const today = dayKey(now);
  if (e.done) return 'Done';
  if (eventEnd(e) < now) return 'Passed';
  const start = eventStart(e);
  if (!isAllDay(e) && start <= now) return 'Now';
  const days = daysBetween(today, e.date);
  if (days === 0) {
    if (isAllDay(e)) return 'Today';
    const mins = Math.round((start - now) / 60000);
    if (mins < 60) return `In ${Math.max(1, mins)} min`;
    const h = Math.round(mins / 60);
    return `In ${h} hour${h === 1 ? '' : 's'}`;
  }
  if (days === 1) return 'Tomorrow';
  if (days < 14) return `In ${days} days`;
  if (days < 60) return `In ${Math.round(days / 7)} weeks`;
  return `In ${Math.round(days / 30)} months`;
}

/**
 * Upcoming (not done, not over) and past (done or over), for the agenda. A repeating event
 * shows once, at its next date, so a weekly call doesn't fill the whole list.
 */
export function agenda(collections, now = new Date()) {
  const today = dayKey(now);
  const upcoming = [];
  const past = [];
  for (const e of eventList(collections)) {
    if (!isRepeating(e)) {
      (e.done || eventEnd(e) < now ? past : upcoming).push(e);
      continue;
    }
    const next = eventOccurrences({ event: { [e.id]: e } }, today, shiftKey(today, 400)).find((o) => !o.done && eventEnd(o) >= now);
    if (next) upcoming.push(next);
    else past.push(e);
  }
  upcoming.sort((a, b) => eventStart(a) - eventStart(b));
  return { upcoming, past: past.reverse() };
}

/** The 42 days (6 weeks) of a month grid, starting on `weekStartsOn` (0 = Sunday). */
export function monthGrid(month, weekStartsOn = 0) {
  const first = `${month}-01`;
  const lead = (fromKey(first).getDay() - weekStartsOn + 7) % 7;
  const start = shiftKey(first, -lead);
  return Array.from({ length: 42 }, (_, i) => {
    const key = shiftKey(start, i);
    return { key, inMonth: key.startsWith(month), day: Number(key.slice(8)) };
  });
}

/**
 * Everything on each day from `from` to `to` (YYYY-MM-DD, inclusive): her events, and the
 * dates other rooms keep, read through upcomingDeadlines so each date lives in one place only.
 */
export function itemsByDay(collections, from, to) {
  const map = {};
  const add = (key, item) => (map[key] ||= []).push(item);
  for (const e of eventOccurrences(collections, from, to)) {
    add(e.date, { kind: 'event', id: `${e.id}:${e.date}`, title: e.title || 'Untitled', category: categoryOf(e.category).id, event: e });
  }
  const span = Math.max(0, daysBetween(from, to));
  for (const d of upcomingDeadlines(collections, from, span)) {
    if (d.source === 'event') continue;
    const info = SOURCE_INFO[d.source] || { label: 'Elsewhere in Anchored', to: '/', category: 'Deadline' };
    add(shiftKey(from, d.days), { kind: 'linked', id: d.id, title: d.title, category: info.category, from: info.label, to: d.to || info.to });
  }
  for (const list of Object.values(map)) {
    list.sort((a, b) => (a.event && !isAllDay(a.event) ? eventStart(a.event).getTime() : 0) - (b.event && !isAllDay(b.event) ? eventStart(b.event).getTime() : 0));
  }
  return map;
}

/** Today's events, for Home and Today. */
export function eventsToday(collections, now = new Date()) {
  const today = dayKey(now);
  return eventOccurrences(collections, today, today);
}

const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const ymd = (k) => k.replace(/-/g, '');

/** The repeat rule other calendars understand (RFC 5545), or '' for a one-off event. */
export function rruleOf(e) {
  const r = repeatsOf(e);
  if (r === 'none') return '';
  const base = { weekly: 'FREQ=WEEKLY', biweekly: 'FREQ=WEEKLY;INTERVAL=2', monthly: 'FREQ=MONTHLY' }[r];
  return validDate(e.repeatUntil) ? `${base};UNTIL=${ymd(e.repeatUntil)}${isAllDay(e) ? '' : 'T235959Z'}` : base;
}

/**
 * A Google Calendar "add event" link, filled in. Only the title, time, place and meeting link
 * go in; her prep notes stay in Anchored. Nothing is sent until she taps it.
 */
export function googleCalendarUrl(e, timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const dates = isAllDay(e) ? `${ymd(e.date)}/${ymd(shiftKey(e.date, 1))}` : `${stamp(eventStart(e))}/${stamp(eventEnd(e))}`;
  const details = [e.meetingLink ? `Join: ${e.meetingLink}` : '', `${e.category || 'Event'} · added from Anchored`].filter(Boolean).join('\n');
  const params = new URLSearchParams({ action: 'TEMPLATE', text: e.title || 'Event', dates, details });
  if (e.location || e.meetingLink) params.set('location', e.location || e.meetingLink);
  if (!isAllDay(e) && timeZone) params.set('ctz', timeZone);
  if (rruleOf(e)) params.set('recur', `RRULE:${rruleOf(e)}`);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Only http(s) links open, so a pasted "javascript:" can never run. */
export function safeLink(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  const withScheme = /^[a-z]+:/i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}
