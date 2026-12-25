// Body, Home & Money: everything here is worked out from her logs. Nothing derived is stored.
import { liveValues } from '../records.js';
import { format, parseISO, subMonths } from 'date-fns';
import { shiftKey, daysBetween, rangeKeys, weekStartKey, monthOf } from '../../lib/days.js';

const live = (coll) => liveValues(coll);
const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const round1 = (n) => Math.round(n * 10) / 10;

// ---------- Weight ----------

/** Weigh-ins and a 7-day moving average for each day in the range. */
export function weightSeries(collections, today, days = 90) {
  const from = shiftKey(today, -(days - 1));
  const byDate = new Map(live(collections.bodyLog).filter((b) => num(b.weight) != null).map((b) => [b.date, num(b.weight)]));
  const rows = [];
  for (const date of rangeKeys(from, today)) {
    const window = rangeKeys(shiftKey(date, -6), date).map((d) => byDate.get(d)).filter((w) => w != null);
    rows.push({ date, label: format(parseISO(date), 'd MMM'), weight: byDate.get(date) ?? null, avg: window.length ? round1(window.reduce((a, b) => a + b, 0) / window.length) : null });
  }
  const withAvg = rows.filter((r) => r.avg != null);
  const latest = withAvg.at(-1)?.avg ?? null;
  const weekAgo = withAvg.find((r) => r.date >= shiftKey(today, -7))?.avg ?? null;
  return { rows, latest, change: latest != null && weekAgo != null ? round1(latest - weekAgo) : null, count: byDate.size };
}

// ---------- Cycle ----------

export const PHASES = [
  { key: 'Menstrual', fill: 'var(--accent)', opacity: 0.22, note: 'Rest is productive. Warmth, iron-rich food, gentle movement.' },
  { key: 'Follicular', fill: 'var(--ring)', opacity: 0.1, note: 'Energy often rises. A good time to try something new.' },
  { key: 'Ovulatory', fill: 'var(--accent-2)', opacity: 0.25, note: 'Often the most social, strong days.' },
  { key: 'Luteal', fill: 'var(--muted)', opacity: 0.14, note: 'Water weight and cravings are normal here. Be extra kind.' },
];
export const DEFAULT_CYCLE = 28;
export const DEFAULT_PERIOD = 5;

export function cyclesSorted(collections) {
  return live(collections.cycle).filter((c) => c.start).sort((a, b) => a.start.localeCompare(b.start));
}

/** Cycle-length history, averages and the next estimate. */
export function cycleStats(collections) {
  const cycles = cyclesSorted(collections);
  const lengths = [];
  for (let i = 1; i < cycles.length; i++) {
    const len = daysBetween(cycles[i - 1].start, cycles[i].start);
    if (len >= 15 && len <= 60) lengths.push({ start: cycles[i - 1].start, length: len, label: format(parseISO(cycles[i - 1].start), 'MMM yy') });
  }
  const periods = cycles.filter((c) => c.end).map((c) => daysBetween(c.start, c.end) + 1).filter((n) => n > 0 && n < 15);
  const recent = lengths.slice(-6);
  const avgLength = recent.length ? Math.round(recent.reduce((a, b) => a + b.length, 0) / recent.length) : DEFAULT_CYCLE;
  const avgPeriod = periods.length ? Math.round(periods.reduce((a, b) => a + b, 0) / periods.length) : DEFAULT_PERIOD;
  const last = cycles.at(-1) || null;
  return { cycles, lengths, avgLength, avgPeriod, last, nextStart: last ? shiftKey(last.start, avgLength) : null, estimated: recent.length < 2 };
}

/** The estimated phase on a date: Menstrual, Follicular, Ovulatory or Luteal. Null without data. */
export function phaseOn(date, stats) {
  const { cycles, avgLength, avgPeriod } = stats;
  let i = -1;
  for (let k = 0; k < cycles.length; k++) if (cycles[k].start <= date) i = k;
  if (i < 0) return null;
  const c = cycles[i];
  const length = cycles[i + 1] ? daysBetween(c.start, cycles[i + 1].start) : avgLength;
  const day = daysBetween(c.start, date) + 1;
  if (!cycles[i + 1] && day > length + 10) return null; // too long ago to guess
  const period = c.end ? daysBetween(c.start, c.end) + 1 : avgPeriod;
  const ovulation = Math.max(period + 2, length - 14);
  if (day <= period) return 'Menstrual';
  if (Math.abs(day - ovulation) <= 1) return 'Ovulatory';
  if (day < ovulation) return 'Follicular';
  return 'Luteal';
}

/** Runs of the same phase, for the coloured bands behind the weight chart. */
export function phaseBands(rows, stats) {
  const bands = [];
  for (const r of rows) {
    const p = phaseOn(r.date, stats);
    const last = bands.at(-1);
    if (p && last?.phase === p && last.end === shiftKey(r.date, -1)) {
      last.end = r.date;
      last.x2 = r.label;
    } else if (p) {
      // Meet the band before it, so the bands sit edge to edge without gaps.
      if (last && last.end === shiftKey(r.date, -1)) last.x2 = r.label;
      bands.push({ phase: p, start: r.date, end: r.date, x1: r.label, x2: r.label });
    }
  }
  return bands;
}

/** Skin score and symptoms by phase: the gentle pattern view. */
export function patternsByPhase(collections, stats) {
  const out = Object.fromEntries(PHASES.map((p) => [p.key, { phase: p.key, skin: [], energy: [], symptoms: {} }]));
  const logs = live(collections.bodyLog);
  const dayLogs = new Map(live(collections.dayLog).map((d) => [d.date, d]));
  let skinDays = 0;
  for (const b of logs) {
    const p = phaseOn(b.date, stats);
    if (!p) continue;
    if (num(b.skin) != null) {
      out[p].skin.push(num(b.skin));
      skinDays++;
    }
    for (const s of b.symptoms || []) out[p].symptoms[s] = (out[p].symptoms[s] || 0) + 1;
  }
  for (const [date, d] of dayLogs) {
    const p = num(d.energy) != null && phaseOn(date, stats);
    if (p) out[p].energy.push(num(d.energy));
  }
  const avg = (a) => (a.length ? round1(a.reduce((x, y) => x + y, 0) / a.length) : null);
  return {
    skinDays,
    ready: skinDays >= 8,
    rows: PHASES.map((p) => ({ phase: p.key, skin: avg(out[p.key].skin), energy: avg(out[p.key].energy), top: Object.entries(out[p.key].symptoms).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k) })),
  };
}

// ---------- Nutrition ----------

export function proteinStatus(protein, target) {
  const p = num(protein);
  if (p == null) return { pct: 0, text: 'Not logged yet' };
  const pct = Math.min(1, p / (target?.min || 90));
  if (p >= (target?.min || 90)) return { pct, text: 'Protein goal met. Strong work.' };
  return { pct, text: `${(target?.min || 90) - p} g to go. Any amount helps.` };
}

// ---------- Strength ----------

export function workoutsSorted(collections) {
  return live(collections.workout).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt)));
}

/** Heaviest weight and total volume per session, for the progressive-overload chart. */
export function exerciseProgress(collections, exerciseId) {
  const rows = [];
  for (const w of [...workoutsSorted(collections)].reverse()) {
    const sets = (w.sets || []).filter((s) => s.exerciseId === exerciseId && num(s.reps));
    if (!sets.length) continue;
    const best = Math.max(...sets.map((s) => num(s.weight) ?? 0));
    const volume = sets.reduce((t, s) => t + (num(s.reps) || 0) * (num(s.weight) || 0), 0);
    rows.push({ date: w.date, label: format(parseISO(w.date), 'd MMM'), best, volume, sets: sets.length });
  }
  return rows;
}

// ---------- Meals & groceries ----------

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const SLOTS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
export const slotKey = (day, slot) => `${day}-${slot}`;

export function planFor(collections, weekStart) {
  return live(collections.mealPlanWeek).find((p) => p.weekStart === weekStart) || null;
}

export const recipeCost = (r) => Math.round((r.ingredients || []).reduce((t, i) => t + (num(i.cost) || 0), 0));
export const recipeProtein = (r) => num(r.protein);

const norm = (s) => String(s || '').trim().toLowerCase();

/**
 * The week's grocery list: every planned recipe's ingredients, combined by name and unit
 * and grouped by category. Pantry items she already has are crossed off.
 */
export function groceryList(collections, weekStart) {
  const plan = planFor(collections, weekStart);
  const recipes = collections.meal || {};
  const pantry = new Set(live(collections.pantryItem).filter((p) => p.have !== false).map((p) => norm(p.name)));
  const checked = new Set(live(collections.groceryItem).filter((g) => g.weekStart === weekStart && g.checked && g.key).map((g) => g.key));
  const items = new Map();
  for (const mealId of Object.values(plan?.slots || {})) {
    const r = recipes[mealId];
    if (!r || r.deletedAt) continue;
    for (const i of r.ingredients || []) {
      const key = `${norm(i.name)}|${norm(i.unit)}`;
      const cur = items.get(key) || { key, name: i.name, unit: i.unit || '', category: i.category || 'Other', qty: 0, cost: 0, recipes: new Set() };
      cur.qty += num(i.qty) || 0;
      cur.cost += num(i.cost) || 0;
      cur.recipes.add(r.name);
      items.set(key, cur);
    }
  }
  const extras = live(collections.groceryItem).filter((g) => g.weekStart === weekStart && !g.key && g.name);
  const list = [...items.values()].map((i) => ({ ...i, qty: round1(i.qty), cost: Math.round(i.cost), recipes: [...i.recipes], inPantry: pantry.has(norm(i.name)), checked: checked.has(i.key) }));
  for (const e of extras) list.push({ key: `extra:${e.id}`, id: e.id, name: e.name, unit: e.unit || '', qty: num(e.qty), category: e.category || 'Other', cost: num(e.cost) || 0, recipes: [], inPantry: false, checked: !!e.checked, extra: true });
  const groups = {};
  for (const i of list.sort((a, b) => a.name.localeCompare(b.name))) (groups[i.category] ||= []).push(i);
  const toBuy = list.filter((i) => !i.inPantry);
  return {
    groups,
    total: toBuy.reduce((t, i) => t + i.cost, 0),
    checkedTotal: toBuy.filter((i) => i.checked).reduce((t, i) => t + i.cost, 0),
    count: toBuy.length,
    checkedCount: toBuy.filter((i) => i.checked).length,
  };
}

/**
 * Prep-day checklist: each planned recipe's prep step, once (section "recipes"),
 * plus her own steps, each in a prep section (soak, batch cook, chop…).
 */
export function prepList(collections, weekStart) {
  const plan = planFor(collections, weekStart);
  const steps = new Map();
  for (const mealId of Object.values(plan?.slots || {})) {
    const r = collections.meal?.[mealId];
    if (r && !r.deletedAt && r.prep) steps.set(`${r.id}`, { key: r.id, text: `${r.prep} (${r.name})`, done: !!plan?.prepDone?.[r.id], section: 'recipes' });
  }
  for (const x of plan?.extraPrep || []) steps.set(x.id, { key: x.id, text: x.text, done: !!plan?.prepDone?.[x.id], extra: true, section: x.section || 'other' });
  return [...steps.values()];
}

/** Recipes in the library, filtered by category ('' for all) and words. */
export function recipesIn(recipes, category = '', q = '') {
  const words = String(q).trim().toLowerCase();
  return recipes.filter(
    (r) =>
      (!category || (r.category || 'Other') === category) &&
      (!words || [r.name, ...(r.tags || []), ...(r.ingredients || []).map((i) => i.name)].join(' ').toLowerCase().includes(words))
  );
}

/** "Breakfast" → 6, for the category dropdown. */
export function recipeCategoryCounts(recipes) {
  const m = new Map();
  for (const r of recipes) m.set(r.category || 'Other', (m.get(r.category || 'Other') || 0) + 1);
  return m;
}

/** Steps as a clean list, from the one-step-per-line text. */
export const recipeSteps = (r) =>
  String(r?.instructions || '')
    .split('\n')
    .map((l) => l.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').trim())
    .filter(Boolean);

/** Which weekday a date falls on in a plan week (0 = Monday), or 0 when outside it. */
export function dayIndexIn(weekStart, today) {
  const d = Math.round((Date.parse(today) - Date.parse(weekStart)) / 86400000);
  return d >= 0 && d < 7 ? d : 0;
}

export function weekProtein(collections, weekStart) {
  const plan = planFor(collections, weekStart);
  const byDay = Object.fromEntries(DAYS.map((d) => [d, 0]));
  for (const [k, mealId] of Object.entries(plan?.slots || {})) {
    const r = collections.meal?.[mealId];
    if (r && !r.deletedAt) byDay[k.split('-')[0]] += recipeProtein(r) || 0;
  }
  return byDay;
}

// ---------- Money ----------

export const monthKey = (date) => monthOf(date);
export const monthLabel = (m) => format(parseISO(`${m}-01`), 'MMMM yyyy');

export function categoriesSorted(collections) {
  return live(collections.budgetCategory).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

/** Her plan for a month, or the most recent earlier plan so she never starts from zero. */
export function budgetFor(collections, month) {
  const all = live(collections.budgetMonth).sort((a, b) => a.month.localeCompare(b.month));
  const own = all.find((b) => b.month === month);
  if (own) return { ...own, inherited: false };
  const prev = all.filter((b) => b.month < month).at(-1);
  return { month, income: prev?.income ?? '', limits: prev?.limits || {}, inherited: !!prev };
}

export function txIn(collections, month) {
  return live(collections.transaction).filter((t) => String(t.date || '').startsWith(month)).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt)));
}

/** Income, spending by category, saving and what's left for the month. */
export function monthSummary(collections, month) {
  const plan = budgetFor(collections, month);
  const tx = txIn(collections, month);
  const cats = categoriesSorted(collections);
  const extraIncome = tx.filter((t) => t.type === 'income').reduce((a, t) => a + (num(t.amount) || 0), 0);
  const income = (num(plan.income) || 0) + extraIncome;
  const spentBy = {};
  for (const t of tx) if (t.type === 'expense' || t.type === 'saving') spentBy[t.categoryId || 'none'] = (spentBy[t.categoryId || 'none'] || 0) + (num(t.amount) || 0);
  const spent = tx.filter((t) => t.type === 'expense').reduce((a, t) => a + (num(t.amount) || 0), 0);
  const saved = tx.filter((t) => t.type === 'saving').reduce((a, t) => a + (num(t.amount) || 0), 0);
  const rows = cats.map((c) => ({ id: c.id, name: c.name, icon: c.icon, budget: num(plan.limits?.[c.id]) || 0, spent: spentBy[c.id] || 0 }));
  if (spentBy.none) rows.push({ id: 'none', name: 'Not sorted yet', icon: 'Wallet', budget: 0, spent: spentBy.none });
  const giving = cats.filter((c) => c.giving).reduce((t, c) => t + (spentBy[c.id] || 0), 0);
  return { plan, income, spent, saved, giving, remaining: income - spent - saved, rows };
}

export function monthTrend(collections, month, months = 6) {
  const out = [];
  for (let i = months - 1; i >= 0; i--) {
    const m = format(subMonths(parseISO(`${month}-01`), i), 'yyyy-MM');
    const s = monthSummary(collections, m);
    out.push({ month: m, label: format(parseISO(`${m}-01`), 'MMM'), spent: s.spent, saved: s.saved, income: s.income });
  }
  return out;
}

export function savingsProgress(collections, goal) {
  const saved = live(collections.transaction).filter((t) => t.savingsGoalId === goal.id).reduce((a, t) => a + (num(t.amount) || 0), 0) + (num(goal.startingAmount) || 0);
  const target = num(goal.target) || 0;
  return { saved, target, pct: target ? Math.min(1, saved / target) : 0 };
}

export const money = (n, symbol = '৳') => `${symbol}${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
export { weekStartKey };

// ---------- Recipe scaler and "send missing to groceries" (worked out each time; never stored) ----------

/**
 * Scale a recipe from the amount she has of one ingredient: 'have' grams of ingredient #index.
 * Returns the factor and every ingredient at the new amount (rounded to one decimal).
 */
export function scaleRecipe(recipe, index, have) {
  const list = recipe?.ingredients || [];
  const base = num(list[index]?.qty);
  const amount = num(have);
  if (!base || !amount || amount <= 0) return { factor: 1, ingredients: list };
  const factor = amount / base;
  return {
    factor,
    ingredients: list.map((i, n) => (n === index ? { ...i, qty: amount } : num(i.qty) ? { ...i, qty: round1(num(i.qty) * factor) } : i)),
  };
}

/**
 * Ingredients of a recipe that are not in her pantry and not already on this week's grocery list
 * (from the meal plan or added by hand). These are what "Send missing to groceries" adds.
 */
export function missingIngredients(collections, recipe, weekStart, ingredients = recipe?.ingredients || []) {
  const { groups } = groceryList(collections, weekStart);
  const onList = new Set(Object.values(groups).flat().filter((i) => !i.inPantry).map((i) => norm(i.name)));
  const pantry = new Set(live(collections.pantryItem).filter((p) => p.have !== false).map((p) => norm(p.name)));
  return ingredients.filter((i) => i.name && !pantry.has(norm(i.name)) && !onList.has(norm(i.name)));
}

// ---------- Swim log (Body → Movement) ----------
export const SWIM_FOCUS = ['Kicking mechanics', 'Vertical drills', 'Breathing', 'Freestyle', 'Breaststroke', 'Backstroke', 'Treading water', 'Endurance'];

/** Swim sessions, newest first, each with distance worked out from laps × pool length. */
export function swimSessions(collections) {
  return live(collections.swimSession)
    .map((s) => ({ ...s, distance: num(s.laps) && num(s.poolLength) ? Math.round(num(s.laps) * num(s.poolLength)) : null }))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

/** The last `n` sessions in date order, for the trend chart. */
export function swimTrend(collections, n = 12) {
  return swimSessions(collections)
    .slice(0, n)
    .reverse()
    .map((s) => ({ date: s.date, laps: num(s.laps), minutes: num(s.minutes), distance: s.distance }));
}
