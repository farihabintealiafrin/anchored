// Reminders: which ones ring today, which are due now, and what's coming up.
// Worked out from her `reminder` records and settings; nothing here is stored.
import { dayKey } from '../../lib/dates.js';
import { prayerTimesFor } from '../../lib/prayerTimes.js';
import { eventRemindersOn } from './calendar.js';
import { planningRemindersOn } from './planAhead.js';

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const PRAYER_LABEL = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };

/** Where a reminder about something takes her when she taps it. */
export const ABOUT_ROUTES = { habit: '/goals/habits', course: '/mind/courses', opportunity: '/mind/opportunities', task: '/today', faith: '/faith', mentor: '/mind/mentors', none: '/' };

/** Quick ideas she can add with one tap (and then change). */
export const REMINDER_IDEAS = [
  { title: 'Surah Al-Kahf and salawat', time: '10:00', repeat: 'days', days: [5], about: { kind: 'faith' } },
  { title: 'Morning adhkar', time: '06:30', repeat: 'daily', about: { kind: 'faith' } },
  { title: '15 minutes on a course', time: '17:00', repeat: 'days', days: [0, 1, 2, 3, 4], about: { kind: 'course' } },
  { title: 'A gentle look at today’s habits', time: '20:00', repeat: 'daily', about: { kind: 'habit' } },
  { title: 'Water and a stretch', time: '15:00', repeat: 'daily', about: { kind: 'none' } },
];

export function cleanTime(t) {
  const m = String(t || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? `${String(h).padStart(2, '0')}:${m[2]}` : null;
}

function at(date, hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(date);
  d.setHours(h, m, 0, 0);
  return d;
}

/** True when a reminder rings on `date`. */
export function occursOn(r, date) {
  if (!r || r.deletedAt || r.enabled === false || !cleanTime(r.time)) return false;
  if (r.repeat === 'once') return r.date === dayKey(date);
  if (r.repeat === 'days') return Array.isArray(r.days) && r.days.includes(date.getDay());
  return true; // daily
}

export function repeatLabel(r) {
  if (r.repeat === 'once') return r.date ? `Once, on ${r.date}` : 'Once';
  if (r.repeat === 'days') {
    const d = [...(r.days || [])].sort();
    if (d.length === 7) return 'Every day';
    if (d.join() === '0,1,2,3,4') return 'Sun–Thu';
    if (d.join() === '1,2,3,4,5') return 'Mon–Fri';
    return d.length ? d.map((i) => WEEKDAYS[i]).join(', ') : 'No days chosen';
  }
  return 'Every day';
}

function aboutName(collections, about) {
  if (!about?.id) return '';
  const col = { habit: 'habit', course: 'course', task: 'task' }[about.kind];
  const rec = col && collections?.[col]?.[about.id];
  return rec && !rec.deletedAt ? rec.name || rec.title || '' : '';
}

/**
 * Every reminder that rings on `date`, earliest first:
 * her own reminders, plus prayer and clock-out notes when she turned them on.
 * Each has a stable `key` (so it rings once per day per device) and a `route`.
 */
export function remindersOn(collections, settings, date = new Date()) {
  const out = [];
  const day = dayKey(date);
  for (const r of Object.values(collections?.reminder || {})) {
    if (!occursOn(r, date)) continue;
    const name = aboutName(collections, r.about);
    out.push({
      key: `${r.id}:${day}`,
      id: r.id,
      at: at(date, cleanTime(r.time)),
      title: r.title || name || 'A gentle reminder',
      body: [name && name !== r.title ? name : '', r.note || ''].filter(Boolean).join(' · '),
      route: ABOUT_ROUTES[r.about?.kind] || '/',
      kind: 'own',
    });
  }
  // Mentor follow-ups she asked to be reminded of: worked out from the mentor record itself,
  // so nothing extra is stored and closed-app push picks them up too.
  for (const m of Object.values(collections?.mentor || {})) {
    if (m.deletedAt || m.archived || !m.followupReminder || m.nextFollowup !== day) continue;
    out.push({
      key: `mentor:${m.id}:${day}`,
      id: m.id,
      at: at(date, cleanTime(m.followupTime) || '09:00'),
      title: `Follow up with ${m.name || 'your mentor'}`,
      body: m.followupNote || m.roleAffiliation || 'A short, warm note is enough.',
      route: ABOUT_ROUTES.mentor,
      kind: 'mentor',
    });
  }
  // Calendar events ring before they start, at the times she chose (src/store/selectors/calendar.js).
  out.push(...eventRemindersOn(collections, date));
  // Planning nudges (tomorrow, the week, the month), from her settings: nothing stored.
  out.push(...planningRemindersOn(settings, date));
  const opts = settings?.reminders || {};
  if (opts.prayers && settings?.prayer) {
    try {
      const times = prayerTimesFor(date, settings.prayer);
      const lead = Math.max(0, Number(opts.prayerLeadMinutes) || 0);
      for (const p of PRAYERS) {
        const t = new Date(times[p].getTime() - lead * 60000);
        out.push({
          key: `prayer:${p}:${day}`,
          at: t,
          title: lead ? `${PRAYER_LABEL[p]} in ${lead} minutes` : `Time for ${PRAYER_LABEL[p]}`,
          body: 'A moment to pause and pray.',
          route: '/faith',
          kind: 'prayer',
        });
      }
    } catch {
      /* no prayer times without a location */
    }
  }
  if (opts.clockOut && cleanTime(settings?.clockOutTime)) {
    const t = new Date(at(date, cleanTime(settings.clockOutTime)).getTime() - 30 * 60000);
    out.push({ key: `clockout:${day}`, at: t, title: 'Winding down soon', body: 'Clock-out is in 30 minutes.', route: '/today', kind: 'clockout' });
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * Reminders whose time has come and that haven't rung yet on this device.
 * A reminder more than `graceMinutes` late is skipped quietly (the app was closed then).
 */
export function dueReminders(collections, settings, now = new Date(), rung = new Set(), graceMinutes = 10) {
  return remindersOn(collections, settings, now).filter((r) => r.at <= now && now - r.at <= graceMinutes * 60000 && !rung.has(r.key));
}

/** What's still to come today and tomorrow, for the "Coming up" list. */
export function upcomingReminders(collections, settings, now = new Date(), limit = 6) {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return [...remindersOn(collections, settings, now), ...remindersOn(collections, settings, tomorrow)].filter((r) => r.at > now).slice(0, limit);
}

/** Her own reminders, ordered by time of day. */
export function reminderList(collections) {
  return Object.values(collections?.reminder || {})
    .filter((r) => !r.deletedAt)
    .sort((a, b) => String(cleanTime(a.time)).localeCompare(String(cleanTime(b.time))) || String(a.createdAt).localeCompare(String(b.createdAt)));
}

/**
 * The next `days` days of reminder times, as rows for the closed-app push timer
 * (Supabase table `push_schedule`). Only times still to come are included.
 */
export function pushScheduleRows(collections, settings, now = new Date(), days = 14) {
  const rows = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    for (const r of remindersOn(collections, settings, d)) {
      if (r.at <= now) continue;
      rows.push({ key: r.key, fire_at: r.at.toISOString(), title: r.title, body: r.body || null, route: r.route || '/' });
    }
  }
  return rows;
}
