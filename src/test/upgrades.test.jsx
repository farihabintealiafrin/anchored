import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { useUi } from '../components/shell/uiStore.js';
import QuickCapture from '../components/shell/QuickCapture.jsx';
import { LowBatteryToggle, LowBatteryView } from '../rooms/today/LowBattery.jsx';
import WeeklyReset, { isResetDay } from '../rooms/home/WeeklyReset.jsx';
import { proofOfProgress } from '../store/selectors/progress.js';
import { appOutcome, outcomePatch, rejectionDare, rejectionDareFor, archivedApplications } from '../store/selectors/applicationOutcome.js';
import { applicationRows, pipelineColumns } from '../store/selectors/mind.js';
import { upcomingDeadlines } from '../store/selectors/today.js';
import { researchBank, researchProjects, todoProgress } from '../store/selectors/research.js';
import { scaleRecipe, missingIngredients, swimSessions, swimTrend, groceryList } from '../store/selectors/body.js';
import { courageStats } from '../store/selectors/courage.js';

const TODAY = '2026-12-18'; // a Friday
const WEEK = '2026-12-14';
const s = () => useStore.getState();
const live = (c) => Object.values(s().collections[c] || {}).filter((r) => !r.deletedAt);
const rec = (o) => ({ createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', ...o });
const byId = (...rs) => Object.fromEntries(rs.map((r) => [r.id, rec(r)]));

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 18, 10, 0));
  await s().init('upgrades-user');
});

describe('quick capture destinations', () => {
  beforeEach(() => act(() => useUi.getState().close('capture')));
  const capture = (type, text) => {
    if (!document.querySelector('[aria-label="Quick capture"]'))
      render(
        <MemoryRouter>
          <QuickCapture />
        </MemoryRouter>
      );
    act(() => useUi.getState().open('capture', type));
    const box = document.querySelector('textarea');
    fireEvent.change(box, { target: { value: text } });
    fireEvent.keyDown(box, { key: 'Enter' });
  };
  it('saves a rambling, a research idea and a rejection with Enter, each in its own home', () => {
    capture('rambling', 'Why do I always start with the hardest thing');
    expect(live('reflection').some((r) => r.kind === 'rambling' && /hardest thing/.test(r.body))).toBe(true);
    capture('research', 'Does mobile banking change remittance use?');
    expect(live('researchNote').some((n) => n.kind === 'idea' && /remittance/.test(n.title))).toBe(true);
    capture('rejection', 'Asked for an RA position');
    expect(live('dare').some((d) => d.outcome === 'rejected' && /RA position/.test(d.text))).toBe(true);
  });
  it('a mentor note goes to the chosen mentor', () => {
    const m = s().add('mentor', { name: 'Dr. Example', category: 'Professor' });
    capture('mentorNote', 'Advised me to read the DHS methods report');
    expect(live('mentorNote').some((n) => n.mentorId === m.id && /DHS/.test(n.text))).toBe(true);
  });
});

describe('Low-Battery mode', () => {
  it('turns on for today only and shows just floors, one tiny thing and the Sanctuary', () => {
    render(
      <MemoryRouter>
        <LowBatteryToggle />
        <LowBatteryView />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: /Low battery today/ }));
    const log = live('dayLog').find((d) => d.date === TODAY);
    expect(log.lowBattery).toBe(true);
    expect(screen.getByText('One Tiny Thing')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Calm Sanctuary/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /show everything again/ }));
    expect(live('dayLog').find((d) => d.date === TODAY).lowBattery).toBe(false);
  });
});

describe('2-Minute Weekly Reset', () => {
  it('shows Friday to Sunday and saves into the same weekly review', () => {
    expect(isResetDay('2026-12-18')).toBe(true);
    expect(isResetDay('2026-12-20')).toBe(true);
    expect(isResetDay('2026-12-16')).toBe(false);
    render(<WeeklyReset />);
    const stuck = screen.getByLabelText('1 thing that felt stuck');
    fireEvent.change(stuck, { target: { value: 'The SOP intro' } });
    fireEvent.blur(stuck);
    const review = live('weeklyReview').find((r) => r.weekStart === WEEK);
    expect(review.stuck).toBe('The SOP intro');
  });
});

describe('Proof of Progress', () => {
  it('counts finished things and is empty-safe', () => {
    expect(proofOfProgress({}, TODAY).empty).toBe(true);
    const c = {
      course: byId({ id: 'c1', title: 'Stata basics', status: 'done' }, { id: 'c2', title: 'Later', status: 'someday' }),
      book: byId({ id: 'b1', title: 'Middlemarch', shelf: 'finished', finishDate: '2026-11-02' }),
      dare: byId({ id: 'd1', text: 'Asked', date: '2026-12-01', outcome: 'rejected' }, { id: 'd2', text: 'Spoke up', date: '2026-12-02', outcome: 'accepted' }),
      testPlan: byId({ id: 't1', test: 'IELTS', status: 'archived', finalScore: 8, examDate: '2026-10-01' }),
      application: byId({ id: 'a1', name: 'MSc', stage: 'Submitted', deadline: '2026-12-10' }),
    };
    const p = proofOfProgress(c, TODAY);
    expect(p.courses).toHaveLength(1);
    expect(p.books).toHaveLength(1);
    expect(p.rejections).toHaveLength(1);
    expect(p.braveThings).toBe(2);
    expect(p.exams[0]).toMatchObject({ name: 'IELTS', score: 8 });
    expect(p.applications).toHaveLength(1);
    expect(p.recent[0].kind).toBe('Application sent');
  });
});

describe('applications: outcome, Completed drawer and Dare & Do', () => {
  const app = { id: 'a1', name: 'MSc Economics', institution: 'Somewhere', stage: 'Result', deadline: '2026-12-25' };
  it('keeps the outcome on the card, or on its plan opportunity when it has one', () => {
    const own = { application: byId(app) };
    expect(outcomePatch(own, app, 'Not this time')).toEqual({ collection: 'application', id: 'a1', patch: { outcome: 'Not this time' } });
    expect(appOutcome({ application: byId({ ...app, outcome: 'Accepted' }) }, { ...app, outcome: 'Accepted' })).toBe('Accepted');
    const planned = { application: byId(app), opportunity: byId({ id: 'o1', title: 'MSc', applicationId: 'a1', status: 'Watching' }) };
    expect(outcomePatch(planned, app, 'Not this time')).toEqual({ collection: 'opportunity', id: 'o1', patch: { status: 'Not this time' } });
    const decided = { ...planned, opportunity: byId({ id: 'o1', applicationId: 'a1', status: 'Not this time' }) };
    expect(appOutcome(decided, app)).toBe('Not this time');
    expect(outcomePatch(decided, app, '').patch).toEqual({ status: '' });
  });
  it('a no becomes a pre-filled rejection worth a Badge of Courage, once', () => {
    const dare = { id: 'd1', ...rejectionDare(app, TODAY) };
    expect(dare).toMatchObject({ outcome: 'rejected', applicationId: 'a1', date: TODAY });
    expect(dare.text).toMatch(/MSc Economics/);
    const c = { dare: byId(dare) };
    expect(rejectionDareFor(c, app).id).toBe('d1');
    expect(courageStats(c).badges).toHaveLength(1);
  });
  it('archived cards leave the board, the table and Do First, and sit in Completed', () => {
    const c = { application: byId({ ...app, id: 'a1', stage: 'Preparing documents', archived: true }, { ...app, id: 'a2', stage: 'Preparing documents' }) };
    expect(applicationRows(c, {}, TODAY).map((a) => a.id)).toEqual(['a2']);
    expect(applicationRows(c, { archived: true }, TODAY).map((a) => a.id)).toEqual(['a1']);
    expect(Object.values(pipelineColumns(c, '', TODAY)).flat().map((a) => a.id)).toEqual(['a2']);
    expect(upcomingDeadlines(c, TODAY).map((d) => d.id)).not.toContain('application:a1');
    expect(archivedApplications(c).map((a) => a.id)).toEqual(['a1']);
  });
});

describe('Research', () => {
  it('filters the bank by kind, tags and words', () => {
    const c = {
      researchNote: byId(
        { id: 'n1', kind: 'idea', title: 'Child stunting and maternal education', tags: ['Health'] },
        { id: 'n2', kind: 'dataset', title: 'BDHS 2022', tags: ['Health', 'Econometrics'] },
        { id: 'n3', kind: 'topic', title: 'Islamic finance' }
      ),
    };
    expect(researchBank(c).list).toHaveLength(3);
    expect(researchBank(c, { kind: 'dataset' }).list.map((n) => n.id)).toEqual(['n2']);
    expect(researchBank(c, { tags: ['Health'] }).list).toHaveLength(2);
    expect(researchBank(c, { tags: ['Health', 'Econometrics'], mode: 'all' }).list.map((n) => n.id)).toEqual(['n2']);
    expect(researchBank(c, { q: 'stunting' }).list.map((n) => n.id)).toEqual(['n1']);
    expect(researchBank(c).tags).toEqual(expect.arrayContaining(['Health', 'Development', 'Finance', 'Policy', 'Econometrics']));
  });
  it('splits active and archived papers and counts the fix list', () => {
    const c = { researchProject: byId({ id: 'p1', title: 'BDHS paper', todos: [{ id: 'x', text: 'Fix weights', done: true }, { id: 'y', text: 'Robustness', done: false }] }, { id: 'p2', title: 'Old', archived: true }) };
    const { active, archived } = researchProjects(c);
    expect(active.map((p) => p.id)).toEqual(['p1']);
    expect(archived.map((p) => p.id)).toEqual(['p2']);
    expect(todoProgress(active[0])).toEqual({ done: 1, total: 2, open: 1 });
  });
});

describe('Meals: scaler and missing ingredients', () => {
  const recipe = {
    id: 'r1',
    name: 'Chickpea curry',
    ingredients: [
      { name: 'Chickpeas', qty: 200, unit: 'g', category: 'Pantry & Grains' },
      { name: 'Onion', qty: 1, unit: '', category: 'Produce' },
      { name: 'Salt', qty: '', unit: 'to taste', category: 'Other' },
    ],
  };
  it('scales every ingredient from the grams she has of one', () => {
    const { factor, ingredients } = scaleRecipe(recipe, 0, 300);
    expect(factor).toBe(1.5);
    expect(ingredients.map((i) => i.qty)).toEqual([300, 1.5, '']);
    expect(scaleRecipe(recipe, 0, '').factor).toBe(1);
  });
  it('sends only what is not in the pantry or already on the list', () => {
    const c = {
      pantryItem: byId({ id: 'p', name: 'salt', have: true }),
      groceryItem: byId({ id: 'g', weekStart: WEEK, name: 'Onion', checked: false }),
    };
    expect(missingIngredients(c, recipe, WEEK).map((i) => i.name)).toEqual(['Chickpeas']);
    const withQty = { groceryItem: byId({ id: 'g2', weekStart: WEEK, name: 'Chickpeas', qty: 300, unit: 'g' }) };
    const item = Object.values(groceryList(withQty, WEEK).groups).flat()[0];
    expect(item).toMatchObject({ name: 'Chickpeas', qty: 300, unit: 'g' });
  });
});

describe('Swim log', () => {
  it('works out distance and a date-ordered trend', () => {
    const c = { swimSession: byId({ id: 's1', date: '2026-12-01', laps: 20, poolLength: 25, minutes: 30 }, { id: 's2', date: '2026-12-08', laps: 24, poolLength: 25, minutes: 35, focus: ['Kicking mechanics'] }) };
    expect(swimSessions(c)[0]).toMatchObject({ id: 's2', distance: 600 });
    expect(swimTrend(c).map((r) => r.laps)).toEqual([20, 24]);
  });
});
