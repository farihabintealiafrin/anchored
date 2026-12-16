import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { upcomingDeadlines } from '../store/selectors/today.js';
import { weightedScore, parseModules, courseStats, readingPagesPerWeek, genreCounts, PIPELINE, applicationFor, spineFor, SPINES, currentIntake, pipelineColumns, masterDocs, docProgress, checklistFor, applicationRows, applicationCountries, lorProgress } from '../store/selectors/mind.js';
import { contrast as contrastRatio } from '../lib/contrast.js';
import { ensureApplication } from '../rooms/mind/Compass.jsx';
import { setCourseStatus } from '../rooms/mind/Courses.jsx';
import { useFocus } from '../components/shell/focusStore.js';
import { dayKey } from '../lib/dates.js';
import Mind from '../rooms/mind/Mind.jsx';

const live = (c) => Object.values(useStore.getState().collections[c] || {}).filter((r) => !r.deletedAt);
const EMOJI = /\p{Extended_Pictographic}/u;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await useStore.getState().init('mind-user');
  seedBasics();
});

const at = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/mind/*" element={<Mind />} />
      </Routes>
    </MemoryRouter>
  );

describe('Mind & Learning templates', () => {
  it('seeds launchers with empty links, and placeholders with no invented facts', () => {
    const apps = live('prepApp').map((a) => a.name);
    expect(apps).toEqual(expect.arrayContaining(['IELTS Writing Studio', 'GRE Prep App', 'Claude Projects']));
    expect(live('prepApp').every((a) => a.url === '')).toBe(true);
    const progs = live('programme');
    expect(progs).toHaveLength(7);
    for (const p of progs) {
      expect(p.verify).toBe(true);
      expect(p.costBdt).toBe('');
      expect(p.deadline).toBe('');
      expect(p.reqCgpa).toBe('');
      expect(p.verifiedOn).toBe('');
    }
    expect(progs.map((p) => p.university)).toEqual(expect.arrayContaining(['North South University (NSU)', 'University of Dhaka', 'Stipendium Hungaricum', 'Lund University', 'EPOG-JM', 'EGEI']));
    const cards = live('application');
    expect(cards.filter((a) => a.stage === 'Researching')).toHaveLength(11);
    // Researched deadlines always come with a source link, the day they were checked, and an intake.
    for (const a of cards) {
      expect(a.links).toMatch(/^https:\/\//);
      expect(a.checkedOn).toBe('2026-12-08');
      expect(['2027', '2028']).toContain(a.intake);
    }
    expect(cards.find((a) => a.name === 'EPOG-JM').deadline).toBe('2027-01-27');
    expect(live('course').find((c) => c.title === 'The Science of Well-Being')).toMatchObject({ provider: 'Yale', platform: 'Coursera', status: 'active' });
    expect(live('book').filter((b) => b.shelf === 'want' && b.title).map((b) => b.title)).toEqual(['Naked Statistics', 'Data Smart', 'Atomic Habits']);
  });

  it('splits the pipeline by intake and keeps one master document list', () => {
    const c = useStore.getState().collections;
    expect(currentIntake('2026-12-08')).toBe('2027');
    expect(currentIntake('2026-05-01')).toBe('2026');
    const y27 = Object.values(pipelineColumns(c, '2027', '2026-12-08')).flat();
    const y28 = Object.values(pipelineColumns(c, '2028', '2026-12-08')).flat();
    expect(y27.some((a) => a.name.startsWith('Chevening'))).toBe(false);
    expect(y28.some((a) => a.name.startsWith('Chevening'))).toBe(true);
    expect(y27.length + y28.length).toBe(Object.values(pipelineColumns(c)).flat().length);
    const md = masterDocs(c);
    expect(md.total).toBeGreaterThan(10);
    expect(md.docs.find((d) => d.name === 'CV').openIn).toBe(11);
  });

  it('fills researched details into older cards only where they are empty', () => {
    const s = useStore.getState();
    const id = s.seedIdFor('application', 'lund');
    s.update('application', id, { deadline: '2027-03-03', links: '', notes: 'My own note' });
    seedBasics();
    const a = useStore.getState().collections.application[id];
    expect(a.deadline).toBe('2027-03-03');
    expect(a.links).toMatch(/lusem/);
    expect(a.notes).toBe('My own note');
  });

  it('seeding again adds nothing', () => {
    const before = live('programme').length + live('application').length + live('book').length;
    seedBasics();
    expect(live('programme').length + live('application').length + live('book').length).toBe(before);
  });
});

describe("Master's Compass", () => {
  it('moving a programme to Applying creates exactly one pipeline card', () => {
    const s = useStore.getState();
    const nsu = live('programme').find((p) => p.university.startsWith('North South'));
    const before = live('application').length;
    ensureApplication(s.update('programme', nsu.id, { status: 'Applying', deadline: '2026-12-10' }));
    ensureApplication(useStore.getState().collections.programme[nsu.id]);
    expect(live('application').length).toBe(before + 1);
    expect(applicationFor(useStore.getState().collections, nsu.id).stage).toBe('Preparing documents');
    // An abroad option already has its card, so it never gets a second one.
    const lund = live('programme').find((p) => p.university === 'Lund University');
    ensureApplication(s.update('programme', lund.id, { status: 'Applying' }));
    expect(live('application').length).toBe(before + 1);
  });

  it('deadlines within 14 days feed Do First once, including exam dates', () => {
    const s = useStore.getState();
    const gre = live('testPlan').find((t) => t.test === 'GRE');
    s.update('testPlan', gre.id, { examDate: '2026-12-15' });
    const list = upcomingDeadlines(useStore.getState().collections, '2026-12-04');
    expect(list.filter((d) => d.title.includes('NSU') || d.title.includes("Economics master's"))).toHaveLength(1);
    expect(list.find((d) => d.source === 'testPlan')?.days).toBe(11);
    s.update('testPlan', gre.id, { examDate: '2027-02-15' });
    expect(upcomingDeadlines(useStore.getState().collections, '2026-12-04').some((d) => d.source === 'testPlan')).toBe(false);
  });

  it('works out a weighted score from her ratings and weights', () => {
    expect(weightedScore({ ratings: {} })).toBe(null);
    expect(weightedScore({ ratings: { cost: 5, funding: 5 } }, { cost: 3, funding: 3 })).toBe(100);
    expect(weightedScore({ ratings: { cost: 5, funding: 1 } }, { cost: 5, funding: 0 })).toBe(100);
    expect(weightedScore({ ratings: { cost: 4, funding: 2 } }, { cost: 1, funding: 1 })).toBe(60);
  });
});

describe('courses', () => {
  it('turns a pasted list into modules', () => {
    expect(parseModules('Week 1: Happiness\n- Habits\n2. Gratitude\n\n  ')).toEqual(['Happiness', 'Habits', 'Gratitude']);
  });

  it('keeps active courses under the cap', () => {
    const s = useStore.getState();
    const someday = live('course').filter((c) => c.status === 'someday');
    expect(setCourseStatus(useStore.getState().collections, someday[0], 'active', 2)).toBe(true);
    expect(setCourseStatus(useStore.getState().collections, someday[1], 'active', 2)).toBe(false);
    expect(s.collections.course[someday[1].id].status).toBe('someday');
  });

  it('counts hours from the focus timer, and books get reading sessions', () => {
    const course = live('course').find((c) => c.title === 'The Science of Well-Being');
    act(() => useFocus.getState().start({ minutes: 30, link: { kind: 'course', id: course.id, label: course.title } }));
    act(() => useFocus.getState().complete());
    expect(courseStats(useStore.getState().collections, course).hours).toBe(0.5);
    const book = live('book')[0];
    act(() => useFocus.getState().start({ minutes: 20, link: { kind: 'book', id: book.id, label: book.title } }));
    act(() => useFocus.getState().complete());
    expect(live('readingSession').find((r) => r.bookId === book.id)?.minutes).toBe(20);
  });
});

describe('bookshelf', () => {
  it('adds up pages per week and counts genres', () => {
    const s = useStore.getState();
    const book = live('book')[0];
    s.add('readingSession', { bookId: book.id, date: dayKey(), pages: 12 });
    const weeks = readingPagesPerWeek(useStore.getState().collections, dayKey());
    expect(weeks.at(-1).pages).toBe(12);
    expect(genreCounts(useStore.getState().collections).map((g) => g.name)).toEqual(expect.arrayContaining(['Statistics', 'Data', 'Self-growth']));
  });

  it('spine colours keep white titles readable', () => {
    for (const c of SPINES) expect(contrastRatio('#ffffff', c)).toBeGreaterThanOrEqual(4.5);
    expect(SPINES).toContain(spineFor('Naked Statistics'));
  });

  it('a saved quote goes to the Sanctuary in one tap', () => {
    at('/mind/books');
    fireEvent.click(screen.getByRole('button', { name: /Naked Statistics by Charles Wheelan/ }));
    fireEvent.change(screen.getByLabelText('Quote or note'), { target: { value: 'Statistics cannot be any smarter than the people who use them.' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Save' }).at(-1));
    const before = live('quote').length;
    fireEvent.click(screen.getByRole('button', { name: /Add to the Sanctuary/ }));
    expect(live('quote').length).toBe(before + 1);
    expect(live('quote').find((q) => q.text.startsWith('Statistics cannot'))?.author).toBe('Charles Wheelan');
    expect(screen.getByText(/In the Sanctuary/)).toBeTruthy();
  });
});

describe('the Mind room', () => {
  it('shows launchers and test countdowns with line icons only', () => {
    const { container } = at('/mind');
    expect(screen.getByText('IELTS Writing Studio')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /^GRE/ })).toBeTruthy();
    expect(EMOJI.test(container.textContent)).toBe(false);
  });

  it('the pipeline has its five stages and a button alternative to dragging', () => {
    at('/mind/applications');
    for (const stage of PIPELINE) expect(screen.getByText(stage)).toBeTruthy();
    const next = screen.getAllByRole('button', { name: /^Move Stipendium Hungaricum on to/ })[0];
    act(() => fireEvent.click(next));
    expect(live('application').find((a) => a.name === 'Stipendium Hungaricum').stage).toBe('Shortlisted');
  });

  it('switches to a table sorted by deadline, filters by kind, and remembers the view on this device', () => {
    const s = useStore.getState();
    s.add('application', { name: 'Zeta Summer School', kind: 'school', stage: 'Researching', intake: '2028', country: 'Hungary', deadline: '2027-03-01', docs: {} });
    s.add('application', { name: 'Alpha MSc', kind: 'programme', stage: 'Shortlisted', intake: '2028', country: 'Sweden', deadline: '2027-01-10', greRequired: 'No', ieltsRequired: 'Yes', lorCount: '2', docs: { CV: true } });
    localStorage.removeItem('anchored.applications');
    const { unmount } = at('/mind/applications');
    act(() => fireEvent.change(screen.getByLabelText('Intake'), { target: { value: '2028' } }));
    act(() => fireEvent.click(screen.getByRole('button', { name: /Table/ })));
    expect(JSON.parse(localStorage.getItem('anchored.applications'))).toEqual({ intake: '2028', view: 'table' });
    const table = document.querySelector('table');
    const names = [...table.querySelectorAll('tbody tr td:first-child button')].map((b) => b.textContent);
    expect(names.indexOf('Alpha MSc')).toBeLessThan(names.indexOf('Zeta Summer School'));
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Summer school' })));
    const after = [...document.querySelectorAll('tbody tr td:first-child button')].map((b) => b.textContent);
    expect(after).toEqual(['Zeta Summer School']);
    unmount();
    localStorage.removeItem('anchored.applications');
  });

  it('the compass, courses and debates open without emoji', () => {
    for (const path of ['/mind/compass', '/mind/compass?s=compare', '/mind/courses', '/mind/ideas']) {
      const { container, unmount } = at(path);
      expect(EMOJI.test(container.textContent), path).toBe(false);
      unmount();
    }
  });
});

describe('the grad applications tracker', () => {
  it('opens a card straight from a link, and shows the plan it came from', () => {
    const st = useStore.getState();
    const app = st.add('application', { name: 'Linked school', kind: 'school', stage: 'Shortlisted', docs: {} });
    st.add('opportunity', { title: 'Linked school in my plan', type: 'school', status: 'Planning', applicationId: app.id });
    const { unmount } = at(`/mind/applications?card=${app.id}`);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Linked school in my plan')).toBeTruthy();
    unmount();
  });

  const c = (apps, lors = []) => ({
    application: Object.fromEntries(apps.map((a) => [a.id, a])),
    lorRequest: Object.fromEntries(lors.map((l) => [l.id, l])),
  });

  it('counts the checklist per card, dropping test scores only when neither test is needed', () => {
    expect(checklistFor({})).toContain('Test scores');
    expect(checklistFor({ greRequired: 'No', ieltsRequired: 'Not sure yet' })).toContain('Test scores');
    expect(checklistFor({ greRequired: 'No', ieltsRequired: 'No' })).not.toContain('Test scores');
    expect(checklistFor({})).toContain('Fee waiver');
    const p = docProgress({ greRequired: 'No', ieltsRequired: 'No', docs: { CV: true, SOP: true, 'Test scores': true } });
    expect(p).toEqual({ done: 2, total: 5, pct: 40 });
  });

  it('sorts by nearest deadline with undated cards last, and filters by intake, kind, stage and country', () => {
    const data = c([
      { id: 'a', name: 'A', kind: 'scholarship', stage: 'Researching', intake: '2028', country: 'UK', deadline: '2027-11-01' },
      { id: 'b', name: 'B', kind: 'programme', stage: 'Shortlisted', intake: '2028', country: 'uk ', deadline: '2027-02-01' },
      { id: 'd', name: 'D', kind: 'programme', stage: 'Researching', intake: '2028' },
      { id: 'e', name: 'E', kind: 'programme', stage: 'Researching', intake: '2027', deadline: '2026-12-20' },
      { id: 'x', name: 'X', stage: 'Researching', intake: '2028', deadline: '2027-01-01', deletedAt: '2026-12-01' },
    ]);
    expect(applicationRows(data, { intake: '2028' }).map((r) => r.id)).toEqual(['b', 'a', 'd']);
    expect(applicationRows(data, { intake: '2028', kind: 'programme' }).map((r) => r.id)).toEqual(['b', 'd']);
    expect(applicationRows(data, { stage: 'Shortlisted' }).map((r) => r.id)).toEqual(['b']);
    expect(applicationRows(data, { country: 'UK' }).map((r) => r.id)).toEqual(['b', 'a']);
    expect(applicationCountries(data)).toEqual(['UK']);
  });

  it('counts LoRs received against the number the card needs', () => {
    const data = c([{ id: 'a', lorCount: '3' }], [
      { id: 'l1', applicationIds: ['a'], received: true },
      { id: 'l2', applicationIds: ['a'], received: false },
      { id: 'l3', applicationIds: ['z'], received: true },
    ]);
    expect(lorProgress(data, data.application.a)).toEqual({ need: 3, asked: 2, received: 1 });
  });

  it('a programme moved to Applying brings its country and funding notes to its card', () => {
    const s = useStore.getState();
    const p = s.add('programme', { university: 'Test Uni', programmeName: 'MSc Econ', status: 'Applying', country: 'Germany', funding: 'DAAD maybe' });
    const app = ensureApplication(p);
    expect(app.country).toBe('Germany');
    expect(app.funding).toBe('DAAD maybe');
  });
});
