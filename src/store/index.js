// The one central store. Every room reads from and writes to it.
// Charts, streaks and totals are never stored: they're worked out by selectors.
import { create } from 'zustand';
import { SCHEMA_VERSION, SINGLETONS, KEYED, emptyCollections } from './schema.js';
import { migrate } from './migrations.js';
import { makeRecord, patchRecord, softDeleted, restored, expiredDeletes } from './records.js';
import { openDeviceStore } from './persistence.js';
import { createSync } from './sync.js';
import { keyedId } from '../lib/ids.js';
import { toast } from '../components/ui/toastStore.js';

let device = null;
let sync = null;
let firstSync = Promise.resolve(); // settles once this session has looked at the cloud

// Templates carry this date, so a fresh template on a new device can never win over the copy
// she has already edited, ticked or removed somewhere else.
const TEMPLATE_DATE = '2000-01-01T00:00:00.000Z';

// Once she edits a sample record, it is hers: clearing sample data leaves it alone.
const ownIt = (current, patch) => (current.demo && !('demo' in patch) ? { ...patch, demo: false } : patch);

export const useStore = create((set, get) => ({
  status: 'idle', // idle → loading → ready (or 'needsCloud' / 'deviceError', with a Try again)
  userId: null,
  collections: emptyCollections(),
  sync: { state: 'synced', pending: 0, error: null },
  lastBackupAt: null,
  newerDataWarning: false,

  /** Called only after both sign-in steps pass (aal2). Loads this account's data. */
  async init(userId, client) {
    if (get().userId === userId && ['loading', 'ready'].includes(get().status)) return;
    get().teardown();
    set({ status: 'loading', userId });
    const mine = openDeviceStore(userId);
    device = mine;
    try {
      await load(userId, client, mine);
    } catch {
      if (device === mine) set({ status: 'deviceError' });
    }
  },

  /** Clears everything from memory (on sign-out). Device data stays unless cleared on purpose. */
  teardown() {
    const stopping = sync?.stop();
    sync = null;
    device = null;
    firstSync = Promise.resolve();
    set({ status: 'idle', userId: null, collections: emptyCollections(), lastBackupAt: null, sync: { state: 'synced', pending: 0, error: null } });
    return stopping || Promise.resolve();
  },

  /** Resolves once this session has read the cloud's newest copy (or couldn't, e.g. offline). */
  settled() {
    return firstSync;
  },

  // ---------- writes ----------

  /** Adds a new record. Returns it. */
  add(collection, fields = {}) {
    const rec = makeRecord(collection, fields, { id: idFor(get().userId, collection, fields) });
    commit([rec]);
    return rec;
  },

  /** Changes some fields of a record. */
  update(collection, id, patch) {
    const current = get().collections[collection]?.[id];
    if (!current) return null;
    const rec = patchRecord(current, ownIt(current, patch));
    commit([rec]);
    return rec;
  },

  /** For one-per-account records (settings) and one-per-key records (a day's log). */
  upsertKeyed(collection, key, patch) {
    const id = keyedId(get().userId, collection, key);
    const current = get().collections[collection]?.[id];
    const rec = current ? patchRecord(restored(current), ownIt(current, patch)) : makeRecord(collection, patch, { id });
    commit([rec]);
    return rec;
  },

  /**
   * Adds template records once per account (on any device). A seed she has deleted
   * is never brought back. Returns the records that were added.
   */
  seedOnce(collection, items) {
    const { userId, collections } = get();
    const fresh = [];
    for (const item of items) {
      const id = keyedId(userId, collection, `seed:${item.seedKey}`);
      if (collections[collection]?.[id]) continue;
      fresh.push({ ...makeRecord(collection, { ...item, seeded: true }, { id }), updatedAt: TEMPLATE_DATE });
    }
    if (fresh.length) commit(fresh);
    return fresh;
  },

  /**
   * Fills newer template fields into seeded records she still has, only where they are empty.
   * Her own text always wins.
   */
  fillSeeded(collection, items, keys) {
    const { userId, collections } = get();
    const out = [];
    for (const item of items) {
      const id = keyedId(userId, collection, `seed:${item.seedKey}`);
      const cur = collections[collection]?.[id];
      if (!cur || cur.deletedAt) continue;
      const patch = {};
      for (const k of keys) if ((cur[k] == null || cur[k] === '') && item[k] != null) patch[k] = item[k];
      if (Object.keys(patch).length) out.push(patchRecord(cur, patch));
    }
    if (out.length) commit(out);
    return out;
  },

  seedIdFor(collection, seedKey) {
    return keyedId(get().userId, collection, `seed:${seedKey}`);
  },

  setSingleton(collection, patch) {
    return get().upsertKeyed(collection, 'singleton', patch);
  },

  /** Soft delete: kept for 30 days in "Recently removed", with an undo toast. */
  remove(collection, id, { label = 'Removed', silent = false } = {}) {
    const current = get().collections[collection]?.[id];
    if (!current) return;
    commit([softDeleted(current)]);
    if (!silent) {
      toast({
        message: `${label}. You can bring it back anytime in the next 30 days.`,
        action: { label: 'Undo', run: () => get().restore(collection, id) },
      });
    }
  },

  restore(collection, id) {
    const current = get().collections[collection]?.[id];
    if (current) commit([restored(current)]);
  },

  /** Clears records soft-deleted more than 30 days ago, here and in the cloud. */
  purgeExpired() {
    const expired = expiredDeletes(get().collections);
    if (!expired.length) return;
    const list = expired.map(({ collection, id }) => get().collections[collection][id]);
    set((s) => {
      const next = { ...s.collections };
      for (const { collection, id } of expired) {
        next[collection] = { ...next[collection] };
        delete next[collection][id];
      }
      return { collections: next };
    });
    device?.removeRecords(list).catch(() => {});
    sync?.enqueue(list, { purge: true });
  },

  /**
   * Clears sample data for good (records tagged `demo: true`). Sample data is never hers,
   * so it skips "Recently removed". Anything she edited lost its demo tag and stays.
   */
  purgeDemo() {
    const list = [];
    for (const byId of Object.values(get().collections)) for (const r of Object.values(byId || {})) if (r.demo === true) list.push(r);
    if (!list.length) return 0;
    set((s) => {
      const next = { ...s.collections };
      for (const r of list) {
        next[r.collection] = { ...next[r.collection] };
        delete next[r.collection][r.id];
      }
      return { collections: next };
    });
    device?.removeRecords(list).catch(() => {});
    sync?.enqueue(list, { purge: true });
    return list.length;
  },

  /** Writes many records at once (used by import). */
  commitMany(records) {
    commit(records);
  },

  async markBackedUp() {
    const at = new Date().toISOString();
    set({ lastBackupAt: at });
    await device?.setMeta('lastBackupAt', at);
  },

  syncNow() {
    return sync?.run();
  },

  /** Empties this device's copy. Syncing stops first, so nothing is written back afterwards. */
  async clearDevice() {
    const mine = device;
    await sync?.stop();
    await mine?.clearAll();
  },
}));

function idFor(userId, collection, fields) {
  if (fields.id) return fields.id;
  if (SINGLETONS.includes(collection)) return keyedId(userId, collection, 'singleton');
  const key = KEYED[collection]?.(fields);
  if (key) return keyedId(userId, collection, key);
  return undefined;
}

/** New collections with these records in. Each collection is copied once, however many arrive. */
function withRecords(collections, records) {
  const next = { ...collections };
  const copied = new Set();
  for (const r of records) {
    if (!copied.has(r.collection)) {
      next[r.collection] = { ...next[r.collection] };
      copied.add(r.collection);
    }
    next[r.collection][r.id] = r;
  }
  return next;
}

/** Reads this account's data from the device, then from the cloud. Stops quietly if she signs out meanwhile. */
async function load(userId, client, mine) {
  const gone = () => device !== mine;
  const stored = await mine.loadAll();
  const fromVersion = (await mine.getMeta('schemaVersion')) ?? (Object.keys(stored).length ? 1 : 0);
  const { collections, version, newer } = migrate({ ...emptyCollections(), ...stored }, fromVersion);
  if (!newer && version !== fromVersion) {
    await mine.replaceAll(collections);
    await mine.setMeta('schemaVersion', version);
  }
  const lastBackupAt = (await mine.getMeta('lastBackupAt')) || null;
  // Has this device ever read everything the cloud has? (Older versions only kept lastSyncedAt.)
  const readBefore = (await mine.getMeta('cloudRead')) || (await mine.getMeta('lastSyncedAt'));
  const onlyLocal = !(await mine.getMeta('pullCursor')) && Object.keys(collections.settings).length > 0;
  const knowsCloud = !client || !!readBefore || onlyLocal;
  if (gone()) return;
  useStore.setState({ collections, newerDataWarning: newer, lastBackupAt });

  if (client) {
    const engine = createSync({
      client,
      device: mine,
      getCollections: () => useStore.getState().collections,
      applyRemote: async (records) => {
        useStore.setState((s) => ({ collections: withRecords(s.collections, records) }));
        await mine.saveRecords(records);
      },
      onStatus: (st) => useStore.setState({ sync: st }),
    });
    sync = engine;
    firstSync = engine.start();
    // A device that has never met her data waits for it. Opening an empty app first would offer
    // the welcome steps and a new Private Journal, and those could replace the real ones.
    if (!knowsCloud && !(await firstSync)) {
      if (gone()) return;
      engine.stop();
      useStore.setState({ status: 'needsCloud' });
      return;
    }
  }
  if (gone()) return;
  useStore.setState({ status: 'ready' });
  keepStorage();
  // Tidy old removals only after hearing from the cloud: she may have brought one back elsewhere.
  if (!client || (await firstSync)) if (!gone()) useStore.getState().purgeExpired();
}

/** Asks the browser not to clear Anchored's space when the device runs low. */
function keepStorage() {
  // Firefox would show a permission question, so it's left alone there.
  if (typeof navigator === 'undefined' || /firefox/i.test(navigator.userAgent)) return;
  navigator.storage?.persist?.()?.catch?.(() => {});
}

let warnedAt = 0;
/** Saving on the device failed (usually: no space left). She should know, once, gently. */
function couldNotSave() {
  if (Date.now() - warnedAt < 60000) return;
  warnedAt = Date.now();
  toast({ message: "This device couldn't save that just now. It may be short of space. Keep Anchored open until it says “Saved · synced”.", duration: 20000 });
}

function commit(records) {
  useStore.setState((s) => ({ collections: withRecords(s.collections, records) }));
  device?.saveRecords(records).catch(couldNotSave);
  sync?.enqueue(records);
}

export { SCHEMA_VERSION };
