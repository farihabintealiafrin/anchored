// Backup: export everything as one JSON file, import with a preview first.
// Private Journal items (the vault) stay encrypted in every export.
import { APP_NAME } from '../config/app.js';
import { SCHEMA_VERSION, COLLECTIONS, labelFor } from '../store/schema.js';
import { migrate } from '../store/migrations.js';
import { pickNewer, softDeleted } from '../store/records.js';
import { toCsv } from './csv.js';

/**
 * Everything in one file: every collection in the schema, plus any other collection the store
 * holds (so a new kind of record is never left out of a backup by accident).
 */
export function buildExport(collections, now = new Date()) {
  const out = {};
  const names = [...COLLECTIONS, ...Object.keys(collections || {}).filter((c) => !COLLECTIONS.includes(c))];
  for (const c of names) {
    const list = Object.values(collections?.[c] || {});
    if (list.length) out[c] = list;
  }
  return { app: APP_NAME, kind: 'anchored-backup', schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), collections: out };
}

export function backupFilename(now = new Date()) {
  return `anchored-backup-${now.toISOString().slice(0, 10)}.json`;
}

/** Reads a backup file. Throws a gentle message if it isn't one. */
export function parseBackup(text) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("This file isn't readable JSON. Is it an Anchored backup?");
  }
  if (json?.kind !== 'anchored-backup' || typeof json.collections !== 'object') {
    throw new Error("This doesn't look like an Anchored backup file.");
  }
  const byId = {};
  for (const [c, list] of Object.entries(json.collections)) {
    if (!Array.isArray(list)) continue;
    byId[c] = {};
    for (const r of list) {
      if (r && typeof r.id === 'string' && typeof r.updatedAt === 'string') {
        byId[c][r.id] = { ...r, collection: c };
      }
    }
  }
  const { collections, newer } = migrate(byId, Number(json.schemaVersion) || 1);
  if (newer) throw new Error('This backup comes from a newer version of Anchored. Please refresh the app first.');
  return { collections, exportedAt: json.exportedAt };
}

/**
 * What an import would do, per collection, before anything changes.
 * merge: add new, update only where the file's copy is newer.
 * replace: the file becomes the truth; anything not in it moves to "Recently removed" (never wiped).
 */
export function planImport(current, incoming, mode = 'merge', now = new Date().toISOString()) {
  const writes = [];
  const summary = [];
  const names = new Set([...Object.keys(incoming), ...(mode === 'replace' ? Object.keys(current) : [])]);
  for (const c of names) {
    const cur = current[c] || {};
    const inc = incoming[c] || {};
    let added = 0, updated = 0, unchanged = 0, removed = 0;
    for (const rec of Object.values(inc)) {
      const local = cur[rec.id];
      if (!local) {
        added++;
        writes.push(rec);
      } else if (mode === 'replace' ? rec.updatedAt !== local.updatedAt : pickNewer(local, rec) === rec && rec !== local && rec.updatedAt !== local.updatedAt) {
        updated++;
        writes.push(mode === 'replace' ? { ...rec, updatedAt: now } : rec);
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
  return { writes, summary };
}

/** One CSV per collection that has data. */
export function buildCsvs(collections) {
  return COLLECTIONS.filter((c) => c !== 'vault' && c !== 'vaultMeta')
    .map((c) => ({ collection: c, records: Object.values(collections[c] || {}).filter((r) => !r.deletedAt) }))
    .filter((x) => x.records.length)
    .map((x) => ({ filename: `anchored-${x.collection}.csv`, label: labelFor(x.collection), text: toCsv(x.records) }));
}
