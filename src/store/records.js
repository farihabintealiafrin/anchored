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

/** Records soft-deleted more than 30 days ago, ready to be cleared for good. */
export function expiredDeletes(collections, now = Date.now(), days = SOFT_DELETE_DAYS) {
  const out = [];
  for (const [collection, byId] of Object.entries(collections)) {
    for (const rec of Object.values(byId || {})) {
      if (rec.deletedAt && now - Date.parse(rec.deletedAt) > days * DAY) out.push({ collection, id: rec.id });
    }
  }
  return out;
}

/** Everything in "Recently removed", newest first. */
export function recentlyRemoved(collections) {
  const out = [];
  for (const byId of Object.values(collections)) {
    for (const rec of Object.values(byId || {})) if (rec.deletedAt) out.push(rec);
  }
  return out.sort((a, b) => Date.parse(b.deletedAt) - Date.parse(a.deletedAt));
}

export function liveList(byId, sortKey = 'createdAt') {
  return Object.values(byId || {})
    .filter(isLive)
    .sort((a, b) => String(a[sortKey] ?? '').localeCompare(String(b[sortKey] ?? '')));
}
