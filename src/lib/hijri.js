// Hijri dates from the Umm al-Qura calendar, worked out the same way on every device.
// We don't rely on Intl's 'islamic-umalqura' calendar: some phones don't support it and
// quietly fall back to Gregorian names ("June 24, 1448 BC"). The conversion comes from
// @tabby_ai/hijri-converter (a port of the well-tested hijri-converter, 1343–1500 AH).
// Outside that range we fall back to the standard tabular Islamic calendar.
//
// `offset` is her Hijri adjustment in Settings (−1, 0 or +1 day), for when the local
// moon sighting differs from the calculated calendar. Every Hijri date goes through here.
import { gregorianToHijri } from '@tabby_ai/hijri-converter';

export const HIJRI_MONTHS = [
  'Muharram', 'Safar', "Rabi' I", "Rabi' II", 'Jumada I', 'Jumada II',
  'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah',
];

export const HIJRI_OFFSETS = [-1, 0, 1];

const shifted = (date, offset) => {
  const n = Number(offset) || 0;
  const d = new Date(date);
  if (n) d.setDate(d.getDate() + n);
  return d;
};

/** The standard tabular (arithmetic) Islamic calendar, used only outside the Umm al-Qura table. */
function tabular(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  const jd = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const month = Math.floor((24 * l) / 709);
  return { year: 30 * n + j - 30, month, day: l - Math.floor((709 * month) / 24) };
}

/** { day, month (1–12), year } for a date on her local calendar, after her adjustment. */
export function hijriParts(date = new Date(), offset = 0) {
  const d = shifted(date, offset);
  if (Number.isNaN(d.getTime())) return null;
  const g = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  try {
    const h = gregorianToHijri(g);
    return { day: h.day, month: h.month, year: h.year };
  } catch {
    return tabular(g.year, g.month, g.day);
  }
}

/** "Jumada II 24, 1448 AH" */
export function hijriLabel(date = new Date(), offset = 0) {
  const h = hijriParts(date, offset);
  return h ? `${HIJRI_MONTHS[h.month - 1]} ${h.day}, ${h.year} AH` : '';
}

/** "24 Jumada II": the Hijri day and month name, with her adjustment. */
export function hijriDayMonth(date = new Date(), offset = 0) {
  const h = hijriParts(date, offset);
  return h ? `${h.day} ${HIJRI_MONTHS[h.month - 1]}` : '';
}
