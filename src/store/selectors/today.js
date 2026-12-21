// Today-room selectors.
import { isLive } from '../records.js';
import { daysBetween, shiftKey } from '../../lib/days.js';
import { eventOccurrences } from './eventDates.js';
import { examStatus } from './mind.js';
import { opportunityDeadlines } from './opportunities.js';

export const QUADRANTS = [
  { id: 'doFirst', label: 'Do First', hint: 'Urgent and important: an exam date, an application deadline.' },
  { id: 'schedule', label: 'Schedule · Growth Zone', hint: 'Important, not urgent: GRE, courses, strength, the research paper.', gold: true },
  { id: 'delegate', label: 'Delegate / Batch', hint: 'Urgent, not important: admin, formatting, routine replies.' },
  { id: 'letGo', label: 'Let Go', hint: 'Neither: doomscrolling, outrage loops, overthinking old conversations.' },
];

export const LISTS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'parking', label: 'Parking Lot' },
];

/**
 * Deadlines 14 days away or less: applications, Master's Compass programmes, exam dates,
 * and Opportunities steps and deadlines.
 * They show in Do First automatically (no task copy is stored). A programme that already
 * has a pipeline card shows once, through its card.
 */
export function upcomingDeadlines(collections, today, withinDays = 14) {
  const out = [];
  const live = (c) => Object.values(collections[c] || {}).filter(isLive);
  const carded = new Set(live('application').map((a) => a.programmeId).filter(Boolean));
  const push = (id, title, date, source) => {
    if (!date) return;
    const days = daysBetween(today, String(date).slice(0, 10));
    if (days >= 0 && days <= withinDays) out.push({ id, title, days, source });
  };
  for (const r of live('application')) if (r.stage !== 'Result' && !r.archived) push(`application:${r.id}`, r.name || 'Application', r.deadline, 'application');
  for (const r of live('programme')) if (!carded.has(r.id)) push(`programme:${r.id}`, r.programmeName || r.university || 'Deadline', r.deadline, 'programme');
  for (const r of live('testPlan')) if (examStatus(r, collections) === 'active') push(`testPlan:${r.id}`, `${r.test} exam`, r.examDate, 'testPlan');
  for (const r of live('decision')) if (!r.turnedOut && !r.actual) push(`decision:${r.id}`, `Look back on: ${r.title || 'a decision'}`, r.reviewOn, 'decision');
  // Calendar events: deadlines and exams up to 14 days ahead; meetings and personal plans today and tomorrow.
  for (const r of eventOccurrences(collections, today, shiftKey(today, withinDays))) {
    if (r.done) continue;
    const near = ['Deadline', 'Exam'].includes(r.category) ? withinDays : Math.min(1, withinDays);
    const days = daysBetween(today, r.date);
    if (days >= 0 && days <= near) out.push({ id: `event:${r.id}:${r.date}`, title: r.title || 'Event', days, source: 'event' });
  }
  for (const r of live('lifeDirection')) if (!['Chosen', 'Set aside'].includes(r.status)) push(`lifeDirection:${r.id}`, `Decide: ${r.title || 'a direction'}`, r.decideBy, 'lifeDirection');
  for (const r of live('mentor')) if (!r.archived) push(`mentor:${r.id}`, `Follow up with ${r.name || 'a mentor'}`, r.nextFollowup, 'mentor');
  out.push(...opportunityDeadlines(collections, today, withinDays));
  return out.sort((a, b) => a.days - b.days);
}

/** Today's time blocks: her own copy for this date, else the mode's template. */
export function blocksFor(collections, modeKey, date) {
  const all = Object.values(collections.timeBlock || {}).filter((b) => isLive(b) && b.modeKey === modeKey);
  const own = all.filter((b) => b.date === date);
  const list = own.length ? own : all.filter((b) => !b.date);
  return { blocks: list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), isTemplate: !own.length };
}

/** How often each saved bundle pair was actually used. */
export function bundleUsage(collections) {
  const counts = {};
  for (const f of Object.values(collections.focusSession || {})) {
    if (isLive(f) && f.bundlePairId) counts[f.bundlePairId] = (counts[f.bundlePairId] || 0) + 1;
  }
  return counts;
}
