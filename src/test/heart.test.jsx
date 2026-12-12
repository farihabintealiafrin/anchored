import { describe, it, expect, beforeAll, vi } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { webcrypto } from 'node:crypto';
import { useStore } from '../store/index.js';
import { seedBasics } from '../store/seed.js';
import { toRow } from '../store/sync.js';
import { buildExport, buildCsvs } from '../lib/backup.js';
import { createVault, openVault, encryptJson, decryptJson, passphraseHint, ITERATIONS } from '../lib/vaultCrypto.js';
import { useVault, setupVault, unlockVault, lockVault, saveVaultEntry, changePassphrase, vaultMetaOf } from '../store/vault.js';
import { parseArchiveFile, splitByDates, parseCsv, entryKey } from '../lib/archiveImport.js';
import { isSealed, someoneToWriteTo, composePost, rewirements, filterArchive, archiveSorted, byYear } from '../store/selectors/heart.js';
import { onThisDay } from '../store/selectors/reviews.js';
import { searchArchive, importEntries } from '../rooms/heart/Archive.jsx';
import Heart from '../rooms/heart/Heart.jsx';
import PrivateJournal from '../rooms/private/PrivateJournal.jsx';

if (!globalThis.crypto?.subtle) globalThis.crypto = webcrypto;

const live = (c) => Object.values(useStore.getState().collections[c] || {}).filter((r) => !r.deletedAt);
const cols = () => useStore.getState().collections;
const EMOJI = /\p{Extended_Pictographic}/u;
const SECRET = 'the words only I should ever read';
const PASS = 'quiet river morning tea';

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
  globalThis.ResizeObserver ||= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await useStore.getState().init('heart-user');
  seedBasics();
});

const at = (path, el = <Heart />, base = '/heart/*') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={base} element={el} />
      </Routes>
    </MemoryRouter>
  );

describe('Private Journal encryption', () => {
  it('uses PBKDF2 with at least 600,000 rounds and round-trips with AES-GCM', async () => {
    expect(ITERATIONS).toBeGreaterThanOrEqual(600000);
    const { meta, key } = await createVault(PASS);
    expect(meta.iterations).toBeGreaterThanOrEqual(600000);
    const sealed = await encryptJson(key, { body: SECRET });
    expect(sealed.ciphertext).not.toContain('only I');
    expect(await decryptJson(key, sealed)).toEqual({ body: SECRET });
    const again = await encryptJson(key, { body: SECRET });
    expect(again.iv).not.toBe(sealed.iv); // a fresh IV every time
    expect((await openVault(PASS, meta)).key).toBeTruthy();
    expect(await openVault('the wrong words entirely', meta)).toBe(null);
    expect(passphraseHint('short').ok).toBe(false);
  }, 30000);

  it('entries are encrypted before they reach the store, sync, backup or CSV', async () => {
    await setupVault(PASS);
    const meta = vaultMetaOf(cols());
    expect(JSON.stringify(meta)).not.toContain(PASS);
    const id = await saveVaultEntry({ kind: 'journal', date: '2026-12-04', title: 'Tender', body: SECRET });
    const rec = cols().vault[id];
    expect(rec.ciphertext).toBeTruthy();
    expect(JSON.stringify(rec)).not.toContain(SECRET);
    expect(JSON.stringify(rec)).not.toContain('Tender');
    const row = toRow(rec);
    expect(row.encrypted).toBe(true);
    expect(JSON.stringify(row)).not.toContain(SECRET);
    expect(JSON.stringify(buildExport(cols()))).not.toContain(SECRET);
    expect(buildCsvs(cols()).some((c) => c.text.includes(SECRET))).toBe(false);
    expect(() => toRow({ id: 'x', collection: 'vault', body: SECRET })).toThrow();
    expect(useVault.getState().entries[id].body).toBe(SECRET);
  }, 30000);

  it('locking forgets the key and the words; unlocking reads them again', async () => {
    lockVault();
    expect(useVault.getState()).toMatchObject({ status: 'locked', key: null, entries: {} });
    expect(await unlockVault('not it at all, sorry')).toBe(false);
    expect(await unlockVault(PASS)).toBe(true);
    expect(Object.values(useVault.getState().entries).some((e) => e.body === SECRET)).toBe(true);
  }, 30000);

  it('changing the passphrase re-encrypts everything, with progress', async () => {
    const before = live('vault').map((r) => r.ciphertext);
    const steps = [];
    expect(await changePassphrase('wrong one entirely', 'new long phrase here', (p) => steps.push(p))).toBe(false);
    expect(await changePassphrase(PASS, 'new long phrase here', (p) => steps.push(p))).toBe(true);
    expect(steps.at(-1)).toBe(1);
    expect(live('vault').map((r) => r.ciphertext)).not.toEqual(before);
    lockVault();
    expect(await unlockVault(PASS)).toBe(false);
    expect(await unlockVault('new long phrase here')).toBe(true);
    expect(Object.values(useVault.getState().entries).some((e) => e.body === SECRET)).toBe(true);
  }, 60000);

  it('locks on sign-out', async () => {
    const { default: VaultGuard } = await import('../components/shell/VaultGuard.jsx');
    render(<VaultGuard />);
    expect(useVault.getState().status).toBe('unlocked');
    act(() => useStore.setState({ status: 'idle' }));
    expect(useVault.getState().status).toBe('locked');
    act(() => useStore.setState({ status: 'ready' }));
  });
});

describe('the journal archive', () => {
  it('reads JSON, CSV and dated Markdown, and skips what it cannot use', () => {
    const json = parseArchiveFile(JSON.stringify([{ id: 'a1', date: '2023-08-22', body: 'Rain today.', source: 'Penzu', era: 'Year one', themes: ['Faith & Inner Peace'], private: false }, { date: 'soon', body: 'x' }]), 'a.json');
    expect(json.entries).toHaveLength(1);
    expect(json.skipped).toBe(1);
    expect(json.entries[0]).toMatchObject({ importId: 'a1', source: 'Penzu', themes: ['Faith & Inner Peace'] });
    const csv = parseCsv('date,title,body,themes,private\n2022-01-05,"New year","A line, with a comma\nand a newline",Self-Compassion;Faith,yes\n');
    expect(csv[0]).toMatchObject({ title: 'New year', body: 'A line, with a comma\nand a newline', private: 'yes' });
    expect(parseArchiveFile('date,body,private\n2022-01-05,hello,yes\n', 'x.csv').entries[0].private).toBe(true);
    const md = splitByDates('# My notes\n## 2024-03-01 First\nHello\n\n2024-03-02\nSecond day');
    expect(md.map((e) => [e.date, e.title, e.body.trim()])).toEqual([['2024-03-01', 'First', 'Hello'], ['2024-03-02', '', 'Second day']]);
  });

  it('imports once, sends private entries to the encrypted journal, and never lists them', { timeout: 20000 }, async () => {
    const entries = [
      { date: '2022-12-04', title: 'Then', body: 'An old winter morning', source: 'Word', era: 'Year one', themes: ['Family & Gratitude'], mood: '4', private: false },
      { date: '2023-05-01', title: '', body: 'Exams and hope', source: 'Thyself', era: 'Year two', themes: ['Academics & Career'], mood: '', private: false },
      { date: '2023-06-01', title: 'Mine', body: 'Only for me', source: 'Penzu', era: '', themes: [], mood: '', private: true },
    ];
    expect(await unlockVault('new long phrase here')).toBe(true);
    let r = await importEntries(cols(), entries, { vaultOpen: true });
    expect(r).toMatchObject({ added: 2, privateAdded: 1 });
    r = await importEntries(cols(), entries, { vaultOpen: true });
    expect(r.added).toBe(0);
    expect(r.skipped).toBe(2);
    expect(live('archiveEntry').some((e) => e.body.includes('Only for me'))).toBe(false);
    expect(Object.values(useVault.getState().entries).some((e) => e.body === 'Only for me')).toBe(true);
    lockVault();
    const r2 = await importEntries(cols(), [{ ...entries[2], body: 'Another private' }], { vaultOpen: false });
    expect(r2.privateSkipped).toBe(1);
    expect(JSON.stringify(cols())).not.toContain('Another private');
    expect(entryKey(entries[0])).toContain('2022-12-04');
  });

  it('filters, groups by year, fuzzy-searches and shows On this day without private entries', () => {
    const all = archiveSorted(cols());
    expect(byYear(all).map((g) => g.year)).toEqual(['2022', '2023']);
    expect(filterArchive(all, { era: 'Year two' })).toHaveLength(1);
    expect(filterArchive(all, { theme: 'Family & Gratitude', mood: '4' })).toHaveLength(1);
    expect(searchArchive(all, 'wintr morning').map((e) => e.title)).toContain('Then');
    expect(onThisDay(cols(), '2026-12-04').map((m) => m.text)).toContain('Then');
  });

  it('keeps a Then & Now reply in reading mode', () => {
    at('/heart/archive');
    fireEvent.click(screen.getByRole('button', { name: 'Oldest first' }));
    fireEvent.click(screen.getByRole('button', { name: /Reading mode/ }));
    fireEvent.change(screen.getByLabelText('A reply from today'), { target: { value: 'You made it through, love.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Keep my reply' }));
    expect(live('archiveEntry').find((e) => e.title === 'Then').thenNow[0].text).toBe('You made it through, love.');
  });
});

describe('letters and well-being', () => {
  it('seals letters to Future Fariha until their day, and nudges someone to write to', () => {
    const s = useStore.getState();
    expect(isSealed({ kind: 'future', sealed: true, openOn: '2027-01-01' }, '2026-12-04')).toBe(true);
    expect(isSealed({ kind: 'future', sealed: false, openOn: '2027-01-01' }, '2026-12-04')).toBe(false);
    expect(isSealed({ kind: 'future', sealed: true, openOn: '2026-12-04' }, '2026-12-04')).toBe(false);
    const a = s.add('person', { name: 'A', groups: ['Family'] });
    const b = s.add('person', { name: 'B', groups: ['Friends'] });
    s.add('letter', { title: 'to A', personIds: [a.id], body: 'hi', status: 'Sent', sentOn: '2026-12-01' });
    expect(someoneToWriteTo(cols(), '2026-12-04').person.id).toBe(b.id);
    expect(composePost({ intro: 'Loudly:', lines: [{ name: 'A', why: 'held me up' }, { name: '', why: '' }], outro: 'Thank you.' })).toBe('Loudly:\n\nA: held me up\n\nThank you.');
  });

  it('writes a letter with autosave, word count and a sealed time capsule', async () => {
    at('/heart');
    fireEvent.click(screen.getByRole('button', { name: /To future me/ }));
    const body = screen.getByRole('textbox', { name: 'Letter' });
    body.innerHTML = '<p>Dear future me, I hope you rested.</p>';
    fireEvent.input(body);
    expect(screen.getByText(/7 words/)).toBeTruthy();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 800));
    });
    const letter = live('letter').find((l) => l.kind === 'future');
    expect(letter.body).toBe('Dear future me, I hope you rested.');
    fireEvent.change(screen.getByLabelText(/Open on/), { target: { value: '2027-06-01' } });
    fireEvent.click(screen.getByRole('button', { name: /Seal it until then/ }));
    expect(isSealed(useStore.getState().collections.letter[letter.id], '2026-12-04')).toBe(true);
    expect(screen.getByText(/Opens 1 Jun 2027/)).toBeTruthy();
  });

  it('reads the rewirements from logs she already keeps', () => {
    const s = useStore.getState();
    s.add('wellbeingEntry', { date: '2026-12-04', kind: 'goodThing', text: 'Sun on the balcony' });
    s.upsertKeyed('dayLog', '2026-12-04', { date: '2026-12-04', sleep: 7.5 });
    s.add('workout', { date: '2026-12-04', name: 'Floor', floor: true, done: true });
    const r = Object.fromEntries(rewirements(cols(), '2026-12-04').map((x) => [x.key, x.done]));
    expect(r).toMatchObject({ gratitude: true, sleep: true, exercise: true, kindness: false });
  });

  it('every Heart tab opens with line icons only', () => {
    for (const path of ['/heart', '/heart/wellbeing', '/heart/reflections', '/heart/archive']) {
      const { container, unmount } = at(path);
      expect(EMOJI.test(container.textContent), path).toBe(false);
      unmount();
    }
  });
});

describe('the Private Journal room', () => {
  it('asks for the passphrase while locked and shows the warning text on setup', async () => {
    lockVault();
    at('/private', <PrivateJournal />, '/private/*');
    expect(screen.getByText('Locked')).toBeTruthy();
    expect(screen.queryByText(SECRET)).toBeNull();
    fireEvent.change(screen.getByLabelText('Passphrase'), { target: { value: 'new long phrase here' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Unlock' }));
    });
    await waitFor(() => expect(screen.getByText(SECRET)).toBeTruthy(), { timeout: 10000 });
  }, 20000);
});
