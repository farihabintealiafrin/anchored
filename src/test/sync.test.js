import { describe, it, expect, vi } from 'vitest';
import { toRow, mergeRemote, createSync } from '../store/sync.js';

const rec = (id, updatedAt, extra = {}) => ({ id, collection: 'task', updatedAt, deletedAt: null, ...extra });

describe('sync', () => {
  it('turns a record into a records-table row', () => {
    const r = rec('a', '2026-01-01T00:00:00Z', { title: 'x' });
    expect(toRow(r)).toEqual({ id: 'a', collection: 'task', data: r, encrypted: false, deleted: false });
    expect(toRow({ ...r, deletedAt: '2026-01-02T00:00:00Z' }).deleted).toBe(true);
  });

  it('refuses to send a private (vault) record that is not encrypted', () => {
    expect(() => toRow({ id: 'v', collection: 'vault', updatedAt: 'x', body: 'plain words' })).toThrow();
    const row = toRow({ id: 'v', collection: 'vault', updatedAt: 'x', iv: 'abc', ciphertext: 'zzz' });
    expect(row.encrypted).toBe(true);
  });

  it('merges remote rows: newer remote wins, newer local is pushed back', () => {
    const local = { task: { a: rec('a', '2026-01-05T00:00:00Z'), b: rec('b', '2026-01-01T00:00:00Z') } };
    const rows = [
      { data: rec('a', '2026-01-02T00:00:00Z'), updated_at: '2026-01-06T00:00:00Z' },
      { data: rec('b', '2026-01-03T00:00:00Z'), updated_at: '2026-01-07T00:00:00Z' },
      { data: rec('c', '2026-01-04T00:00:00Z'), updated_at: '2026-01-08T00:00:00Z' },
    ];
    const { changed, pushBack, cursor } = mergeRemote(local, rows);
    expect(changed.map((r) => r.id).sort()).toEqual(['b', 'c']);
    expect(pushBack.map((r) => r.id)).toEqual(['a']);
    expect(cursor).toBe('2026-01-08T00:00:00Z');
  });

  it('keeps offline changes queued and sends them when back online', async () => {
    const meta = new Map();
    const device = { getMeta: async (k) => meta.get(k), setMeta: async (k, v) => meta.set(k, v) };
    const upserted = [];
    const query = {
      select: () => query,
      gte: () => query,
      or: () => query,
      order: () => query,
      limit: async () => ({ data: [], error: null }),
      upsert: async (rows) => {
        upserted.push(...rows);
        return { error: null };
      },
    };
    const client = { from: () => query };
    const collections = { task: { a: rec('a', '2026-01-01T00:00:00Z', { title: 'hi' }) } };
    const statuses = [];
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const sync = createSync({ client, device, getCollections: () => collections, applyRemote: async () => {}, onStatus: (s) => statuses.push(s.state) });
    sync.enqueue([collections.task.a]);
    await sync.run();
    expect(upserted).toHaveLength(0);
    expect(statuses.at(-1)).toBe('offline');
    expect(meta.get('syncQueue')).toEqual(['task/a']);

    online.mockReturnValue(true);
    await sync.run();
    expect(upserted.map((r) => r.id)).toEqual(['a']);
    expect(statuses.at(-1)).toBe('synced');
    sync.stop();
    online.mockRestore();
  });
});
