import { describe, it, expect } from 'vitest';
import { resolveTheme, THEME_IDS } from '../themes/themes.js';
import { ROOMS } from '../config/rooms.js';
import { buildCsp } from '../config/csp.js';
import { greeting, GREETINGS } from '../lib/dates.js';
import { nextPrayer } from '../lib/prayerTimes.js';
import { DEFAULT_SETTINGS } from '../config/app.js';

const room = (id) => ROOMS.find((r) => r.id === id);

describe('themes and shell helpers', () => {
  it('has seven themes, including Lights Out', () => {
    expect(THEME_IDS).toHaveLength(7);
    expect(THEME_IDS).toContain('lightsout');
  });

  it('Courage is always Crimson & Gold; Faith opens in Fajr Dawn by default', () => {
    const settings = { defaultTheme: 'paper', themePerRoom: { faith: 'fajr', courage: 'paper' } };
    expect(resolveTheme({ room: room('courage'), settings })).toBe('crimson');
    expect(resolveTheme({ room: room('faith'), settings })).toBe('fajr');
    expect(resolveTheme({ room: room('today'), settings })).toBe('paper');
    expect(resolveTheme({ room: room('faith'), settings: { defaultTheme: 'paper', themePerRoom: { faith: '' } } })).toBe('paper');
  });

  it('CSP allows only this site, Supabase, Google Fonts and Open Library (covers and cover search)', () => {
    const csp = buildCsp('https://abc.supabase.co');
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain('connect-src \'self\' https://openlibrary.org https://abc.supabase.co wss://abc.supabase.co');
    expect(csp).toContain('https://covers.openlibrary.org');
    expect(buildCsp(undefined)).toContain("connect-src 'self'");
  });

  it('greets gently by time of day', () => {
    expect(greeting('Fariha', new Date('2026-01-01T08:00:00'))).toMatch(/morning, Fariha\.|Rise and shine, Fariha\./);
    expect(GREETINGS.late.map((l) => l.replace('{n}', ', Fariha'))).toContain(greeting('Fariha', new Date('2026-01-01T23:30:00')));
    // It rotates: shuffling walks through every afternoon line, none of them consoling.
    const seen = new Set(GREETINGS.afternoon.map((_, i) => greeting('Fariha', new Date('2026-01-01T14:00:00'), { shuffle: i })));
    expect(seen.size).toBe(GREETINGS.afternoon.length);
    expect([...seen].join(' ')).not.toMatch(/better than you think/);
  });

  it('works out the next prayer offline, rolling over to Fajr after Isha', () => {
    const p = nextPrayer(DEFAULT_SETTINGS.prayer, new Date('2026-01-01T23:59:00+06:00'));
    expect(p.name).toBe('Fajr');
    expect(p.time > new Date('2026-01-01T23:59:00+06:00')).toBe(true);
  });
});
