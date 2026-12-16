// Opportunities: her year plan of programmes, jobs, paper venues, fellowships and funding,
// with dated steps. Everything here is worked out from `opportunity` and `opportunityStep`
// records; "this month", the year plan, the shortlist, watch-outs and busy months are never stored.
import { isLive } from '../records.js';
import { daysBetween, fromKey } from '../../lib/days.js';
import { format } from 'date-fns';

const live = (byId) => Object.values(byId || {}).filter(isLive);

export const OPP_TYPES = [
  { value: 'school', label: 'Summer schools & courses', short: 'Summer school or course', icon: 'Sun' },
  { value: 'job', label: 'Research jobs & RA work', short: 'Research job', icon: 'Briefcase' },
  { value: 'venue', label: 'Paper venues', short: 'Paper venue', icon: 'FileText' },
  { value: 'fellowship', label: 'Fellowships, forums & competitions', short: 'Fellowship or competition', icon: 'Award' },
  { value: 'funding', label: 'Funding for the next degree', short: 'Funding', icon: 'GraduationCap' },
  { value: 'other', label: 'Other', short: 'Other', icon: 'Sparkles' },
];
export const typeOf = (v) => OPP_TYPES.find((t) => t.value === v) || OPP_TYPES[OPP_TYPES.length - 1];

// "Not this time" and "Skipped" are kind endings, never failures.
export const OPP_STATUSES = ['Watching', 'Planning', 'Applied', 'Accepted', 'Not this time', 'Skipped'];
export const OPEN_STATUSES = ['Watching', 'Planning'];

export const DATE_STATUSES = [
  { value: 'confirmed', label: 'Confirmed', hint: 'Checked on the official page.' },
  { value: 'expected', label: 'Expected (last year’s pattern)', hint: 'Based on last year’s date. Check when the new call is out.' },
  { value: 'tba', label: 'To be announced', hint: 'No date yet.' },
];
export const dateStatusLabel = (v) => DATE_STATUSES.find((d) => d.value === v)?.label || '';

export const monthKeyOf = (step) => step.month || (step.date ? String(step.date).slice(0, 7) : '');
export const monthLabel = (key) => (key ? format(fromKey(`${key}-01`), 'MMMM yyyy') : 'Any time');
const nextMonthKey = (key) => {
  const [y, m] = key.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
};

// Steps in one month: dated ones first by date, then the "sometime this month" ones in order.
const stepSort = (a, b) =>
  (a.date ? 0 : 1) - (b.date ? 0 : 1) || String(a.date || '').localeCompare(String(b.date || '')) || (a.order ?? 0) - (b.order ?? 0) || String(a.createdAt).localeCompare(String(b.createdAt));

/** A month with this many steps or more gets a gentle "busy month" note. */
export const BUSY_MONTH = 5;

/**
 * What's on now: this month's steps, anything from earlier still open (kindly, "still open"),
 * and next month's steps as "coming up".
 */
export function thisMonth(collections, today) {
  const key = today.slice(0, 7);
  const next = nextMonthKey(key);
  const steps = live(collections.opportunityStep);
  return {
    key,
    nextKey: next,
    now: steps.filter((s) => monthKeyOf(s) === key).sort(stepSort),
    stillOpen: steps.filter((s) => !s.done && monthKeyOf(s) && monthKeyOf(s) < key).sort(stepSort),
    comingUp: steps.filter((s) => monthKeyOf(s) === next).sort(stepSort),
  };
}

/** The whole plan, one group per month in order. Steps with no month sit at the end. */
export function yearPlan(collections) {
  const groups = new Map();
  for (const s of live(collections.opportunityStep)) {
    const k = monthKeyOf(s);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(s);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
    .map(([key, list]) => {
      const steps = list.sort(stepSort);
      const done = steps.filter((s) => s.done).length;
      return { key, label: monthLabel(key), steps, done, total: steps.length, busy: steps.length >= BUSY_MONTH };
    });
}

// ---------- One home for each thing ----------
// While an opportunity has an Applications card, the card is the only place for its progress,
// deadline and checklist. The opportunity keeps its plan (why, tier, steps) and the outcome.
export const OUTCOMES = ['Accepted', 'Not this time', 'Skipped'];
const STAGE_STATUS = { Shortlisted: 'Planning', 'Preparing documents': 'Planning', Submitted: 'Applied', Interview: 'Applied', Result: 'Applied' };

/** The live Applications card for an opportunity: linked by id, by the card's opportunityId, or by the same seed. */
export function cardFor(collections, opp) {
  const apps = collections.application || {};
  const byId = opp.applicationId && apps[opp.applicationId];
  if (byId && isLive(byId)) return byId;
  return (
    Object.values(apps).find((a) => isLive(a) && ((a.opportunityId && a.opportunityId === opp.id) || (opp.applicationSeed && a.seedKey === opp.applicationSeed))) || null
  );
}

/** An opportunity as she sees it: with a card, its deadline and progress come from the card. */
export function withCard(collections, opp) {
  const card = cardFor(collections, opp);
  if (!card) return opp;
  const own = opp.status || 'Watching';
  const status = OUTCOMES.includes(own) ? own : STAGE_STATUS[card.stage] || (OPEN_STATUSES.includes(own) ? own : 'Watching');
  return { ...opp, deadline: card.deadline || opp.deadline || '', status, card, ownStatus: own };
}

/** Every live opportunity, each merged with its card. */
export function opportunityList(collections) {
  return live(collections.opportunity).map((o) => withCard(collections, o));
}

export const isShortlisted = (o) => Number.isFinite(Number(o.rank)) && o.rank !== '' && o.rank != null;

/** The ranked shortlist, 1 first. */
export function shortlist(collections) {
  return opportunityList(collections)
    .filter(isShortlisted)
    .sort((a, b) => Number(a.rank) - Number(b.rank) || String(a.createdAt).localeCompare(String(b.createdAt)));
}

/** Moves one shortlisted opportunity up (-1) or down (+1). Returns the patches to write. */
export function rerank(list, id, dir) {
  const i = list.findIndex((o) => o.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return [];
  const order = [...list];
  [order[i], order[j]] = [order[j], order[i]];
  return order.map((o, k) => ({ id: o.id, rank: k + 1 })).filter((p) => Number(list.find((o) => o.id === p.id).rank) !== p.rank);
}

/** All opportunities, filtered by type ('' for all), shortlist first, then by next date. */
export function opportunitiesBy(collections, type = '', today = '') {
  return opportunityList(collections)
    .filter((o) => !type || (o.type || 'other') === type)
    .sort((a, b) => {
      const ra = isShortlisted(a) ? Number(a.rank) : 999;
      const rb = isShortlisted(b) ? Number(b.rank) : 999;
      if (ra !== rb) return ra - rb;
      const da = nextDateFor(collections, a, today) || '9999';
      const db = nextDateFor(collections, b, today) || '9999';
      return da.localeCompare(db) || String(a.title).localeCompare(String(b.title));
    });
}

export function stepsFor(collections, oppId) {
  return live(collections.opportunityStep)
    .filter((s) => s.opportunityId === oppId)
    .sort((a, b) => monthKeyOf(a).localeCompare(monthKeyOf(b)) || stepSort(a, b));
}

/** The next date that matters: its deadline, or its next open dated step, whichever is sooner. */
export function nextDateFor(collections, opp, today) {
  const dates = [];
  if (opp.deadline && (!today || opp.deadline >= today)) dates.push(opp.deadline);
  for (const s of stepsFor(collections, opp.id)) if (!s.done && s.date && (!today || s.date >= today)) dates.push(s.date);
  return dates.sort()[0] || '';
}

/** Watch-outs still in force: pinned notes she hasn't cleared and whose end date hasn't passed. */
export function watchOuts(collections, today) {
  return opportunityList(collections)
    .filter((o) => String(o.watchOut || '').trim() && !o.watchOutCleared && (!o.watchOutUntil || o.watchOutUntil >= today))
    .sort((a, b) => String(a.watchOutUntil || '9999').localeCompare(String(b.watchOutUntil || '9999')));
}

/**
 * An expected date (last year's pattern) needs a look once its month is near: within 45 days,
 * or already passed while she is still watching or planning.
 */
export function needsCheck(opp, today) {
  if (opp.dateStatus !== 'expected' || !opp.deadline) return false;
  if (!OPEN_STATUSES.includes(opp.status || 'Watching')) return false;
  return daysBetween(today, opp.deadline) <= 45;
}

/** How many of a step's linked master documents are ready. */
export function stepDocs(collections, step) {
  const keys = step.docKeys || [];
  if (!keys.length) return null;
  const docs = live(collections.masterDoc).filter((d) => keys.includes(d.seedKey));
  return { docs, done: docs.filter((d) => d.done).length, total: docs.length };
}

/** A short summary line for the tab header. */
export function planSummary(collections, today) {
  const opps = opportunityList(collections);
  const { now } = thisMonth(collections, today);
  return {
    opportunities: opps.length,
    applied: opps.filter((o) => ['Applied', 'Accepted'].includes(o.status)).length,
    monthDone: now.filter((s) => s.done).length,
    monthTotal: now.length,
  };
}

/**
 * Steps and opportunity deadlines within `withinDays`, for Today's Do First.
 * An opportunity that already has a pipeline card shows once, through the card.
 */
export function opportunityDeadlines(collections, today, withinDays = 14) {
  const out = [];
  const opps = Object.fromEntries(opportunityList(collections).map((o) => [o.id, o]));
  const push = (id, title, date, source) => {
    const days = daysBetween(today, String(date).slice(0, 10));
    if (days >= 0 && days <= withinDays) out.push({ id, title, days, source, to: '/mind/opportunities' });
  };
  for (const s of live(collections.opportunityStep)) {
    if (s.done || s.skipped || !s.date) continue;
    const opp = opps[s.opportunityId];
    if (opp && !OPEN_STATUSES.includes(opp.status || 'Watching') && opp.status !== 'Accepted') continue;
    push(`opportunityStep:${s.id}`, s.text || 'A step', s.date, 'opportunityStep');
  }
  for (const o of Object.values(opps)) {
    if (!o.deadline || o.card || o.applicationId || !OPEN_STATUSES.includes(o.status || 'Watching')) continue;
    push(`opportunity:${o.id}`, `${o.title || 'An opportunity'}: deadline`, o.deadline, 'opportunity');
  }
  return out;
}

// ---------- Bringing in a plan file ----------

export const PLAN_KIND = 'anchored-opportunity-plan';

const OPP_FIELDS = ['title', 'type', 'rank', 'status', 'why', 'where', 'covered', 'fit', 'cost', 'deadline', 'deadlineText', 'dateStatus', 'checkedOn', 'links', 'notes', 'paperVersion', 'watchOut', 'watchOutUntil', 'applicationSeed', 'tier'];
const STEP_FIELDS = ['text', 'date', 'when', 'month', 'expected', 'notes', 'docKeys', 'order', 'tier', 'nextAction', 'dateBasis', 'category', 'sheetStatus', 'links'];
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const isMonth = (v) => /^\d{4}-\d{2}$/.test(String(v || ''));

/** Checks a plan file's shape. Returns a kind message, or '' when it is fine. */
export function planProblem(plan) {
  if (!plan || typeof plan !== 'object' || plan.kind !== PLAN_KIND) return 'This doesn’t look like an Anchored plan file.';
  if (!Array.isArray(plan.opportunities) || !Array.isArray(plan.steps)) return 'This plan file seems to be missing its lists.';
  return '';
}

function cleanOpp(o) {
  const r = pick(o, OPP_FIELDS);
  r.title = String(r.title || '').trim() || 'An opportunity';
  if (!OPP_TYPES.some((t) => t.value === r.type)) r.type = 'other';
  if (!OPP_STATUSES.includes(r.status)) r.status = 'Watching';
  if (!DATE_STATUSES.some((d) => d.value === r.dateStatus)) r.dateStatus = r.deadline ? 'confirmed' : 'tba';
  if (!isDate(r.deadline)) r.deadline = '';
  if (!isDate(r.watchOutUntil)) r.watchOutUntil = '';
  if (!isDate(r.checkedOn)) r.checkedOn = '';
  r.rank = Number.isFinite(Number(r.rank)) && r.rank !== '' && r.rank != null ? Number(r.rank) : null;
  if (Array.isArray(r.links)) r.links = r.links.join('\n');
  r.tier = Number(r.tier) >= 1 && Number(r.tier) <= 4 ? Number(r.tier) : null;
  return r;
}

function cleanStep(s) {
  const r = pick(s, STEP_FIELDS);
  r.text = String(r.text || '').trim();
  if (!isDate(r.date)) r.date = '';
  if (!isMonth(r.month)) r.month = r.date ? r.date.slice(0, 7) : '';
  r.expected = !!r.expected;
  if (!Array.isArray(r.docKeys)) delete r.docKeys;
  if ('tier' in r) r.tier = Number(r.tier) >= 1 && Number(r.tier) <= 4 ? Number(r.tier) : null;
  return r;
}

/**
 * Works out what bringing in a plan file would do, without writing anything.
 * `idFor(collection, key)` gives the stable id for an item, so the same file never adds twice.
 * Items she has edited, ticked or removed are left exactly as they are.
 */
export function planImport(collections, plan, idFor) {
  const add = [];
  const update = [];
  let kept = 0;
  const version = Number(plan.version) || 1;
  const oppIds = {};
  const consider = (collection, key, fields) => {
    const id = idFor(collection, `plan:${key}`);
    const cur = collections[collection]?.[id];
    if (!cur) add.push({ collection, id, fields: { ...fields, planKey: key, planVersion: version } });
    else if (!cur.deletedAt && cur.updatedAt === cur.importedAt && (cur.planVersion || 0) < version) update.push({ collection, id, fields: { ...fields, planVersion: version } });
    else kept++;
    return id;
  };
  for (const o of plan.opportunities) {
    if (!o?.key) continue;
    oppIds[o.key] = consider('opportunity', o.key, cleanOpp(o));
  }
  for (const s of plan.steps) {
    if (!s?.key || !String(s.text || '').trim()) continue;
    consider('opportunityStep', s.key, { ...cleanStep(s), opportunityId: s.opp ? oppIds[s.opp] || '' : '', done: false });
  }
  const count = (list, c) => list.filter((x) => x.collection === c).length;
  return {
    add,
    update,
    kept,
    newOpps: count(add, 'opportunity'),
    newSteps: count(add, 'opportunityStep'),
    watchOuts: add.filter((x) => x.collection === 'opportunity' && x.fields.watchOut).length,
  };
}
