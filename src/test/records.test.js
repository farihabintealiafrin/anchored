import { describe, it, expect } from 'vitest';
import { makeRecord, softDeleted, restored, pickNewer, expiredDeletes, recentlyRemoved, liveList } from '../store/records.js';
import { keyedId, newId } from '../lib/ids.js';
import { COLLECTIONS } from '../store/schema.js';

describe('records', () => {
  it('creates records with id and timestamps', () => {
    const r = makeRecord('task', { title: 'x' }, { now: '2026-01-01T00:00:00.000Z' });
    expect(r).toMatchObject({ collection: 'task', title: 'x', createdAt: '2026-01-01T00:00:00.000Z', deletedAt: null });
    expect(r.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('soft deletes and restores', () => {
    const r = makeRecord('task', { title: 'x' });
    const d = softDeleted(r, '2026-02-01T00:00:00.000Z');
    expect(d.deletedAt).toBe('2026-02-01T00:00:00.000Z');
    expect(liveList({ [d.id]: d })).toHaveLength(0);
    expect(recentlyRemoved({ task: { [d.id]: d } })).toHaveLength(1);
    expect(restored(d).deletedAt).toBeNull();
  });

  it('only clears removed items after 30 days', () => {
    const now = Date.parse('2026-03-01T00:00:00Z');
    const old = { id: 'a', collection: 'task', deletedAt: '2026-01-01T00:00:00Z' };
    const recent = { id: 'b', collection: 'task', deletedAt: '2026-02-20T00:00:00Z' };
    const live = { id: 'c', collection: 'task', deletedAt: null };
    expect(expiredDeletes({ task: { a: old, b: recent, c: live } }, now)).toEqual([{ collection: 'task', id: 'a' }]);
  });

  it('last write wins, ties keep the local copy', () => {
    const local = { id: 'a', updatedAt: '2026-01-02T00:00:00Z' };
    const remote = { id: 'a', updatedAt: '2026-01-03T00:00:00Z' };
    expect(pickNewer(local, remote)).toBe(remote);
    expect(pickNewer(remote, local)).toBe(remote);
    const tie = { ...local };
    expect(pickNewer(local, tie)).toBe(local);
  });

  it('keyed ids are stable per account, collection and key', () => {
    expect(keyedId('u1', 'dayLog', '2026-01-01')).toBe(keyedId('u1', 'dayLog', '2026-01-01'));
    expect(keyedId('u1', 'dayLog', '2026-01-01')).not.toBe(keyedId('u2', 'dayLog', '2026-01-01'));
    expect(keyedId('u1', 'dayLog', '2026-01-01')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newId()).not.toBe(newId());
  });

  it('has all 92 collections (75 planned + testResult, masterDoc + memoryItem, hifzPiece, tidyJob, makeProject + newsSaved, reminder + opportunity, opportunityStep, planCheck + mentor, mentorNote + event + researchProject, swimSession, umbrellaCheck)', () => {
    expect(new Set(COLLECTIONS).size).toBe(92);
  });
});
