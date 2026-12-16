import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { keyedId } from '../lib/ids.js';
import { settingsFrom } from '../store/selectors/core.js';
import { quietDay, quietPeriods, burnoutCheck, weekPlan, stepTier, lowestActiveTier, quadrantFor } from '../store/selectors/plan.js';
import { readDate, findColumns, sheetRefresh, sheetExport } from '../lib/sheetSync.js';
import { makeRecord } from '../store/records.js';
import { WeekPlanCard, sendToToday } from '../rooms/mind/PlanTools.jsx';

const TODAY = '2026-12-15'; // a Tuesday
const s = () => useStore.getState();
const settings = () => settingsFrom(s().collections.settings);
const live = (c) => Object.values(s().collections[c] || {}).filter((r) => !r.deletedAt);
const idFor = (c, key) => keyedId(s().userId, c, key);

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 15, 10, 0));
  await s().init('plan-user');
});

describe('quiet periods', () => {
  it('finds Ramadan, both Eids, Ashura and Pohela Boishakh from the calendar', () => {
    const list = quietPeriods('2027-01-01', '2027-12-31', { hijriOffset: 0 });
    const names = list.map((q) => q.name);
    expect(names).toEqual(['Ramadan', 'Eid al-Fitr', 'Pohela Boishakh', 'Eid al-Adha', 'Ashura']);
    const ramadan = list[0];
    expect(ramadan.kind).toBe('gentle');
    expect(ramadan.from >= '2027-02-07' && ramadan.from <= '2027-02-10').toBe(true);
    expect(quietDay('2027-04-14', {}).kind).toBe('rest');
  });

  it('follows her Hijri adjustment and her own periods', () => {
    const plain = quietPeriods('2027-01-01', '2027-03-31', { hijriOffset: 0 })[0].from;
    const later = quietPeriods('2027-01-01', '2027-03-31', { hijriOffset: -1 })[0].from;
    expect(later > plain).toBe(true);
    const own = { plan: { quiet: [{ id: 'x', name: 'Midterms', from: '2027-03-20', to: '2027-03-25', kind: 'gentle' }] } };
    expect(quietDay('2027-03-22', own)).toEqual({ name: 'Midterms', kind: 'gentle', own: true });
    expect(quietDay('2027-04-14', { plan: { calendarQuiet: false } })).toBeNull();
  });
});

describe('tiers and the week plan', () => {
  beforeAll(() => {
    const opp = (key, tier, status = 'Planning') => s().add('opportunity', { id: idFor('opportunity', key), title: key, tier, status });
    opp('core', 1);
    opp('nice', 4);
    opp('extra', 3);
    const step = (text, fields) => s().add('opportunityStep', { text, done: false, ...fields });
    step('Core due Thursday', { opportunityId: idFor('opportunity', 'core'), date: '2026-12-17' });
    step('Core this month', { opportunityId: idFor('opportunity', 'core'), month: '2026-12' });
    step('Nice to have', { opportunityId: idFor('opportunity', 'nice'), month: '2026-12' });
    step('Extra', { opportunityId: idFor('opportunity', 'extra'), month: '2026-12' });
    step('Own tier 1 step', { tier: 1, month: '2026-12' });
    step('Far away', { opportunityId: idFor('opportunity', 'core'), month: '2027-05' });
  });

  it('works out a step’s tier from itself, then its opportunity', () => {
    const opps = s().collections.opportunity;
    const own = live('opportunityStep').find((x) => x.text === 'Own tier 1 step');
    const nice = live('opportunityStep').find((x) => x.text === 'Nice to have');
    expect(stepTier(own, opps)).toBe(1);
    expect(stepTier(nice, opps)).toBe(4);
    expect(stepTier({}, opps)).toBe(2);
  });

  it('places Tier 1 first on free days, never past its date, and lower tiers only fill the room left', () => {
    s().setSingleton('settings', { plan: { perWeek: 3 } });
    const plan = weekPlan(s().collections, settings(), TODAY);
    const placed = plan.days.flatMap((d) => d.items.map((i) => ({ text: i.step.text, date: d.date })));
    expect(placed.map((p) => p.text)).toEqual(expect.arrayContaining(['Core due Thursday', 'Core this month', 'Own tier 1 step']));
    expect(placed).toHaveLength(3);
    expect(placed.find((p) => p.text === 'Core due Thursday').date <= '2026-12-17').toBe(true);
    expect(plan.later.map((l) => l.step.text)).toEqual(['Extra', 'Nice to have']);
    expect(placed.map((p) => p.text)).not.toContain('Far away');
    // Friday and Saturday are class days by default: nothing lands there.
    const fri = plan.days.find((d) => d.date === '2026-12-18');
    expect(fri.free).toBe(false);
    expect(fri.items).toHaveLength(0);
  });

  it('a resting tier stays out of the week, and Tier 1 never rests', () => {
    s().setSingleton('settings', { plan: { perWeek: 10, pausedTiers: [4] } });
    const plan = weekPlan(s().collections, settings(), TODAY);
    const texts = plan.days.flatMap((d) => d.items.map((i) => i.step.text));
    expect(texts).toContain('Extra');
    expect(texts).not.toContain('Nice to have');
    expect(lowestActiveTier(s().collections, settings())).toBe(3);
  });

  it('sends a step to Today on its day, in the right part of the matrix, and ticking it ticks the step', () => {
    const plan = weekPlan(s().collections, settings(), TODAY);
    const day = plan.days.find((d) => d.items.some((i) => i.step.text === 'Core due Thursday'));
    const item = day.items.find((i) => i.step.text === 'Core due Thursday');
    const task = sendToToday(item, day.date);
    expect(task.opportunityStepId).toBe(item.step.id);
    expect(task.quadrant).toBe('doFirst');
    expect(quadrantFor(3, {}, TODAY)).toBeUndefined();
    const again = weekPlan(s().collections, settings(), TODAY);
    expect(again.days.find((d) => d.date === day.date).items.find((i) => i.step.id === item.step.id).task.id).toBe(task.id);
  });

  it('shows the compact card on Today with no emoji', () => {
    const { container } = render(
      <MemoryRouter>
        <WeekPlanCard compact />
      </MemoryRouter>
    );
    expect(screen.getByText("This week's plan")).toBeTruthy();
    expect(/\p{Extended_Pictographic}/u.test(container.textContent)).toBe(false);
  });
});

describe('the burnout rule', () => {
  it('offers rest after two short-sleep weeks, never before', () => {
    expect(burnoutCheck(s().collections, settings(), TODAY).tripped).toBe(false);
    for (let i = 1; i <= 14; i++) {
      const d = new Date(2026, 11, 15 - i);
      const key = `2026-12-${String(d.getDate()).padStart(2, '0')}`;
      s().upsertKeyed('dayLog', key, { date: key, sleep: 5.5 });
    }
    const b = burnoutCheck(s().collections, settings(), TODAY);
    expect(b.shortSleep).toBe(true);
    expect(b.tripped).toBe(true);
    expect(b.lowest).toBe(3);
  });

  it('counts two weeks of readings running behind', () => {
    for (let i = 1; i <= 14; i++) {
      const key = `2026-12-${String(15 - i).padStart(2, '0')}`;
      s().upsertKeyed('dayLog', key, { date: key, sleep: 7.5 });
    }
    expect(burnoutCheck(s().collections, settings(), TODAY).tripped).toBe(false);
    s().upsertKeyed('planCheck', '2026-12-14', { weekStart: '2026-12-14', readingsBehind: true });
    s().upsertKeyed('planCheck', '2026-12-07', { weekStart: '2026-12-07', readingsBehind: true });
    expect(burnoutCheck(s().collections, settings(), TODAY)).toMatchObject({ behind: true, tripped: true, askedThisWeek: true });
  });
});

describe('the sheet', () => {
  it('reads dates as people type them', () => {
    expect(readDate('2027-01-27', TODAY)).toMatchObject({ date: '2027-01-27', approx: false });
    expect(readDate('27/01/2027', TODAY).date).toBe('2027-01-27');
    expect(readDate('~28 Feb', TODAY)).toMatchObject({ date: '2027-02-28', approx: true });
    expect(readDate('20 Dec', TODAY).date).toBe('2026-12-20');
    expect(readDate('23–27 May 2027', TODAY).date).toBe('2027-05-23');
    expect(readDate('Jul 2027', TODAY)).toMatchObject({ date: '', month: '2027-07' });
  });

  it('finds columns by their names', () => {
    expect(findColumns(['ID', 'Task', 'Tier', 'Deadline', 'Status', 'Next action'])).toMatchObject({ id: 'id', text: 'task', tier: 'tier', deadline: 'deadline', status: 'status', next: 'next action' });
  });

  const CSV = 'ID,Task,Tier,Deadline,Status,Next action\r\nt1,Book the exam,T1,31 Jan 2027,Not started,Pick a date\r\nt2,Email two programmes,T1,24 Dec 2026,Done,\r\n';

  it('brings rows in, then leaves unchanged rows alone and updates changed ones (the sheet is main)', () => {
    const first = sheetRefresh(s().collections, CSV, idFor, TODAY);
    expect(first.add).toHaveLength(2);
    expect(first.add[0].fields).toMatchObject({ text: 'Book the exam', tier: 1, date: '2027-01-31', nextAction: 'Pick a date', done: false });
    expect(first.add[1].fields.done).toBe(true);
    s().commitMany(first.add.map((x) => makeRecord(x.collection, x.fields, { id: x.id })));
    const id = first.add[0].id;
    s().update('opportunityStep', id, { done: true });
    const same = sheetRefresh(s().collections, CSV, idFor, TODAY);
    expect(same.add).toHaveLength(0);
    expect(same.update).toHaveLength(0);
    expect(same.same).toBe(2);
    const changed = sheetRefresh(s().collections, CSV.replace('31 Jan 2027', '27 May 2027'), idFor, TODAY);
    expect(changed.update).toHaveLength(1);
    expect(changed.update[0].fields.date).toBe('2027-05-27');
  });

  it('matches a row with no ID to a step that reads the same, instead of adding it twice', () => {
    s().add('opportunityStep', { text: 'Join the reading group', month: '2027-01', done: false });
    const res = sheetRefresh(s().collections, 'Task,Tier\r\nJoin the reading group!,T2\r\n', idFor, TODAY);
    expect(res.add).toHaveLength(0);
    expect(res.update).toHaveLength(1);
    expect(res.update[0].fields.tier).toBe(2);
  });

  it('reads a tracker shaped like hers: Item and Date basis columns, summary lines skipped, link words ignored', () => {
    const csv = [
      'Plan and reasoning: a plan,,,,,,,',
      'Open Tier 1 items,2,,,,,,',
      'Next open deadline,2026-12-20,,,,,,',
      'Item,Tier,Deadline,Status,Next action,Area,Date basis,Link',
      'Ask the school a question,T4 Nice to have,2027-01-01,Not started,Ask by email,Summer school,Confirmed,School page',
      'Submit the essay,T3 Opportunistic,2027-02-01,In progress,Outline first,Fellowship,2026 pattern,',
      'A skipped one,T4 Nice to have,2027-03-01,Skipped,,Fellowship,Estimate,',
    ].join('\r\n');
    const res = sheetRefresh(s().collections, csv, idFor, TODAY);
    expect(res.columns).toMatchObject({ text: 'item', basis: 'date basis', category: 'area', link: 'link' });
    expect(res.add.map((x) => x.fields.text)).toEqual(['Ask the school a question', 'Submit the essay', 'A skipped one']);
    expect(res.add[2].fields).toMatchObject({ skipped: true, done: false });
    expect(res.add[0].fields).toMatchObject({ tier: 4, date: '2027-01-01', dateBasis: 'Confirmed', category: 'Summer school', expected: false, sheetStatus: 'Not started' });
    expect(res.add[0].fields.links).toBeUndefined();
    expect(res.add[1].fields.expected).toBe(true);
  });

  it('never brings back a step she removed here', () => {
    const id = idFor('opportunityStep', 'sheet:t2');
    s().remove('opportunityStep', id, { silent: true });
    const res = sheetRefresh(s().collections, CSV.replace('Done', 'Done!'), idFor, TODAY);
    expect(res.removedHere).toBe(1);
    expect(res.update.map((x) => x.id)).not.toContain(id);
  });

  it('asks for a Task column, and exports in the sheet’s columns with Done for her ticks', () => {
    expect(sheetRefresh(s().collections, 'A,B\r\n1,2', idFor, TODAY).problem).toMatch(/Item or Task column/);
    const out = sheetExport(s().collections);
    const [head, ...rows] = out.split('\r\n');
    expect(head).toBe('ID,Item,Tier,Deadline,Status,Next action,Area,Date basis,Opportunity,Notes,Link');
    expect(rows.find((r) => r.startsWith('t1,'))).toMatch(/^t1,Book the exam,T1 Core,31 Jan 2027,Done,Pick a date,/);
  });
});
