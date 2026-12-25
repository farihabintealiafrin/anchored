// Saves records on this device in IndexedDB (room for years of journals and logs).
// Each account gets its own database, so two people on one computer never mix.
import { createStore, get, set, del, entries, keys, setMany, delMany, clear } from 'idb-keyval';

const key = (collection, id) => `${collection}/${id}`;

export function openDeviceStore(userId) {
  const records = createStore(`anchored-${userId}-records`, 'records');
  const meta = createStore(`anchored-${userId}-meta`, 'meta');

  return {
    async loadAll() {
      const rows = await entries(records);
      const collections = {};
      for (const [, rec] of rows) {
        if (!rec?.collection || !rec?.id) continue;
        (collections[rec.collection] ||= {})[rec.id] = rec;
      }
      return collections;
    },
    saveRecords(list) {
      if (!list.length) return Promise.resolve();
      return setMany(list.map((r) => [key(r.collection, r.id), r]), records);
    },
    removeRecords(list) {
      if (!list.length) return Promise.resolve();
      return delMany(list.map((r) => key(r.collection, r.id)), records);
    },
    async replaceAll(collections) {
      // Write first, tidy after: if the app closes halfway, nothing is ever missing.
      const all = Object.values(collections).flatMap((byId) => Object.values(byId || {}));
      if (all.length) await setMany(all.map((r) => [key(r.collection, r.id), r]), records);
      const keep = new Set(all.map((r) => key(r.collection, r.id)));
      const extra = (await keys(records)).filter((k) => !keep.has(k));
      if (extra.length) await delMany(extra, records);
    },
    getMeta: (k) => get(k, meta),
    setMeta: (k, v) => set(k, v, meta),
    delMeta: (k) => del(k, meta),
    async clearAll() {
      await clear(records);
      await clear(meta);
    },
  };
}

/** Removes every Anchored database on this device (used by "Sign out & clear this device"). */
export async function wipeThisDevice() {
  if (indexedDB.databases) {
    const dbs = await indexedDB.databases();
    await Promise.all(
      dbs
        .filter((d) => d.name?.startsWith('anchored-'))
        .map(
          (d) =>
            new Promise((resolve) => {
              const req = indexedDB.deleteDatabase(d.name);
              req.onsuccess = req.onerror = req.onblocked = () => resolve();
            })
        )
    );
  }
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    /* private mode */
  }
  if (globalThis.caches) {
    const names = await caches.keys();
    await Promise.all(names.map((n) => caches.delete(n)));
  }
}
