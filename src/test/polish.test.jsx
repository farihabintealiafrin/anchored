import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { webcrypto } from 'node:crypto';
import { useStore } from '../store/index.js';
import { seedBasics, seedBody, seedMind, seedChosen } from '../store/seed.js';
import { SEED_HABITS } from '../data/seed/habits.js';
import { shiftKey } from '../lib/days.js';
import { habitsToday, todaySummary, weekSummary, crossRoomInsights, homeInsights } from '../store/selectors/insights.js';
import { searchIndex } from '../store/selectors/search.js';
import { onThisDay } from '../store/selectors/reviews.js';
import { loadSampleData, clearSampleData, hasSampleData } from '../data/demo.js';
import { setupVault, saveVaultEntry, lockVault } from '../store/vault.js';
import Home from '../rooms/home/Home.jsx';
import CommandPalette from '../components/shell/CommandPalette.jsx';
import { useUi } from '../components/shell/uiStore.js';

if (!globalThis.crypto?.subtle) globalThis.crypto = webcrypto;

const TODAY = '2026-12-04';
const cols = () => useStore.getState().collections;
const live = (c) => Object.values(cols()[c] || {}).filter((r) => !r.deletedAt);
const s = () => useStore.getState();

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await s().init('polish-user');
  seedBasics();
  seedBody();
  seedMind();
  seedChosen(SEED_HABITS.map((h) => h.seedKey));
});

describe('home insights', () => {
  it('counts habits done today, with the 2-minute floor counting as done', () => {
    const manual = live('habit').filter((h) => !h.autoSource && !h.archived);
    const before = habitsToday(cols(), TODAY);
    s().upsertKeyed('habitEntry', `${manual[0].id}:${TODAY}`, { habitId: manual[0].id, date: TODAY, level: 'floor' });
    const after = habitsToday(cols(), TODAY);
    expect(after.done).toBe(before.done + 1);
    expect(after.floor).toBe(before.floor + 1);
  });

  it('pulls today from every room without storing anything', () => {
    const count = Object.values(cols()).reduce((n, byId) => n + Object.keys(byId || {}).length, 0);
    s().add('dare', { date: TODAY, text: 'I will try asking for help regardless of the outcome.', outcome: 'inProgress' });
    s().add('cycle', { start: shiftKey(TODAY, -2), end: '' });
    const t = todaySummary(cols(), TODAY, { proteinTarget: { min: 90 }, stepGoal: 7000 });
    expect(t.dare.text).toMatch(/asking for help/);
    expect(t.phase).toBe('Menstrual');
    expect(t.prayers.total).toBe(5);
    expect(Object.values(cols()).reduce((n, byId) => n + Object.keys(byId || {}).length, 0)).toBe(count + 2);
  });

  it('sums this week from Monday', () => {
    s().add('workout', { date: TODAY, name: 'Strength', done: true });
    s().add('workout', { date: TODAY, name: 'Planned only', done: false });
    s().add('workout', { date: shiftKey(TODAY, -10), name: 'Last week', done: true });
    const w = weekSummary(cols(), TODAY);
    expect(w.from).toBe('2026-11-30');
    expect(w.workouts).toBe(1);
  });

  it('shows cross-room curiosities only with enough days on both sides', () => {
    expect(crossRoomInsights(cols(), TODAY)).toEqual([]);
    for (let i = 1; i <= 12; i++) {
      const date = shiftKey(TODAY, -i);
      const moved = i % 2 === 0;
      s().upsertKeyed('dayLog', date, { date, mood: moved ? 5 : 3, energy: 3 });
      if (moved) s().add('workout', { date, name: 'Walk', done: true });
    }
    const notes = crossRoomInsights(cols(), TODAY);
    const mood = notes.find((n) => n.key.startsWith('mood:you moved'));
    expect(mood.text).toMatch(/averaged 5, compared with 3/);
    // Gentle wording: never a verdict.
    for (const n of notes) expect(n.text).not.toMatch(/fail|bad|should|must/i);
  });
});

describe('global search', () => {
  it('finds plain records but never the Private Journal, private archive entries or sealed letters', async () => {
    await setupVault('a long and quiet passphrase', () => {});
    await saveVaultEntry({ kind: 'journal', date: TODAY, title: 'vaulted', body: 'pomegranate secret' });
    lockVault();
    s().add('archiveEntry', { date: '2020-01-01', title: 'Old', body: 'pomegranate private', private: true });
    s().add('letter', { kind: 'future', title: 'To later me', body: 'pomegranate sealed', openOn: '2027-06-01', sealed: true });
    s().add('reflection', { date: TODAY, kind: 'reflection', title: 'Garden', body: 'pomegranate tree in bloom' });
    const index = searchIndex(cols(), TODAY);
    const hits = index.filter((x) => /pomegranate/.test(`${x.title} ${x.body}`));
    expect(hits.map((h) => h.kind)).toEqual(['Reflection']);
    expect(index.find((x) => x.title === 'To later me')).toBeTruthy(); // the title shows, the words don't
    expect(JSON.stringify(index)).not.toMatch(/vaulted/);
  });

  it('shows records in the command palette and opens them', () => {
    render(
      <MemoryRouter>
        <CommandPalette />
      </MemoryRouter>
    );
    act(() => useUi.getState().open('palette'));
    fireEvent.change(screen.getByLabelText(/Search rooms, actions and your notes/), { target: { value: 'pomegranate' } });
    expect(screen.getByText('From your rooms')).toBeTruthy();
    expect(screen.getByText('Garden')).toBeTruthy();
    act(() => useUi.getState().close('palette'));
  });
});

describe('On this day', () => {
  it('leaves out sealed letters until their day', () => {
    s().add('letter', { kind: 'future', title: 'Sealed one', body: 'x', openOn: '2027-01-01', sealed: true, createdAt: '2025-12-04T10:00:00.000Z' });
    s().add('letter', { kind: 'letter', title: 'Open one', body: 'y', createdAt: '2025-12-04T10:00:00.000Z' });
    const items = onThisDay(cols(), TODAY).map((i) => i.text);
    expect(items).toContain('Open one');
    expect(items).not.toContain('Sealed one');
  });
});

describe('sample data', () => {
  it('loads tagged records, never overwrites her days, and clears only the sample', () => {
    const mine = s().upsertKeyed('dayLog', shiftKey(TODAY, -20), { date: shiftKey(TODAY, -20), mood: 2, note: 'mine' });
    const myTask = s().add('task', { title: 'My own task', list: 'today', done: false });
    const n = loadSampleData(TODAY);
    expect(n).toBeGreaterThan(100);
    expect(hasSampleData(cols())).toBe(true);
    expect(cols().dayLog[mine.id].mood).toBe(2);
    expect(cols().dayLog[mine.id].demo).toBeUndefined();
    // Editing a sample record makes it hers.
    const dare = live('dare').find((d) => d.demo);
    s().update('dare', dare.id, { learned: 'I kept this one' });
    const removedBefore = Object.values(cols()).flatMap((b) => Object.values(b || {})).filter((r) => r.deletedAt).length;
    clearSampleData();
    expect(hasSampleData(cols())).toBe(false);
    expect(Object.values(cols()).some((b) => Object.values(b || {}).some((r) => r.demo === true))).toBe(false);
    expect(cols().dayLog[mine.id]).toBeTruthy();
    expect(cols().task[myTask.id]).toBeTruthy();
    expect(cols().dare[dare.id].learned).toBe('I kept this one');
    // Sample data never clutters "Recently removed".
    expect(Object.values(cols()).flatMap((b) => Object.values(b || {})).filter((r) => r.deletedAt).length).toBe(removedBefore);
  });
});

describe('Home', () => {
  it('renders the summary with warm empty states', () => {
    loadSampleData(TODAY);
    const h = homeInsights(cols(), TODAY, {});
    expect(h.today.habits.total).toBeGreaterThan(0);
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );
    expect(screen.getByText('Today, Across Your Rooms')).toBeTruthy();
    expect(screen.getByText('This Week So Far')).toBeTruthy();
    expect(screen.getByText(/Little things I’ve noticed/i)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/failed|streak lost/i);
    clearSampleData();
  });
});
