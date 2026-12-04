import { describe, it, expect } from 'vitest';
import { dayPartTheme, effectiveDefaultTheme, themeChoice } from '../themes/followDay.js';
import { prayerTimesFor } from '../lib/prayerTimes.js';
import { DEFAULT_SETTINGS } from '../config/app.js';

// A place on UTC, so the test reads the same on any machine (Dhaka's Fajr falls on the previous UTC day).
const prayer = { city: 'London', latitude: 51.5074, longitude: -0.1278, method: 'MuslimWorldLeague', madhab: 'Shafi' };
const day = new Date(2026, 11, 4, 12, 0);
const t = prayerTimesFor(day, prayer);
const at = (d, mins) => new Date(d.getTime() + mins * 60000);

describe('Theme follows the day', () => {
  it('is off by default', () => {
    expect(DEFAULT_SETTINGS.followDay).toBe(false);
    expect(effectiveDefaultTheme({ ...DEFAULT_SETTINGS, defaultTheme: 'paper' }, at(t.fajr, 30))).toBe('paper');
  });

  it('Fajr Dawn from Fajr to midday, her theme in the afternoon, Midnight after Maghrib', () => {
    expect(dayPartTheme(at(t.fajr, 5), prayer, 'botanical')).toBe('fajr');
    expect(dayPartTheme(at(t.dhuhr, -5), prayer, 'botanical')).toBe('fajr');
    expect(dayPartTheme(at(t.dhuhr, 5), prayer, 'botanical')).toBe('botanical');
    expect(dayPartTheme(at(t.maghrib, -5), prayer, 'botanical')).toBe('botanical');
    expect(dayPartTheme(at(t.maghrib, 5), prayer, 'botanical')).toBe('midnight');
    expect(dayPartTheme(at(t.fajr, -30), prayer, 'botanical')).toBe('midnight');
  });

  it('a manual pick pauses it for the rest of that day only, and keeps her afternoon theme', () => {
    const s = { ...DEFAULT_SETTINGS, prayer, followDay: true, defaultTheme: 'botanical' };
    const morning = at(t.fajr, 60);
    const patch = themeChoice(s, 'oxford', morning);
    expect(patch).toEqual({ followDayPause: { date: '2026-12-04', theme: 'oxford' } });
    const paused = { ...s, ...patch };
    expect(effectiveDefaultTheme(paused, morning)).toBe('oxford');
    expect(effectiveDefaultTheme(paused, at(t.maghrib, 10))).toBe('oxford');
    const tomorrowMorning = at(morning, 24 * 60);
    expect(effectiveDefaultTheme(paused, tomorrowMorning)).toBe('fajr');
    expect(paused.defaultTheme).toBe('botanical');
  });

  it('a pick with the setting off just changes the theme', () => {
    expect(themeChoice({ ...DEFAULT_SETTINGS }, 'paper')).toEqual({ defaultTheme: 'paper' });
  });
});
