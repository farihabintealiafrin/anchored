import { describe, it, expect } from 'vitest';
import { migrate } from '../store/migrations.js';
import { SCHEMA_VERSION, COLLECTIONS } from '../store/schema.js';

describe('migrations', () => {
  it('upgrades empty data to the current version with every collection present', () => {
    const { collections, version } = migrate({}, 0);
    expect(version).toBe(SCHEMA_VERSION);
    for (const c of COLLECTIONS) expect(collections[c]).toEqual({});
  });

  it('never loses existing records', () => {
    const rec = { id: 'a', collection: 'task', title: 'Read one page', updatedAt: '2026-01-01T00:00:00Z' };
    const { collections } = migrate({ task: { a: rec } }, 0);
    expect(collections.task.a).toEqual(rec);
  });

  it('leaves data from a newer app version untouched', () => {
    const data = { task: { a: { id: 'a' } } };
    const out = migrate(data, SCHEMA_VERSION + 5);
    expect(out.newer).toBe(true);
    expect(out.collections).toBe(data);
  });

  it('version 7 keeps an old application card exactly as it was', () => {
    const app = { id: 'p', name: 'Lund MSc', kind: 'programme', stage: 'Preparing documents', docs: { CV: true, LORs: true }, intake: '2028' };
    const { collections, version } = migrate({ application: { p: app } }, 6, 7);
    expect(version).toBe(7);
    expect(collections.application.p).toEqual(app);
  });
});
