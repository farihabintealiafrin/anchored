// Today-room selectors.
import { isLive } from '../records.js';
import { daysBetween } from '../../lib/days.js';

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
 * Deadlines 14 days away or less, from applications and Master's Compass programmes.
 * They show in Do First automatically (no task copy is stored).
 */
export function upcomingDeadlines(collections, today, withinDays = 14) {
  const out = [];
  for (const c of ['application', 'programme']) {
    for (const r of Object.values(collections[c] || {})) {
      if (!isLive(r) || !r.deadline) continue;
      if (c === 'application' && r.stage === 'Result') continue;
      const days = daysBetween(today, r.deadline.slice(0, 10));
      if (days >= 0 && days <= withinDays) out.push({ id: `${c}:${r.id}`, title: r.name || r.programmeName || r.university || 'Deadline', days, source: c });
    }
  }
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
