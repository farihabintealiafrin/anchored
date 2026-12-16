import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { migrate } from '../store/migrations.js';
import { SCHEMA_VERSION } from '../store/schema.js';
import { keyedId } from '../lib/ids.js';
import { makeRecord, nowIso } from '../store/records.js';
import { upcomingDeadlines } from '../store/selectors/today.js';
import { searchIndex } from '../store/selectors/search.js';
import { planImport, planProblem, thisMonth, yearPlan, shortlist, rerank, watchOuts, needsCheck, stepDocs, PLAN_KIND, withCard, cardFor, opportunityDeadlines } from '../store/selectors/opportunities.js';
import { startApplying } from '../rooms/mind/Opportunities.jsx';
import Mind from '../rooms/mind/Mind.jsx';

const TODAY = '2026-12-15';
const s = () => useStore.getState();
const live = (c) => Object.values(s().collections[c] || {}).filter((r) => !r.deletedAt);
const idFor = (c, key) => keyedId(s().userId, c, key);
const EMOJI = /\p{Extended_Pictographic}/u;

// A made-up plan: templates only, nothing personal.
const PLAN = {
  kind: PLAN_KIND,
  version: 1,
  title: 'Sample plan',
  opportunities: [
    { key: 'school', title: 'A summer school', type: 'school', rank: 2, deadline: '2027-03-01', dateStatus: 'expected', links: ['https://example.org/a'] },
    { key: 'job', title: 'A research job', type: 'job', rank: 1, deadlineText: 'Rolling' },
    { key: 'award', title: 'An award', type: 'venue', watchOut: 'Keep the paper unpublished until results.', status: 'Planning' },
    { key: 'grant', title: 'A grant', type: 'funding', applicationSeed: 'chevening', status: 'Not this time' },
  ],
  steps: [
    { key: 'a', text: 'Email the organisers', opp: 'school', date: '2026-12-22' },
    { key: 'b', text: 'Gather the documents', date: '2026-12-31', docKeys: ['cv', 'passport'] },
    { key: 'c', text: 'Apply to two roles', opp: 'job', month: '2027-01' },
    { key: 'd', text: 'An older step', month: '2026-11' },
    ...['1', '2', '3', '4', '5'].map((k) => ({ key: `feb${k}`, text: `February step ${k}`, month: '2027-02' })),
  ],
};

/** Applies a planned import the way the tab does. */
function applyPlan(plan) {
  const preview = planImport(s().collections, plan, idFor);
  const now = nowIso();
  s().commitMany([
    ...preview.add.map((x) => makeRecord(x.collection, { ...x.fields, importedAt: now }, { id: x.id, now })),
    ...preview.update.map((x) => ({ ...s().collections[x.collection][x.id], ...x.fields, importedAt: now, updatedAt: now })),
  ]);
  return preview;
}

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 15, 10, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await useStore.getState().init('opp-user');
  seedBasics();
});

describe('Opportunities data', () => {
  it('adds the two new collections in a schema 5 migration without touching other data', () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(5);
    const before = { task: { t1: { id: 't1', title: 'Keep me' } } };
    const { collections, version } = migrate(before, 4, 5);
    expect(version).toBe(5);
    expect(collections.opportunity).toEqual({});
    expect(collections.opportunityStep).toEqual({});
    expect(collections.task.t1.title).toBe('Keep me');
  });

  it('checks a plan file before reading it', () => {
    expect(planProblem({ kind: 'something else' })).toMatch(/doesn’t look like/);
    expect(planProblem(PLAN)).toBe('');
  });

  it('brings a plan in once, and a second time adds nothing', () => {
    const first = applyPlan(PLAN);
    expect(first.newOpps).toBe(4);
    expect(first.newSteps).toBe(9);
    expect(first.watchOuts).toBe(1);
    expect(live('opportunity')).toHaveLength(4);
    const step = live('opportunityStep').find((x) => x.text === 'Email the organisers');
    expect(step.opportunityId).toBe(idFor('opportunity', 'plan:school'));
    expect(live('opportunity').find((o) => o.title === 'A summer school').links).toBe('https://example.org/a');
    const again = planImport(s().collections, PLAN, idFor);
    expect(again.add).toHaveLength(0);
    expect(again.update).toHaveLength(0);
    expect(again.kept).toBe(13);
  });

  it('a newer plan updates only what she has not touched, and never brings back what she removed', () => {
    const job = idFor('opportunity', 'plan:job');
    const school = idFor('opportunity', 'plan:school');
    vi.setSystemTime(new Date(2026, 11, 15, 10, 5));
    s().update('opportunity', job, { notes: 'My own words' });
    s().remove('opportunityStep', idFor('opportunityStep', 'plan:d'), { silent: true });
    vi.setSystemTime(new Date(2026, 11, 15, 10, 10));
    const v2 = { ...PLAN, version: 2, opportunities: PLAN.opportunities.map((o) => ({ ...o, notes: 'From the newer plan' })) };
    const preview = applyPlan(v2);
    expect(preview.update.map((x) => x.id)).toContain(school);
    expect(preview.update.map((x) => x.id)).not.toContain(job);
    expect(s().collections.opportunity[job].notes).toBe('My own words');
    expect(s().collections.opportunity[school].notes).toBe('From the newer plan');
    expect(s().collections.opportunityStep[idFor('opportunityStep', 'plan:d')].deletedAt).toBeTruthy();
    vi.setSystemTime(new Date(2026, 11, 15, 10, 0));
  });
});

describe('Opportunities selectors', () => {
  it('works out this month, still-open steps and next month', () => {
    s().restore('opportunityStep', idFor('opportunityStep', 'plan:d'));
    const m = thisMonth(s().collections, TODAY);
    expect(m.now.map((x) => x.text)).toEqual(['Email the organisers', 'Gather the documents']);
    expect(m.stillOpen.map((x) => x.text)).toEqual(['An older step']);
    expect(m.comingUp.map((x) => x.text)).toEqual(['Apply to two roles']);
  });

  it('groups the year by month and calls a full month busy, never stored', () => {
    const plan = yearPlan(s().collections);
    expect(plan.map((g) => g.key)).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
    expect(plan.find((g) => g.key === '2027-02').busy).toBe(true);
    expect(plan.find((g) => g.key === '2026-12').busy).toBe(false);
  });

  it('ranks the shortlist and moves an item up with a button', () => {
    const list = shortlist(s().collections);
    expect(list.map((o) => o.title)).toEqual(['A research job', 'A summer school']);
    const patches = rerank(list, list[1].id, -1);
    expect(patches).toEqual([
      { id: list[1].id, rank: 1 },
      { id: list[0].id, rank: 2 },
    ]);
    expect(rerank(list, list[0].id, -1)).toEqual([]);
  });

  it('shows watch-outs until cleared or ended', () => {
    expect(watchOuts(s().collections, TODAY).map((o) => o.title)).toEqual(['An award']);
    const award = idFor('opportunity', 'plan:award');
    s().update('opportunity', award, { watchOutUntil: '2026-12-01' });
    expect(watchOuts(s().collections, TODAY)).toHaveLength(0);
    s().update('opportunity', award, { watchOutUntil: '' });
  });

  it('asks for a check of an expected date only when its month is near', () => {
    const opp = { dateStatus: 'expected', deadline: '2027-03-01', status: 'Watching' };
    expect(needsCheck(opp, TODAY)).toBe(false);
    expect(needsCheck(opp, '2027-02-01')).toBe(true);
    expect(needsCheck({ ...opp, dateStatus: 'confirmed' }, '2027-02-01')).toBe(false);
    expect(needsCheck({ ...opp, status: 'Skipped' }, '2027-02-01')).toBe(false);
  });

  it('counts a step’s documents from the master list', () => {
    const step = live('opportunityStep').find((x) => x.text === 'Gather the documents');
    const docs = stepDocs(s().collections, step);
    expect(docs.total).toBe(2);
    expect(docs.done).toBe(0);
  });

  it('feeds Do First with steps and deadlines within 14 days, without copying tasks', () => {
    const tasksBefore = live('task').length;
    const list = upcomingDeadlines(s().collections, TODAY);
    expect(list.some((d) => d.source === 'opportunityStep' && d.title === 'Email the organisers' && d.days === 7)).toBe(true);
    expect(list.some((d) => d.title === 'A summer school: deadline')).toBe(false);
    expect(upcomingDeadlines(s().collections, '2027-02-20').some((d) => d.title === 'A summer school: deadline')).toBe(true);
    expect(live('task').length).toBe(tasksBefore);
  });

  it('is found by search', () => {
    const idx = searchIndex(s().collections, TODAY);
    expect(idx.some((r) => r.kind === 'Opportunity' && r.title === 'A summer school')).toBe(true);
    expect(idx.some((r) => r.kind === 'Plan step' && r.title === 'Email the organisers')).toBe(true);
  });
});

describe('Opportunities links', () => {
  it('Start applying makes one pipeline card, and its deadline then shows once', () => {
    const school = s().collections.opportunity[idFor('opportunity', 'plan:school')];
    const { app, isNew } = startApplying(school);
    expect(isNew).toBe(true);
    expect(app.stage).toBe('Preparing documents');
    expect(s().collections.opportunity[school.id].applicationId).toBe(app.id);
    expect(withCard(s().collections, s().collections.opportunity[school.id]).status).toBe('Planning');
    const again = startApplying(s().collections.opportunity[school.id]);
    expect(again.isNew).toBe(false);
    const dl = upcomingDeadlines(s().collections, '2027-02-20').filter((d) => /summer school/i.test(d.title));
    expect(dl).toHaveLength(1);
    expect(dl[0].source).toBe('application');
  });

  it('once linked, the card is the one home for stage and deadline; the outcome stays on the opportunity', () => {
    const school = s().collections.opportunity[idFor('opportunity', 'plan:school')];
    const card = cardFor(s().collections, school);
    act(() => s().update('application', card.id, { deadline: '2027-03-05', stage: 'Submitted' }));
    let seen = withCard(s().collections, s().collections.opportunity[school.id]);
    expect(seen.deadline).toBe('2027-03-05');
    expect(seen.status).toBe('Applied');
    act(() => s().update('opportunity', school.id, { status: 'Accepted' }));
    seen = withCard(s().collections, s().collections.opportunity[school.id]);
    expect(seen.status).toBe('Accepted');
    expect(opportunityDeadlines(s().collections, '2027-03-01').some((d) => d.id === `opportunity:${school.id}`)).toBe(false);
  });

  it('a card and an opportunity from the same seed are treated as one, even before Start applying', () => {
    const opp = s().add('opportunity', { title: 'Seeded twin', type: 'funding', status: 'Watching', applicationSeed: 'twin-seed', deadline: '2027-01-10' });
    const app = s().add('application', { name: 'Seeded twin', kind: 'scholarship', stage: 'Researching', seedKey: 'twin-seed', deadline: '2027-01-12', docs: {} });
    const seen = withCard(s().collections, opp);
    expect(seen.card.id).toBe(app.id);
    expect(seen.deadline).toBe('2027-01-12');
    expect(seen.status).toBe('Watching');
    const dl = upcomingDeadlines(s().collections, '2027-01-05').filter((d) => d.title.startsWith('Seeded twin'));
    expect(dl.map((d) => d.source)).toEqual(['application']);
  });

  it('links a seeded scholarship card instead of making a second one', () => {
    const grant = s().collections.opportunity[idFor('opportunity', 'plan:grant')];
    const seeded = s().collections.application[s().seedIdFor('application', 'chevening')];
    if (!seeded) return; // seeds not present in this test account
    const before = live('application').length;
    const { app, isNew } = startApplying(grant);
    expect(isNew).toBe(false);
    expect(app.id).toBe(seeded.id);
    expect(live('application').length).toBe(before);
  });
});

describe('Opportunities tab', () => {
  const at = (path) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/mind/*" element={<Mind />} />
        </Routes>
      </MemoryRouter>
    );

  it('shows this month, watch-outs and the views, with no emoji in its chrome', () => {
    const { container } = at('/mind/opportunities');
    expect(screen.getByRole('link', { name: 'Opportunities' })).toBeTruthy();
    expect(screen.getByText('December 2026')).toBeTruthy();
    expect(screen.getAllByText('Email the organisers').length).toBeGreaterThan(0);
    expect(screen.getByText("This week's plan")).toBeTruthy();
    expect(screen.getByText('Keep the paper unpublished until results.')).toBeTruthy();
    expect(EMOJI.test(container.textContent)).toBe(false);
  });

  it('ticks a step, and switches to the year plan and shortlist', () => {
    at('/mind/opportunities');
    fireEvent.click(screen.getAllByLabelText('Done: Email the organisers')[0]);
    expect(s().collections.opportunityStep[idFor('opportunityStep', 'plan:a')].done).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Year plan' }));
    expect(screen.getAllByText(/a fuller month/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Shortlist' }));
    fireEvent.click(screen.getByRole('button', { name: 'Move A summer school up' }));
    expect(shortlist(s().collections).map((o) => o.title)).toEqual(['A summer school', 'A research job']);
  });

  it('opens an opportunity and adds it to courses', () => {
    at('/mind/opportunities?view=all');
    fireEvent.click(screen.getByRole('button', { name: /A summer school/ }));
    act(() => fireEvent.click(screen.getByRole('button', { name: /Add to my courses/ })));
    expect(live('course').some((c) => c.title === 'A summer school' && c.status === 'someday')).toBe(true);
  });
});
