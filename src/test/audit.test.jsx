// December 2026 audit: sign-in edge cases, syncing without losing anything, backup and restore
// of every collection, and dialogs that hold still while she types.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { webcrypto } from 'node:crypto';
import { useStore } from '../store/index.js';
import { createSync, toRow } from '../store/sync.js';
import { COLLECTIONS, SINGLETONS, KEYED, emptyCollections } from '../store/schema.js';
import { expiredDeletes, recentlyRemoved, liveValues } from '../store/records.js';
import { buildHabitContext } from '../store/selectors/habits.js';
import { buildExport, parseBackup, planImport, adoptBackup, fromAnotherAccount } from '../lib/backup.js';
import { keyedId } from '../lib/ids.js';
import { stepFor } from '../auth/useAuth.js';
import { codeMessage } from '../auth/codeMessage.js';
import { setupVault, saveVaultEntry, changePassphrase, unlockVault, lockVault, useVault } from '../store/vault.js';
import Modal from '../components/ui/Modal.jsx';
import { useMore } from '../components/ui/useMore.jsx';

if (!globalThis.crypto?.subtle) globalThis.crypto = webcrypto;

const S = () => useStore.getState();
const wait = (ms = 40) => new Promise((r) => setTimeout(r, ms));

/** A tiny stand-in for the cloud: one table, stamped in order, with the filters the app uses. */
function fakeCloud(rows = [], { failSelect = false, refuse = () => null } = {}) {
  const table = new Map(rows.map((r) => [r.id, r]));
  let tick = 0;
  const cloud = { table, failSelect, refuse, pulls: 0, beforeUpsertReturns: null };
  const stamp = () => new Date(Date.now() + ++tick).toISOString();
  cloud.put = (record) => table.set(record.id, { ...toRow(record), updated_at: stamp() });
  cloud.client = {
    from: () => {
      let from = '';
      let after = '';
      const q = {
        select: () => q,
        order: () => q,
        gte: (_c, at) => ((from = at), q),
        or: (f) => ((after = f.match(/id\.gt\.(.+)$/)[1]), q),
        limit: async (n) => {
          cloud.pulls++;
          if (cloud.failSelect) return { data: null, error: { message: 'no network' } };
          const t = Date.parse(from);
          const data = [...table.values()]
            .filter((r) => Date.parse(r.updated_at) > t || (Date.parse(r.updated_at) === t && r.id > after))
            .sort((a, b) => a.updated_at.localeCompare(b.updated_at) || a.id.localeCompare(b.id))
            .slice(0, n);
          return { data, error: null };
        },
        upsert: async (list) => {
          const error = list.map(cloud.refuse).find(Boolean);
          if (error) return { error };
          const at = stamp();
          list.forEach((r) => table.set(r.id, { ...r, updated_at: at }));
          await cloud.beforeUpsertReturns?.();
          return { error: null };
        },
        delete: () => ({
          in: async (_c, ids) => {
            cloud.largestDelete = Math.max(cloud.largestDelete || 0, ids.length);
            ids.forEach((id) => table.delete(id));
            return { error: null };
          },
        }),
      };
      return q;
    },
  };
  return cloud;
}

const memoryDevice = () => {
  const meta = new Map();
  return { meta, getMeta: async (k) => meta.get(k), setMeta: async (k, v) => void meta.set(k, v) };
};
const rec = (id, extra = {}) => ({ id, collection: 'task', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', deletedAt: null, ...extra });

afterEach(async () => {
  lockVault();
  await S().teardown();
});

describe('sign-in steps', () => {
  const auth = ({ level, levelError, factors, listError }) => ({
    mfa: {
      getAuthenticatorAssuranceLevel: async () => ({ data: levelError ? null : { currentLevel: level }, error: levelError || null }),
      listFactors: async () => ({ data: listError ? null : { totp: factors || [] }, error: listError || null }),
    },
  });
  const session = { user: { id: 'u' } };

  it('opens only at aal2, and asks for a code or a setup before that', async () => {
    expect((await stepFor(auth({ level: 'aal2' }), session)).step).toBe('ready');
    expect((await stepFor(auth({ level: 'aal1', factors: [{ id: 'f', status: 'verified' }] }), session)).step).toBe('needsCode');
    expect((await stepFor(auth({ level: 'aal1', factors: [{ id: 'f', status: 'unverified' }] }), session)).step).toBe('needsSetup');
    expect((await stepFor(auth({}), null)).step).toBe('signedOut');
  });

  it('a dropped connection is never mistaken for "no authenticator yet"', async () => {
    expect(await stepFor(auth({ level: 'aal1', listError: { message: 'x' } }), session)).toBeNull();
    expect(await stepFor(auth({ levelError: { message: 'x' } }), session)).toBeNull();
  });

  it('says what really happened when a code is refused', () => {
    expect(codeMessage({ status: 400 })).toMatch(/newest one/);
    expect(codeMessage({ status: 429 })).toMatch(/Wait a minute/);
    expect(codeMessage({ name: 'AuthRetryableFetchError' })).toMatch(/connection/);
  });
});

describe('a new device', () => {
  const user = 'audit-new-device';
  const quoteId = keyedId(user, 'quote', 'seed:q1');
  const edited = { ...rec(quoteId), collection: 'quote', seeded: true, seedKey: 'q1', text: 'My own words', updatedAt: '2026-06-01T00:00:00Z' };

  it('waits for her data, so templates never replace what she edited', async () => {
    const cloud = fakeCloud();
    cloud.put(edited);
    cloud.put({ ...rec(keyedId(user, 'settings', 'singleton')), collection: 'settings', name: 'Love', onboardingDone: true });
    const opening = S().init(user, cloud.client);
    expect(S().status).toBe('loading');
    await opening;
    expect(S().status).toBe('ready');
    expect(Object.values(S().collections.settings)[0].onboardingDone).toBe(true);
    S().seedOnce('quote', [{ seedKey: 'q1', text: 'Template' }]);
    expect(S().collections.quote[quoteId].text).toBe('My own words');
  });

  it("doesn't open an empty app when her data can't be reached, and opens on Try again", async () => {
    const cloud = fakeCloud([], { failSelect: true });
    await S().init('audit-unreachable', cloud.client);
    expect(S().status).toBe('needsCloud');
    cloud.failSelect = false;
    await S().init('audit-unreachable', cloud.client);
    expect(S().status).toBe('ready');
  });

  it('a template added before the cloud is heard still loses to her copy', async () => {
    await S().init(user + '2');
    const [fresh] = S().seedOnce('quote', [{ seedKey: 'q1', text: 'Template' }]);
    expect(Date.parse(fresh.updatedAt)).toBeLessThan(Date.parse(edited.updatedAt));
    expect(fresh.createdAt > '2025').toBe(true); // streaks still count from the real day
  });

  it('a removed template stays removed after 30 days', () => {
    const old = '2026-01-01T00:00:00Z';
    const c = { quote: { a: { ...edited, id: 'a', deletedAt: old } }, task: { b: rec('b', { deletedAt: old }) } };
    expect(expiredDeletes(c).map((x) => x.id)).toEqual(['b']);
    expect(recentlyRemoved(c).map((x) => x.id)).toEqual(['b']);
  });

  it('nothing comes back into memory after signing out mid-way', async () => {
    const cloud = fakeCloud();
    cloud.put(edited);
    const opening = S().init('audit-leaver', cloud.client);
    S().teardown();
    await opening;
    await wait();
    expect(S().status).toBe('idle');
    expect(S().collections.quote).toEqual({});
  });
});

describe('sync keeps every change', () => {
  const engine = (cloud, collections, device = memoryDevice()) => ({
    device,
    sync: createSync({
      client: cloud.client,
      device,
      getCollections: () => collections,
      applyRemote: async (rs) => rs.forEach((r) => ((collections[r.collection] ||= {})[r.id] = r)),
    }),
  });

  it('sends an edit made while the earlier version was on its way', async () => {
    const cloud = fakeCloud();
    const c = { task: { a: rec('a', { title: 'one' }) } };
    const { sync } = engine(cloud, c);
    sync.enqueue([c.task.a]);
    cloud.beforeUpsertReturns = () => {
      cloud.beforeUpsertReturns = null;
      c.task.a = { ...c.task.a, title: 'two', updatedAt: '2026-01-02T00:00:00Z' };
      sync.enqueue([c.task.a]);
    };
    await sync.run();
    expect(sync.pending).toBe(1);
    await sync.run();
    expect(cloud.table.get('a').data.title).toBe('two');
    expect(sync.pending).toBe(0);
    await sync.stop();
  });

  it('adds to the queue left by an earlier session instead of losing either', async () => {
    const cloud = fakeCloud();
    const c = { task: { a: rec('a'), b: rec('b') } };
    const { sync, device } = engine(cloud, c);
    device.meta.set('syncQueue', ['task/a']);
    sync.enqueue([c.task.b]);
    await sync.run();
    expect([...cloud.table.keys()].sort()).toEqual(['a', 'b']);
    await sync.stop();
  });

  it('something cleared and then added again is kept', async () => {
    const cloud = fakeCloud();
    const c = { task: { a: rec('a') } };
    const { sync } = engine(cloud, c);
    sync.enqueue([c.task.a], { purge: true });
    sync.enqueue([c.task.a]);
    await sync.run();
    expect(cloud.table.has('a')).toBe(true);
    await sync.stop();
  });

  it('clears long lists in small groups', async () => {
    const cloud = fakeCloud();
    const list = Array.from({ length: 450 }, (_, i) => rec(`r${i}`));
    const { sync } = engine(cloud, { task: {} });
    sync.enqueue(list, { purge: true });
    await sync.run();
    expect(cloud.largestDelete).toBeLessThanOrEqual(100);
    expect(sync.pending).toBe(0);
    await sync.stop();
  });

  it('one row the database refuses does not hold back the rest', async () => {
    const cloud = fakeCloud([], { refuse: (r) => (r.id === 'r3' ? { code: '22P02', message: 'no' } : null) });
    const task = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`r${i}`, rec(`r${i}`)]));
    const c = { task, vault: { v: { ...rec('v'), collection: 'vault', body: 'plain' } } };
    const { sync } = engine(cloud, c);
    sync.enqueue([...Object.values(task), c.vault.v]);
    await sync.run();
    expect(cloud.table.size).toBe(19);
    expect(cloud.table.has('v')).toBe(false); // never sent unencrypted
    expect(sync.pending).toBe(2);
    await sync.stop();
  });

  it('removes the invisible character the database refuses, and nothing else', () => {
    const r = rec('a', { body: 'a\0b', note: 'typed \\u0000 by hand' });
    expect(toRow(r).data).toEqual({ ...r, body: 'ab' });
  });

  it('reads many rows saved at the same moment, once each, and asks for little next time', async () => {
    const at = '2026-05-01T00:00:00.000Z';
    const rows = Array.from({ length: 2300 }, (_, i) => {
      const id = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
      return { ...toRow(rec(id)), updated_at: at };
    });
    const cloud = fakeCloud(rows);
    const c = { task: {} };
    const { sync } = engine(cloud, c);
    await sync.run();
    expect(Object.keys(c.task)).toHaveLength(2300);
    expect(cloud.pulls).toBe(3);
    await sync.run();
    expect(cloud.pulls).toBe(4);
    await sync.stop();
  });
});

describe('backup and restore', () => {
  // One of everything, with the awkward shapes real records have.
  const full = (userId) => {
    const c = emptyCollections();
    const at = '2026-03-01T08:00:00.000Z';
    for (const name of [...COLLECTIONS, 'somethingNew']) {
      const fields = {
        date: '2026-03-01', weekStart: '2026-02-23', month: '2026-03', prayer: 'fajr', habitId: keyedId(userId, 'habit', 'seed:water'), presetId: 'p1',
        title: 'বাংলা · العربية · “quotes”, commas\nand lines', rich: '<p><b>bold</b></p>', tags: ['a', 'b'], nothing: null, zero: 0, no: false,
        nested: { list: [{ id: 'x', done: true }], deep: { n: 1.5 } }, images: [{ id: 'img', data: 'data:image/png;base64,AAAA', caption: 'c' }],
      };
      const id = SINGLETONS.includes(name) ? keyedId(userId, name, 'singleton') : KEYED[name] ? keyedId(userId, name, KEYED[name](fields)) : crypto.randomUUID();
      const secret = name === 'vault' ? { iv: 'aXY=', ciphertext: 'c2VjcmV0' } : name === 'vaultMeta' ? { salt: 'c2FsdA==', iterations: 600000, verifier: { iv: 'a', ciphertext: 'b' } } : fields;
      c[name] = { [id]: { ...secret, id, collection: name, createdAt: at, updatedAt: at, deletedAt: null } };
      if (!SINGLETONS.includes(name) && !KEYED[name]) {
        const gone = crypto.randomUUID();
        c[name][gone] = { ...secret, id: gone, collection: name, createdAt: at, updatedAt: at, deletedAt: new Date().toISOString() };
      }
    }
    const habit = keyedId(userId, 'habit', 'seed:water');
    c.habit[habit] = { id: habit, collection: 'habit', seeded: true, seedKey: 'water', name: 'Water', createdAt: at, updatedAt: at, deletedAt: null };
    return c;
  };

  for (const mode of ['merge', 'replace']) {
    it(`brings every collection back exactly, onto an empty device (${mode})`, async () => {
      const user = `audit-restore-${mode}`;
      const before = full(user);
      const parsed = parseBackup(JSON.stringify(buildExport(before), null, 2));
      expect(parsed.skipped).toBe(0);
      await S().init(user);
      S().commitMany(planImport(S().collections, adoptBackup(parsed.collections, user), mode).writes);
      await wait(80);
      await S().teardown();
      await S().init(user); // read again from the device, as after closing the app
      for (const name of Object.keys(before)) expect(S().collections[name], name).toEqual(before[name]);
      // and the same file changes nothing the second time
      expect(planImport(S().collections, parsed.collections, mode).writes).toEqual([]);
    });
  }

  it('fits a file from another account: same day, same settings, links intact, nothing doubled', async () => {
    const old = full('old-account');
    const { collections } = parseBackup(JSON.stringify(buildExport(old)));
    expect(fromAnotherAccount(collections, 'old-account')).toBe(false);
    expect(fromAnotherAccount(collections, 'new-account')).toBe(true);
    const mine = adoptBackup(collections, 'new-account');
    const water = keyedId('new-account', 'habit', 'seed:water');
    expect(mine.habit[water].name).toBe('Water');
    expect(mine.settings[keyedId('new-account', 'settings', 'singleton')]).toBeTruthy();
    expect(mine.dayLog[keyedId('new-account', 'dayLog', '2026-03-01')]).toBeTruthy();
    expect(Object.values(mine.habitEntry)[0]).toMatchObject({ habitId: water, id: keyedId('new-account', 'habitEntry', `${water}:2026-03-01`) });
    const ids = (c) => Object.values(c).flatMap((byId) => Object.keys(byId));
    expect(ids(mine)).toHaveLength(ids(collections).length);
    expect(ids(mine).some((id) => ids(collections).includes(id))).toBe(false);
    expect(adoptBackup(collections, 'new-account')).toEqual(mine);
    expect(adoptBackup(mine, 'new-account')).toBe(mine);
  });

  it('never writes or reads a private item that is not encrypted, and says what it left out', () => {
    const vault = { v: { ...rec('v'), collection: 'vault', body: 'plain words' } };
    expect(JSON.stringify(buildExport({ vault }))).not.toContain('plain words');
    const file = { kind: 'anchored-backup', schemaVersion: 9, collections: { vault: [vault.v], task: [rec('a'), { id: 'no-date' }] } };
    const parsed = parseBackup(JSON.stringify(file));
    expect(parsed.collections.vault).toEqual({});
    expect(parsed.skipped).toBe(2);
    expect(() => parseBackup('{"kind":"anchored-backup","collections":null}')).toThrow(/Anchored backup/);
  });

  it('a merge never mixes private entries locked with two different passphrases', () => {
    const v = (id, salt) => ({ vaultMeta: { m: { ...rec('m'), collection: 'vaultMeta', salt } }, vault: { [id]: { ...rec(id), collection: 'vault', ciphertext: 'x' } } });
    const merge = planImport(v('here', 'A'), v('file', 'B'), 'merge');
    expect(merge.writes).toEqual([]);
    expect(merge.otherPassphrase).toBe(1);
    // With nothing private here yet, the file's journal comes in whole, with its own passphrase.
    const fresh = planImport({ ...v('here', 'A'), vault: {} }, v('file', 'B'), 'merge');
    expect(fresh.writes.map((w) => w.collection).sort()).toEqual(['vault', 'vaultMeta']);
    expect(fresh.changesPassphrase).toBe(true);
  });
});

describe('Private Journal', () => {
  it('changes the passphrase in a single save, and refuses a second journal', async () => {
    await S().init('audit-vault');
    expect(await setupVault('first long passphrase')).toBe(true);
    const id = await saveVaultEntry({ title: 'one', body: 'quiet words' });
    const saves = vi.fn();
    const off = useStore.subscribe((s, p) => s.collections !== p.collections && saves());
    expect(await changePassphrase('first long passphrase', 'second long passphrase')).toBe(true);
    off();
    expect(saves).toHaveBeenCalledTimes(1);
    lockVault();
    expect(await setupVault('a third passphrase')).toBe(false);
    expect(await unlockVault('first long passphrase')).toBe(false);
    expect(await unlockVault('second long passphrase')).toBe(true);
    expect(useVault.getState().entries[id].body).toBe('quiet words');
  }, 20000);
});

describe('quick selectors', () => {
  it('a list from the shared cache can be sorted without disturbing anyone else', () => {
    const byId = { a: rec('a', { n: 1 }), b: rec('b', { n: 2 }), c: rec('c', { deletedAt: 'x' }) };
    liveValues(byId).reverse();
    expect(liveValues(byId).map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('the habit index is reused until a log it reads changes', () => {
    const c = { habitEntry: { a: { ...rec('a'), habitId: 'h', date: '2026-01-01' } }, dayLog: {} };
    const first = buildHabitContext(c);
    expect(buildHabitContext({ ...c, task: {} })).toBe(first);
    expect(buildHabitContext({ ...c, habitEntry: {} }).entries.size).toBe(0);
  });
});

describe('dialogs', () => {
  function Form() {
    const [v, setV] = useState('');
    const [inner, setInner] = useState(false);
    return (
      <Modal open onClose={() => setV('closed')} title="Outer">
        <input aria-label="first" />
        <input aria-label="second" value={v} onChange={(e) => setV(e.target.value)} />
        <button onClick={() => setInner(true)}>more</button>
        <Modal open={inner} onClose={() => setInner(false)} title="Inner">
          <p>inside</p>
        </Modal>
      </Modal>
    );
  }

  it('keeps her cursor where she is typing, and Escape closes only the top one', () => {
    const { unmount } = render(<Form />);
    const second = screen.getByLabelText('second');
    second.focus();
    fireEvent.change(second, { target: { value: 'h' } });
    expect(document.activeElement).toBe(second);
    expect(document.documentElement.style.overflow).toBe('hidden');
    fireEvent.click(screen.getByText('more'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('inside')).toBeNull();
    expect(second.value).toBe('h');
    unmount();
    expect(document.documentElement.style.overflow).toBe('');
  });
});

describe('long lists', () => {
  it('open with the first items and show the rest on request', () => {
    const items = Array.from({ length: 95 }, (_, i) => i);
    function List() {
      const [shown, more] = useMore(items, 40);
      return (
        <div>
          <ul>{shown.map((i) => <li key={i}>{i}</li>)}</ul>
          {more}
        </div>
      );
    }
    render(<List />);
    expect(screen.getAllByRole('listitem')).toHaveLength(40);
    fireEvent.click(screen.getByRole('button', { name: /55 still to see/ }));
    fireEvent.click(screen.getByRole('button', { name: /15 still to see/ }));
    expect(screen.getAllByRole('listitem')).toHaveLength(95);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
