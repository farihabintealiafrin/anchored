import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { upcomingDeadlines } from '../store/selectors/today.js';
import {
  courageStats, fearTrend, dareFromIdea, optionScore, matrixRows, valueCriteria, valuesRanked, decisionsByStatus, judgmentTrust,
  reviewDateFor, decisionFromProgrammes, braveText,
} from '../store/selectors/courage.js';
import { CRITERIA, programmeTitle } from '../store/selectors/mind.js';
import { resolveTheme } from '../themes/themes.js';
import { ROOMS } from '../config/rooms.js';
import Courage from '../rooms/courage/Courage.jsx';

const live = (c) => Object.values(useStore.getState().collections[c] || {}).filter((r) => !r.deletedAt);
const EMOJI = /\p{Extended_Pictographic}/u;
const cols = () => useStore.getState().collections;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await useStore.getState().init('courage-user');
  seedBasics();
});

const at = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/courage/*" element={<Courage />} />
      </Routes>
    </MemoryRouter>
  );

describe('Dare & Do', () => {
  it('seeds the editable dare ideas library once', () => {
    const ideas = live('dareIdea').map((i) => i.text);
    expect(ideas).toEqual(expect.arrayContaining(['email a professor whose work I admire', 'try a hard Quant set under time']));
    const n = ideas.length;
    seedBasics();
    expect(live('dareIdea')).toHaveLength(n);
    expect(dareFromIdea('ask for feedback.')).toBe('I will try to ask for feedback regardless of the outcome.');
  });

  it('counts brave things, XP, level and gold badges; started counts as courage', () => {
    const s = useStore.getState();
    s.add('dare', { date: '2026-11-01', text: 'a', outcome: 'rejected', fearBefore: 8, fearAfter: 3 });
    s.add('dare', { date: '2026-11-08', text: 'b', outcome: 'accepted', fearBefore: 7, fearAfter: 2 });
    s.add('dare', { date: '2026-11-15', text: 'c', outcome: 'started', fearBefore: 5, fearAfter: 6 });
    s.add('dare', { date: '2026-11-20', text: 'd', outcome: 'inProgress', fearBefore: 9 });
    const st = courageStats(cols());
    expect(st.brave).toBe(3);
    expect(st.xp).toBe(25);
    expect(st.badges.map((b) => b.text)).toEqual(['a']);
    expect(st.level).toBe(1);
    expect(st.toNext).toBe(75);
    expect(braveText(47)).toBe('47 brave things');
  });

  it('charts fear before against the reality after', () => {
    const t = fearTrend(cols());
    expect(t.points.map((p) => [p.before, p.after])).toEqual([[8, 3], [7, 2], [5, 6]]);
    expect(t.avgBefore).toBe(6.7);
    expect(t.avgAfter).toBe(3.7);
    expect(t.smaller).toBe(2);
  });

  it('updating a dare to Rejected shows the badge toast', () => {
    at('/courage');
    expect(screen.getByText('3 brave things')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'How did it go?' }));
    fireEvent.change(screen.getByLabelText('Outcome'), { target: { value: 'rejected' } });
    fireEvent.change(screen.getByLabelText(/How scary was it really/), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const d = live('dare').find((x) => x.text === 'd');
    expect(d.outcome).toBe('rejected');
    expect(d.fearAfter).toBe(4);
    expect(courageStats(cols()).badges).toHaveLength(2);
    expect(screen.getByText('4 brave things')).toBeTruthy();
  });

  it('the perfectionism check turns the 70% version into a dare', () => {
    at('/courage');
    fireEvent.click(screen.getByRole('button', { name: /Perfectionism check/ }));
    fireEvent.change(screen.getByLabelText("What's the 70% version?"), { target: { value: 'send the draft as it is' } });
    fireEvent.click(screen.getByRole('button', { name: /Make the 70% version my dare/ }));
    expect(screen.getByLabelText('The dare').value).toBe('I will try to send the draft as it is regardless of the outcome.');
  });
});

describe('Decision Desk', () => {
  it('ranks up to five values and turns them into weighted criteria', () => {
    at('/courage/decisions');
    for (const v of ['Faith', 'Family', 'Growth', 'Honesty', 'Freedom']) fireEvent.click(screen.getByRole('button', { name: v }));
    expect(screen.queryByRole('button', { name: 'Impact' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Move Family up' }));
    const values = valuesRanked(cols());
    expect(values.map((v) => v.name)).toEqual(['Family', 'Faith', 'Growth', 'Honesty', 'Freedom']);
    expect(valueCriteria(values).map((c) => c.weight)).toEqual([5, 4, 3, 2, 1]);
  });

  it('scores options against values and custom criteria', () => {
    const d = {
      options: [{ id: 'a', name: 'Abroad' }, { id: 'b', name: 'Dhaka' }],
      criteria: [{ id: 'v1', name: 'Faith', weight: 5, valueId: 'x' }, { id: 'c1', name: 'Cost', weight: 1 }],
      scores: { a: { v1: 4, c1: 2 }, b: { v1: 5, c1: 5 } },
    };
    expect(optionScore(d, 'a')).toBe(73);
    expect(optionScore(d, 'a', { valuesOnly: true })).toBe(80);
    expect(matrixRows(d).map((r) => r.overall)).toEqual([73, 100]);
    expect(optionScore({ ...d, scores: {} }, 'a')).toBe(null);
  });

  it('a new decision starts with her values, and the journal sets a 3-month look back', () => {
    at('/courage/decisions');
    fireEvent.click(screen.getByRole('button', { name: /New decision/ }));
    fireEvent.change(screen.getByLabelText('What are you deciding?'), { target: { value: 'Which offer' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const d = live('decision').find((x) => x.title === 'Which offer');
    expect(d.criteria.filter((c) => c.valueId)).toHaveLength(5);
    fireEvent.change(screen.getByLabelText('New option'), { target: { value: 'Stay' } });
    fireEvent.click(within(screen.getByLabelText('New option').closest('form')).getByRole('button', { name: 'Add' }));
    expect(cols().decision[d.id].options.map((o) => o.name)).toEqual(['Stay']);
    expect(screen.getByText(/The istikhara du'a/)).toBeTruthy();
    expect(screen.getAllByText(/Verify before relying on this/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Two-way door/ }));
    expect(screen.getByText(/Just try it/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /I've decided/ }));
    expect(cols().decision[d.id].decidedOn).toBe('2026-12-04');
    expect(cols().decision[d.id].reviewOn).toBe('2027-03-04');
    expect(reviewDateFor('2026-11-30')).toBe('2027-02-28');
  });

  it('due reviews and decide-by dates feed Do First, and looking back builds trust', () => {
    const s = useStore.getState();
    const d = s.add('decision', { title: 'Course switch', date: '2026-09-01', decidedOn: '2026-09-01', reviewOn: '2026-12-10', options: [], criteria: [] });
    const p = s.add('lifeDirection', { title: 'MSc abroad', status: 'Exploring', decideBy: '2026-12-12' });
    s.add('lifeDirection', { title: 'Old path', status: 'Set aside', decideBy: '2026-12-06' });
    let list = upcomingDeadlines(cols(), '2026-12-04');
    expect(list.find((x) => x.id === `decision:${d.id}`)).toMatchObject({ title: 'Look back on: Course switch', days: 6 });
    expect(list.find((x) => x.id === `lifeDirection:${p.id}`)?.title).toBe('Decide: MSc abroad');
    expect(list.some((x) => x.title === 'Decide: Old path')).toBe(false);
    expect(decisionsByStatus(cols(), '2026-12-10').due.map((x) => x.id)).toContain(d.id);
    s.update('decision', d.id, { actual: 'It was fine', turnedOut: 'better' });
    list = upcomingDeadlines(cols(), '2026-12-04');
    expect(list.some((x) => x.id === `decision:${d.id}`)).toBe(false);
    expect(judgmentTrust(cols())).toEqual({ reviewed: 1, kind: 1 });
  });

  it('the Master’s Compass hands programmes to the Decision Desk with her ratings', () => {
    const progs = live('programme').slice(0, 2).map((p, i) => ({ ...p, ratings: { cost: 4 - i, funding: 5 } }));
    const rec = decisionFromProgrammes(cols(), progs, { cost: 3, funding: 0 }, { title: 'Which programme?', today: '2026-12-04', programmeTitle, criteria: CRITERIA });
    expect(rec.options).toHaveLength(2);
    expect(rec.criteria.filter((c) => c.valueId)).toHaveLength(5);
    expect(rec.criteria.some((c) => c.id === 'c-funding')).toBe(false);
    expect(rec.scores[`p-${progs[0].id}`]['c-cost']).toBe(4);
  });
});

describe('the Courage room', () => {
  it('is always Crimson & Gold', () => {
    const room = ROOMS.find((r) => r.id === 'courage');
    expect(resolveTheme({ room, settings: { defaultTheme: 'paper', themePerRoom: { courage: 'oxford' } }, softMode: true })).toBe('crimson');
  });

  it('every tab opens with line icons only', () => {
    for (const path of ['/courage', '/courage/decisions', '/courage/directions', `/courage/decisions/${live('decision')[0].id}`]) {
      const { container, unmount } = at(path);
      expect(EMOJI.test(container.textContent), path).toBe(false);
      unmount();
    }
  });

  it('life directions offer suggestions and save pros, cons and a next test', () => {
    at('/courage/directions');
    fireEvent.click(screen.getByRole('button', { name: 'A job in Dhaka' }));
    fireEvent.change(screen.getByLabelText('Pros'), { target: { value: '- near family\n- income' } });
    fireEvent.change(screen.getByLabelText('Next small test'), { target: { value: 'Talk to two people in the field' } });
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Save' })));
    expect(live('lifeDirection').find((d) => d.title === 'A job in Dhaka')).toMatchObject({ status: 'Exploring', nextTest: 'Talk to two people in the field' });
    expect(screen.getByText('near family')).toBeTruthy();
  });
});
