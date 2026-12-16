import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { migrate } from '../store/migrations.js';
import { SCHEMA_VERSION } from '../store/schema.js';
import { sanitizeRich, richToText, textToRich, fromEditor, richOf, showsRich, hasFormatting } from '../lib/richText.js';
import { allWriting, filterWriting, writingCounts } from '../store/selectors/heart.js';
import { round2, pagesPerWeek, quranTotals } from '../store/selectors/faith.js';
import { shortcutFor, isTyping, SHORTCUT_GROUPS, GO_KEYS } from '../lib/shortcuts.js';
import { isLongName } from '../rooms/faith/Memorise.jsx';
import { ASMA_UL_HUSNA } from '../data/seed/memorise.js';
import Fold, { foldState, FoldHeading } from '../components/ui/Fold.jsx';
import { SectionTitle } from '../rooms/mind/shared.jsx';
import { piecesToEntries } from '../lib/writingImport.js';
import RichText from '../components/ui/RichText.jsx';
import Heart from '../rooms/heart/Heart.jsx';
import Shortcuts from '../components/shell/Shortcuts.jsx';
import { useUi } from '../components/shell/uiStore.js';

const live = (c) => Object.values(useStore.getState().collections[c] || {}).filter((r) => !r.deletedAt);
const cols = () => useStore.getState().collections;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 12, 10, 0));
  await useStore.getState().init('writing-user');
  seedBasics();
});

beforeEach(() => localStorage.clear());

const at = (path, el = <Heart />, base = '/heart/*') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={base} element={el} />
      </Routes>
    </MemoryRouter>
  );

describe('formatted writing', () => {
  it('keeps simple formatting and drops anything that could run or link out', () => {
    const dirty =
      '<p onclick="steal()">Hi <b>bold</b> <i>soft</i> <u>under</u></p><script>alert(1)</script><a href="https://x.example">link text</a>' +
      '<img src=x onerror="bad()"><ul><li>one</li><li>two</li></ul><font face="Caveat" size="6">big hand</font><span style="color:red">plain</span>';
    const clean = sanitizeRich(dirty);
    expect(clean).not.toMatch(/script|onclick|onerror|href|<a|<img|style=|alert/);
    expect(clean).toContain('<strong>bold</strong>');
    expect(clean).toContain('<em>soft</em>');
    expect(clean).toContain('<u>under</u>');
    expect(clean).toContain('<ul><li>one</li><li>two</li></ul>');
    expect(clean).toContain('<span class="rt-font-hand rt-size-6">big hand</span>');
    expect(clean).toContain('link text'); // the words stay, the link goes
    expect(clean).toContain('plain');
  });

  it('turns formatting into plain words with line breaks and bullets, and back', () => {
    expect(richToText('<p>Dear you,</p><ul><li>tea</li><li>rest</li></ul><ol><li>first</li></ol><p>Love</p>')).toBe('Dear you,\n• tea\n• rest\n1. first\nLove');
    expect(textToRich('a\n\nb <c>')).toBe('<p>a</p><p><br></p><p>b &lt;c&gt;</p>');
    expect(fromEditor('<p>just words</p>')).toEqual({ body: 'just words', rich: '' });
    const f = fromEditor('<p>so <b>very</b> glad</p>');
    expect(f.body).toBe('so very glad');
    expect(hasFormatting(f.rich)).toBe(true);
  });

  it('shows the plain words if they were changed somewhere without the formatting', () => {
    const rec = { body: 'so very glad', rich: '<p>so <strong>very</strong> glad</p>' };
    expect(showsRich(rec)).toBe(true);
    expect(showsRich({ ...rec, body: 'changed later' })).toBe(false);
    expect(richOf({ ...rec, body: 'changed later' })).toBe('<p>changed later</p>');
    const { container } = render(<RichText record={rec} />);
    expect(container.querySelector('strong').textContent).toBe('very');
  });

  it('is an additive schema step: old records read as plain text', () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(4);
    const letter = { id: 'l1', title: 'Old', body: 'plain words' };
    const { collections, version } = migrate({ letter: { l1: letter } }, 3, 4);
    expect(version).toBe(4);
    expect(collections.letter.l1).toBe(letter);
    expect(richOf(letter)).toBe('<p>plain words</p>');
  });
});

describe('several pieces a day, and all my writing in one place', () => {
  it('keeps a reflection and a rambling written on the same day, each on its own', () => {
    at('/heart/reflections');
    const box = () => screen.getByRole('textbox', { name: 'Your writing' });
    box().innerHTML = '<p>What went well: I <b>rested</b>.</p>';
    fireEvent.input(box());
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Rambling' }));
    box().innerHTML = '<p>On media and quiet.</p>';
    fireEvent.input(box());
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    const today = live('reflection').filter((r) => r.date === '2026-12-12');
    expect(today.map((r) => r.kind).sort()).toEqual(['rambling', 'reflection']);
    const formatted = today.find((r) => r.kind === 'reflection');
    expect(formatted.body).toBe('What went well: I rested.');
    expect(formatted.rich).toContain('<strong>rested</strong>');
    expect(screen.getByText('Written today')).toBeTruthy();
  });

  it('gathers journal, reflections, letters, Faith reflections and notes, with times and tags', () => {
    const s = useStore.getState();
    s.add('archiveEntry', { date: '2023-01-05', time: '21:10', title: 'Old diary', body: 'Winter', themes: ['Family & Gratitude'], private: false });
    s.add('archiveEntry', { date: '2023-01-06', title: 'Hidden', body: 'should not show', private: true });
    const p = s.add('person', { name: 'Amma', groups: ['Family'] });
    s.add('letter', { title: '', personIds: [p.id], body: 'Thank you', writtenOn: '2025-03-01', kind: 'letter' });
    s.add('letter', { title: 'Capsule', body: 'secret future words', kind: 'future', sealed: true, openOn: '2030-01-01' });
    s.add('islamicReflection', { date: '2026-11-01', kind: 'khutbah', title: 'Patience', text: 'Sabr is beautiful' });
    const items = allWriting(cols(), '2026-12-12');
    const types = writingCounts(items);
    expect(types.journal).toBeGreaterThanOrEqual(1);
    expect(types.letter).toBeGreaterThanOrEqual(2);
    expect(types.faith).toBe(1);
    expect(types.note).toBeGreaterThanOrEqual(1); // the seeded Note from past me
    expect(items.some((x) => x.body === 'should not show')).toBe(false);
    expect(items.find((x) => x.title === 'Old diary')).toMatchObject({ time: '21:10', tags: ['Family & Gratitude'] });
    expect(items.find((x) => x.title === 'For Amma').tags).toContain('Amma');
    const capsule = items.find((x) => x.title === 'Capsule');
    expect(capsule.sealed).toBe(true);
    expect(capsule.body).toBe('');
    expect(items.some((x) => x.private)).toBe(false);
    expect(filterWriting(items, { types: ['faith'] }).map((x) => x.title)).toEqual(['Patience']);
    expect(filterWriting(items, { year: '2023' }).map((x) => x.title)).toEqual(['Old diary']);
  });

  it('includes Private Journal entries only when they are handed in, marked private', () => {
    const items = allWriting(cols(), '2026-12-12', { v1: { id: 'v1', kind: 'journal', date: '2024-02-02', title: 'Tender', body: 'only mine', themes: ['Love & Longing'], savedAt: '2024-02-02T08:30:00.000Z' }, v2: { id: 'v2', unreadable: true } });
    const mine = items.filter((x) => x.private);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ type: 'private', title: 'Tender', tags: ['Love & Longing'], to: '/private' });
  });

  it('shows everything on the All my writing tab, with the Private Journal locked away', () => {
    at('/heart/archive');
    expect(screen.getByRole('heading', { name: /All my writing/i })).toBeTruthy();
    expect(screen.getByText('Patience')).toBeTruthy();
    expect(screen.getByText('For Amma')).toBeTruthy();
    expect(screen.getByText(/Unlock the Private Journal/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Faith reflections/ }));
    expect(screen.queryByText('For Amma')).toBeNull();
    expect(screen.getByText('Patience')).toBeTruthy();
  });
});

describe('Quran pages in decimals', () => {
  it('adds halves and quarters without floating-point crumbs', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    const s = useStore.getState();
    s.add('quranLog', { date: '2026-12-12', pages: 1.5 });
    s.add('quranLog', { date: '2026-12-11', pages: 0.25 });
    s.add('quranLog', { date: '2026-12-10', pages: 0.1 });
    s.add('quranLog', { date: '2026-12-09', pages: 0.2 });
    expect(quranTotals(cols(), '2026-12-12').pagesThisWeek).toBe(2.05);
    expect(pagesPerWeek(cols(), '2026-12-12').at(-1).pages).toBe(2.05);
  });
});

describe('fold-away sections', () => {
  it('folds and unfolds, and remembers it on this device', () => {
    const { unmount } = render(
      <Fold name="test-fold" title="Long list" summary="12 things">
        <p>Inside</p>
      </Fold>
    );
    const btn = screen.getByRole('button', { name: /Long list/i });
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(btn);
    expect(screen.queryByText('Inside')).toBeNull();
    expect(screen.getByText('12 things')).toBeTruthy();
    expect(foldState('test-fold', true)).toBe(false);
    unmount();
    render(
      <Fold name="test-fold" title="Long list">
        <p>Inside</p>
      </Fold>
    );
    expect(screen.queryByText('Inside')).toBeNull();
  });

  it('lets any card heading fold the rest of its card away, remembered by its words', () => {
    const { container, unmount } = render(
      <section>
        <SectionTitle icon="Flame" sub="The 1000 Rejections Diary">
          Dare & Do
        </SectionTitle>
        <p>Inside the card</p>
      </section>
    );
    const card = container.querySelector('section');
    fireEvent.click(screen.getByRole('button', { name: 'Dare & Do' }));
    expect(card.getAttribute('data-folded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Dare & Do' }).getAttribute('aria-controls')).toBe(card.id);
    expect(foldState('h:Dare & Do', true)).toBe(false);
    unmount();
    const again = render(
      <div>
        <FoldHeading>Dare & Do</FoldHeading>
        <p>Inside</p>
      </div>
    );
    expect(again.container.firstChild.getAttribute('data-folded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Dare & Do' }));
    expect(again.container.firstChild.hasAttribute('data-folded')).toBe(false);
  });

  it('keeps time and mood when archive.local.json comes in through Bring in writing', () => {
    const [e] = piecesToEntries([{ title: 'T', body: 'words', date: '2023-01-02', time: '21:15', mood: '4', source: 'Word', themes: [], type: 'journal' }], '2026-12-16');
    expect(e).toMatchObject({ time: '21:15', mood: '4' });
  });

  it('gives Dhul-Jalali wal-Ikram two columns, and only the long names', () => {
    const names = ASMA_UL_HUSNA;
    const long = names.filter(isLongName).map((n) => n.transliteration);
    expect(long).toContain('Dhul-Jalali wal-Ikram');
    expect(long.length).toBeLessThanOrEqual(3);
  });
});

describe('keyboard shortcuts', () => {
  it('maps keys to actions and stays out of the way while typing', () => {
    expect(shortcutFor({ key: '?' })).toEqual({ action: 'help' });
    expect(shortcutFor({ key: 'g' })).toEqual({ action: 'g' });
    expect(shortcutFor({ key: 't' }, true)).toEqual({ action: 'go', to: '/today' });
    expect(shortcutFor({ key: 'a' }, true)).toEqual({ action: 'go', to: '/heart/archive' });
    expect(shortcutFor({ key: 'k', ctrlKey: true })).toBe(null);
    expect(shortcutFor({ key: 'L', shiftKey: true })).toEqual({ action: 'lock' });
    expect(isTyping({ tagName: 'TEXTAREA' })).toBe(true);
    expect(isTyping({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(isTyping({ tagName: 'BUTTON' })).toBe(false);
    expect(new Set(GO_KEYS.map((g) => g.key)).size).toBe(GO_KEYS.length); // no letter used twice
    expect(SHORTCUT_GROUPS.flatMap((g) => g.items).length).toBeGreaterThan(15);
  });

  it('opens the shortcuts panel with ? and the quick add with N', () => {
    render(
      <MemoryRouter>
        <Shortcuts />
      </MemoryRouter>
    );
    act(() => fireEvent.keyDown(window, { key: '?' }));
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeTruthy();
    act(() => useUi.getState().close('shortcuts'));
    act(() => fireEvent.keyDown(window, { key: 'n' }));
    expect(useUi.getState().capture).toBe('task');
    act(() => useUi.getState().close('capture'));
  });
});
