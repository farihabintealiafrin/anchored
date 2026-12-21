// Mind & Learning selectors: pipeline, countdowns, scores, compass, courses, books.
// Everything here is worked out from records; nothing derived is stored.
import { isLive } from '../records.js';
import { daysBetween, fromKey, shiftKey, weekStartKey } from '../../lib/days.js';
import { format } from 'date-fns';

const live = (byId) => Object.values(byId || {}).filter(isLive);
const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.createdAt).localeCompare(String(b.createdAt));

export const PIPELINE = ['Researching', 'Shortlisted', 'Preparing documents', 'Submitted', 'Interview', 'Result'];
export const APP_KINDS = [
  { value: 'programme', label: 'University programme' },
  { value: 'scholarship', label: 'Scholarship' },
  { value: 'school', label: 'Summer school' },
  { value: 'job', label: 'RA role or job' },
];
export const DOC_CHECKLIST = ['CV', 'SOP', 'Transcripts', 'LORs', 'Test scores', 'Fee waiver'];

/**
 * The checklist one card needs. "Test scores" drops out only when she has said
 * neither GRE nor IELTS is needed (unknown still counts, so nothing is forgotten).
 */
export function checklistFor(app) {
  const noTests = app?.greRequired === 'No' && app?.ieltsRequired === 'No';
  return DOC_CHECKLIST.filter((d) => !(noTests && d === 'Test scores'));
}

const deadlineSort = (a, b) => {
  if (!a.deadline && !b.deadline) return byOrder(a, b);
  if (!a.deadline) return 1;
  if (!b.deadline) return -1;
  return a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : byOrder(a, b);
};

/** Cards for the table: one intake ('' for all), filtered, nearest deadline first (no date last). */
export function applicationRows(collections, { intake = '', kind = '', stage = '', country = '', archived = false } = {}, today = '') {
  return live(collections.application)
    .filter((a) => !!a.archived === archived)
    .filter((a) => !intake || intakeOf(a, today) === intake)
    .filter((a) => !kind || (a.kind || 'programme') === kind)
    .filter((a) => !stage || (PIPELINE.includes(a.stage) ? a.stage : 'Researching') === stage)
    .filter((a) => !country || (a.country || '').trim().toLowerCase() === country.toLowerCase())
    .sort(deadlineSort);
}

/** Countries her cards use, for the filter. */
export function applicationCountries(collections) {
  const seen = new Map();
  for (const a of live(collections.application)) {
    const c = (a.country || '').trim();
    if (c && !seen.has(c.toLowerCase())) seen.set(c.toLowerCase(), c);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}
export const COMPASS_STAGES = ['Exploring', 'Shortlisting', 'Preparing', 'Applying', 'Deciding', 'Enrolled'];
export const PROGRAMME_STATUSES = ['Considering', 'Shortlisted', 'Applying', 'Applied', 'Not for me'];
export const CRITERIA = [
  { key: 'cost', label: 'Cost' },
  { key: 'funding', label: 'Funding' },
  { key: 'researchFit', label: 'Research fit' },
  { key: 'location', label: 'Location & family' },
  { key: 'career', label: 'Career outcomes' },
  { key: 'flexibility', label: 'Can I work alongside?' },
  { key: 'reputation', label: 'Reputation' },
];
export const DEFAULT_WEIGHTS = Object.fromEntries(CRITERIA.map((c) => [c.key, 3]));

/** A gentle next step for each Compass stage. */
export const STAGE_STEPS = {
  Exploring: 'Add one programme you are curious about, even if it feels far away.',
  Shortlisting: 'Rate two programmes on what matters to you, then compare them.',
  Preparing: 'Pick one readiness item and give it fifteen minutes today.',
  Applying: 'Open one application and tick one document off its checklist.',
  Deciding: 'Sit with the Bangladesh-or-abroad reflection, and pray istikhara.',
  Enrolled: 'Alhamdulillah. Write down what helped, for the next person you guide.',
};

/** Whole days until a date ('' or past → null / negative). */
export function daysUntil(date, today) {
  if (!date) return null;
  return daysBetween(today, String(date).slice(0, 10));
}

export function countdownText(days) {
  if (days == null) return 'No date yet';
  if (days < 0) return `${-days} day${days === -1 ? '' : 's'} ago`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

/** The intake she is applying for now: from September on, next year's. */
export function currentIntake(today) {
  const y = Number(String(today).slice(0, 4));
  return String(Number(String(today).slice(5, 7)) >= 9 ? y + 1 : y);
}

/** A card without an intake belongs to the current one. */
export const intakeOf = (app, today) => String(app.intake || currentIntake(today));

/** Intakes to offer: this one, the next, and any others her cards use. */
export function intakeOptions(collections, today) {
  const cur = Number(currentIntake(today));
  const set = new Set([String(cur), String(cur + 1)]);
  for (const a of live(collections.application)) if (a.intake) set.add(String(a.intake));
  return [...set].sort();
}

/** Pipeline columns; pass an intake year to see only that intake ('' for all). */
export function pipelineColumns(collections, intake = '', today = '') {
  const cols = Object.fromEntries(PIPELINE.map((s) => [s, []]));
  for (const a of live(collections.application).sort(deadlineSort)) {
    if (a.archived) continue;
    if (intake && intakeOf(a, today) !== intake) continue;
    (cols[a.stage] || cols.Researching).push(a);
  }
  return cols;
}

/** The master document list, grouped, with how many open application cards still need each one. */
export function masterDocs(collections) {
  const apps = live(collections.application).filter((a) => a.stage !== 'Result' && !a.archived);
  const docs = live(collections.masterDoc).sort(byOrder);
  return {
    docs: docs.map((d) => ({ ...d, openIn: d.appKey ? apps.filter((a) => !a.docs?.[d.appKey]).length : 0 })),
    done: docs.filter((d) => d.done).length,
    total: docs.length,
  };
}

export function docProgress(app) {
  const docs = app.docs || {};
  const list = checklistFor(app);
  const done = list.filter((d) => docs[d]).length;
  return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
}

/** LoRs: how many she needs (from the card) against the LOR requests linked to it and received. */
export function lorProgress(collections, app) {
  const need = Number(app.lorCount) || 0;
  const linked = live(collections.lorRequest).filter((l) => (l.applicationIds || []).includes(app.id));
  return { need, asked: linked.length, received: linked.filter((l) => l.received).length };
}

/** Documents and LOR requests linked to an application. */
export function linkedDocs(collections, appId) {
  return {
    documents: live(collections.document).filter((d) => (d.applicationIds || []).includes(appId)),
    lors: live(collections.lorRequest).filter((l) => (l.applicationIds || []).includes(appId)),
  };
}

// ---------- Exams (self-serve) ----------
// An exam is a `testPlan` record: `test` (its name), `examDate`, `targets` (per score part),
// `notes`, and since version 5 also `scoreFields` (her own parts, e.g. Total, Quant, Verbal,
// AWA), `status` ('active' | 'archived') and an optional `finalScore`.
// A mock is a `practiceScore` record: `{ testPlanId, date, source, scores: { part: n }, takeaways }`.
// Older practice scores were one record per part (`section`, `score`); they are read as part
// of the mock from the same date, so nothing is rewritten.

/** The score parts of an exam, total first. */
export function examFields(plan, sections = {}) {
  const own = Array.isArray(plan?.scoreFields) ? plan.scoreFields.map((f) => String(f).trim()).filter(Boolean) : [];
  if (own.length) return [...new Set(own)];
  return sections[plan?.test] || ['Total'];
}

/** 'active' or 'archived'. An older exam with no status but a real result counts as finished. */
export function examStatus(plan, collections) {
  if (plan?.status === 'archived' || plan?.status === 'active') return plan.status;
  return live(collections?.testResult).some((r) => r.testPlanId === plan?.id) ? 'archived' : 'active';
}

/** Every mock for one exam, oldest first. Old one-part rows from the same day are grouped into one mock. */
export function examMocks(collections, testPlanId) {
  const out = [];
  const legacy = new Map();
  for (const r of live(collections.practiceScore)) {
    if (r.testPlanId !== testPlanId) continue;
    if (r.scores && typeof r.scores === 'object') {
      out.push({ id: r.id, date: r.date, source: r.source || '', scores: { ...r.scores }, takeaways: r.takeaways || '', ids: [r.id], createdAt: r.createdAt });
      continue;
    }
    if (!r.section) continue;
    const key = r.date;
    const m = legacy.get(key) || { id: `legacy:${key}`, date: r.date, source: '', scores: {}, takeaways: '', ids: [], legacy: true, createdAt: r.createdAt };
    m.scores[r.section] = Number(r.score);
    if (r.source && !m.source) m.source = r.source;
    m.ids.push(r.id);
    legacy.set(key, m);
  }
  return [...out, ...legacy.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.createdAt).localeCompare(String(b.createdAt)));
}

/** Chart points (one per mock) and the parts that have any score. */
export function scoreTrend(collections, testPlanId) {
  const mocks = examMocks(collections, testPlanId);
  const points = mocks.map((m) => ({ id: m.id, date: m.date, label: m.date ? format(fromKey(m.date), 'd MMM') : '', source: m.source, ...m.scores }));
  const parts = [...new Set(mocks.flatMap((m) => Object.keys(m.scores)))];
  return { mocks, points, parts };
}

/** The most recent mock score for each part: { part: { score, date } }. */
export function latestScores(collections, testPlanId) {
  const out = {};
  for (const m of examMocks(collections, testPlanId)) {
    for (const [k, v] of Object.entries(m.scores)) if (v !== '' && v != null) out[k] = { score: v, date: m.date };
  }
  return out;
}

/** Final score and date for a finished exam: her own final score, else the real result's first part. */
export function examFinal(plan, collections, sections = {}) {
  const result = testResults(collections, plan.id)[0];
  const fields = examFields(plan, sections);
  let score = plan.finalScore;
  if (score === '' || score == null) {
    const scores = result?.scores || {};
    const key = fields.find((f) => scores[f] != null && scores[f] !== '') || Object.keys(scores)[0];
    score = key != null ? scores[key] : null;
  }
  return { score: score === '' ? null : score ?? null, date: result?.date || plan.examDate || null };
}

/** Active exams (soonest exam date first) and completed ones (newest first). */
export function examLists(collections, sections = {}) {
  const plans = live(collections.testPlan);
  const active = plans.filter((p) => examStatus(p, collections) === 'active')
    .sort((a, b) => (a.examDate || '9999').localeCompare(b.examDate || '9999') || byOrder(a, b));
  const archived = plans.filter((p) => examStatus(p, collections) === 'archived')
    .map((p) => ({ plan: p, ...examFinal(p, collections, sections) }))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  return { active, archived };
}

/** IELTS bands go up in halves, 0 to 9. */
export const IELTS_BANDS = Array.from({ length: 19 }, (_, i) => i / 2);
export const scoreStep = (test) => (test === 'IELTS' ? 0.5 : test === 'GRE' ? 1 : 'any');

/** IELTS rounds to the nearest half band, GRE to whole points; any other exam keeps up to two decimals. Empty stays empty. */
export function cleanScore(v, test) {
  if (v === '' || v == null) return '';
  const n = Number(v);
  if (!Number.isFinite(n)) return '';
  if (test === 'IELTS') return Math.round(n * 2) / 2;
  if (test === 'GRE') return Math.round(n);
  return Math.round(n * 100) / 100;
}

/** A target is a number (7) or a range ({ min: 6.5, max: 7 }). */
export function targetLabel(t) {
  if (t == null || t === '') return '—';
  if (typeof t === 'object') {
    const { min, max } = t;
    if (min !== '' && min != null && max !== '' && max != null && min !== max) return `${min}–${max}`;
    return String(min ?? max ?? '—');
  }
  return String(t);
}

/** The lower end of a target, for "reached it" checks. */
export const targetMin = (t) => (t && typeof t === 'object' ? Number(t.min ?? t.max) : t === '' || t == null ? null : Number(t));

/** Real exam results for one test plan, newest first. */
export function testResults(collections, testPlanId) {
  return live(collections.testResult)
    .filter((r) => r.testPlanId === testPlanId)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt)));
}

// ---------- Master's Compass ----------

/** Weighted score out of 100 from her ratings (1–5) and her weights (0–5). Null until rated. */
export function weightedScore(programme, weights = DEFAULT_WEIGHTS) {
  const ratings = programme.ratings || {};
  let got = 0;
  let max = 0;
  for (const c of CRITERIA) {
    const w = Number(weights[c.key] ?? 3);
    const r = Number(ratings[c.key]);
    if (!w || !r) continue;
    got += w * r;
    max += w * 5;
  }
  return max ? Math.round((got / max) * 100) : null;
}

export const programmeTitle = (p) => [p.programmeName, p.university].filter(Boolean).join(' · ') || 'A programme to explore';

/** The pipeline card this programme already has (seeded or created when she moved it to Applying). */
export function applicationFor(collections, programmeId) {
  return live(collections.application).find((a) => a.programmeId === programmeId) || null;
}

// ---------- Courses ----------

/** Hours from the focus timer, module progress and when she last touched each course. */
export function courseStats(collections, course) {
  const modules = live(collections.module).filter((m) => m.courseId === course.id).sort(byOrder);
  const sessions = live(collections.focusSession).filter((f) => f.linkKind === 'course' && f.linkId === course.id);
  const minutes = sessions.reduce((n, f) => n + (Number(f.minutes) || 0), 0);
  const done = modules.filter((m) => m.done).length;
  const touches = [course.updatedAt, ...modules.map((m) => m.updatedAt), ...sessions.map((f) => f.start)].filter(Boolean).sort();
  return {
    modules,
    done,
    total: modules.length,
    pct: modules.length ? Math.round((done / modules.length) * 100) : 0,
    hours: Math.round((minutes / 60) * 10) / 10,
    lastTouched: touches.at(-1)?.slice(0, 10) || null,
  };
}

export function touchedText(lastTouched, today) {
  if (!lastTouched) return 'Not opened yet. Whenever you are ready.';
  const d = daysBetween(lastTouched, today);
  if (d <= 0) return 'Touched today';
  if (d === 1) return 'Touched yesterday';
  if (d < 14) return `Last touched ${d} days ago`;
  return `Resting for ${d} days. Fifteen minutes is enough to wake it up.`;
}

/** Splits a pasted list into module titles (bullets and numbers removed). */
export function parseModules(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•·]|\d+[.)]|module\s*\d+[:.)-]?|week\s*\d+[:.)-]?)\s*/i, '').trim())
    .filter(Boolean);
}

// ---------- Books ----------

export const SHELVES = [
  { key: 'reading', label: 'Currently reading' },
  { key: 'want', label: 'Want to read' },
  { key: 'finished', label: 'Finished' },
  { key: 'paused', label: 'Paused' },
];

export function booksOn(collections, shelf) {
  const all = live(collections.book).sort(byOrder);
  if (shelf === 'favourites') return all.filter((b) => b.favourite);
  if (SHELVES.some((s) => s.key === shelf)) return all.filter((b) => (b.shelf || 'want') === shelf);
  return all.filter((b) => (b.shelves || []).includes(shelf));
}

export function bookProgress(book) {
  const pages = Number(book.pages) || 0;
  const read = Number(book.progressPages) || 0;
  if (book.shelf === 'finished') return 100;
  return pages ? Math.min(100, Math.round((read / pages) * 100)) : Number(book.progressPct) || 0;
}

/** Pages read per week (from reading sessions), oldest first. */
export function readingPagesPerWeek(collections, today, weeks = 8) {
  const thisWeek = weekStartKey(today);
  const starts = Array.from({ length: weeks }, (_, i) => shiftKey(thisWeek, -7 * (weeks - 1 - i)));
  const totals = new Map(starts.map((s) => [s, 0]));
  for (const r of live(collections.readingSession)) {
    const k = weekStartKey(r.date);
    if (totals.has(k)) totals.set(k, totals.get(k) + (Number(r.pages) || 0));
  }
  return starts.map((s) => ({ weekStart: s, label: format(fromKey(s), 'd MMM'), pages: totals.get(s) }));
}

export function genreCounts(collections) {
  const counts = new Map();
  for (const b of live(collections.book)) {
    if (b.placeholder && !b.title) continue;
    const g = (b.genre || 'Other').trim() || 'Other';
    counts.set(g, (counts.get(g) || 0) + 1);
  }
  return [...counts.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export function finishedThisYear(collections, year) {
  return live(collections.book).filter((b) => b.shelf === 'finished' && String(b.finishDate || '').startsWith(String(year))).length;
}

/** Calm, readable spine colours (white text passes AA on each). */
export const SPINES = ['#6b3f33', '#3d5a4a', '#454a78', '#6a3650', '#5b5530', '#2f5568', '#7a4a1f', '#4e4e4e'];
export function spineFor(title = '') {
  let h = 0;
  for (const ch of String(title)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SPINES[h % SPINES.length];
}

/** The cover image for a book, only once she has asked for one. */
export function coverUrl(book, size = 'M') {
  const c = book.cover;
  if (!c) return null;
  if (typeof c.data === 'string' && c.data.startsWith('data:image/')) return c.data; // her own upload
  if (c.id) return `https://covers.openlibrary.org/b/id/${encodeURIComponent(c.id)}-${size}.jpg`;
  if (c.isbn) return `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(c.isbn)}-${size}.jpg?default=false`;
  return null;
}
