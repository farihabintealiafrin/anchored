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
    data: withoutNulls(record),
    encrypted,
    deleted: !!record.deletedAt,
  };
}

/** Text pasted or imported from old files can hold an invisible null character, which the database refuses. */
function withoutNulls(record) {
  const text = JSON.stringify(record);
  if (!text.includes('\\u0000')) return record;
  return JSON.parse(text, (_k, v) => (typeof v === 'string' ? v.replaceAll('\0', '') : v));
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

const EPOCH = '1970-01-01T00:00:00Z';
const FIRST_ID = '00000000-0000-0000-0000-000000000000';
const REWIND_MS = 10 * 60 * 1000;
// Errors about one row's contents, not about the connection or the sign-in.
const ROW_ERRORS = ['22P02', '22P05', '23502', '23505', '23514', '42501'];

/**
 * Creates the sync engine. `getState`/`applyRemote` connect it to the store,
 * `device` is the IndexedDB store, `client` is the Supabase client.
 */
export function createSync({ client, device, getCollections, applyRemote, onStatus }) {
  const queue = new Set(); // "collection/id" for upserts, "purge:collection/id" for hard deletes
  let loaded = null; // the queue saved by an earlier session, read once
  let running = null;
  let again = false;
  let timer = null;
  let lastError = null;
  let stopped = false; // after sign-out nothing may touch the store or this device again
  let rewound = false;

  const status = () => {
    if (stopped) return;
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    onStatus?.({
      state: !online ? 'offline' : lastError ? 'error' : queue.size ? 'pending' : 'synced',
      pending: queue.size,
      error: lastError,
    });
  };

  function loadQueue() {
    loaded ||= Promise.resolve(device.getMeta('syncQueue')).then((saved) => {
      // Add to the queue, never replace it: she may already have changed something.
      for (const item of saved || []) if (!queue.has(opposite(item))) queue.add(item);
      status();
    });
    return loaded;
  }
  const opposite = (item) => (item.startsWith('purge:') ? item.slice(6) : `purge:${item}`);
  async function saveQueue() {
    await loadQueue();
    if (!stopped) await device.setMeta('syncQueue', [...queue]);
  }

  function enqueue(records, { purge = false } = {}) {
    for (const r of records) {
      const item = `${purge ? 'purge:' : ''}${r.collection}/${r.id}`;
      queue.delete(opposite(item)); // the latest wish wins: a cleared record she adds again must stay
      queue.add(item);
    }
    saveQueue().catch(() => {});
    status();
    schedule();
  }

  function schedule(delay = 1500) {
    if (stopped) return;
    clearTimeout(timer);
    timer = setTimeout(() => run(), delay);
  }

  /** Brings in what changed since last time, in order of (updated_at, id) so no page repeats. */
  async function pull() {
    let at = (await device.getMeta('pullCursor')) || EPOCH;
    let id = (await device.getMeta('pullCursorId')) || FIRST_ID;
    if (!rewound && at !== EPOCH) {
      // Once per opening, look back a little: another device's save can finish a moment
      // after a later one, and would otherwise be missed.
      at = new Date(Date.parse(at) - REWIND_MS).toISOString();
      id = FIRST_ID;
    }
    for (;;) {
      const { data, error } = await client
        .from(TABLE)
        .select('id, collection, data, encrypted, deleted, updated_at')
        .gte('updated_at', at)
        .or(`updated_at.gt."${at}",id.gt.${id}`)
        .order('updated_at', { ascending: true })
        .order('id', { ascending: true })
        .limit(PAGE);
      if (error) throw error;
      if (stopped || !data.length) break;
      const merged = mergeRemote(getCollections(), data);
      if (merged.changed.length) await applyRemote(merged.changed);
      if (stopped) return;
      for (const r of merged.pushBack) if (!queue.has(`purge:${r.collection}/${r.id}`)) queue.add(`${r.collection}/${r.id}`);
      at = data.at(-1).updated_at;
      id = data.at(-1).id;
      await device.setMeta('pullCursor', at);
      await device.setMeta('pullCursorId', id);
      if (data.length < PAGE) break;
    }
    rewound = true;
    if (!stopped) await device.setMeta('cloudRead', true);
  }

  async function push() {
    const collections = getCollections();
    const upserts = [];
    const purges = [];
    let problem = null;
    for (const item of [...queue]) {
      if (item.startsWith('purge:')) {
        purges.push(item);
        continue;
      }
      const [collection, id] = item.split('/');
      const rec = collections[collection]?.[id];
      if (!rec) {
        queue.delete(item);
        continue;
      }
      try {
        upserts.push({ item, rec, row: toRow(rec) });
      } catch (err) {
        problem = err; // this one stays on the device; everything else still goes
      }
    }

    let splits = 40; // enough to find a few troublesome rows without hammering the server
    async function send(chunk) {
      const { error } = await client.from(TABLE).upsert(chunk.map((c) => c.row));
      if (error) {
        if (!ROW_ERRORS.includes(error.code) || splits <= 0) throw error;
        if (chunk.length === 1) {
          problem = error;
          return;
        }
        // One row the database refuses must not hold back the rest: halve until it's alone.
        splits--;
        const mid = chunk.length >> 1;
        await send(chunk.slice(0, mid));
        await send(chunk.slice(mid));
        return;
      }
      if (stopped) return;
      // Changed again while it was being sent? Then it stays queued for the next round.
      const now = getCollections();
      for (const c of chunk) if (now[c.rec.collection]?.[c.rec.id] === c.rec) queue.delete(c.item);
      await saveQueue();
    }
    for (const chunk of chunkRows(upserts)) {
      if (stopped) return;
      await send(chunk);
    }
    for (let i = 0; i < purges.length && !stopped; i += 100) {
      // In small groups, because the ids travel in the web address.
      const some = purges.slice(i, i + 100);
      const { error } = await client.from(TABLE).delete().in('id', some.map((p) => p.split('/')[1]));
      if (error) throw error;
      some.forEach((p) => queue.delete(p));
      await saveQueue();
    }
    if (problem) throw problem;
  }

  /** Resolves to true once the cloud's newest copy has been read. */
  async function run() {
    if (stopped) return false;
    if (running) {
      again = true;
      return running;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      status();
      await saveQueue(); // so what's waiting survives the app being closed
      return false;
    }
    running = (async () => {
      let pulled = false;
      try {
        await loadQueue();
        await pull();
        pulled = !stopped;
        if (!stopped) await push();
        lastError = null;
        if (!stopped) await device.setMeta('lastSyncedAt', new Date().toISOString());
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
      return pulled;
    })();
    return running;
  }

  const onOnline = () => run();
  const onVisible = () => document.visibilityState === 'visible' && run();
  let interval = null;

  return {
    /** Starts syncing. Resolves to true once the newest copy from the cloud is in. */
    async start() {
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', status);
      document.addEventListener('visibilitychange', onVisible);
      interval = setInterval(run, 60000);
      return run();
    },
    /** Stops for good. Resolves when anything already under way has finished. */
    async stop() {
      stopped = true;
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', status);
      document.removeEventListener('visibilitychange', onVisible);
      await running;
    },
    enqueue,
    run,
    get pending() {
      return queue.size;
    },
  };
}
