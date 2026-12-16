// Fitting the year plan into real weeks: tiers, quiet periods, the burnout rule and this
// week's plan steps. All worked out from records and settings; nothing here is stored.
import { isLive } from '../records.js';
import { opportunityList } from './opportunities.js';
import { daysBetween, fromKey, shiftKey, toKey, weekStartKey, WEEKDAYS_SHORT } from '../../lib/days.js';
import { hijriParts } from '../../lib/hijri.js';
import { format } from 'date-fns';

const live = (byId) => Object.values(byId || {}).filter(isLive);

export const TIERS = [
  { value: 1, label: 'Tier 1 · Core', short: 'Tier 1', hint: 'Protected. Always planned first.' },
  { value: 2, label: 'Tier 2 · High', short: 'Tier 2', hint: 'Important, after the core.' },
  { value: 3, label: 'Tier 3 · Opportunistic', short: 'Tier 3', hint: 'If there is room.' },
  { value: 4, label: 'Tier 4 · Nice to have', short: 'Tier 4', hint: 'The first to rest when things get full.' },
];
const cleanTier = (t) => (Number(t) >= 1 && Number(t) <= 4 ? Number(t) : null);
export const tierLabel = (t) => TIERS.find((x) => x.value === cleanTier(t))?.short || '';

/** A step's tier: its own, else its opportunity's, else Tier 2. */
export function stepTier(step, opps = {}) {
  return cleanTier(step.tier) || cleanTier(opps[step.opportunityId]?.tier) || 2;
}

export const PLAN_DEFAULTS = {
  links: { folder: '', doc: '', sheet: '' },
  focusDays: [0, 1, 2, 3, 4], // Sunday–Thursday daytime; evenings and weekends are for classes
  classDays: [],
  perWeek: 6,
  pausedTiers: [],
  quiet: [], // her own quiet periods: { id, name, from, to, kind: 'rest' | 'gentle' }
  calendarQuiet: true, // Ramadan, Eid, Ashura and Pohela Boishakh
};
export const planSettings = (settings) => ({ ...PLAN_DEFAULTS, ...(settings?.plan || {}), links: { ...PLAN_DEFAULTS.links, ...(settings?.plan?.links || {}) } });

// ---------- Quiet periods ----------

/**
 * Calendar days that ask for a lighter week. 'rest' = nothing planned that day;
 * 'gentle' = a lighter load (Ramadan). Hijri days follow her ±1 adjustment.
 */
function calendarLabel(key, offset) {
  if (key.slice(5) === '04-14') return { name: 'Pohela Boishakh', kind: 'rest' };
  const h = hijriParts(fromKey(key), offset);
  if (!h) return null;
  if (h.month === 9) return { name: 'Ramadan', kind: 'gentle' };
  if (h.month === 10 && h.day <= 3) return { name: 'Eid al-Fitr', kind: 'rest' };
  if (h.month === 12 && h.day >= 10 && h.day <= 13) return { name: 'Eid al-Adha', kind: 'rest' };
  if (h.month === 1 && (h.day === 9 || h.day === 10)) return { name: 'Ashura', kind: 'rest' };
  return null;
}

/** What kind of day this is, or null for an ordinary day. Her own periods win. */
export function quietDay(key, settings) {
  const p = planSettings(settings);
  const own = p.quiet.find((q) => q.from && q.to && key >= q.from && key <= q.to);
  if (own) return { name: own.name || 'A quiet stretch', kind: own.kind === 'gentle' ? 'gentle' : 'rest', own: true };
  return p.calendarQuiet ? calendarLabel(key, settings?.hijriOffset || 0) : null;
}

/** Quiet periods between two dates, joined into stretches: [{ name, kind, from, to }]. */
export function quietPeriods(from, to, settings) {
  const out = [];
  for (let k = from; k <= to; k = shiftKey(k, 1)) {
    const q = quietDay(k, settings);
    const last = out[out.length - 1];
    if (q && last && last.name === q.name && last.to === shiftKey(k, -1)) last.to = k;
    else if (q) out.push({ name: q.name, kind: q.kind, own: !!q.own, from: k, to: k });
  }
  return out;
}

/** Quiet periods that touch a month ('2027-02'). */
export function quietInMonth(monthKey, settings) {
  const from = `${monthKey}-01`;
  const to = toKey(new Date(Number(monthKey.slice(0, 4)), Number(monthKey.slice(5, 7)), 0));
  return quietPeriods(from, to, settings);
}

export function quietText(q) {
  const range = q.from === q.to ? format(fromKey(q.from), 'd MMM') : `${format(fromKey(q.from), 'd MMM')} – ${format(fromKey(q.to), 'd MMM')}`;
  return `${q.name}, ${range}`;
}

// ---------- The burnout rule ----------

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/**
 * Her rule: if two weeks in a row she sleeps under 6 hours, or falls behind on MSc readings,
 * drop the lowest active item. Sleep comes from the check-in (`dayLog.sleep`, at least 3 nights
 * logged in a week); readings come from the weekly question (`planCheck`).
 */
export function burnoutCheck(collections, settings, today) {
  const logs = new Map(live(collections.dayLog).map((d) => [d.date, d]));
  const week = (end) => {
    const nights = [];
    for (let i = 0; i < 7; i++) {
      const v = Number(logs.get(shiftKey(end, -i))?.sleep);
      if (v > 0) nights.push(v);
    }
    return nights.length >= 3 ? avg(nights) : null;
  };
  const last = week(shiftKey(today, -1));
  const before = week(shiftKey(today, -8));
  const shortSleep = last != null && before != null && last < 6 && before < 6;
  const checks = new Map(live(collections.planCheck).map((c) => [c.weekStart, c]));
  const thisWeek = weekStartKey(today);
  const prevWeek = shiftKey(thisWeek, -7);
  const behind = !!checks.get(thisWeek)?.readingsBehind && !!checks.get(prevWeek)?.readingsBehind;
  const lowest = lowestActiveTier(collections, settings);
  return {
    tripped: (shortSleep || behind) && lowest != null && lowest > 1,
    shortSleep,
    behind,
    sleepLastWeek: last,
    lowest,
    askedThisWeek: checks.has(thisWeek),
    thisWeek,
  };
}

/** The lowest tier that still has open opportunities and isn't resting. Tier 1 never rests. */
export function lowestActiveTier(collections, settings) {
  const paused = planSettings(settings).pausedTiers;
  const tiers = opportunityList(collections)
    .filter((o) => ['Watching', 'Planning', 'Applied'].includes(o.status || 'Watching'))
    .map((o) => cleanTier(o.tier))
    .filter((t) => t && t > 1 && !paused.includes(t));
  return tiers.length ? Math.max(...tiers) : null;
}

export const isResting = (tier, settings) => planSettings(settings).pausedTiers.includes(tier) && tier > 1;

// ---------- This week ----------

/**
 * The next seven days of plan steps, placed on her free daytime days. Tier 1 is placed first
 * and is never pushed out by lower tiers; lower tiers fill only the room left. Rest days get
 * nothing; a gentle stretch (Ramadan) takes a lighter load. A step with a date lands on the
 * last free day before or on it. Steps already sent to Today's list sit on their task's day.
 */
export function weekPlan(collections, settings, today) {
  const p = planSettings(settings);
  const opps = Object.fromEntries(opportunityList(collections).map((o) => [o.id, o]));
  const sent = new Map(live(collections.task).filter((t) => t.opportunityStepId).map((t) => [t.opportunityStepId, t]));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shiftKey(today, i);
    const quiet = quietDay(date, settings);
    const free = p.focusDays.includes(fromKey(date).getDay()) && quiet?.kind !== 'rest';
    return { date, label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : WEEKDAYS_SHORT[fromKey(date).getDay()] + format(fromKey(date), ' d MMM'), quiet, free, items: [] };
  });
  const freeDays = days.filter((d) => d.free);
  const gentle = days.filter((d) => d.quiet?.kind === 'gentle').length >= 4;
  const capacity = Math.max(1, gentle ? Math.ceil(p.perWeek * 0.6) : Number(p.perWeek) || 6);
  const horizon = shiftKey(today, 6);
  const thisMonth = today.slice(0, 7);

  const open = live(collections.opportunityStep)
    .filter((s) => !s.done && !s.skipped)
    .map((s) => ({ step: s, tier: stepTier(s, opps), opp: opps[s.opportunityId] || null }))
    .filter(({ step, tier, opp }) => {
      if (isResting(tier, settings)) return false;
      if (opp && ['Not this time', 'Skipped'].includes(opp.status)) return false;
      if (step.date) return step.date <= shiftKey(today, tier === 1 ? 20 : 13);
      const m = step.month || '';
      return m && m <= thisMonth;
    })
    .sort((a, b) => a.tier - b.tier || String(a.step.date || '9999').localeCompare(String(b.step.date || '9999')) || (a.step.order ?? 0) - (b.step.order ?? 0));

  const later = [];
  let placed = 0;
  const load = (d) => d.items.length;
  for (const item of open) {
    const task = sent.get(item.step.id);
    if (task && !task.done && task.date && task.date >= today && task.date <= horizon) {
      days.find((d) => d.date === task.date).items.push({ ...item, task });
      placed++;
      continue;
    }
    if (placed >= capacity || !freeDays.length) {
      later.push(item);
      continue;
    }
    let target = null;
    if (item.step.date && item.step.date <= horizon) {
      const before = freeDays.filter((d) => d.date <= item.step.date);
      target = before.length ? before.reduce((a, b) => (load(b) <= load(a) ? b : a)) : null;
    }
    target ||= freeDays.reduce((a, b) => (load(b) < load(a) ? b : a));
    target.items.push({ ...item, task: task && !task.done ? task : null });
    placed++;
  }
  return { days, later, capacity, gentle, tier1Count: open.filter((x) => x.tier === 1).length };
}

/** Where a step sent to Today goes on the matrix: Tier 1 is Do First when due within 2 days, else Growth Zone. */
export function quadrantFor(tier, step, date) {
  if (tier === 1) return step.date && daysBetween(date, step.date) <= 2 ? 'doFirst' : 'schedule';
  return tier === 2 ? 'schedule' : undefined;
}
