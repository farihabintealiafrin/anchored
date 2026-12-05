// Review stats, Year in Pixels, On This Day, correlations. All worked out live.
import { isLive } from '../records.js';
import { rangeKeys, shiftKey, monthOf } from '../../lib/days.js';
import { buildHabitContext, completion, isDone, levelOn, isScheduled, isExcused } from './habits.js';
import { goalProgress } from './goals.js';
import { clockedOutOnTime } from './calm.js';

const liveOf = (collections, c) => Object.values(collections[c] || {}).filter(isLive);
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function periodStats(collections, from, to, today) {
  const end = to > today ? today : to;
  const ctx = buildHabitContext(collections);
  const habits = liveOf(collections, 'habit').filter((h) => !h.archived);
  const habitPcts = habits.map((h) => completion(h, ctx, from, end)).filter((c) => c.counted);
  const inRange = (d) => d && d >= from && d <= to;
  const days = liveOf(collections, 'dayLog').filter((d) => inRange(d.date));
  const tasksDone = liveOf(collections, 'task').filter((t) => t.done && inRange((t.doneAt || '').slice(0, 10)));
  const focus = liveOf(collections, 'focusSession').filter((f) => f.finished && inRange((f.start || '').slice(0, 10)));
  const tx = liveOf(collections, 'transaction').filter((t) => inRange(t.date));
  return {
    habitPct: habitPcts.length ? Math.round((habitPcts.reduce((a, c) => a + c.done, 0) / habitPcts.reduce((a, c) => a + c.counted, 0)) * 100) : null,
    moodAvg: avg(days.map((d) => d.mood).filter(Boolean)),
    energyAvg: avg(days.map((d) => d.energy).filter(Boolean)),
    tasksDone: tasksDone.length,
    growthWins: tasksDone.filter((t) => t.quadrant === 'schedule'),
    focusMinutes: focus.reduce((a, f) => a + (f.minutes || 0), 0),
    clockedOutOnTime: days.filter((d) => clockedOutOnTime(d)).length,
    spent: tx.filter((t) => t.type === 'expense').reduce((a, t) => a + Number(t.amount || 0), 0),
    received: tx.filter((t) => t.type === 'income').reduce((a, t) => a + Number(t.amount || 0), 0),
    goalAvg: (() => {
      const goals = liveOf(collections, 'goal');
      return goals.length ? Math.round(avg(goals.map((g) => goalProgress(g, collections, end, ctx))) * 100) : null;
    })(),
  };
}

/** Year in Pixels: one square per day, coloured by mood (null = nothing logged). */
export function yearPixels(collections, year) {
  const byDate = new Map(liveOf(collections, 'dayLog').map((d) => [d.date, d.mood || null]));
  return rangeKeys(`${year}-01-01`, `${year}-12-31`).map((date) => ({ date, mood: byDate.get(date) ?? null }));
}

/** Same day in past years. The Private Journal (vault) is never included. */
export function onThisDay(collections, today) {
  const md = today.slice(5);
  const year = today.slice(0, 4);
  const sources = [
    ['archiveEntry', (r) => r.date, (r) => r.title || r.body],
    ['letter', (r) => (r.createdAt || '').slice(0, 10), (r) => r.title || 'A letter'],
    ['takeaway', (r) => (r.createdAt || '').slice(0, 10), (r) => r.text],
    ['goalChangeLog', (r) => r.date, (r) => r.whatChanged],
    ['reflection', (r) => r.date, (r) => r.title || r.body],
    ['wellbeingEntry', (r) => r.date, (r) => r.text],
  ];
  const out = [];
  for (const [c, dateOf, textOf] of sources) {
    for (const r of liveOf(collections, c)) {
      if (r.private) continue;
      if (c === 'letter' && r.kind === 'future' && r.sealed && r.openOn > today) continue; // still sealed
      const d = dateOf(r);
      if (d && d.slice(5) === md && d.slice(0, 4) < year) out.push({ collection: c, date: d, text: textOf(r), id: r.id });
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Habit correlations, phrased as curiosities. Only shown with at least `minDays`
 * on each side and a difference of 15 points or more.
 */
export function correlations(collections, today, { lookback = 120, minDays = 10 } = {}) {
  const ctx = buildHabitContext(collections);
  const habits = liveOf(collections, 'habit').filter((h) => !h.archived);
  const days = rangeKeys(shiftKey(today, -lookback), shiftKey(today, -1));
  const conditions = [
    { label: 'clocked out on time the night before', test: (d) => ctx.dayLogs.get(shiftKey(d, -1))?.shutdownDone },
    { label: 'slept 7 hours or more', test: (d) => (ctx.dayLogs.get(d)?.sleep || 0) >= 7 },
    { label: 'had high energy (4–5)', test: (d) => (ctx.dayLogs.get(d)?.energy || 0) >= 4 },
  ];
  const out = [];
  for (const cond of conditions) {
    for (const h of habits) {
      const yes = { n: 0, done: 0 };
      const no = { n: 0, done: 0 };
      for (const d of days) {
        if (!ctx.dayLogs.has(d) || !isScheduled(h, d) || isExcused(h, d, ctx)) continue;
        const bucket = cond.test(d) ? yes : no;
        bucket.n++;
        if (isDone(levelOn(h, d, ctx))) bucket.done++;
      }
      if (yes.n < minDays || no.n < minDays) continue;
      const a = yes.done / yes.n;
      const b = no.done / no.n;
      if (b > 0 && a - b >= 0.15) {
        out.push({ habitId: h.id, text: `On days you ${cond.label}, you were ${Math.round((a / b - 1) * 100)}% more likely to do “${h.name}”.`, strength: a - b });
      }
    }
  }
  return out.sort((x, y) => y.strength - x.strength).slice(0, 5);
}

export { monthOf };
