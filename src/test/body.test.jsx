import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { buildHabitContext, levelOn } from '../store/selectors/habits.js';
import {
  weightSeries, cycleStats, phaseOn, phaseBands, groceryList, prepList, weekProtein, monthSummary, budgetFor, savingsProgress, exerciseProgress, patternsByPhase, slotKey,
} from '../store/selectors/body.js';
import { parseIngredients } from '../rooms/body/Meals.jsx';
import Body from '../rooms/body/Body.jsx';

const live = (c) => Object.values(useStore.getState().collections[c] || {}).filter((r) => !r.deletedAt);
const cols = () => useStore.getState().collections;
const EMOJI = /\p{Extended_Pictographic}/u;
const seeded = (coll, key) => live(coll).find((r) => r.seedKey === key);

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await useStore.getState().init('body-user');
  seedBasics();
});

const at = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/body/*" element={<Body />} />
      </Routes>
    </MemoryRouter>
  );

describe('Body templates', () => {
  it('seeds knee-friendly exercises, both gym splits, recipes and budget categories once', () => {
    expect(live('exerciseTemplate')).toHaveLength(11);
    expect(live('exerciseTemplate').every((e) => e.kneeFriendly && e.cue)).toBe(true);
    expect(live('workoutTemplate').map((t) => t.mode)).toEqual(expect.arrayContaining(['nonFastingGym', 'fastingEveningGym']));
    expect(live('workoutTemplate').every((t) => t.items.every((i) => cols().exerciseTemplate[i.exerciseId]))).toBe(true);
    expect(live('meal').map((m) => m.name)).toEqual(expect.arrayContaining(['Chickpea-oat bars', 'Fish curry (light oil)', 'Greek-style yogurt bowl']));
    expect(live('budgetCategory').map((c) => c.name)).toContain('Giving / Sadaqah');
    const n = live('meal').length;
    seedBasics();
    expect(live('meal')).toHaveLength(n);
  });
});

describe('weight and cycle', () => {
  it('shows a 7-day moving average over the weigh-ins', () => {
    const s = useStore.getState();
    [['2026-11-28', 70], ['2026-11-30', 71], ['2026-12-02', 69], ['2026-12-04', 70.5]].forEach(([date, weight]) => s.upsertKeyed('bodyLog', date, { date, weight }));
    const w = weightSeries(cols(), '2026-12-04', 14);
    expect(w.rows.at(-1)).toMatchObject({ weight: 70.5, avg: 70.1 });
    expect(w.rows.find((r) => r.date === '2026-12-03')).toMatchObject({ weight: null, avg: 70 });
    expect(w.latest).toBe(70.1);
    expect(w.count).toBe(4);
  });

  it('estimates phases, cycle lengths and the next period', () => {
    const s = useStore.getState();
    s.add('cycle', { start: '2026-09-10', end: '2026-09-14' });
    s.add('cycle', { start: '2026-10-08', end: '2026-10-12' });
    s.add('cycle', { start: '2026-11-05', end: '2026-11-09' });
    const st = cycleStats(cols());
    expect(st.lengths.map((l) => l.length)).toEqual([28, 28]);
    expect(st.avgLength).toBe(28);
    expect(st.avgPeriod).toBe(5);
    expect(st.nextStart).toBe('2026-12-03');
    expect(phaseOn('2026-11-06', st)).toBe('Menstrual');
    expect(phaseOn('2026-11-12', st)).toBe('Follicular');
    expect(phaseOn('2026-11-18', st)).toBe('Ovulatory');
    expect(phaseOn('2026-11-25', st)).toBe('Luteal');
    expect(phaseOn('2026-08-01', st)).toBe(null);
    const bands = phaseBands(weightSeries(cols(), '2026-11-20', 10).rows, st);
    expect(bands.map((b) => b.phase)).toEqual(['Follicular', 'Ovulatory', 'Luteal']);
  });

  it('shows skin patterns by phase only after enough days', () => {
    const s = useStore.getState();
    expect(patternsByPhase(cols(), cycleStats(cols())).ready).toBe(false);
    for (let d = 5; d < 13; d++) s.upsertKeyed('bodyLog', `2026-11-${String(d).padStart(2, '0')}`, { date: `2026-11-${String(d).padStart(2, '0')}`, skin: d < 10 ? 2 : 4, symptoms: d < 10 ? ['Cramps'] : [] });
    const p = patternsByPhase(cols(), cycleStats(cols()));
    expect(p.ready).toBe(true);
    expect(p.rows.find((r) => r.phase === 'Menstrual')).toMatchObject({ skin: 2, top: ['Cramps'] });
    expect(p.rows.find((r) => r.phase === 'Follicular').skin).toBe(4);
  });
});

describe('strength', () => {
  it('tracks progressive overload, and only finished sessions tick the workout habit', () => {
    const s = useStore.getState();
    const hip = seeded('exerciseTemplate', 'hipThrust');
    s.add('workout', { date: '2026-11-20', name: 'A', done: true, sets: [{ exerciseId: hip.id, reps: 10, weight: 40 }, { exerciseId: hip.id, reps: 8, weight: 45 }] });
    s.add('workout', { date: '2026-11-27', name: 'A', done: true, sets: [{ exerciseId: hip.id, reps: 10, weight: 50 }] });
    const w = s.add('workout', { date: '2026-12-04', name: 'A', done: false, sets: [] });
    expect(exerciseProgress(cols(), hip.id).map((r) => [r.best, r.volume])).toEqual([[45, 760], [50, 500]]);
    const habit = { id: 'h', autoSource: 'workout' };
    expect(levelOn(habit, '2026-12-04', buildHabitContext(cols()))).toBe('none');
    s.update('workout', w.id, { done: true, floor: true });
    expect(levelOn(habit, '2026-12-04', buildHabitContext(cols()))).toBe('floor');
  });

  it('the floor routine counts as done in one tap', () => {
    at('/body/strength');
    act(() => fireEvent.click(screen.getByRole('button', { name: /I did the floor/ })));
    expect(live('workout').filter((w) => w.floor && w.minutes === 10).length).toBeGreaterThan(0);
  });
});

describe('meals and groceries', () => {
  it('turns the week plan into a combined, grouped grocery list with the pantry crossed off', () => {
    const s = useStore.getState();
    const bhurji = seeded('meal', 'eggBhurji');
    const quinoa = seeded('meal', 'quinoaCrepes');
    s.upsertKeyed('mealPlanWeek', '2026-11-30', { weekStart: '2026-11-30', slots: { [slotKey('Mon', 'Breakfast')]: bhurji.id, [slotKey('Tue', 'Breakfast')]: quinoa.id } });
    s.add('pantryItem', { name: 'Turmeric', have: true });
    const g = groceryList(cols(), '2026-11-30');
    const eggs = g.groups.Protein.find((i) => i.name === 'Eggs');
    expect(eggs).toMatchObject({ qty: 5, unit: 'pcs', cost: 75 });
    expect(eggs.recipes).toEqual(expect.arrayContaining(['Egg bhurji', 'Quinoa crepes']));
    expect(g.groups.Spices.find((i) => i.name === 'Turmeric').inPantry).toBe(true);
    expect(g.total).toBe(75 + 20 + 10 + 120 + 3);
    expect(weekProtein(cols(), '2026-11-30')).toMatchObject({ Mon: 19, Tue: 12, Wed: 0 });
    expect(prepList(cols(), '2026-11-30').map((p) => p.text)).toEqual(['Soak quinoa overnight (Quinoa crepes)']);
  });

  it('ticking groceries and logging them adds one budget transaction', () => {
    at('/body/groceries?w=2026-11-30');
    fireEvent.click(screen.getByRole('checkbox', { name: /Eggs/ }));
    expect(groceryList(cols(), '2026-11-30').checkedTotal).toBe(75);
    act(() => fireEvent.click(screen.getByRole('button', { name: /to my budget/ })));
    const tx = live('transaction').find((t) => t.groceryWeek === '2026-11-30');
    expect(tx).toMatchObject({ amount: 75, type: 'expense', categoryId: seeded('budgetCategory', 'groceries').id });
    expect(screen.getByText(/for this week is in your budget/)).toBeTruthy();
  });

  it('reads pasted ingredients', () => {
    expect(parseIngredients('Oats, 100 g, pantry & grains, 60\nSalt')).toEqual([
      { name: 'Oats', qty: 100, unit: 'g', category: 'Pantry & Grains', cost: 60 },
      { name: 'Salt', qty: '', unit: '', category: 'Other', cost: '' },
    ]);
  });
});

describe('money', () => {
  it('adds up the month, carries a plan forward and tracks savings and giving', () => {
    const s = useStore.getState();
    const giving = seeded('budgetCategory', 'giving');
    const fun = seeded('budgetCategory', 'fun');
    s.upsertKeyed('budgetMonth', '2026-11', { month: '2026-11', income: 20000, limits: { [fun.id]: 2000 } });
    const goal = s.add('savingsGoal', { name: 'IELTS fee', target: 30000, startingAmount: 5000 });
    s.add('transaction', { date: '2026-12-02', type: 'expense', amount: 500, categoryId: fun.id });
    s.add('transaction', { date: '2026-12-03', type: 'expense', amount: 300, categoryId: giving.id, note: 'quiet', private: true });
    s.add('transaction', { date: '2026-12-03', type: 'saving', amount: 2000, savingsGoalId: goal.id });
    s.add('transaction', { date: '2026-12-03', type: 'income', amount: 1000, note: 'tutoring' });
    const plan = budgetFor(cols(), '2026-12');
    expect(plan).toMatchObject({ income: 20000, inherited: true });
    const m = monthSummary(cols(), '2026-12');
    expect(m.income).toBe(21000);
    expect(m.spent).toBe(500 + 300 + 75);
    expect(m.saved).toBe(2000);
    expect(m.remaining).toBe(21000 - 875 - 2000);
    expect(m.giving).toBe(300);
    expect(m.rows.find((r) => r.id === fun.id)).toMatchObject({ budget: 2000, spent: 500 });
    expect(savingsProgress(cols(), goal)).toMatchObject({ saved: 7000, target: 30000 });
  });

  it('keeps a private sadaqah note hidden until she opens it', () => {
    at('/body/money');
    expect(screen.queryByText('quiet')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show note' }));
    expect(screen.getByText('quiet')).toBeTruthy();
  });
});

describe('the Body room', () => {
  it('logs the day and opens every tab with line icons only', () => {
    const { unmount } = at('/body');
    fireEvent.click(screen.getByRole('button', { name: 'Fibre-rich meal' }));
    expect(live('bodyLog').find((b) => b.date === '2026-12-04')?.fibre).toBe(true);
    unmount();
    for (const path of ['/body', '/body/cycle', '/body/strength', '/body/meals', '/body/groceries', '/body/money']) {
      const { container, unmount: u } = at(path);
      expect(EMOJI.test(container.textContent), path).toBe(false);
      u();
    }
  });

  it('measurements stay hidden until she asks', () => {
    at('/body');
    expect(screen.queryByText('Measurements')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Show measurements/ }));
    expect(screen.getByRole('heading', { name: /Measurements/ })).toBeTruthy();
  });
});
