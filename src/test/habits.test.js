import { describe, it, expect } from 'vitest';
import { buildHabitContext, streaks, completion, levelOn, needsGentleNudge, heatmapLevels, compoundingSeries } from '../store/selectors/habits.js';
import { goalProgress } from '../store/selectors/goals.js';
import { periodStats, yearPixels, onThisDay } from '../store/selectors/reviews.js';

const habit = (extra = {}) => ({ id: 'h', collection: 'habit', name: 'Reading', createdAt: '2026-03-01T08:00:00Z', deletedAt: null, ...extra });
const entry = (date, level, habitId = 'h') => ({ id: `${habitId}:${date}`, collection: 'habitEntry', habitId, date, level, deletedAt: null });
const coll = (list) => Object.fromEntries(list.map((r) => [r.id, r]));
const PERIOD = { id: 'm1', collection: 'dayModeTemplate', key: 'periodLowEnergy', hidePrayers: true, floorsOn: true, deletedAt: null };

describe('habit streaks', () => {
  it('counts floor-level days as fully done', () => {
    const c = { habit: coll([habit()]), habitEntry: coll([entry('2026-03-01', 'full'), entry('2026-03-02', 'floor'), entry('2026-03-03', 'full')]) };
    const ctx = buildHabitContext(c);
    expect(streaks(c.habit.h, ctx, '2026-03-03')).toMatchObject({ current: 3, best: 3 });
  });

  it("doesn't break the streak because today isn't done yet", () => {
    const c = { habit: coll([habit()]), habitEntry: coll([entry('2026-03-01', 'full'), entry('2026-03-02', 'full')]) };
    expect(streaks(c.habit.h, buildHabitContext(c), '2026-03-03').current).toBe(2);
  });

  it('a missed day ends the current run but keeps the best', () => {
    const c = { habit: coll([habit()]), habitEntry: coll([entry('2026-03-01', 'full'), entry('2026-03-02', 'full'), entry('2026-03-04', 'full')]) };
    expect(streaks(c.habit.h, buildHabitContext(c), '2026-03-05')).toMatchObject({ current: 1, best: 2 });
  });

  it('set-day habits skip their rest days', () => {
    // 2026-03-02 is a Monday, 03-04 Wednesday; only Mon/Wed are scheduled
    const h = habit({ frequency: { type: 'days', days: [1, 3] } });
    const c = { habit: coll([h]), habitEntry: coll([entry('2026-03-02', 'full'), entry('2026-03-04', 'full')]) };
    expect(streaks(h, buildHabitContext(c), '2026-03-05').current).toBe(2);
  });

  it('x-per-week habits count weeks', () => {
    const h = habit({ frequency: { type: 'perWeek', times: 2 } });
    const c = { habit: coll([h]), habitEntry: coll([entry('2026-03-02', 'full'), entry('2026-03-05', 'floor'), entry('2026-03-09', 'full'), entry('2026-03-10', 'full')]) };
    expect(streaks(h, buildHabitContext(c), '2026-03-11')).toMatchObject({ current: 2, unit: 'week' });
  });
});

describe('Period Mode', () => {
  const prayers = habit({ id: 'p', name: '5 Prayers', excusedInPeriod: true, autoSource: 'prayerLog' });
  const day = (date, mode) => ({ id: `d${date}`, collection: 'dayLog', date, mode, deletedAt: null });

  it('excused days neither count nor break the prayer streak', () => {
    const c = {
      habit: coll([prayers]),
      dayModeTemplate: coll([PERIOD]),
      dayLog: coll([day('2026-03-02', 'periodLowEnergy'), day('2026-03-03', 'periodLowEnergy')]),
      habitEntry: coll([entry('2026-03-01', 'full', 'p'), entry('2026-03-04', 'full', 'p')]),
    };
    const ctx = buildHabitContext(c);
    expect(streaks(prayers, ctx, '2026-03-04')).toMatchObject({ current: 2, best: 2 });
    expect(completion(prayers, ctx, '2026-03-01', '2026-03-04')).toMatchObject({ done: 2, counted: 2, pct: 1 });
    expect(heatmapLevels(prayers, ctx, '2026-03-02', '2026-03-02')['2026-03-02']).toBe('excused');
    expect(needsGentleNudge(prayers, ctx, '2026-03-04')).toBe(false);
  });

  it('other habits are not excused on period days (their floor still counts)', () => {
    const reading = habit();
    const c = { habit: coll([reading]), dayModeTemplate: coll([PERIOD]), dayLog: coll([day('2026-03-02', 'periodLowEnergy')]), habitEntry: coll([entry('2026-03-02', 'floor')]) };
    expect(completion(reading, buildHabitContext(c), '2026-03-02', '2026-03-02').pct).toBe(1);
  });
});

describe('auto sources and nudges', () => {
  it('steps and prayers tick habits from other logs', () => {
    const steps = habit({ id: 's', autoSource: 'steps', target: 7000, floorTarget: 2000 });
    const prayers = habit({ id: 'p', autoSource: 'prayerLog' });
    const c = {
      habit: coll([steps, prayers]),
      dayLog: coll([{ id: 'd1', date: '2026-03-02', steps: 3000, deletedAt: null }]),
      prayerLog: coll(['fajr', 'dhuhr'].map((p) => ({ id: p, date: '2026-03-02', prayer: p, status: 'onTime', deletedAt: null }))),
    };
    const ctx = buildHabitContext(c);
    expect(levelOn(steps, '2026-03-02', ctx)).toBe('floor');
    expect(levelOn(prayers, '2026-03-02', ctx)).toBe('floor');
  });

  it('never miss twice: a soft nudge only after one missed day', () => {
    const c = { habit: coll([habit()]), habitEntry: coll([entry('2026-03-01', 'full')]) };
    const ctx = buildHabitContext(c);
    expect(needsGentleNudge(c.habit.h, ctx, '2026-03-02')).toBe(false);
    expect(needsGentleNudge(c.habit.h, ctx, '2026-03-03')).toBe(true);
  });

  it('1% compounding curve rises with consistency', () => {
    const c = { habit: coll([habit()]), habitEntry: coll(['01', '02', '03'].map((d) => entry(`2026-03-${d}`, 'full'))) };
    const s = compoundingSeries([c.habit.h], buildHabitContext(c), '2026-03-01', '2026-03-03');
    expect(s.at(-1).mine).toBeCloseTo(1.0303, 3);
    expect(Math.pow(1.01, 365)).toBeCloseTo(37.78, 1);
  });
});

describe('goals and reviews', () => {
  it('goal progress from milestones and from linked habits', () => {
    const c = {
      habit: coll([habit()]),
      habitEntry: coll([entry('2026-03-01', 'full')]),
      milestone: coll([{ id: 'm1', goalId: 'g', done: true, deletedAt: null }, { id: 'm2', goalId: 'g', done: false, deletedAt: null }]),
    };
    expect(goalProgress({ id: 'g', progressMode: 'milestones' }, c, '2026-03-02')).toBe(0.5);
    expect(goalProgress({ id: 'g', progressMode: 'habits', habitIds: ['h'], year: 2026 }, c, '2026-03-02')).toBe(0.5);
    expect(goalProgress({ id: 'g', manualProgress: 40 }, c, '2026-03-02')).toBe(0.4);
  });

  it('weekly stats, year in pixels and on this day', () => {
    const c = {
      dayLog: coll([{ id: 'a', date: '2026-03-02', mood: 4, deletedAt: null }, { id: 'b', date: '2026-03-03', mood: 2, deletedAt: null }]),
      task: coll([{ id: 't', title: 'GRE set', quadrant: 'schedule', done: true, doneAt: '2026-03-03T10:00:00Z', deletedAt: null }]),
      takeaway: coll([{ id: 'k', text: 'Start small', createdAt: '2025-03-04T10:00:00Z', deletedAt: null }]),
    };
    const s = periodStats(c, '2026-03-02', '2026-03-08', '2026-03-04');
    expect(s.moodAvg).toBe(3);
    expect(s.growthWins).toHaveLength(1);
    expect(yearPixels(c, 2026)).toHaveLength(365);
    expect(onThisDay(c, '2026-03-04')[0].text).toBe('Start small');
  });
});
