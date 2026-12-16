import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics, seedChosen } from '../store/seed.js';
import { SURAHS, juzOf, quranComUrl } from '../data/quran.js';
import { DUAS } from '../data/seed/duas.js';
import { DHIKR_PRESETS } from '../data/seed/dhikrPresets.js';
import { hijriParts, hijriLabel } from '../lib/hijri.js';
import { shiftKey, rangeKeys } from '../lib/days.js';
import { dayKey } from '../lib/dates.js';
import {
  sunnahFor, fastTypeFor, khatmProgress, pagesPerWeek, isFridayWindow, fridayKeyFor, dhikrStepIndex, dhikrHistory, prayersOn,
} from '../store/selectors/faith.js';
import { buildHabitContext, levelOn, streaks } from '../store/selectors/habits.js';
import { useFocus } from '../components/shell/focusStore.js';
import Faith from '../rooms/faith/Faith.jsx';
import DayModeSwitcher from '../rooms/today/DayModeSwitcher.jsx';

/** Opens a fold-away section by its title (a no-op when it is already open). */
const openFold = (title) => {
  const b = screen.getByRole('button', { name: new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') });
  if (b.getAttribute('aria-expanded') === 'false') fireEvent.click(b);
};

const coll = (rows) => Object.fromEntries(rows.map((r, i) => [r.id || `r${i}`, { id: `r${i}`, deletedAt: null, createdAt: `2026-01-01T00:00:0${i % 10}Z`, ...r }]));

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0)); // a Friday
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await useStore.getState().init('faith-user');
  seedBasics();
  seedChosen(['quran', 'prayers']);
});

const at = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/faith/*" element={<Faith />} />
      </Routes>
    </MemoryRouter>
  );

describe("Qur'an reference data", () => {
  it('has 114 surahs and 6,236 ayahs, and finds the right juz', () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS.reduce((n, s) => n + s.ayahs, 0)).toBe(6236);
    expect(juzOf(1, 1)).toBe(1);
    expect(juzOf(2, 141)).toBe(1);
    expect(juzOf(2, 142)).toBe(2);
    expect(juzOf(18, 75)).toBe(16);
    expect(juzOf(114, 6)).toBe(30);
    expect(quranComUrl(18)).toBe('https://quran.com/18');
    expect(quranComUrl(2, 255)).toBe('https://quran.com/2/255');
  });

  it("has the five du'as the brief asks for, all marked verify", () => {
    for (const key of ['zidni', 'sharh', 'hasbunallah', 'hamm', 'istikhara']) {
      const d = DUAS.find((x) => x.seedKey === key);
      expect(d?.arabic && d.transliteration && d.meaning).toBeTruthy();
      expect(d.verify).toBe(true);
    }
    expect(DHIKR_PRESETS.find((p) => p.seedKey === 'morning').steps.length).toBeGreaterThan(0);
    expect(DHIKR_PRESETS.find((p) => p.seedKey === 'evening').steps.length).toBeGreaterThan(0);
  });
});

describe('Hijri adjustment', () => {
  it('moves the Hijri date by exactly one day either way', () => {
    const d = new Date(2026, 11, 4, 12);
    const base = hijriParts(d, 0);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    expect(hijriParts(d, 1)).toEqual(hijriParts(next, 0));
    expect(hijriLabel(d, 1)).not.toBe(hijriLabel(d, 0));
    expect(base.day).toBeGreaterThan(0);
  });

  it('shifts the white days (Ayyam al-Bid) with it', () => {
    const days = rangeKeys('2026-11-01', '2027-01-31');
    const first = days.find((k) => sunnahFor(k, 0).ayyamBid);
    expect(sunnahFor(first, 0).hijriDay).toBe(13);
    // With +1, the day before is already the 13th.
    expect(sunnahFor(shiftKey(first, -1), 1).ayyamBid).toBe(true);
  });
});

describe('sunnah fasting', () => {
  it('marks Mondays and Thursdays', () => {
    expect(sunnahFor('2026-12-07', 0).weekday).toBe('monday');
    expect(sunnahFor('2026-12-10', 0).weekday).toBe('thursday');
    expect(sunnahFor('2026-12-08', 0).weekday).toBe(null);
  });

  it('Ramadan mode follows the Hijri month, or her setting', () => {
    const ramadanDay = rangeKeys('2027-01-15', '2027-03-15').find((k) => hijriParts(new Date(`${k}T12:00`), 0).month === 9);
    expect(sunnahFor(ramadanDay, 0).ramadan).toBe(true);
    expect(fastTypeFor(ramadanDay, 0)).toBe('ramadan');
    expect(sunnahFor(ramadanDay, 0, 'off').ramadan).toBe(false);
    expect(sunnahFor('2026-12-08', 0, 'on').ramadan).toBe(true);
  });

  it('choosing a fasting day mode on Today logs the fast once', () => {
    render(
      <MemoryRouter>
        <DayModeSwitcher />
      </MemoryRouter>
    );
    const today = dayKey();
    const fasting = screen.getByRole('radio', { name: /Fasting Rest Day/ });
    act(() => fireEvent.click(fasting));
    act(() => fireEvent.click(screen.getByRole('radio', { name: /Fasting \+ Evening Gym/ })));
    act(() => fireEvent.click(fasting));
    const fasts = Object.values(useStore.getState().collections.fastLog).filter((f) => f.date === today && !f.deletedAt);
    expect(fasts).toHaveLength(1);
    act(() => fireEvent.click(screen.getByRole('radio', { name: /Non-Fasting Gym/ })));
    expect(Object.values(useStore.getState().collections.fastLog).filter((f) => f.date === today && !f.deletedAt)).toHaveLength(0);
  });
});

describe('Quran log', () => {
  it('fills the juz grid and starts a fresh one after a khatm', () => {
    const rows = Array.from({ length: 30 }, (_, i) => ({ date: '2026-11-01', juz: i + 1, juzDone: true }));
    rows.push({ date: '2026-11-02', juz: 1, juzDone: true }, { date: '2026-11-02', juz: 2, juzDone: false });
    const p = khatmProgress({ quranLog: coll(rows) });
    expect(p.khatms).toHaveLength(1);
    expect(p.done).toBe(1);
    expect(p.cells[0].done).toBe(true);
    expect(p.cells[1].done).toBe(false);
  });

  it('adds up pages per week', () => {
    const weeks = pagesPerWeek({ quranLog: coll([{ date: '2026-12-01', pages: 4 }, { date: '2026-12-03', pages: 6 }, { date: '2026-11-25', pages: 2 }]) }, '2026-12-04', 4);
    expect(weeks).toHaveLength(4);
    expect(weeks.at(-1).pages).toBe(10);
    expect(weeks.at(-2).pages).toBe(2);
  });

  it('a log ticks Reciting Quran on its own', () => {
    const habit = { id: 'q', autoSource: 'quranLog', frequency: { type: 'daily' }, createdAt: '2026-11-01' };
    const ctx = buildHabitContext({ quranLog: coll([{ date: '2026-12-04', pages: 1 }]) });
    expect(levelOn(habit, '2026-12-04', ctx)).toBe('full');
  });

  it('focus-timer minutes on Quran land in the Quran log', () => {
    const before = Object.keys(useStore.getState().collections.quranLog).length;
    act(() => useFocus.getState().start({ minutes: 20, link: { kind: 'quran', label: 'Quran' } }));
    act(() => useFocus.getState().complete());
    const logs = Object.values(useStore.getState().collections.quranLog);
    expect(logs.length).toBe(before + 1);
    expect(logs.find((q) => q.fromFocus)?.minutes).toBe(20);
  });
});

describe('prayers', () => {
  it('one check-in per prayer per day, and Period Mode has no streak effect', () => {
    const ctxRows = {
      prayerLog: coll([
        { date: '2026-12-01', prayer: 'fajr', status: 'onTime' },
        { date: '2026-12-01', prayer: 'dhuhr', status: 'late' },
        { date: '2026-12-01', prayer: 'asr', status: 'qada' },
        { date: '2026-12-01', prayer: 'maghrib', status: 'onTime' },
        { date: '2026-12-01', prayer: 'isha', status: 'onTime' },
        { date: '2026-12-03', prayer: 'fajr', status: 'onTime' },
        { date: '2026-12-03', prayer: 'dhuhr', status: 'onTime' },
        { date: '2026-12-03', prayer: 'asr', status: 'onTime' },
        { date: '2026-12-03', prayer: 'maghrib', status: 'onTime' },
        { date: '2026-12-03', prayer: 'isha', status: 'onTime' },
      ]),
      dayLog: coll([{ date: '2026-12-02', mode: 'period' }]),
      dayModeTemplate: coll([{ key: 'period', hidePrayers: true }]),
    };
    expect(Object.keys(prayersOn(ctxRows, '2026-12-01'))).toHaveLength(5);
    const habit = { id: 'p', autoSource: 'prayerLog', excusedInPeriod: true, frequency: { type: 'daily' }, startDate: '2026-12-01' };
    const st = streaks(habit, buildHabitContext(ctxRows), '2026-12-03');
    expect(st.current).toBe(2); // the excused day neither counts nor breaks it
  });

  it('checking in twice keeps one record', () => {
    const s = useStore.getState();
    s.upsertKeyed('prayerLog', '2026-12-04:fajr', { date: '2026-12-04', prayer: 'fajr', status: 'onTime' });
    s.upsertKeyed('prayerLog', '2026-12-04:fajr', { date: '2026-12-04', prayer: 'fajr', status: 'late' });
    const rows = Object.values(useStore.getState().collections.prayerLog).filter((p) => p.date === '2026-12-04' && p.prayer === 'fajr');
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('late');
  });
});

describe('Friday and dhikr', () => {
  it("Jumu'ah runs from Thursday's Maghrib through Friday", () => {
    const maghrib = new Date(2026, 11, 3, 17, 15);
    expect(isFridayWindow(new Date(2026, 11, 3, 12), maghrib)).toBe(false);
    expect(isFridayWindow(new Date(2026, 11, 3, 18), maghrib)).toBe(true);
    expect(isFridayWindow(new Date(2026, 11, 4, 9), null)).toBe(true);
    expect(isFridayWindow(new Date(2026, 11, 5, 9), null)).toBe(false);
    expect(fridayKeyFor('2026-12-03')).toBe('2026-12-04');
  });

  it('steps through a preset as each target is reached', () => {
    const preset = { steps: [{ target: 33 }, { target: 33 }, { target: 34 }] };
    expect(dhikrStepIndex(preset, [])).toBe(0);
    expect(dhikrStepIndex(preset, [33, 5])).toBe(1);
    expect(dhikrStepIndex(preset, [33, 33, 1])).toBe(2);
    expect(dhikrStepIndex({ steps: [{ target: 0 }] }, [500])).toBe(0);
    const h = dhikrHistory({ dhikrCount: coll([{ date: '2026-12-04', total: 40 }, { date: '2026-12-04', total: 2 }, { date: '2026-12-02', total: 9 }]) }, '2026-12-04');
    expect(h).toHaveLength(7);
    expect(h.at(-1).total).toBe(42);
  });
});

describe('the Faith room', () => {
  it('opens Quran.com in a new tab, never in an iframe', () => {
    const { container } = at('/faith');
    const link = screen.getByRole('link', { name: /Open the Qur'an/ });
    expect(link.getAttribute('href')).toBe('https://quran.com/');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(container.querySelector('iframe')).toBeNull();
    expect(screen.getByText(/Jumu'ah Mubarak/)).toBeTruthy(); // the test day is a Friday
  });

  it('saves a bookmark with its juz', () => {
    at('/faith');
    act(() => fireEvent.click(screen.getByRole('button', { name: /Save my place/ })));
    act(() => fireEvent.change(screen.getByLabelText('Surah'), { target: { value: '18' } }));
    act(() => fireEvent.change(screen.getByLabelText('Ayah'), { target: { value: '80' } }));
    act(() => fireEvent.click(screen.getByRole('button', { name: /Save my place/ })));
    const mark = Object.values(useStore.getState().collections.quranBookmark)[0];
    expect(mark).toMatchObject({ surah: 18, ayah: 80, juz: 16 });
    expect(screen.getByRole('link', { name: /Continue on Quran.com/ }).getAttribute('href')).toBe('https://quran.com/18/80');
  });

  it('the dhikr counter buzzes gently at the target', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    at('/faith/dhikr?preset=evening');
    const counter = screen.getByRole('button', { name: /^Count\. 0 of 3/ });
    for (let i = 0; i < 3; i++) act(() => fireEvent.click(screen.getByRole('button', { name: /^Count\./ })));
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(counter).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Count\. 0 of 100/ })).toBeTruthy();
  });

  it("the du'a bank is the same list as the Sanctuary's, and hearts it there too", () => {
    at('/faith/duas');
    openFold("Du'a bank");
    const before = Object.values(useStore.getState().collections.dua).filter((d) => d.favourite).length;
    act(() => fireEvent.click(screen.getAllByRole('button', { name: 'Add to favourites' })[0]));
    expect(Object.values(useStore.getState().collections.dua).filter((d) => d.favourite).length).toBe(before + 1);
    expect(screen.getAllByText(/Verify before relying on this/).length).toBeGreaterThan(5);
  });

  it('Period Mode hides prayer check-ins and offers dhikr and du\'a instead', () => {
    const s = useStore.getState();
    const period = Object.values(s.collections.dayModeTemplate).find((m) => m.hidePrayers);
    s.upsertKeyed('dayLog', dayKey(), { date: dayKey(), mode: period.key });
    at('/faith/prayers');
    expect(screen.getByText(/You are excused, and still loved. Stay close through dhikr and du'a./)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'On time' })).toBeNull();
    expect(screen.getByRole('link', { name: /Open the dhikr counter/ })).toBeTruthy();
  });
});
