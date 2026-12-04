// Goal progress, worked out live. Never stored.
import { isLive } from '../records.js';
import { buildHabitContext, completion } from './habits.js';

export const PROGRESS_MODES = [
  { id: 'manual', label: 'I set it myself (slider)' },
  { id: 'milestones', label: 'From its monthly and weekly steps' },
  { id: 'habits', label: 'From linked habits' },
];

/** 0–1 progress for a goal. Courses, books and applications join as their rooms arrive. */
export function goalProgress(goal, collections, today, ctx = buildHabitContext(collections)) {
  const mode = goal.progressMode || 'manual';
  if (mode === 'milestones') {
    const ms = Object.values(collections.milestone || {}).filter((m) => isLive(m) && m.goalId === goal.id);
    return ms.length ? ms.filter((m) => m.done).length / ms.length : 0;
  }
  if (mode === 'habits') {
    const ids = goal.habitIds || [];
    const habits = ids.map((id) => collections.habit?.[id]).filter(isLive);
    if (!habits.length) return 0;
    const from = `${goal.year || today.slice(0, 4)}-01-01`;
    const pcts = habits.map((h) => completion(h, ctx, from, today).pct);
    return pcts.reduce((a, b) => a + b, 0) / pcts.length;
  }
  return Math.max(0, Math.min(1, (goal.manualProgress || 0) / 100));
}
