// Courage & Clarity: everything here is worked out from her dares, values and decisions.
import { liveValues } from '../records.js';
import { addMonths, format, parseISO } from 'date-fns';

const live = (coll) => liveValues(coll);
const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));

// ---------- Dare & Do ----------

export const DARE_TEMPLATE = 'I will try ___ regardless of the outcome.';
export const OUTCOMES = [
  { value: 'inProgress', label: 'In progress' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'rejected', label: 'Rejected / No' },
  { value: 'accepted', label: 'Accepted / Yes' },
  { value: 'started', label: 'Unfinished but started' },
];
export const outcomeLabel = (v) => OUTCOMES.find((o) => o.value === v)?.label || 'In progress';

/** XP for one dare. A rejection earns the most: +10 and a gold Badge of Courage. */
export const XP = { inProgress: 0, attempted: 5, started: 5, rejected: 10, accepted: 10 };
export const XP_PER_LEVEL = 100;
export const DARE_GOAL = 1000;

export const dareFromIdea = (text) => `I will try to ${String(text || '').trim().replace(/[.!]+$/, '')} regardless of the outcome.`;

export function daresSorted(collections) {
  return live(collections.dare).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt).localeCompare(String(a.createdAt)));
}

/** The counter, XP, level ring and badge wall. */
export function courageStats(collections) {
  const dares = daresSorted(collections);
  const brave = dares.filter((d) => d.outcome && d.outcome !== 'inProgress');
  const xp = brave.reduce((t, d) => t + (XP[d.outcome] || 0), 0);
  const badges = brave.filter((d) => d.outcome === 'rejected').sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return {
    total: dares.length,
    brave: brave.length,
    inProgress: dares.length - brave.length,
    accepted: brave.filter((d) => d.outcome === 'accepted').length,
    badges,
    xp,
    level: Math.floor(xp / XP_PER_LEVEL) + 1,
    levelProgress: (xp % XP_PER_LEVEL) / XP_PER_LEVEL,
    toNext: XP_PER_LEVEL - (xp % XP_PER_LEVEL),
  };
}

export const braveText = (n) => `${n} brave thing${n === 1 ? '' : 's'}`;

/** Fear before vs after, oldest first, for the chart and its gentle summary. */
export function fearTrend(collections) {
  const points = daresSorted(collections)
    .filter((d) => num(d.fearBefore) != null && num(d.fearAfter) != null)
    .reverse()
    .map((d, i) => ({ id: d.id, label: d.date ? format(parseISO(d.date), 'd MMM') : `#${i + 1}`, before: num(d.fearBefore), after: num(d.fearAfter), text: d.text }));
  const avg = (k) => (points.length ? Math.round((points.reduce((t, p) => t + p[k], 0) / points.length) * 10) / 10 : null);
  return { points, avgBefore: avg('before'), avgAfter: avg('after'), smaller: points.filter((p) => p.after < p.before).length };
}

// ---------- Decision Desk ----------

export const MAX_VALUES = 5;

export function valuesRanked(collections) {
  return live(collections.value).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
}

/** Her top values become the first criteria of a new decision: rank 1 weighs 5, rank 5 weighs 1. */
export function valueCriteria(values) {
  return values.slice(0, MAX_VALUES).map((v, i) => ({ id: `v-${v.id}`, name: v.name, weight: MAX_VALUES - i, valueId: v.id }));
}

/** Score out of 100 for one option, from her 1–5 scores and the weights (0–5). Null until scored. */
export function optionScore(decision, optionId, { valuesOnly = false } = {}) {
  const scores = decision.scores?.[optionId] || {};
  let got = 0;
  let max = 0;
  for (const c of decision.criteria || []) {
    if (valuesOnly && !c.valueId) continue;
    const w = num(c.weight) ?? 0;
    const s = num(scores[c.id]);
    if (!w || !s) continue;
    got += w * s;
    max += w * 5;
  }
  return max ? Math.round((got / max) * 100) : null;
}

/** One row per option for the matrix chart. */
export function matrixRows(decision) {
  return (decision.options || []).map((o) => ({ id: o.id, name: o.name || 'Option', overall: optionScore(decision, o.id), values: optionScore(decision, o.id, { valuesOnly: true }) }));
}

export const DOORS = [
  { value: '', label: 'Not sure yet' },
  { value: 'two', label: 'Two-way door (I can undo it)' },
  { value: 'one', label: 'One-way door (hard to undo)' },
];

export const TURNED_OUT = [
  { value: '', label: 'Not yet' },
  { value: 'better', label: 'Better than I expected' },
  { value: 'asExpected', label: 'About as I expected' },
  { value: 'different', label: 'Different, and that was okay' },
  { value: 'worse', label: 'Harder than I expected' },
];

export const reviewDateFor = (date) => format(addMonths(parseISO(date), 3), 'yyyy-MM-dd');

export function decisionStatus(d) {
  if (d.turnedOut || d.actual) return 'reviewed';
  if (d.decidedOn) return 'decided';
  return 'open';
}

export function decisionsByStatus(collections, today) {
  const all = live(collections.decision).sort((a, b) => String(b.date || b.createdAt).localeCompare(String(a.date || a.createdAt)));
  const out = { open: [], decided: [], reviewed: [], due: [] };
  for (const d of all) {
    const st = decisionStatus(d);
    out[st].push(d);
    if (st === 'decided' && d.reviewOn && d.reviewOn <= today) out.due.push(d);
  }
  return out;
}

/** How her looked-back decisions turned out. This is the trust-in-myself number. */
export function judgmentTrust(collections) {
  const reviewed = live(collections.decision).filter((d) => d.turnedOut);
  const kind = reviewed.filter((d) => d.turnedOut !== 'worse').length;
  return { reviewed: reviewed.length, kind };
}

export const DIRECTION_STATUSES = ['Exploring', 'Testing', 'Chosen', 'Set aside'];

/**
 * A new decision built from programmes in the Master's Compass: her values first, then the
 * Compass criteria she gave weight to, with her Compass ratings already filled in.
 */
export function decisionFromProgrammes(collections, programmes, weights, { title, today, programmeTitle, criteria }) {
  const options = programmes.map((p) => ({ id: `p-${p.id}`, name: programmeTitle(p), programmeId: p.id }));
  const compass = criteria.filter((c) => Number(weights[c.key] ?? 3) > 0).map((c) => ({ id: `c-${c.key}`, name: c.label, weight: Number(weights[c.key] ?? 3) }));
  const scores = Object.fromEntries(
    programmes.map((p) => [`p-${p.id}`, Object.fromEntries(compass.map((c) => [c.id, p.ratings?.[c.id.slice(2)] ? Number(p.ratings[c.id.slice(2)]) : '']).filter(([, v]) => v))])
  );
  return { title, date: today, options, criteria: [...valueCriteria(valuesRanked(collections)), ...compass], scores, from: 'compass' };
}

// ---------- Umbrella Check (Decision Desk) ----------
// Three quick questions for a favour, plan or commitment, and her yes/no. Patterns are worked out
// from the saved checks each time; never stored.
export const UMBRELLA_QUESTIONS = [
  { key: 'umbrella', label: 'Am I giving away my umbrella here?', yes: 'Yes, I am', no: 'No' },
  { key: 'want', label: 'Do I genuinely want to be around these people, or do this, right now?', yes: 'Yes', no: 'Not really' },
  { key: 'peace', label: 'Will saying yes protect or drain my peace this week?', yes: 'Protect', no: 'Drain' },
];

/** The gentle suggestion from the three answers (she still decides). */
export function umbrellaHint(a = {}) {
  const warnings = (a.umbrella === 'yes') + (a.want === 'no') + (a.peace === 'no');
  if (warnings >= 2) return 'This looks like a kind no.';
  if (warnings === 1) return 'Maybe a smaller yes, or a "not this week".';
  return 'This sounds like a yes that fits you.';
}

export function umbrellaPattern(collections, last = 10) {
  const list = Object.values(collections.umbrellaCheck || {})
    .filter((r) => !r.deletedAt)
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt).localeCompare(String(a.createdAt)));
  const recent = list.slice(0, last);
  return {
    list,
    total: list.length,
    recent: recent.length,
    drains: recent.filter((r) => r.peace === 'no').length,
    umbrellas: recent.filter((r) => r.umbrella === 'yes').length,
    saidNo: recent.filter((r) => r.verdict === 'no').length,
    yesDespiteDrain: recent.filter((r) => r.verdict === 'yes' && r.peace === 'no').length,
  };
}
