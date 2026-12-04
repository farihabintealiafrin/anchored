// The home summary: one glance across every room. Everything here is worked out live
// from the other selectors; nothing is stored. The Private Journal (vault) is never read.
import { isLive } from '../records.js';
import { shiftKey, rangeKeys, weekStartKey, monthOf } from '../../lib/days.js';
import { buildHabitContext, isScheduled, isExcused, levelOn, isDone, modeFor } from './habits.js';
import { upcomingDeadlines } from './today.js';
import { prayersOn, PRAYERS } from './faith.js';
import { courageStats, decisionsByStatus } from './courage.js';
import { cycleStats, phaseOn, monthSummary, savingsProgress } from './body.js';
import { someoneToWriteTo } from './heart.js';
import { courseStats, bookProgress } from './mind.js';
import { correlations } from './reviews.js';

const live = (collections, c) => Object.values(collections[c] || {}).filter(isLive);
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const round1 = (n) => (n == null ? null : Math.round(n * 10) / 10);
const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));

/** Habits scheduled today (not excused) and how many are done, floor counting as done. */
export function habitsToday(collections, today, ctx = buildHabitContext(collections)) {
  const habits = live(collections, 'habit').filter((h) => !h.archived && isScheduled(h, today) && !isExcused(h, today, ctx));
  const done = habits.filter((h) => isDone(levelOn(h, today, ctx)));
  return { total: habits.length, done: done.length, floor: done.filter((h) => levelOn(h, today, ctx) === 'floor').length };
}

/** A glance at today, one line per room that has something to say. */
export function todaySummary(collections, today, settings = {}) {
  const ctx = buildHabitContext(collections);
  const mode = modeFor(ctx, today);
  const day = ctx.dayLogs.get(today) || {};
  const prayers = prayersOn(collections, today);
  const stats = cycleStats(collections);
  const phase = stats.cycles.length ? phaseOn(today, stats) : null;
  const body = live(collections, 'bodyLog').find((b) => b.date === today) || {};
  const month = monthSummary(collections, monthOf(today));
  const goals = live(collections, 'savingsGoal')
    .map((g) => ({ ...g, progress: savingsProgress(collections, g) }))
    .filter((g) => g.progress.target && g.progress.pct < 1)
    .sort((a, b) => b.progress.pct - a.progress.pct);
  const dare = live(collections, 'dare')
    .filter((d) => !d.outcome || d.outcome === 'inProgress')
    .sort((a, b) => String(b.date || b.createdAt).localeCompare(String(a.date || a.createdAt)))[0];
  const reading = live(collections, 'book').filter((b) => b.shelf === 'reading');
  const courses = live(collections, 'course').filter((c) => c.status === 'active');
  const nextCourse = courses
    .map((c) => ({ c, s: courseStats(collections, c) }))
    .sort((a, b) => String(a.s.lastTouched || '').localeCompare(String(b.s.lastTouched || '')))[0];
  return {
    mode: mode ? { name: mode.name, icon: mode.icon, hidePrayers: !!mode.hidePrayers } : null,
    mood: day.mood || null,
    energy: day.energy || null,
    habits: habitsToday(collections, today, ctx),
    prayers: { done: PRAYERS.filter((p) => prayers[p.key]).length, total: PRAYERS.length },
    deadlines: upcomingDeadlines(collections, today).slice(0, 3),
    dare: dare ? { id: dare.id, text: dare.text } : null,
    decisionsDue: decisionsByStatus(collections, today).due.length,
    phase,
    protein: num(body.protein),
    proteinMin: settings.proteinTarget?.min ?? null,
    steps: num(day.steps),
    stepGoal: settings.stepGoal ?? null,
    money: { remaining: month.remaining, spent: month.spent, income: month.income },
    savings: goals[0] ? { name: goals[0].name, pct: Math.round(goals[0].progress.pct * 100) } : null,
    writeTo: someoneToWriteTo(collections, today),
    book: reading[0] ? { title: reading[0].title, pct: bookProgress(reading[0]) } : null,
    course: nextCourse ? { title: nextCourse.c.title || nextCourse.c.name, pct: nextCourse.s.pct } : null,
  };
}

/** This week so far (Monday to today), across rooms. */
export function weekSummary(collections, today) {
  const from = weekStartKey(today);
  const days = rangeKeys(from, today);
  const inWeek = (d) => d && d >= from && d <= today;
  const ctx = buildHabitContext(collections);
  let scheduled = 0;
  let done = 0;
  for (const h of live(collections, 'habit').filter((x) => !x.archived)) {
    for (const d of days) {
      if (!isScheduled(h, d) || isExcused(h, d, ctx)) continue;
      scheduled++;
      if (isDone(levelOn(h, d, ctx))) done++;
    }
  }
  const brave = live(collections, 'dare').filter((d) => d.outcome && d.outcome !== 'inProgress' && inWeek(d.date)).length;
  return {
    from,
    habitPct: scheduled ? Math.round((done / scheduled) * 100) : null,
    workouts: live(collections, 'workout').filter((w) => w.done !== false && inWeek(w.date)).length,
    brave,
    goodThings: live(collections, 'wellbeingEntry').filter((e) => e.kind === 'goodThing' && inWeek(e.date)).length,
    pagesRead: live(collections, 'readingSession').filter((r) => inWeek(r.date)).reduce((a, r) => a + (num(r.pages) || 0), 0),
    quranPages: live(collections, 'quranLog').filter((q) => inWeek(q.date)).reduce((a, q) => a + (num(q.pages) || 0), 0),
    spent: live(collections, 'transaction').filter((t) => t.type === 'expense' && inWeek(t.date)).reduce((a, t) => a + (num(t.amount) || 0), 0),
    braveTotal: courageStats(collections).brave,
  };
}

/**
 * Cross-room curiosities. Each compares two groups of days and is shown only when both
 * groups have at least `minDays` days and the gap is big enough to be worth noticing.
 * Phrased as gentle observations, never verdicts.
 */
export function crossRoomInsights(collections, today, { lookback = 90, minDays = 5 } = {}) {
  const from = shiftKey(today, -lookback);
  const dayLogs = new Map(live(collections, 'dayLog').filter((d) => d.date >= from && d.date <= today).map((d) => [d.date, d]));
  const workoutDays = new Set(live(collections, 'workout').filter((w) => w.done !== false).map((w) => w.date));
  const goodDays = new Set(live(collections, 'wellbeingEntry').filter((e) => e.kind === 'goodThing').map((e) => e.date));
  const quranDays = new Set(live(collections, 'quranLog').map((q) => q.date));
  const braveDays = new Set(live(collections, 'dare').filter((d) => d.outcome && d.outcome !== 'inProgress').map((d) => d.date));
  const out = [];

  const compare = (metric, label, split, yesText, noText, minGap) => {
    const yes = [];
    const no = [];
    for (const [date, d] of dayLogs) {
      const v = num(metric(d, date));
      if (v == null) continue;
      (split(date, d) ? yes : no).push(v);
    }
    if (yes.length < minDays || no.length < minDays) return;
    const a = avg(yes);
    const b = avg(no);
    if (a - b >= minGap) out.push({ key: `${label}:${yesText}`, text: `On days ${yesText}, your ${label} averaged ${round1(a)}, compared with ${round1(b)} on days ${noText}.`, gap: a - b, n: yes.length + no.length });
  };

  const mood = (d) => d.mood;
  const energy = (d) => d.energy;
  compare(mood, 'mood', (date) => workoutDays.has(date), 'you moved your body', 'you rested', 0.4);
  compare(energy, 'energy', (date) => workoutDays.has(date), 'you moved your body', 'you rested', 0.4);
  compare(mood, 'mood', (date) => goodDays.has(date), 'you wrote down a good thing', 'you didn’t', 0.4);
  compare(mood, 'mood', (date) => quranDays.has(date), 'you read Quran', 'you didn’t', 0.4);
  compare(mood, 'mood', (date) => braveDays.has(date), 'you did a brave thing', 'you didn’t', 0.4);
  compare(mood, 'mood', (date) => (num(dayLogs.get(shiftKey(date, -1))?.sleep) ?? num(dayLogs.get(date)?.sleep) ?? 0) >= 7, 'after 7 or more hours of sleep', 'with less sleep', 0.4);
  compare(energy, 'energy', (date) => !!dayLogs.get(shiftKey(date, -1))?.shutdownDone, 'after you clocked out on time', 'after a late night', 0.4);

  // Energy by cycle phase: a description, not a comparison of better and worse.
  const stats = cycleStats(collections);
  if (stats.cycles.length) {
    const byPhase = {};
    for (const [date, d] of dayLogs) {
      const e = num(d.energy);
      const p = phaseOn(date, stats);
      if (e == null || !p) continue;
      (byPhase[p] ||= []).push(e);
    }
    const phases = Object.entries(byPhase).filter(([, xs]) => xs.length >= minDays).map(([p, xs]) => ({ p, a: avg(xs) }));
    if (phases.length >= 2) {
      phases.sort((x, y) => y.a - x.a);
      const hi = phases[0];
      const lo = phases.at(-1);
      if (hi.a - lo.a >= 0.5) out.push({ key: 'energy:phase', text: `Your energy tends to be highest in your ${hi.p.toLowerCase()} phase (${round1(hi.a)}) and gentlest in your ${lo.p.toLowerCase()} phase (${round1(lo.a)}). Plan kindly around it.`, gap: hi.a - lo.a, n: phases.length });
    }
  }
  return out.sort((x, y) => y.gap - x.gap).slice(0, 4);
}

/** Everything Home needs in one call. */
export function homeInsights(collections, today, settings) {
  return {
    today: todaySummary(collections, today, settings),
    week: weekSummary(collections, today),
    curiosities: crossRoomInsights(collections, today),
    habitLinks: correlations(collections, today).slice(0, 3),
  };
}
