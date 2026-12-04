// Offline prayer times with the adhan library. Defaults: Dhaka, Karachi method, Hanafi Asr.
import { Coordinates, CalculationMethod, PrayerTimes, Madhab, Prayer } from 'adhan';

const NAMES = {
  [Prayer.Fajr]: 'Fajr',
  [Prayer.Dhuhr]: 'Dhuhr',
  [Prayer.Asr]: 'Asr',
  [Prayer.Maghrib]: 'Maghrib',
  [Prayer.Isha]: 'Isha',
};

export const METHODS = [
  'Karachi', 'MuslimWorldLeague', 'Egyptian', 'UmmAlQura', 'Dubai', 'Qatar', 'Kuwait',
  'MoonsightingCommittee', 'Singapore', 'Turkey', 'Tehran', 'NorthAmerica',
];

function params(prayer) {
  const make = CalculationMethod[prayer?.method] || CalculationMethod.Karachi;
  const p = make();
  p.madhab = prayer?.madhab === 'Shafi' ? Madhab.Shafi : Madhab.Hanafi;
  return p;
}

export function prayerTimesFor(date, prayer) {
  const coords = new Coordinates(Number(prayer.latitude), Number(prayer.longitude));
  return new PrayerTimes(coords, date, params(prayer));
}

/** The next of the five prayers from `now`, rolling over to tomorrow's Fajr after Isha. */
export function nextPrayer(prayer, now = new Date()) {
  try {
    const today = prayerTimesFor(now, prayer);
    const next = today.nextPrayer(now);
    if (next !== Prayer.None && NAMES[next]) {
      return { name: NAMES[next], time: today.timeForPrayer(next) };
    }
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const t = prayerTimesFor(tomorrow, prayer);
    return { name: 'Fajr', time: t.fajr };
  } catch {
    return null;
  }
}
