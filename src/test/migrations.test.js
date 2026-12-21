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

  it('version 8 renames only the untouched seeded GRE launcher to Title Case', () => {
    const seeded = { id: 'g', seedKey: 'gre', name: 'GRE Prep app', url: '' };
    const hers = { id: 'h', seedKey: 'gre', name: 'my gre stuff', url: '' };
    const other = { id: 'i', seedKey: 'ielts', name: 'IELTS Writing Studio' };
    const { collections, version } = migrate({ prepApp: { g: seeded, i: other } }, 7, 8);
    expect(version).toBe(8);
    expect(collections.prepApp.g).toEqual({ ...seeded, name: 'GRE Prep App' });
    expect(collections.prepApp.i).toEqual(other);
    expect(migrate({ prepApp: { h: hers } }, 7, 8).collections.prepApp.h).toEqual(hers);
  });

  it('version 9 only adds the new collections and leaves every record as it was', () => {
    const app = { id: 'a', name: 'MSc', stage: 'Result' };
    const note = { id: 'n', kind: 'topic', title: 'Development' };
    const { collections, version } = migrate({ application: { a: app }, researchNote: { n: note } }, 8, 9);
    expect(version).toBe(9);
    expect(collections.application.a).toEqual(app);
    expect(collections.researchNote.n).toEqual(note);
    expect(collections.researchProject).toEqual({});
    expect(collections.swimSession).toEqual({});
    expect(collections.umbrellaCheck).toEqual({});
  });
});
