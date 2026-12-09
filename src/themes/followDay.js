// "Theme follows the day" (optional, off by default):
// Fajr Dawn from Fajr until midday (Dhuhr), her chosen day theme in the afternoon,
// Midnight Starlight Focus (or Lights Out, if she picks it as her night theme) from Maghrib
// until the next Fajr. Uses the app's own prayer times.
// A manual theme change from the top bar pauses it for the rest of that day.
import { prayerTimesFor } from '../lib/prayerTimes.js';
import { dayKey } from '../lib/dates.js';

export const NIGHT_THEMES = ['midnight', 'lightsout'];

export function dayPartTheme(now, prayer, dayTheme, nightTheme = 'midnight') {
  try {
    const t = prayerTimesFor(now, prayer);
    if (now >= t.fajr && now < t.dhuhr) return 'fajr';
    if (now >= t.dhuhr && now < t.maghrib) return dayTheme;
    return NIGHT_THEMES.includes(nightTheme) ? nightTheme : 'midnight';
  } catch {
    return dayTheme;
  }
}

/** The theme to use as "default" right now. */
export function effectiveDefaultTheme(settings, now = new Date()) {
  if (!settings.followDay) return settings.defaultTheme;
  const pause = settings.followDayPause;
  if (pause?.date === dayKey(now) && pause.theme) return pause.theme;
  return dayPartTheme(now, settings.prayer, settings.defaultTheme, settings.followDayNight);
}

/**
 * What a manual pick from the top bar saves. When the day is being followed, the pick
 * pauses it until tomorrow and leaves her chosen day theme as it was.
 */
export function themeChoice(settings, id, now = new Date()) {
  if (!settings.followDay) return { defaultTheme: id };
  return { followDayPause: { date: dayKey(now), theme: id } };
}
