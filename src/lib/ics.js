// Calendar file (.ics) for her reminders, so her phone's or computer's calendar can ring
// them even when Anchored is closed. Made on the device; nothing is uploaded.
import { cleanTime, PRAYERS } from '../store/selectors/reminders.js';
import { prayerTimesFor } from './prayerTimes.js';

const DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const PRAYER_LABEL = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const utc = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;

export function escapeIcs(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

// Lines longer than 75 octets are folded, as the calendar format asks.
function fold(line) {
  const out = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join('\r\n');
}

function event({ uid, start, rrule, title, body, stamp }) {
  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}@anchored`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    'DURATION:PT10M',
    `SUMMARY:${escapeIcs(title)}`,
  ];
  if (body) lines.push(`DESCRIPTION:${escapeIcs(body)}`);
  if (rrule) lines.push(`RRULE:${rrule}`);
  lines.push('TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeIcs(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  return lines;
}

/**
 * Builds the calendar file. Her own reminders repeat as they do in Anchored (in the
 * calendar's own time zone). With `prayerDays`, the five prayers for that many days ahead
 * are added at their worked-out times (minus her lead minutes).
 */
export function buildIcs({ reminders = [], settings = {}, now = new Date(), prayerDays = 0 }) {
  const stamp = utc(now);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Anchored//Reminders//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Anchored reminders'];
  for (const r of reminders) {
    const time = cleanTime(r.time);
    if (!time || r.deletedAt || r.enabled === false) continue;
    const [h, m] = time.split(':');
    let first = new Date(now);
    let rrule = 'FREQ=DAILY';
    if (r.repeat === 'once') {
      if (!r.date) continue;
      first = new Date(`${r.date}T00:00:00`);
      rrule = null;
    } else if (r.repeat === 'days') {
      if (!r.days?.length) continue;
      rrule = `FREQ=WEEKLY;BYDAY=${[...r.days].sort().map((d) => DAY_CODES[d]).join(',')}`;
    }
    lines.push(...event({ uid: r.id, start: `${ymd(first)}T${h}${m}00`, rrule, title: r.title || 'A gentle reminder', body: r.note, stamp }));
  }
  if (prayerDays > 0 && settings.prayer) {
    const lead = Math.max(0, Number(settings.reminders?.prayerLeadMinutes) || 0);
    for (let i = 0; i < prayerDays; i++) {
      const day = new Date(now);
      day.setDate(day.getDate() + i);
      let times;
      try {
        times = prayerTimesFor(day, settings.prayer);
      } catch {
        break;
      }
      for (const p of PRAYERS) {
        const t = new Date(times[p].getTime() - lead * 60000);
        lines.push(
          ...event({ uid: `prayer-${p}-${ymd(day)}`, start: utc(t), title: lead ? `${PRAYER_LABEL[p]} in ${lead} minutes` : PRAYER_LABEL[p], body: 'A moment to pause and pray.', stamp })
        );
      }
    }
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
