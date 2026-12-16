// December 2026 updates: meals on a phone, recipes, greetings, Today tabs, IELTS results,
// applications by intake, bookshelf details, journal pictures and the writing import.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { webcrypto } from 'node:crypto';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { migrate, fillRecipe } from '../store/migrations.js';
import { SCHEMA_VERSION } from '../store/schema.js';
import { RECIPES, RECIPE_CATEGORIES, PREP_SECTIONS } from '../data/seed/body.js';
import { recipesIn, recipeSteps, prepList, dayIndexIn } from '../store/selectors/body.js';
import { cleanScore, targetLabel, targetMin, testResults, coverUrl } from '../store/selectors/mind.js';
import { pickDetails, detailsPatch } from '../rooms/mind/Bookshelf.jsx';
import { importEntries } from '../rooms/heart/Archive.jsx';
import { readDocx, documentXmlToText } from '../lib/docx.js';
import { guessLetter, guessDate, keepNote, piecesFromText, piecesFromFile, piecesToEntries } from '../lib/writingImport.js';
import { toCsv } from '../lib/csv.js';
import { chunkRows, toRow } from '../store/sync.js';
import { fitSize } from '../lib/images.js';
import { setupVault, saveVaultEntry, useVault } from '../store/vault.js';
import Body from '../rooms/body/Body.jsx';
import Mind from '../rooms/mind/Mind.jsx';

if (!globalThis.crypto?.subtle) globalThis.crypto = webcrypto;

const live = (c) => Object.values(useStore.getState().collections[c] || {}).filter((r) => !r.deletedAt);
const cols = () => useStore.getState().collections;
const EMOJI = /\p{Extended_Pictographic}/u;
const PIC = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ';

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 8, 15, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await useStore.getState().init('updates-user');
  seedBasics();
});

const at = (path, el, base) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={base} element={el} />
      </Routes>
    </MemoryRouter>
  );

/** A tiny zip writer for tests: one deflated file per entry. */
async function zip(files) {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = enc.encode(text);
    const comp = new Uint8Array(await new Response(new Response(raw).body.pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    const n = enc.encode(name);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(8, 8, true);
    local.setUint32(18, comp.length, true);
    local.setUint32(22, raw.length, true);
    local.setUint16(26, n.length, true);
    parts.push(new Uint8Array(local.buffer), n, comp);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(10, 8, true);
    c.setUint32(20, comp.length, true);
    c.setUint32(24, raw.length, true);
    c.setUint16(28, n.length, true);
    c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), n);
    offset += 30 + n.length + comp.length;
  }
  const size = central.reduce((t, x) => t + x.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, Object.keys(files).length, true);
  end.setUint16(10, Object.keys(files).length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((t, x) => t + x.length, 0));
  let at = 0;
  for (const x of all) (out.set(x, at), (at += x.length));
  return out.buffer;
}

describe('schema version 2', () => {
  it('fills steps into seeded recipes without touching her own edits', () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(2);
    const old = { id: 'm1', collection: 'meal', seeded: true, seedKey: 'eggBhurji', name: 'Egg bhurji' };
    const mine = { id: 'm2', collection: 'meal', seeded: true, seedKey: 'dalBrownRice', name: 'Dal', instructions: 'My own way', category: 'Mains' };
    const own = { id: 'm3', collection: 'meal', name: 'Nani’s khichuri' };
    const { collections } = migrate({ meal: { m1: old, m2: mine, m3: own } }, 1);
    expect(collections.meal.m1.instructions).toMatch(/onion/);
    expect(collections.meal.m1.category).toBe('Breakfast');
    expect(collections.meal.m2.instructions).toBe('My own way');
    expect(collections.meal.m2.category).toBe('Mains');
    expect(collections.meal.m3).toBe(own);
    expect(collections.testResult).toEqual({});
    expect(collections.masterDoc).toEqual({});
    expect(fillRecipe(null)).toBe(null);
  });
});

describe('recipes', () => {
  it('every recipe has steps, a known category and kind words', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(26);
    expect(new Set(RECIPES.map((r) => r.seedKey)).size).toBe(RECIPES.length);
    for (const r of RECIPES) {
      expect(RECIPE_CATEGORIES).toContain(r.category);
      expect(recipeSteps(r).length).toBeGreaterThanOrEqual(3);
      expect(`${r.name} ${r.instructions}`).not.toMatch(/calorie|guilt|cheat|bad food|burn off/i);
      expect(r.instructions).not.toMatch(EMOJI);
    }
    expect(live('meal').length).toBe(RECIPES.length);
    expect(live('meal').every((m) => m.instructions && m.category)).toBe(true);
  });

  it('filters by category and words, and numbers steps cleanly', () => {
    const all = live('meal');
    expect(recipesIn(all, 'Drinks').map((r) => r.name)).toContain('Spearmint & ginger tea');
    expect(recipesIn(all, '', 'chickpea').length).toBeGreaterThanOrEqual(3);
    expect(recipeSteps({ instructions: '1. Boil\n2) Stir\n- Serve\n\n' })).toEqual(['Boil', 'Stir', 'Serve']);
    expect(dayIndexIn('2026-12-07', '2026-12-09')).toBe(2);
    expect(dayIndexIn('2026-12-07', '2026-12-20')).toBe(0);
  });

  it('prep steps sit in sections', () => {
    const s = useStore.getState();
    const meal = live('meal').find((m) => m.seedKey === 'moongChilla');
    s.upsertKeyed('mealPlanWeek', '2026-12-07', { weekStart: '2026-12-07', slots: { 'Mon-Breakfast': meal.id }, extraPrep: [{ id: 'x1', text: 'Boil a dozen eggs', section: 'batch' }] });
    const list = prepList(cols(), '2026-12-07');
    expect(list.find((p) => p.key === meal.id).section).toBe('recipes');
    expect(list.find((p) => p.key === 'x1').section).toBe('batch');
    expect(PREP_SECTIONS.length).toBeGreaterThanOrEqual(5);
  });

  it('on a phone the week shows one day at a time, and the recipe tray folds away', () => {
    const { unmount } = at('/body/meals', <Body />, '/body/*');
    const day = screen.getByLabelText('Day');
    expect(day.value).toBe('1'); // Tuesday 8 December
    expect(screen.getByTestId('meal-day-Tue').className).toMatch(/(^|\s)flex/);
    expect(screen.getByTestId('meal-day-Mon').className).toMatch(/^hidden .*md:flex/);
    fireEvent.change(day, { target: { value: '0' } });
    expect(screen.getByTestId('meal-day-Mon').className).not.toMatch(/(^|\s)hidden/);
    expect(screen.getByLabelText('Recipes to drag')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Hide recipes' }));
    expect(screen.queryByLabelText('Recipes to drag')).toBeNull();
    expect(cols().settings && Object.values(cols().settings)[0].mealTrayHidden).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Show recipes' }));
    // The library is compact; tapping a card opens its ingredients and steps.
    fireEvent.change(screen.getByLabelText('What are you in the mood for?'), { target: { value: 'Drinks' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Spearmint & ginger tea/ }).find((b) => !b.getAttribute('aria-label')));
    expect(screen.getByText('How to Make It')).toBeTruthy();
    expect(screen.getByText(/Bring 500 ml water to a boil/)).toBeTruthy();
    unmount();
  });
});

describe('IELTS', () => {
  it('takes half bands, ranges and real results', () => {
    expect(cleanScore('6.5', 'IELTS')).toBe(6.5);
    expect(cleanScore('6.7', 'IELTS')).toBe(6.5);
    expect(cleanScore('', 'IELTS')).toBe('');
    expect(cleanScore('321.4', 'GRE')).toBe(321);
    expect(targetLabel({ min: 6.5, max: 7 })).toBe('6.5–7');
    expect(targetLabel(7.5)).toBe('7.5');
    expect(targetLabel(undefined)).toBe('—');
    expect(targetMin({ min: 6.5, max: 7 })).toBe(6.5);
    const plan = live('testPlan').find((t) => t.test === 'IELTS');
    useStore.getState().add('testResult', { testPlanId: plan.id, test: 'IELTS', date: '2026-12-05', scores: { Overall: 7, Writing: 6.5 } });
    expect(testResults(cols(), plan.id)[0].scores.Writing).toBe(6.5);
  });

  it('shows the real score next to the target', () => {
    const plan = live('testPlan').find((t) => t.test === 'IELTS');
    useStore.getState().update('testPlan', plan.id, { targets: { Overall: { min: 6.5, max: 7 } } });
    const { unmount } = at('/mind', <Mind />, '/mind/*');
    // With a real result it sits in Completed exams; its details still show score and target.
    fireEvent.click(screen.getByRole('button', { name: /Completed exams/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.getByText('/ target 6.5–7', { exact: false })).toBeTruthy();
    expect(screen.getAllByText('real · target reached', { exact: false }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /^Edit$/ }));
    expect(screen.getByLabelText('Overall target to').tagName).toBe('SELECT');
    expect([...screen.getByLabelText('Overall target from').options].map((o) => o.value)).toContain('8.5');
    unmount();
  });
});

describe('bookshelf', () => {
  it('reads Open Library details and fills only empty fields', () => {
    const found = pickDetails({ title: 'Naked Statistics', author_name: ['Charles Wheelan'], first_publish_year: 2012, isbn: ['0393071952', '9780393071955'], subject: ['Accessible book', 'Statistics', 'Popular works'], number_of_pages_median: 282, publisher: ['W. W. Norton'], cover_i: 123 });
    expect(found).toMatchObject({ isbn: '9780393071955', genre: 'Statistics', published: '2012', pages: '282', coverId: '123' });
    const patch = detailsPatch({ title: 'Naked Statistics', author: 'C. Wheelan', genre: '', isbn: '', pages: '', cover: null }, found);
    expect(patch.author).toBeUndefined();
    expect(patch).toMatchObject({ genre: 'Statistics', isbn: '9780393071955', cover: { id: '123' } });
    expect(pickDetails(undefined)).toBe(null);
  });

  it('shows her own uploaded cover, and filters Want to read by priority', () => {
    expect(coverUrl({ cover: { data: PIC } })).toBe(PIC);
    expect(coverUrl({ cover: { data: 'javascript:alert(1)' } })).toBe(null);
    const b = live('book').find((x) => x.title === 'Data Smart');
    useStore.getState().update('book', b.id, { priority: 'p1' });
    const { unmount } = at('/mind/books', <Mind />, '/mind/*');
    fireEvent.click(screen.getByRole('button', { name: 'Want to read' }));
    const sel = screen.getByLabelText('Show');
    fireEvent.change(sel, { target: { value: 'p1' } });
    expect(screen.getByRole('button', { name: /Data Smart/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Atomic Habits/ })).toBeNull();
    fireEvent.change(sel, { target: { value: '' } });
    expect(screen.getByRole('button', { name: /Atomic Habits/ })).toBeTruthy();
    unmount();
  });
});

describe('pictures', () => {
  it('fits pictures without enlarging them', () => {
    expect(fitSize(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 });
    expect(fitSize(300, 200, 1280)).toEqual({ width: 300, height: 200 });
  });

  it('keeps pictures out of spreadsheets, and splits heavy syncs into small requests', () => {
    const csv = toCsv([{ id: 'a', images: [{ id: 'i', data: PIC }], cover: { data: PIC } }]);
    expect(csv).not.toContain('base64');
    expect(csv).toContain('1 picture');
    const rows = Array.from({ length: 5 }, (_, i) => ({ row: { id: i, data: 'x'.repeat(900_000) } }));
    const chunks = chunkRows(rows);
    expect(chunks.length).toBe(3);
    expect(chunks.flat().length).toBe(5);
    expect(chunkRows(Array.from({ length: 1200 }, (_, i) => ({ row: { id: i } }))).map((c) => c.length)).toEqual([500, 500, 200]);
  });

  it('encrypts private pictures with the words', { timeout: 20000 }, async () => {
    await setupVault('steady morning river light');
    const id = await saveVaultEntry({ kind: 'journal', date: '2026-12-08', title: 'A walk', body: 'Quiet day', images: [{ id: 'i1', data: PIC, caption: 'the lake' }] });
    const rec = cols().vault[id];
    expect(JSON.stringify(toRow(rec))).not.toContain('base64');
    expect(JSON.stringify(toRow(rec))).not.toContain('the lake');
    expect(useVault.getState().entries[id].images[0].caption).toBe('the lake');
  });
});

describe('bringing in writing', () => {
  it('reads Word files on the device', async () => {
    const xml = '<w:document><w:body><w:p><w:r><w:t>Dear Ammu,</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">I miss </w:t></w:r><w:r><w:t>you &amp; home.</w:t></w:r><w:r><w:tab/><w:t>Always.</w:t></w:r></w:p></w:body></w:document>';
    expect(documentXmlToText(xml)).toBe('Dear Ammu,\nI miss you & home.\tAlways.');
    const buf = await zip({ 'word/document.xml': xml, 'docProps/core.xml': '<cp:coreProperties><dcterms:created xsi:type="dcterms:W3CDTF">2023-04-02T10:00:00Z</dcterms:created></cp:coreProperties>' });
    const { text, created } = await readDocx(buf);
    expect(text).toMatch(/^Dear Ammu,/);
    expect(created).toBe('2023-04-02');
    const file = { name: 'For Ammu.docx', arrayBuffer: async () => buf };
    const [p] = await piecesFromFile(file, { split: true });
    expect(p).toMatchObject({ type: 'letter', to: ['Ammu'], toSelf: false, date: '2023-04-02', source: 'Word', title: 'For Ammu' });
  });

  it('spots letters, dates and Google Keep notes', () => {
    expect(guessLetter('Dear Ammu and me,\nHello', 'Fariha')).toEqual({ type: 'letter', to: ['Ammu'], toSelf: true });
    expect(guessLetter('Dear Fariha,\nHello', 'Fariha')).toEqual({ type: 'letter', to: [], toSelf: true });
    expect(guessLetter('Today was long.')).toMatchObject({ type: 'journal' });
    expect(guessDate('', 'journal 2022-07-14.txt')).toBe('2022-07-14');
    expect(guessDate('14 July 2022\nRain')).toBe('2022-07-14');
    expect(guessDate('31/02/2022')).toBe('');
    const k = keepNote({ title: 'Ideas', textContent: 'Read more', labels: [{ name: 'Self' }], createdTimestampUsec: Date.UTC(2021, 0, 5) * 1000, isTrashed: false });
    expect(k).toMatchObject({ title: 'Ideas', date: '2021-01-05', source: 'Google Keep', themes: ['Self'] });
    expect(keepNote({ textContent: 'x', isTrashed: true })).toBe(null);
    const many = piecesFromText('2023-01-01\nOne\n2023-01-02\nTwo', { split: true, source: 'Penzu' });
    expect(many.map((p) => [p.date, p.source])).toEqual([['2023-01-01', 'Penzu'], ['2023-01-02', 'Penzu']]);
  });

  it('puts letters in Letters with every recipient, and journals in the archive', async () => {
    const pieces = [
      ...piecesFromText('Dear Ammu and Rafi,\nThank you for everything.', { split: false, fallbackDate: '2024-02-14', selfName: 'Fariha' }),
      ...piecesFromText('A long day at the library.', { split: false, fallbackDate: '2024-02-15' }),
    ];
    pieces[0].toSelf = true;
    pieces[0].source = 'Google Docs';
    const r = await importEntries(cols(), piecesToEntries(pieces, '2026-12-08'), { vaultOpen: false });
    expect(r).toMatchObject({ added: 1, letters: 1 });
    const letter = live('letter').find((l) => l.imported);
    expect(letter.toSelf).toBe(true);
    expect(letter.writtenOn).toBe('2024-02-14');
    expect(letter.personIds.map((id) => cols().person[id].name)).toEqual(['Ammu', 'Rafi']);
    expect(live('archiveEntry').some((e) => e.body === 'A long day at the library.')).toBe(true);
    const again = await importEntries(cols(), piecesToEntries(pieces, '2026-12-08'), { vaultOpen: false });
    expect(again.skipped).toBe(2);
    expect(live('person').filter((p) => p.name === 'Ammu')).toHaveLength(1);
  });
});
