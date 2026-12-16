import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { SCHEMA_VERSION } from '../store/schema.js';
import { migrate } from '../store/migrations.js';
import { THEMES, resolveTheme } from '../themes/themes.js';
import { dayPartTheme, effectiveDefaultTheme } from '../themes/followDay.js';
import { prayerTimesFor } from '../lib/prayerTimes.js';
import { DEFAULT_SETTINGS } from '../config/app.js';
import { estimateDate, piecesFromText, piecesToEntries } from '../lib/writingImport.js';
import { importEntries } from '../rooms/heart/Archive.jsx';
import { allTags, filterByTags } from '../store/selectors/tags.js';
import { mergeTags } from '../components/ui/TagInput.jsx';
import { hifzDay, memoryProgress, revisionPick } from '../store/selectors/faith.js';
import { tidyProgress, tidyJobs, makeBoard } from '../store/selectors/home.js';
import { stepsFrom } from '../rooms/body/Declutter.jsx';
import { searchIndex } from '../store/selectors/search.js';
import { ASMA_UL_HUSNA, SALAH_RECITATIONS } from '../data/seed/memorise.js';
import { TIDY_JOBS, MAKE_IDEAS } from '../data/seed/home.js';
import Mind from '../rooms/mind/Mind.jsx';
import Faith from '../rooms/faith/Faith.jsx';
import Body from '../rooms/body/Body.jsx';

/** Opens a fold-away section by its title (a no-op when it is already open). */
const openFold = (title) => {
  const b = screen.getByRole('button', { name: new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') });
  if (b.getAttribute('aria-expanded') === 'false') fireEvent.click(b);
};

const live = (c) => Object.values(useStore.getState().collections[c] || {}).filter((r) => !r.deletedAt);
const cols = () => useStore.getState().collections;
const EMOJI = /\p{Extended_Pictographic}/u;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 10, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await useStore.getState().init('sections-user');
  seedBasics();
});

const at = (path, base, El) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={`${base}/*`} element={<El />} />
      </Routes>
    </MemoryRouter>
  );

describe('schema version 3', () => {
  it('adds the new collections and leaves every record as it was', () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(3);
    const course = { id: 'c1', collection: 'course', title: 'Happiness', status: 'active' };
    const { collections, version } = migrate({ course: { c1: course } }, 2, 3);
    expect(version).toBe(3);
    for (const c of ['memoryItem', 'hifzPiece', 'tidyJob', 'makeProject']) expect(collections[c]).toEqual({});
    expect(collections.course.c1).toBe(course);
  });
});

describe('guessed dates for undated writing', () => {
  it('trusts a date at the top, and marks every other date as a guess with its reason', () => {
    expect(estimateDate({ text: '2023-08-22\nRain', today: '2026-12-09' })).toEqual({ date: '2023-08-22', guessed: false, how: '' });
    expect(estimateDate({ text: 'Line one\nLine two\nLine three\nOn 14 July 2022 we met.', today: '2026-12-09' })).toMatchObject({ date: '2022-07-14', guessed: true });
    expect(estimateDate({ text: 'That August 2019 was long.', today: '2026-12-09' })).toMatchObject({ date: '2019-08-15', guessed: true });
    expect(estimateDate({ text: 'No dates here.', created: '2021-03-02', modified: '2024-01-01', today: '2026-12-09' })).toMatchObject({ date: '2021-03-02', guessed: true, how: 'when the Word file was created' });
    expect(estimateDate({ text: 'No dates here.', modified: '2024-01-01', today: '2026-12-09' })).toMatchObject({ date: '2024-01-01', how: 'when the file was last saved' });
    expect(estimateDate({ text: 'Back in 2017 I felt it.', today: '2026-12-09' })).toMatchObject({ date: '2017-07-01', guessed: true });
    expect(estimateDate({ text: 'Nothing at all.', today: '2026-12-09' })).toMatchObject({ date: '2026-12-09', guessed: true });
  });

  it('keeps the guess on what is imported, and a known date stays unmarked', async () => {
    const pieces = [...piecesFromText('Thinking about 2018 again.', { split: false, today: '2026-12-09' }), ...piecesFromText('2020-05-01\nA clear day.', { split: true })];
    expect(pieces[0]).toMatchObject({ date: '2018-07-01', dateGuessed: true });
    const entries = piecesToEntries(pieces, '2026-12-09');
    expect(entries.map((e) => e.dateGuessed)).toEqual([true, false]);
    await importEntries(cols(), entries, { vaultOpen: false });
    const guessed = live('archiveEntry').find((e) => e.body.includes('2018 again'));
    expect(guessed.dateGuessed).toBe(true);
    expect(live('archiveEntry').find((e) => e.body.includes('A clear day')).dateGuessed).toBe(false);
  });
});

describe('Lights Out theme', () => {
  it('is true black with soft grey text, no atmosphere, and a dark color-scheme', () => {
    const t = THEMES.lightsout;
    expect(t.colorScheme).toBe('dark');
    expect(t.tokens['--bg']).toBe('#000000');
    expect(t.tokens['--panel']).toBe('#000000');
    expect(t.tokens['--bg-effect']).toBe('none');
    expect(t.tokens['--text']).not.toBe('#ffffff');
  });

  it('can be the night theme when the theme follows the day, and stays put in Low-Energy mode', () => {
    const prayer = DEFAULT_SETTINGS.prayer;
    const night = new Date(prayerTimesFor(new Date(2026, 11, 9, 12), prayer).maghrib.getTime() + 60 * 60 * 1000);
    expect(dayPartTheme(night, prayer, 'paper', 'lightsout')).toBe('lightsout');
    expect(dayPartTheme(night, prayer, 'paper')).toBe('midnight');
    expect(effectiveDefaultTheme({ ...DEFAULT_SETTINGS, followDay: true, followDayNight: 'lightsout', defaultTheme: 'paper' }, night)).toBe('lightsout');
    expect(resolveTheme({ room: { id: 'today' }, settings: { defaultTheme: 'lightsout' }, softMode: true })).toBe('lightsout');
    expect(resolveTheme({ room: { id: 'today' }, settings: { defaultTheme: 'paper' }, softMode: true })).toBe('botanical');
  });
});

describe('course tags and notes', () => {
  it('collects tags without repeats and filters by any or all chosen tags', () => {
    const list = [
      { id: 'a', tags: ['Data', 'Psychology'] },
      { id: 'b', tags: ['data'] },
      { id: 'c', tags: [] },
    ];
    expect(allTags(list)).toEqual(['Data', 'Psychology']);
    expect(filterByTags(list, []).map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(filterByTags(list, ['Data']).map((x) => x.id)).toEqual(['a', 'b']);
    expect(filterByTags(list, ['Data', 'Psychology'], 'any').map((x) => x.id)).toEqual(['a', 'b']);
    expect(filterByTags(list, ['Data', 'Psychology'], 'all').map((x) => x.id)).toEqual(['a']);
    expect(mergeTags(['Data'], ['#data', ' New  tag ', ''])).toEqual(['Data', 'New tag']);
  });

  it('shows a tag dropdown that filters courses, and notes inside a course', () => {
    const [first, second] = live('course');
    useStore.getState().update('course', first.id, { tags: ['Psychology'], notes: 'Week 1: savouring.' });
    useStore.getState().update('course', second.id, { tags: ['Data'] });
    at('/mind/courses', '/mind', Mind);
    fireEvent.click(screen.getByRole('button', { name: /Filter courses by tags/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Psychology' }));
    expect(screen.getByText(/1 of \d+ courses with/)).toBeTruthy();
    expect(screen.queryByText(second.title)).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Data' }));
    expect(screen.getByText(/2 of \d+ courses with/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Notes$/ }));
    expect(screen.getByDisplayValue('Week 1: savouring.')).toBeTruthy();
  });
});

describe('Faith memorisation', () => {
  it('seeds all 99 Names and the prayer recitations, each marked to verify', () => {
    expect(ASMA_UL_HUSNA).toHaveLength(99);
    expect(new Set(ASMA_UL_HUSNA.map((n) => n.seedKey)).size).toBe(99);
    expect([...ASMA_UL_HUSNA, ...SALAH_RECITATIONS].every((x) => x.verify)).toBe(true);
    expect(memoryProgress(cols())).toMatchObject({ names: { done: 0, total: 99 }, salah: { recited: 0, total: SALAH_RECITATIONS.length } });
  });

  it('works out new and revise days for both rhythms', () => {
    expect(hifzDay({ rhythm: 'everyOther', startedOn: '2026-12-01' }, '2026-12-01').kind).toBe('new');
    expect(hifzDay({ rhythm: 'everyOther', startedOn: '2026-12-01' }, '2026-12-02')).toMatchObject({ kind: 'revise', nextNewIn: 1 });
    expect(hifzDay({ rhythm: 'everyOther', startedOn: '2026-12-01' }, '2026-12-03').kind).toBe('new');
    const g = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map((d) => hifzDay({ rhythm: 'gentle', startedOn: '2026-12-01' }, d).kind);
    expect(g).toEqual(['new', 'revise', 'revise', 'new']);
  });

  it('picks the piece that has waited longest for revision', () => {
    const s = useStore.getState();
    s.add('hifzPiece', { surah: 'Al-Mulk', ayahs: '1', startedOn: '2026-12-01', stage: 'Learning', revisions: ['2026-12-03'] });
    s.add('hifzPiece', { surah: 'Al-Mulk', ayahs: '2', startedOn: '2026-12-05', stage: 'Perfecting', revisions: [] });
    s.add('hifzPiece', { surah: 'Al-Ikhlas', ayahs: '1–4', startedOn: '2026-11-01', stage: 'Solid', revisions: [] });
    expect(revisionPick(cols(), '2026-12-09')).toMatchObject({ ayahs: '1' });
  });

  it('has a Memorise tab with the rhythm, the 99 Names and the prayer recitations', () => {
    useStore.getState().setSingleton('settings', { hifz: { rhythm: 'everyOther', startedOn: '2026-12-08' } });
    const { container } = at('/faith/memorise', '/faith', Faith);
    expect(screen.getByText('Today: Revise and Perfect')).toBeTruthy();
    openFold('The 99 Names of Allah');
    openFold('What you say in every prayer');
    expect(screen.getAllByText(/Verify before relying on this/).length).toBeGreaterThanOrEqual(3);
    fireEvent.click(screen.getByRole('checkbox', { name: /Ar-Rahman/ }));
    expect(memoryProgress(cols()).names.done).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: /Switch to one short piece every three days/ }));
    expect(Object.values(cols().settings)[0].hifz.rhythm).toBe('gentle');
    expect(container.textContent).not.toMatch(EMOJI);
  });
});

describe('Home: declutter jobs and things to make', () => {
  it('seeds her example jobs as templates with generic step names', () => {
    expect(TIDY_JOBS.map((j) => j.seedKey)).toEqual(['tabs', 'bookmarks', 'album']);
    expect(TIDY_JOBS[0].steps.map((s) => s.text)).toEqual(['Chrome profile 1', 'Chrome profile 2', 'Chrome profile 3', 'Chrome profile 4']);
    expect(MAKE_IDEAS.map((m) => m.title)).toEqual(['Weighted blanket', 'Morse code bracelets', "A du'a card"]);
    expect(live('tidyJob')).toHaveLength(3);
    expect(live('makeProject')).toHaveLength(3);
  });

  it('works out progress from the steps and reads pasted lists', () => {
    expect(tidyProgress({ steps: [{ done: true }, { done: false }] })).toEqual({ done: 1, total: 2, pct: 50 });
    expect(stepsFrom('- one\n2) two\n\n[ ] three').map((s) => s.text)).toEqual(['one', 'two', 'three']);
    expect(tidyJobs(cols())).toHaveLength(3);
    expect(makeBoard(live('makeProject'))[0]).toMatchObject({ status: 'Idea' });
  });

  it('ticks a step, sends a step to Today, and starts a fresh round when done', () => {
    at('/body/declutter', '/body', Body);
    const card = screen.getByText('Go through open tabs in every Chrome profile').closest('li');
    fireEvent.click(within(card).getByRole('checkbox', { name: 'Chrome profile 1' }));
    expect(live('tidyJob').find((j) => j.seedKey === 'tabs').steps[0].done).toBe(true);
    fireEvent.click(within(card).getByRole('button', { name: /Do “Chrome profile 2” today/ }));
    expect(live('task').some((t) => t.title.endsWith('Chrome profile 2') && t.list === 'today')).toBe(true);
    for (const n of [2, 3, 4]) fireEvent.click(within(card).getByRole('checkbox', { name: `Chrome profile ${n}` }));
    fireEvent.click(within(card).getByRole('button', { name: /Start a fresh round/ }));
    const job = live('tidyJob').find((j) => j.seedKey === 'tabs');
    expect(job.steps.every((s) => !s.done)).toBe(true);
    expect(job.rounds).toHaveLength(1);
  });

  it('moves a thing to make through its stages and finds it in search', () => {
    at('/body/make', '/body', Body);
    const card = screen.getByText('Weighted blanket').closest('li');
    fireEvent.click(within(card).getByRole('button', { name: /Move to gathering materials/ }));
    expect(live('makeProject').find((p) => p.seedKey === 'weighted-blanket').status).toBe('Gathering materials');
    const idx = searchIndex(cols(), '2026-12-09');
    expect(idx.some((i) => i.kind === 'Declutter job')).toBe(true);
    expect(idx.some((i) => i.kind === 'Thing to make' && i.title === 'Morse code bracelets')).toBe(true);
  });
});
