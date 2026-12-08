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

// Once she edits a sample record, it is hers: clearing sample data leaves it alone.
const ownIt = (current, patch) => (current.demo && !('demo' in patch) ? { ...patch, demo: false } : patch);

export const useStore = create((set, get) => ({
  status: 'idle', // idle → loading → ready
  userId: null,
  collections: emptyCollections(),
  sync: { state: 'synced', pending: 0, error: null },
  lastBackupAt: null,
  newerDataWarning: false,

  /** Called only after both sign-in steps pass (aal2). Loads this account's data. */
  async init(userId, client) {
    if (get().userId === userId && get().status !== 'idle') return;
    get().teardown();
    set({ status: 'loading', userId });
    device = openDeviceStore(userId);
    const stored = await device.loadAll();
    const fromVersion = (await device.getMeta('schemaVersion')) ?? (Object.keys(stored).length ? 1 : 0);
    const { collections, version, newer } = migrate({ ...emptyCollections(), ...stored }, fromVersion);
    if (!newer && version !== fromVersion) {
      await device.replaceAll(collections);
      await device.setMeta('schemaVersion', version);
    }
    set({
      collections,
      status: 'ready',
      newerDataWarning: newer,
      lastBackupAt: (await device.getMeta('lastBackupAt')) || null,
    });

    if (client) {
      sync = createSync({
        client,
        device,
        getCollections: () => get().collections,
        applyRemote: async (records) => {
          set((s) => ({ collections: withRecords(s.collections, records) }));
          await device.saveRecords(records);
        },
        onStatus: (st) => set({ sync: st }),
      });
      sync.start();
    }
    get().purgeExpired();
  },

  /** Clears everything from memory (on sign-out). Device data stays unless cleared on purpose. */
  teardown() {
    sync?.stop();
    sync = null;
    device = null;
    set({ status: 'idle', userId: null, collections: emptyCollections(), lastBackupAt: null });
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
      fresh.push(makeRecord(collection, { ...item, seeded: true }, { id }));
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
    device?.removeRecords(list);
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
    device?.removeRecords(list);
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

  async clearDevice() {
    await device?.clearAll();
  },
}));

function idFor(userId, collection, fields) {
  if (fields.id) return fields.id;
  if (SINGLETONS.includes(collection)) return keyedId(userId, collection, 'singleton');
  const key = KEYED[collection]?.(fields);
  if (key) return keyedId(userId, collection, key);
  return undefined;
}

function withRecords(collections, records) {
  const next = { ...collections };
  for (const r of records) {
    next[r.collection] = { ...(next[r.collection] || {}), [r.id]: r };
  }
  return next;
}

function commit(records) {
  useStore.setState((s) => ({ collections: withRecords(s.collections, records) }));
  device?.saveRecords(records);
  sync?.enqueue(records);
}

export { SCHEMA_VERSION };
