// Habit selectors: levels, streaks, completion, heatmaps, nudges.
// A habit done at its 2-minute floor counts as done. Excused days (Period Mode for prayers)
// and days a habit isn't scheduled have no effect at all: they neither count nor break a streak.
import { liveValues } from '../records.js';
import { endOfMonth } from 'date-fns';
import { rangeKeys, shiftKey, weekdayOf, weekStartKey, monthOf, WEEKDAYS, toKey, fromKey } from '../../lib/days.js';

const RANK = { none: 0, floor: 1, full: 2 };
const best = (a, b) => (RANK[b] > RANK[a] ? b : a);

/** Indexes everything habits need, once per render. */
export function buildHabitContext(collections) {
  const parts = CONTEXT_FROM.map((c) => collections[c]);
  if (!lastContext || lastContext.parts.some((p, i) => p !== parts[i])) lastContext = { parts, ctx: indexHabits(collections) };
  return lastContext.ctx;
}

// Many cards on one page ask for the same index, so the last one is kept until a log it reads changes.
const CONTEXT_FROM = ['habitEntry', 'dayLog', 'dayModeTemplate', 'quranLog', 'prayerLog', 'workout'];
let lastContext = null;

function indexHabits(collections) {
  const live = (c) => liveValues(collections[c]);
  const entries = new Map();
  for (const e of live('habitEntry')) {
    if (!entries.has(e.habitId)) entries.set(e.habitId, new Map());
    entries.get(e.habitId).set(e.date, e);
  }
  const dayLogs = new Map(live('dayLog').map((d) => [d.date, d]));
  const modes = new Map(live('dayModeTemplate').map((m) => [m.key, m]));
  const quranDates = new Set(live('quranLog').map((q) => q.date));
  const prayers = new Map();
  for (const p of live('prayerLog')) {
    if (['onTime', 'late', 'qada'].includes(p.status)) prayers.set(p.date, (prayers.get(p.date) || 0) + 1);
  }
  const workouts = new Map();
  for (const w of live('workout')) if (w.done !== false) workouts.set(w.date, best(workouts.get(w.date) || 'none', w.floor ? 'floor' : 'full'));
  return { entries, dayLogs, modes, quranDates, prayers, workouts };
}

export function modeFor(ctx, date) {
  const log = ctx.dayLogs.get(date);
  return log?.mode ? ctx.modes.get(log.mode) || null : null;
}

/** Period Mode excuses habits marked excusedInPeriod (prayers): no streak effect at all. */
export function isExcused(habit, date, ctx) {
  return !!(habit.excusedInPeriod && modeFor(ctx, date)?.hidePrayers);
}

export function isScheduled(habit, date) {
  const f = habit.frequency || { type: 'daily' };
  if (f.type === 'days') return (f.days || []).includes(weekdayOf(date));
  return true; // daily, and perWeek (any day can count toward the week)
}

function autoLevel(habit, date, ctx) {
  const log = ctx.dayLogs.get(date);
  const byTarget = (value) => {
    if (value == null) return 'none';
    if (habit.target && value >= habit.target) return 'full';
    if (habit.floorTarget && value >= habit.floorTarget) return 'floor';
    return 'none';
  };
  switch (habit.autoSource) {
    case 'quranLog':
      return ctx.quranDates.has(date) ? 'full' : 'none';
    case 'prayerLog': {
      const n = ctx.prayers.get(date) || 0;
      return n >= 5 ? 'full' : n > 0 ? 'floor' : 'none';
    }
    case 'workout':
      return ctx.workouts.get(date) || 'none';
    case 'steps':
      return byTarget(log?.steps);
    case 'water':
      return byTarget(log?.water);
    default:
      return 'none';
  }
}

/** 'full' | 'floor' | 'none' for one habit on one day (manual check-in or another log). */
export function levelOn(habit, date, ctx) {
  const manual = ctx.entries.get(habit.id)?.get(date)?.level || 'none';
  return best(manual, autoLevel(habit, date, ctx));
}

export const isDone = (level) => level === 'full' || level === 'floor';

/** A habit counts from when it began, or its earliest check-in if that's older (e.g. imported). */
function startKey(habit, ctx) {
  let start = (habit.startDate || habit.createdAt || '2000-01-01').slice(0, 10);
  for (const d of ctx?.entries.get(habit.id)?.keys() || []) if (d < start) start = d;
  return start;
}

/** Streaks for daily / set-days habits count days; x-per-week habits count weeks. */
export function streaks(habit, ctx, today) {
  const start = startKey(habit, ctx);
  if ((habit.frequency?.type || 'daily') === 'perWeek') return weekStreaks(habit, ctx, today, start);

  let current = 0;
  let k = today;
  const todayCounts = isDone(levelOn(habit, today, ctx));
  if (!todayCounts) k = shiftKey(today, -1); // today is still open: it can't break anything yet
  for (; k >= start; k = shiftKey(k, -1)) {
    if (!isScheduled(habit, k) || isExcused(habit, k, ctx)) continue;
    if (isDone(levelOn(habit, k, ctx))) current++;
    else break;
  }

  let bestRun = 0;
  let run = 0;
  for (const d of rangeKeys(start, today)) {
    if (!isScheduled(habit, d) || isExcused(habit, d, ctx)) continue;
    if (isDone(levelOn(habit, d, ctx))) bestRun = Math.max(bestRun, ++run);
    else if (d !== today) run = 0;
  }
  return { current, best: Math.max(bestRun, current), unit: 'day' };
}

function weekMet(habit, ctx, weekStart, upTo) {
  const times = habit.frequency?.times || 1;
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = shiftKey(weekStart, i);
    if (d > upTo) break;
    if (isDone(levelOn(habit, d, ctx))) n++;
  }
  return n >= times;
}

function weekStreaks(habit, ctx, today, start) {
  const firstWeek = weekStartKey(start);
  let w = weekStartKey(today);
  let current = 0;
  if (!weekMet(habit, ctx, w, today)) w = shiftKey(w, -7);
  for (; w >= firstWeek; w = shiftKey(w, -7)) {
    if (weekMet(habit, ctx, w, today)) current++;
    else break;
  }
  let bestRun = 0;
  let run = 0;
  for (let x = firstWeek; x <= weekStartKey(today); x = shiftKey(x, 7)) {
    if (weekMet(habit, ctx, x, today)) bestRun = Math.max(bestRun, ++run);
    else if (x !== weekStartKey(today)) run = 0;
  }
  return { current, best: Math.max(bestRun, current), unit: 'week' };
}

/** Share of counted days done in [from, to]. Excused and unscheduled days are left out. */
export function completion(habit, ctx, from, to) {
  const start = startKey(habit, ctx);
  const days = rangeKeys(from < start ? start : from, to);
  if ((habit.frequency?.type || 'daily') === 'perWeek') {
    if (!days.length) return { done: 0, counted: 0, pct: 0 };
    const weeks = Math.max(1, Math.ceil(days.length / 7));
    const done = days.filter((d) => isDone(levelOn(habit, d, ctx))).length;
    const goal = weeks * (habit.frequency.times || 1);
    return { done, counted: goal, pct: goal ? Math.min(1, done / goal) : 0 };
  }
  let done = 0;
  let counted = 0;
  for (const d of days) {
    if (!isScheduled(habit, d) || isExcused(habit, d, ctx)) continue;
    counted++;
    if (isDone(levelOn(habit, d, ctx))) done++;
  }
  return { done, counted, pct: counted ? done / counted : 0 };
}

/** Date → level for the heatmap ('excused' and 'rest' are shown softly, never as misses). */
export function heatmapLevels(habit, ctx, from, to) {
  const out = {};
  for (const d of rangeKeys(from, to)) {
    if (isExcused(habit, d, ctx)) out[d] = 'excused';
    else if (!isScheduled(habit, d)) out[d] = 'rest';
    else out[d] = levelOn(habit, d, ctx);
  }
  return out;
}

export function bestWeekday(habit, ctx, from, to) {
  const tally = Array.from({ length: 7 }, () => ({ done: 0, counted: 0 }));
  for (const d of rangeKeys(from, to)) {
    if (!isScheduled(habit, d) || isExcused(habit, d, ctx)) continue;
    const w = weekdayOf(d);
    tally[w].counted++;
    if (isDone(levelOn(habit, d, ctx))) tally[w].done++;
  }
  let bestIdx = -1;
  let bestPct = -1;
  tally.forEach((t, i) => {
    if (t.counted >= 2 && t.done / t.counted > bestPct) {
      bestPct = t.done / t.counted;
      bestIdx = i;
    }
  });
  return bestIdx < 0 ? null : { day: WEEKDAYS[bestIdx], pct: bestPct };
}

export function bestTimeOfDay(habit, ctx) {
  const buckets = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };
  let any = false;
  for (const e of ctx.entries.get(habit.id)?.values() || []) {
    if (!isDone(e.level) || !e.time) continue;
    const h = Number(e.time.slice(0, 2));
    any = true;
    if (h >= 4 && h < 12) buckets.Morning++;
    else if (h < 17 && h >= 12) buckets.Afternoon++;
    else if (h < 21 && h >= 17) buckets.Evening++;
    else buckets.Night++;
  }
  if (!any) return null;
  return Object.entries(buckets).sort((a, b) => b[1] - a[1])[0][0];
}

/** Monthly completion for a bar chart. */
export function monthlyCompletion(habit, ctx, year, today) {
  return Array.from({ length: 12 }, (_, i) => {
    const m = `${year}-${String(i + 1).padStart(2, '0')}`;
    const from = `${m}-01`;
    const last = toKey(endOfMonth(fromKey(from)));
    const to = last > today ? today : last;
    if (from > today) return { month: m, pct: null };
    return { month: m, pct: Math.round(completion(habit, ctx, from, to).pct * 100) };
  });
}

/** Gentle "compared to last month" line. Never framed as failure. */
export function comparedToLastMonth(habit, ctx, today) {
  const thisFrom = `${monthOf(today)}-01`;
  const lastTo = shiftKey(thisFrom, -1);
  const lastFrom = `${monthOf(lastTo)}-01`;
  const now = completion(habit, ctx, thisFrom, today);
  const before = completion(habit, ctx, lastFrom, lastTo);
  if (!before.counted || !now.counted) return 'A fresh month. Every day you show up is counted.';
  const diff = Math.round((now.pct - before.pct) * 100);
  if (diff > 0) return `You're showing up ${diff}% more than last month. Lovely.`;
  if (diff === 0) return 'Steady, just like last month. Consistency is quiet strength.';
  return `A little lighter than last month (${Math.abs(diff)}%). Rest is part of the rhythm.`;
}

/** Never miss twice: missed yesterday (not excused, scheduled) and not done yet today. */
export function needsGentleNudge(habit, ctx, today) {
  const y = shiftKey(today, -1);
  if (y < startKey(habit, ctx)) return false;
  if ((habit.frequency?.type || 'daily') === 'perWeek') return false;
  if (!isScheduled(habit, y) || isExcused(habit, y, ctx)) return false;
  return !isDone(levelOn(habit, y, ctx)) && !isDone(levelOn(habit, today, ctx)) && isScheduled(habit, today);
}

/** 1% compounding: done days ×1.01, missed scheduled days ×0.99, rest days unchanged. */
export function compoundingSeries(habits, ctx, from, to) {
  const out = [];
  let mine = 1;
  let i = 0;
  for (const d of rangeKeys(from, to)) {
    i++;
    let done = 0;
    let counted = 0;
    for (const h of habits) {
      if (d < startKey(h, ctx) || !isScheduled(h, d) || isExcused(h, d, ctx)) continue;
      counted++;
      if (isDone(levelOn(h, d, ctx))) done++;
    }
    if (counted) mine *= Math.pow(1.01, done / counted) * Math.pow(0.99, 1 - done / counted);
    out.push({ day: i, date: d, better: +Math.pow(1.01, i).toFixed(4), worse: +Math.pow(0.99, i).toFixed(4), mine: +mine.toFixed(4) });
  }
  return out;
}
