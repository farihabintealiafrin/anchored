// "Load sample data" in Settings: six weeks of made-up, generic logs so she can see how the
// charts, streaks and home insights look before her own data fills them. Every record is
// tagged `demo: true` and "Clear sample data" removes them all. Nothing here is personal.
// It never overwrites her own records: a day she has already logged is skipped.
import { useStore } from '../store/index.js';
import { isLive } from '../store/records.js';
import { shiftKey, monthOf } from '../lib/days.js';

const DAYS = 42;

/** A small seeded random generator, so sample data looks the same each time. */
function rng(seed = 7) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

const GOOD = ['A warm cup of tea after Fajr', 'Sunlight through the window', 'A kind message from a friend', 'Finished a hard chapter', 'Rain on the roof', 'A slow walk after dinner', 'Laughed with family', 'A quiet hour to read'];
const DARES = [
  ['I will try asking a question in class regardless of the outcome.', 'accepted'],
  ['I will try emailing a professor about their research regardless of the outcome.', 'rejected'],
  ['I will try sharing my essay with a friend regardless of the outcome.', 'started'],
  ['I will try speaking first in a group call regardless of the outcome.', 'inProgress'],
];

export function hasSampleData(collections) {
  return Object.values(collections).some((byId) => Object.values(byId || {}).some((r) => r.demo === true && isLive(r)));
}

/** Adds the sample records. Returns how many were added. */
export function loadSampleData(today) {
  const s = useStore.getState();
  const c = s.collections;
  const rand = rng(11);
  const pick = (xs) => xs[Math.floor(rand() * xs.length)];
  const demo = { demo: true };
  const has = (coll, pred) => Object.values(c[coll] || {}).some((r) => isLive(r) && pred(r));
  // Keyed records share one id per key, so even a removed one of hers is left alone.
  const taken = (coll, pred) => Object.values(c[coll] || {}).some(pred);
  let n = 0;
  const add = (coll, fields) => {
    s.add(coll, { ...fields, ...demo });
    n++;
  };
  const keyed = (coll, key, fields) => {
    s.upsertKeyed(coll, key, { ...fields, ...demo });
    n++;
  };

  const habits = Object.values(c.habit || {}).filter((h) => isLive(h) && !h.archived && !h.autoSource);
  const cat = (key) => s.seedIdFor('budgetCategory', key);
  const reading = Object.values(c.book || {}).find((b) => isLive(b) && b.shelf === 'reading');

  // A cycle that started about 20 days ago and one before it, so phases show.
  const cycleStart = shiftKey(today, -20);
  if (!has('cycle', () => true)) {
    add('cycle', { start: shiftKey(cycleStart, -29), end: shiftKey(cycleStart, -25) });
    add('cycle', { start: cycleStart, end: shiftKey(cycleStart, 4) });
  }

  for (let i = DAYS; i >= 1; i--) {
    const date = shiftKey(today, -i);
    const worked = rand() < 0.45;
    const sleep = Math.round((6 + rand() * 2.5) * 2) / 2;
    const shutdown = rand() < 0.6;
    const energy = Math.max(1, Math.min(5, Math.round(2.4 + (worked ? 0.9 : 0) + (sleep >= 7 ? 0.6 : 0) + (rand() - 0.5) * 1.5)));
    const mood = Math.max(1, Math.min(5, Math.round(2.8 + (worked ? 0.7 : 0) + (rand() - 0.5) * 1.6)));
    if (!taken('dayLog', (d) => d.date === date)) {
      keyed('dayLog', date, { date, mood, energy, sleep, water: 3 + Math.floor(rand() * 6), steps: 2500 + Math.floor(rand() * 7000), shutdownDone: shutdown });
    }
    if (!taken('bodyLog', (b) => b.date === date)) {
      keyed('bodyLog', date, { date, weight: Math.round((62 + Math.sin(i / 5) * 0.6 + (rand() - 0.5) * 0.8) * 10) / 10, protein: 60 + Math.floor(rand() * 50) });
    }
    if (worked) add('workout', { date, name: rand() < 0.2 ? 'Mobility & hip stretch floor' : 'Strength session', floor: rand() < 0.2, done: true, minutes: 30 + Math.floor(rand() * 30), sets: [] });
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
      if (rand() < 0.75 && !taken('prayerLog', (r) => r.date === date && r.prayer === p)) keyed('prayerLog', `${date}:${p}`, { date, prayer: p, status: rand() < 0.8 ? 'onTime' : 'late' });
    }
    if (rand() < 0.55) add('quranLog', { date, pages: 1 + Math.floor(rand() * 4), quick: false });
    if (rand() < 0.5) add('wellbeingEntry', { date, kind: 'goodThing', text: pick(GOOD) });
    for (const h of habits) {
      const r = rand();
      if (r < 0.65 && !taken('habitEntry', (e) => e.habitId === h.id && e.date === date)) keyed('habitEntry', `${h.id}:${date}`, { habitId: h.id, date, level: r < 0.15 ? 'floor' : 'full' });
    }
    if (rand() < 0.5) add('transaction', { date, type: 'expense', amount: 80 + Math.floor(rand() * 600), categoryId: pick([cat('groceries'), cat('transport'), cat('fun'), cat('books')]), note: 'Sample' });
    if (reading && rand() < 0.4) add('readingSession', { bookId: reading.id, date, pages: 5 + Math.floor(rand() * 20) });
  }

  DARES.forEach(([text, outcome], k) => add('dare', { date: shiftKey(today, -(5 + k * 8)), text, outcome, fearBefore: 6 + k, fearAfter: outcome === 'inProgress' ? null : 3 + k }));
  add('transaction', { date: shiftKey(today, -3), type: 'expense', amount: 200, categoryId: cat('giving'), note: 'Sample sadaqah', private: true });
  if (!taken('budgetMonth', (b) => b.month === monthOf(today))) {
    keyed('budgetMonth', monthOf(today), { month: monthOf(today), income: 40000, limits: { [cat('groceries')]: 8000, [cat('transport')]: 3000, [cat('fun')]: 2000, [cat('books')]: 1500, [cat('giving')]: 2000 } });
  }
  add('savingsGoal', { name: 'Sample: a new laptop', target: 80000, startingAmount: 24000 });
  add('reflection', { date: shiftKey(today, -2), kind: 'reflection', prompt: 'What felt lighter this week?', title: '', body: 'A sample reflection. Write your own and this one can go.', tags: [], maybePublish: false });
  return n;
}

/** Removes every sample record. Her own records are never touched. */
export function clearSampleData() {
  return useStore.getState().purgeDemo();
}
