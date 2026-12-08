// Background sync between this device and Supabase.
// Local-first: every change is saved on the device instantly, then queued here.
// Last write wins, judged by each record's own updatedAt.
import { pickNewer } from './records.js';
import { ENCRYPTED_COLLECTIONS } from './schema.js';

export const TABLE = 'records';
const PAGE = 1000;

/** Turns a record into a row for the `records` table. */
export function toRow(record) {
  const encrypted = ENCRYPTED_COLLECTIONS.includes(record.collection);
  if (encrypted && !record.ciphertext) {
    // Safety net: a vault record must already be scrambled before it gets here.
    throw new Error('Refusing to sync a private record that is not encrypted.');
  }
  return {
    id: record.id,
    collection: record.collection,
    data: record,
    encrypted,
    deleted: !!record.deletedAt,
  };
}

const CHUNK_ROWS = 500;
const CHUNK_BYTES = 2_000_000; // pictures make some rows large; keep each request modest

/** Splits upserts into requests of at most 500 rows and about 2 MB each. */
export function chunkRows(items, maxRows = CHUNK_ROWS, maxBytes = CHUNK_BYTES) {
  const out = [];
  let cur = [];
  let bytes = 0;
  for (const item of items) {
    const size = JSON.stringify(item.row).length;
    if (cur.length && (cur.length >= maxRows || bytes + size > maxBytes)) {
      out.push(cur);
      cur = [];
      bytes = 0;
    }
    cur.push(item);
    bytes += size;
  }
  if (cur.length) out.push(cur);
  return out;
}

/**
 * Merges rows pulled from the server into local collections.
 * Returns the records that changed locally, and the ids that should be pushed
 * because the local copy is newer than the server's.
 */
export function mergeRemote(collections, rows) {
  const changed = [];
  const pushBack = [];
  let cursor = null;
  for (const row of rows) {
    const remote = row.data;
    if (!remote?.id || !remote?.collection) continue;
    const local = collections[remote.collection]?.[remote.id];
    const winner = pickNewer(local, remote);
    if (winner === remote && remote !== local) changed.push(remote);
    else if (local && winner === local && local.updatedAt !== remote.updatedAt) pushBack.push(local);
    if (!cursor || row.updated_at > cursor) cursor = row.updated_at;
  }
  return { changed, pushBack, cursor };
}

/**
 * Creates the sync engine. `getState`/`applyRemote` connect it to the store,
 * `device` is the IndexedDB store, `client` is the Supabase client.
 */
export function createSync({ client, device, getCollections, applyRemote, onStatus }) {
  let queue = new Set(); // "collection/id" for upserts, "purge:collection/id" for hard deletes
  let running = null;
  let again = false;
  let timer = null;
  let lastError = null;

  const status = () => {
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    onStatus?.({
      state: !online ? 'offline' : lastError ? 'error' : queue.size ? 'pending' : 'synced',
      pending: queue.size,
      error: lastError,
    });
  };

  async function loadQueue() {
    queue = new Set((await device.getMeta('syncQueue')) || []);
    status();
  }
  const saveQueue = () => device.setMeta('syncQueue', [...queue]);

  function enqueue(records, { purge = false } = {}) {
    for (const r of records) queue.add(`${purge ? 'purge:' : ''}${r.collection}/${r.id}`);
    saveQueue();
    status();
    schedule();
  }

  function schedule(delay = 1500) {
    clearTimeout(timer);
    timer = setTimeout(() => run(), delay);
  }

  async function pull() {
    let cursor = (await device.getMeta('pullCursor')) || '1970-01-01T00:00:00Z';
    for (;;) {
      const { data, error } = await client
        .from(TABLE)
        .select('id, collection, data, encrypted, deleted, updated_at')
        .gte('updated_at', cursor) // gte, not gt: rows saved together share one timestamp
        .order('updated_at', { ascending: true })
        .limit(PAGE);
      if (error) throw error;
      if (!data.length) break;
      const merged = mergeRemote(getCollections(), data);
      if (merged.changed.length) await applyRemote(merged.changed);
      for (const r of merged.pushBack) queue.add(`${r.collection}/${r.id}`);
      cursor = merged.cursor || cursor;
      await device.setMeta('pullCursor', cursor);
      if (data.length < PAGE) break;
    }
  }

  async function push() {
    const items = [...queue];
    if (!items.length) return;
    const collections = getCollections();
    const upserts = [];
    const purges = [];
    for (const item of items) {
      if (item.startsWith('purge:')) {
        purges.push(item);
      } else {
        const [collection, id] = item.split('/');
        const rec = collections[collection]?.[id];
        if (rec) upserts.push({ item, row: toRow(rec) });
        else queue.delete(item);
      }
    }
    for (const chunk of chunkRows(upserts)) {
      const { error } = await client.from(TABLE).upsert(chunk.map((c) => c.row));
      if (error) throw error;
      chunk.forEach((c) => queue.delete(c.item));
      await saveQueue();
    }
    if (purges.length) {
      const ids = purges.map((p) => p.split('/')[1]);
      const { error } = await client.from(TABLE).delete().in('id', ids);
      if (error) throw error;
      purges.forEach((p) => queue.delete(p));
      await saveQueue();
    }
  }

  async function run() {
    if (running) {
      again = true;
      return running;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) return status();
    running = (async () => {
      try {
        await pull();
        await push();
        lastError = null;
        await device.setMeta('lastSyncedAt', new Date().toISOString());
      } catch (err) {
        lastError = err?.message || 'Sync paused';
        schedule(30000); // try again gently in 30 seconds
      } finally {
        running = null;
        status();
        if (again) {
          again = false;
          schedule(200);
        }
      }
    })();
    return running;
  }

  const onOnline = () => run();
  const onVisible = () => document.visibilityState === 'visible' && run();
  let interval = null;

  return {
    async start() {
      await loadQueue();
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', status);
      document.addEventListener('visibilitychange', onVisible);
      interval = setInterval(run, 60000);
      return run();
    },
    stop() {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', status);
      document.removeEventListener('visibilitychange', onVisible);
    },
    enqueue,
    run,
    get pending() {
      return queue.size;
    },
  };
}
