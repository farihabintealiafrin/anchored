// Proof of Progress: a calm receipt of real, finished things, worked out from her records every
// time (never stored). Shown on Home and in the Calm Sanctuary for low-confidence days.
import { isLive } from '../records.js';
import { shiftKey, rangeKeys } from '../../lib/days.js';
import { examLists } from './mind.js';
import { courageStats } from './courage.js';
import { buildHabitContext, levelOn, isDone, isScheduled } from './habits.js';

const live = (byId) => Object.values(byId || {}).filter(isLive);
const PAST_SUBMITTED = ['Submitted', 'Interview', 'Result'];

/**
 * Everything she has actually finished, in plain counts plus the most recent few.
 * `days` is the window for "habits kept lately" (default 30).
 */
export function proofOfProgress(collections, today, { days = 30 } = {}) {
  const exams = examLists(collections).archived.map((e) => ({ name: e.plan.test || 'Exam', score: e.score, date: e.date }));
  const courses = live(collections.course).filter((c) => c.status === 'done').map((c) => ({ name: c.title || 'Course', date: (c.updatedAt || '').slice(0, 10) }));
  const books = live(collections.book).filter((b) => b.shelf === 'finished').map((b) => ({ name: b.title || 'A book', date: b.finishDate || '' }));
  const courage = courageStats(collections);
  const rejections = courage.badges.map((d) => ({ name: d.text, date: d.date }));
  const applications = live(collections.application).filter((a) => PAST_SUBMITTED.includes(a.stage)).map((a) => ({ name: a.name || 'Application', date: a.deadline || '' }));
  const milestones = live(collections.milestone).filter((m) => m.done).length;

  // Habit check-ins over the window: every full or floor day counts.
  const ctx = buildHabitContext(collections);
  const habits = live(collections.habit).filter((h) => !h.archived);
  const from = shiftKey(today, -(days - 1));
  let habitDays = 0;
  const daysWithAny = new Set();
  for (const day of rangeKeys(from, today)) {
    for (const h of habits) {
      if (!isScheduled(h, day)) continue;
      if (isDone(levelOn(h, day, ctx))) {
        habitDays += 1;
        daysWithAny.add(day);
      }
    }
  }

  const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
  const recent = [
    ...exams.map((x) => ({ ...x, kind: 'Exam finished', icon: 'GraduationCap', to: '/mind' })),
    ...courses.map((x) => ({ ...x, kind: 'Course finished', icon: 'Library', to: '/mind/courses' })),
    ...books.map((x) => ({ ...x, kind: 'Book read', icon: 'BookOpen', to: '/mind/books' })),
    ...rejections.map((x) => ({ ...x, kind: 'Asked, and heard no', icon: 'Award', to: '/courage' })),
    ...applications.map((x) => ({ ...x, kind: 'Application sent', icon: 'Send', to: '/mind/applications' })),
  ]
    .filter((x) => x.date)
    .sort(byDate)
    .slice(0, 6);

  return {
    exams,
    courses,
    books,
    rejections,
    braveThings: courage.brave,
    applications,
    milestones,
    habitCheckIns: habitDays,
    habitDays: daysWithAny.size,
    days,
    recent,
    empty: !exams.length && !courses.length && !books.length && !courage.brave && !applications.length && !milestones && !habitDays,
  };
}
