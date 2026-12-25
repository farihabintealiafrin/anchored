// Pure helpers for records: create, update, soft delete, merge, purge.
// No React, no storage here, so it's easy to test.
import { newId } from '../lib/ids.js';
import { SOFT_DELETE_DAYS } from '../config/app.js';

const DAY = 24 * 60 * 60 * 1000;

export function nowIso() {
  return new Date().toISOString();
}

export function makeRecord(collection, fields = {}, { id, now = nowIso() } = {}) {
  return {
    ...fields,
    id: id || fields.id || newId(),
    collection,
    createdAt: fields.createdAt || now,
    updatedAt: now,
    deletedAt: null,
  };
}

export function patchRecord(record, patch, now = nowIso()) {
  return { ...record, ...patch, id: record.id, collection: record.collection, updatedAt: now };
}

export function softDeleted(record, now = nowIso()) {
  return { ...record, deletedAt: now, updatedAt: now };
}

export function restored(record, now = nowIso()) {
  return { ...record, deletedAt: null, updatedAt: now };
}

export function isLive(record) {
  return !!record && !record.deletedAt;
}

/** Last write wins: the record with the later updatedAt is kept. Ties keep the local copy. */
export function pickNewer(local, remote) {
  if (!local) return remote;
  if (!remote) return local;
  return Date.parse(remote.updatedAt) > Date.parse(local.updatedAt) ? remote : local;
}

/**
 * Records soft-deleted more than 30 days ago, ready to be cleared for good. A removed template
 * is kept (hidden), because its record is what stops the template from coming back.
 */
export function expiredDeletes(collections, now = Date.now(), days = SOFT_DELETE_DAYS) {
  const out = [];
  for (const [collection, byId] of Object.entries(collections)) {
    for (const rec of Object.values(byId || {})) {
      if (rec.deletedAt && !rec.seeded && now - Date.parse(rec.deletedAt) > days * DAY) out.push({ collection, id: rec.id });
    }
  }
  return out;
}

/** Everything in "Recently removed" (the last 30 days), newest first. */
export function recentlyRemoved(collections, now = Date.now(), days = SOFT_DELETE_DAYS) {
  const out = [];
  for (const byId of Object.values(collections)) {
    for (const rec of Object.values(byId || {})) if (rec.deletedAt && !(rec.seeded && now - Date.parse(rec.deletedAt) > days * DAY)) out.push(rec);
  }
  return out.sort((a, b) => Date.parse(b.deletedAt) - Date.parse(a.deletedAt));
}

// Collections are never changed in place (each write makes a new object), so the live records of
// one only need picking out once. With years of logs this is what keeps rooms quick.
const liveCache = new WeakMap();

/** The live records of one collection, as a fresh list that is safe to sort. */
export function liveValues(byId) {
  if (!byId) return [];
  let list = liveCache.get(byId);
  if (!list) {
    list = Object.values(byId).filter(isLive);
    liveCache.set(byId, list);
  }
  return list.slice();
}

export function liveList(byId, sortKey = 'createdAt') {
  return liveValues(byId)
    .sort((a, b) => String(a[sortKey] ?? '').localeCompare(String(b[sortKey] ?? '')));
}
