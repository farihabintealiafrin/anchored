// Schema migrations. Every change to the shape of a record ships a step here,
// so her data is upgraded and never wiped.
//
// How to add one:
//   1. Bump SCHEMA_VERSION in schema.js (e.g. 1 → 2).
//   2. Add MIGRATIONS[2] = (collections) => newCollections.
//   3. Only add or reshape fields. Never delete her data.
//   4. Add a test in src/test/migrations.test.js.
import { SCHEMA_VERSION, COLLECTIONS } from './schema.js';

export const MIGRATIONS = {
  // Version 1: the first shape. Makes sure every collection exists.
  1: (collections) => {
    const out = { ...collections };
    for (const c of COLLECTIONS) if (!out[c]) out[c] = {};
    return out;
  },
};

/**
 * Upgrades data from `fromVersion` to the current SCHEMA_VERSION, one step at a time.
 * Data from a newer version of the app is left untouched (never downgraded).
 */
export function migrate(collections, fromVersion = 0, toVersion = SCHEMA_VERSION) {
  if (fromVersion > toVersion) {
    return { collections, version: fromVersion, newer: true };
  }
  let data = collections || {};
  for (let v = fromVersion + 1; v <= toVersion; v++) {
    const step = MIGRATIONS[v];
    if (!step) throw new Error(`Missing migration for version ${v}`);
    data = step(data);
  }
  return { collections: data, version: toVersion, newer: false };
}
