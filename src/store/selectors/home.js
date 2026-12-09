// Home: decluttering jobs and things to make. Progress is worked out here, never stored.
import { isLive } from '../records.js';
import { MAKE_STATUSES } from '../../data/seed/home.js';

/** { done, total, pct } for one job's steps. */
export function tidyProgress(job) {
  const steps = job?.steps || [];
  const done = steps.filter((s) => s.done).length;
  return { done, total: steps.length, pct: steps.length ? Math.round((done / steps.length) * 100) : 0 };
}

/** Jobs still going first (fewest steps left first), then finished ones. */
export function tidyJobs(collections) {
  return Object.values(collections.tidyJob || {})
    .filter(isLive)
    .map((j) => ({ ...j, progress: tidyProgress(j) }))
    .sort((a, b) => {
      const fa = a.progress.total && a.progress.done === a.progress.total;
      const fb = b.progress.total && b.progress.done === b.progress.total;
      if (fa !== fb) return fa ? 1 : -1;
      return (a.order ?? 0) - (b.order ?? 0);
    });
}

/** Things to make, grouped by status in pipeline order. */
export function makeBoard(projects) {
  const cols = Object.fromEntries(MAKE_STATUSES.map((s) => [s, []]));
  for (const p of projects) (cols[p.status] || cols.Idea).push(p);
  for (const s of MAKE_STATUSES) cols[s].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return MAKE_STATUSES.map((status) => ({ status, items: cols[status] }));
}

/** { have, total } for a project's materials. */
export function materialsProgress(p) {
  const m = p?.materials || [];
  return { have: m.filter((x) => x.have).length, total: m.length };
}
