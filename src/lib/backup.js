// Backup: export everything as one JSON file, import with a preview first.
// Private Journal items (the vault) stay encrypted in every export.
import { APP_NAME } from '../config/app.js';
import { SCHEMA_VERSION, COLLECTIONS, SINGLETONS, KEYED, ENCRYPTED_COLLECTIONS, labelFor } from '../store/schema.js';
import { migrate } from '../store/migrations.js';
import { pickNewer, softDeleted } from '../store/records.js';
import { keyedId } from './ids.js';
import { dayKey } from './dates.js';
import { toCsv } from './csv.js';

/** Private Journal records only count when they are encrypted. */
const readable = (collection, r) => !ENCRYPTED_COLLECTIONS.includes(collection) || !!r?.ciphertext;

/**
 * Everything in one file: every collection in the schema, plus any other collection the store
 * holds (so a new kind of record is never left out of a backup by accident).
 */
export function buildExport(collections, now = new Date()) {
  const out = {};
  const names = [...COLLECTIONS, ...Object.keys(collections || {}).filter((c) => !COLLECTIONS.includes(c))];
  for (const c of names) {
    // A private item that somehow isn't encrypted never goes into a file.
    const list = Object.values(collections?.[c] || {}).filter((r) => readable(c, r));
    if (list.length) out[c] = list;
  }
  return { app: APP_NAME, kind: 'anchored-backup', schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), collections: out };
}

export function backupFilename(now = new Date()) {
  return `anchored-backup-${dayKey(now)}.json`;
}

/** Reads a backup file. Throws a gentle message if it isn't one. */
export function parseBackup(text) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("This file isn't readable JSON. Is it an Anchored backup?");
  }
  if (json?.kind !== 'anchored-backup' || !json.collections || typeof json.collections !== 'object') {
    throw new Error("This doesn't look like an Anchored backup file.");
  }
  const byId = {};
  let skipped = 0;
  for (const [c, list] of Object.entries(json.collections)) {
    if (!Array.isArray(list)) continue;
    byId[c] = {};
    for (const r of list) {
      if (r && typeof r.id === 'string' && !Number.isNaN(Date.parse(r.updatedAt)) && readable(c, r)) {
        byId[c][r.id] = { ...r, collection: c };
      } else skipped++;
    }
  }
  const { collections, newer } = migrate(byId, Number(json.schemaVersion) || 1);
  if (newer) throw new Error('This backup comes from a newer version of Anchored. Please refresh the app first.');
  return { collections, exportedAt: json.exportedAt, skipped };
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

/** The ids that belong to the account itself: one-per-account records and templates. */
function accountId(collection, r, userId) {
  if (SINGLETONS.includes(collection)) return keyedId(userId, collection, 'singleton');
  if (r.seeded && r.seedKey) return keyedId(userId, collection, `seed:${r.seedKey}`);
  return null;
}

/** True when a file was saved from a different Anchored account (say, after starting afresh). */
export function fromAnotherAccount(collections, userId) {
  let known = 0;
  for (const [c, byId] of Object.entries(collections)) {
    for (const r of Object.values(byId)) {
      const own = accountId(c, r, userId);
      if (own === r.id) return false;
      if (own) known++;
    }
  }
  return known > 0;
}

/**
 * Makes a backup from another account fit this one. Settings, day logs and templates have ids
 * worked out from the account, so without this she would get two of each, and the database would
 * refuse the rest. Every id changes together, so links between records hold. The same file always
 * gives the same ids, so bringing it in twice adds nothing twice.
 */
export function adoptBackup(collections, userId) {
  if (!userId || !fromAnotherAccount(collections, userId)) return collections;
  const swap = (data, idFor) => {
    const ids = new Map();
    for (const [c, byId] of Object.entries(data)) for (const r of Object.values(byId)) ids.set(r.id, idFor(c, r));
    const out = {};
    for (const [c, byId] of Object.entries(data)) {
      out[c] = {};
      for (const r of Object.values(byId)) {
        const next = JSON.parse(JSON.stringify(r).replace(UUID, (id) => ids.get(id) || id));
        next.id = ids.get(r.id); // also for an id that isn't in the usual form
        out[c][next.id] = next;
      }
    }
    return out;
  };
  const first = swap(collections, (c, r) => accountId(c, r, userId) || keyedId(userId, c, `import:${r.id}`));
  // One-per-day records are named after what they point to, so they come second.
  return swap(first, (c, r) => {
    const key = !accountId(c, r, userId) && KEYED[c]?.(r);
    return key ? keyedId(userId, c, key) : r.id;
  });
}

const vaultLock = (collections) => Object.values(collections.vaultMeta || {}).find((m) => !m.deletedAt && m.salt)?.salt || null;

/**
 * What an import would do, per collection, before anything changes.
 * merge: add new, update only where the file's copy is newer.
 * replace: the file becomes the truth; anything not in it moves to "Recently removed" (never wiped).
 * `otherPassphrase` counts private items a merge leaves out because the file's Private Journal has
 * a different passphrase from the one here, so they could never be opened side by side.
 */
export function planImport(current, incoming, mode = 'merge', now = new Date().toISOString()) {
  const writes = [];
  const summary = [];
  let otherPassphrase = 0;
  const here = vaultLock(current);
  const there = vaultLock(incoming);
  const differentLock = !!here && !!there && here !== there;
  const emptyHere = !Object.keys(current.vault || {}).length;
  const names = new Set([...Object.keys(incoming), ...(mode === 'replace' ? Object.keys(current) : [])]);
  for (const c of names) {
    const cur = current[c] || {};
    const inc = incoming[c] || {};
    const isPrivate = c === 'vault' || c === 'vaultMeta';
    if (isPrivate && mode === 'merge' && differentLock && !emptyHere) {
      if (c === 'vault') otherPassphrase = Object.values(inc).filter((r) => !cur[r.id] && !r.deletedAt).length;
      continue;
    }
    let added = 0, updated = 0, unchanged = 0, removed = 0;
    for (const rec of Object.values(inc)) {
      const local = cur[rec.id];
      if (!local) {
        added++;
        writes.push(rec);
      } else if (c === 'vaultMeta' && differentLock) {
        updated++; // the lock has to match the entries that come with it
        writes.push({ ...rec, updatedAt: now });
      } else if (rec.updatedAt === local.updatedAt) {
        unchanged++;
      } else if (mode === 'replace') {
        updated++;
        writes.push({ ...rec, updatedAt: now });
      } else if (pickNewer(local, rec) === rec) {
        updated++;
        writes.push(rec);
      } else {
        unchanged++;
      }
    }
    if (mode === 'replace') {
      for (const local of Object.values(cur)) {
        if (!inc[local.id] && !local.deletedAt) {
          removed++;
          writes.push(softDeleted(local, now));
        }
      }
    }
    if (added || updated || removed || unchanged) summary.push({ collection: c, label: labelFor(c), added, updated, unchanged, removed });
  }
  return { writes, summary, otherPassphrase, changesPassphrase: differentLock && (mode === 'replace' || emptyHere) };
}

/** One CSV per collection that has data. */
export function buildCsvs(collections) {
  return COLLECTIONS.filter((c) => c !== 'vault' && c !== 'vaultMeta')
    .map((c) => ({ collection: c, records: Object.values(collections[c] || {}).filter((r) => !r.deletedAt) }))
    .filter((x) => x.records.length)
    .map((x) => ({ filename: `anchored-${x.collection}.csv`, label: labelFor(x.collection), text: toCsv(x.records) }));
}
