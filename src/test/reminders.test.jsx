import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import { useStore } from '../store/index.js';
import { occursOn, remindersOn, dueReminders, upcomingReminders, repeatLabel, cleanTime, pushScheduleRows } from '../store/selectors/reminders.js';
import { buildIcs } from '../lib/ics.js';
import { DEFAULT_SETTINGS } from '../config/app.js';
import { settingsFrom } from '../store/selectors/core.js';
import { isStandalone } from '../lib/install.js';
import Reminders from '../rooms/settings/Reminders.jsx';
import InstallApp from '../rooms/settings/InstallApp.jsx';
import { fillSetupSql } from '../rooms/settings/PushSetup.jsx';

const FRI = new Date(2026, 11, 11, 9, 0); // a Friday
const rem = (over) => ({ id: 'r1', title: 'Kahf', time: '10:00', repeat: 'daily', enabled: true, ...over });

describe('when reminders ring', () => {
  it('handles daily, chosen days, once and resting', () => {
    expect(occursOn(rem(), FRI)).toBe(true);
    expect(occursOn(rem({ repeat: 'days', days: [5] }), FRI)).toBe(true);
    expect(occursOn(rem({ repeat: 'days', days: [1] }), FRI)).toBe(false);
    expect(occursOn(rem({ repeat: 'once', date: '2026-12-11' }), FRI)).toBe(true);
    expect(occursOn(rem({ repeat: 'once', date: '2026-12-12' }), FRI)).toBe(false);
    expect(occursOn(rem({ enabled: false }), FRI)).toBe(false);
    expect(occursOn(rem({ time: 'nope' }), FRI)).toBe(false);
  });

  it('labels repeats kindly', () => {
    expect(repeatLabel(rem({ repeat: 'days', days: [0, 1, 2, 3, 4] }))).toBe('Sun–Thu');
    expect(repeatLabel(rem({ repeat: 'days', days: [5] }))).toBe('Fri');
    expect(cleanTime('7:05')).toBe('07:05');
  });

  it('adds prayer and clock-out notes only when she turns them on', () => {
    const c = { reminder: { r1: rem() } };
    expect(remindersOn(c, DEFAULT_SETTINGS, FRI)).toHaveLength(1);
    const on = { ...DEFAULT_SETTINGS, reminders: { ...DEFAULT_SETTINGS.reminders, prayers: true, prayerLeadMinutes: 10, clockOut: true } };
    const list = remindersOn(c, on, FRI);
    expect(list.filter((r) => r.kind === 'prayer')).toHaveLength(5);
    expect(list.find((r) => r.kind === 'prayer').title).toMatch(/Fajr in 10 minutes/);
    expect(list.find((r) => r.kind === 'clockout').at.getHours()).toBe(21); // 21:30 − 30 min
    expect(list.map((r) => r.at.getTime())).toEqual([...list.map((r) => r.at.getTime())].sort((a, b) => a - b));
  });

  it('rings once, and skips ones long past (the app was closed then)', () => {
    const c = { reminder: { r1: rem() } };
    const t = new Date(2026, 11, 11, 10, 3);
    const due = dueReminders(c, DEFAULT_SETTINGS, t);
    expect(due).toHaveLength(1);
    expect(dueReminders(c, DEFAULT_SETTINGS, t, new Set([due[0].key]))).toHaveLength(0);
    expect(dueReminders(c, DEFAULT_SETTINGS, new Date(2026, 11, 11, 11, 0))).toHaveLength(0);
    expect(dueReminders(c, DEFAULT_SETTINGS, new Date(2026, 11, 11, 9, 59))).toHaveLength(0);
  });

  it('shows what is coming up today and tomorrow', () => {
    const c = { reminder: { r1: rem() } };
    const up = upcomingReminders(c, DEFAULT_SETTINGS, new Date(2026, 11, 11, 11, 0));
    expect(up[0].at.getDate()).toBe(12);
  });

  it('keeps reminder settings when only some are saved', () => {
    const s = settingsFrom({ x: { id: 'x', reminders: { prayers: true } } });
    expect(s.reminders).toMatchObject({ prayers: true, prayerLeadMinutes: 10, notify: false });
    expect(s.news.perDay).toBe(5);
  });
});

describe('closed-app push', () => {
  it('lists the next two weeks of times still to come', () => {
    const c = { reminder: { r1: rem(), r2: rem({ id: 'r2', repeat: 'days', days: [5] }) } };
    const rows = pushScheduleRows(c, DEFAULT_SETTINGS, new Date(2026, 11, 11, 11, 0), 14);
    expect(rows).toHaveLength(13 + 1); // daily from tomorrow, and next Friday (today's has passed)
    expect(rows.every((r) => Date.parse(r.fire_at) > new Date(2026, 11, 11, 11, 0).getTime())).toBe(true);
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
    expect(rows[0]).toMatchObject({ title: 'Kahf', route: '/' });
  });

  const sql = readFileSync('supabase/push.sql', 'utf8');
  const fn = readFileSync('supabase/functions/anchored-push/index.ts', 'utf8');

  it('guards every table with her own rows and two-step sign-in', () => {
    for (const t of ['push_subscription', 'push_schedule']) {
      expect(sql).toMatch(new RegExp(`alter table public.${t} enable row level security`));
      expect(sql).toMatch(new RegExp(`on public.${t} for all[\\s\\S]*?user_id = \\(select auth.uid\\(\\)\\) and \\(select auth.jwt\\(\\) ->> 'aal'\\) = 'aal2'`));
    }
    expect(sql).toMatch(/revoke all on public.push_config from anon, authenticated/);
  });

  it('never uses a secret Supabase key', () => {
    expect(fn).not.toMatch(/SERVICE_ROLE|SECRET_KEYS|sb_secret/);
    expect(sql).not.toMatch(/service_role|secret_key/);
    expect(fn).toMatch(/SUPABASE_PUBLISHABLE_KEYS/);
  });

  it('fills her project address into the setup SQL', () => {
    expect(fillSetupSql(sql, 'https://abcd.supabase.co')).toContain("url := 'https://abcd.supabase.co/functions/v1/anchored-push'");
  });

  it('the service worker shows pushes, or hands them to the open app', () => {
    const sw = readFileSync('public/sw-notify.js', 'utf8');
    expect(sw).toMatch(/addEventListener\('push'/);
    expect(sw).toMatch(/anchored-reminder/);
  });
});

describe('calendar file', () => {
  it('repeats like in Anchored and can carry a month of prayer times', () => {
    const ics = buildIcs({
      reminders: [rem(), rem({ id: 'r2', title: 'Fri, Kahf; salawat', repeat: 'days', days: [5] }), rem({ id: 'r3', repeat: 'once', date: '2026-12-20' }), rem({ id: 'r4', enabled: false })],
      settings: DEFAULT_SETTINGS,
      now: FRI,
      prayerDays: 2,
    });
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=FR');
    expect(ics).toContain('DTSTART:20261220T100000');
    expect(ics).toContain('SUMMARY:Fri\\, Kahf\\; salawat');
    expect(ics).not.toContain('r4@anchored');
    expect(ics.match(/UID:prayer-/g)).toHaveLength(10);
    expect(ics.split('\r\n').every((l) => l.length <= 75)).toBe(true);
  });
});

describe('installing and notifications', () => {
  it('the app manifest is ready for desktop install, and taps on notifications open Anchored', () => {
    const cfg = readFileSync('vite.config.js', 'utf8');
    expect(cfg).toMatch(/display: 'standalone'/);
    expect(cfg).toMatch(/shortcuts:/);
    expect(cfg).toMatch(/importScripts: \['sw-notify.js'\]/);
    expect(readFileSync('public/sw-notify.js', 'utf8')).toMatch(/notificationclick/);
  });

  it('knows when it is running in a browser tab', () => {
    expect(isStandalone()).toBe(false);
  });

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 11, 9, 0));
    await useStore.getState().init('reminder-user');
  });

  it('adds a reminder from an idea, and shows install steps', async () => {
    render(
      <MemoryRouter>
        <Reminders />
        <InstallApp />
      </MemoryRouter>
    );
    expect(screen.getByText(/Nothing here yet/)).toBeTruthy();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Surah Al-Kahf and salawat' })));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add reminder' })));
    const list = Object.values(useStore.getState().collections.reminder);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ title: 'Surah Al-Kahf and salawat', repeat: 'days', days: [5], time: '10:00' });
    expect(screen.getByText('Fri')).toBeTruthy();
    expect(screen.getByText(/Pin to taskbar/)).toBeTruthy();
    expect(screen.getByText(/Push reminders \(even when Anchored is closed\)/i)).toBeTruthy();
  });
});
