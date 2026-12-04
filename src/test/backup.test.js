import { describe, it, expect } from 'vitest';
import { buildExport, parseBackup, planImport, buildCsvs } from '../lib/backup.js';
import { toCsv } from '../lib/csv.js';

const t = (id, updatedAt, extra = {}) => ({ id, collection: 'task', createdAt: updatedAt, updatedAt, deletedAt: null, ...extra });

describe('backup', () => {
  it('round-trips an export through import', () => {
    const collections = { task: { a: t('a', '2026-01-01T00:00:00Z', { title: 'x' }) } };
    const file = JSON.stringify(buildExport(collections));
    const parsed = parseBackup(file);
    expect(parsed.collections.task.a.title).toBe('x');
  });

  it('rejects files that are not Anchored backups, gently', () => {
    expect(() => parseBackup('not json')).toThrow(/readable/);
    expect(() => parseBackup('{"hello":1}')).toThrow(/Anchored backup/);
  });

  it('merge adds new items and only updates when the file is newer', () => {
    const current = { task: { a: t('a', '2026-01-05T00:00:00Z'), b: t('b', '2026-01-01T00:00:00Z') } };
    const incoming = { task: { a: t('a', '2026-01-02T00:00:00Z'), b: t('b', '2026-01-03T00:00:00Z'), c: t('c', '2026-01-01T00:00:00Z') } };
    const { writes, summary } = planImport(current, incoming, 'merge');
    expect(writes.map((w) => w.id).sort()).toEqual(['b', 'c']);
    expect(summary[0]).toMatchObject({ added: 1, updated: 1, unchanged: 1, removed: 0 });
  });

  it('replace never wipes: missing items move to Recently removed', () => {
    const current = { task: { a: t('a', '2026-01-05T00:00:00Z') } };
    const { writes, summary } = planImport(current, { task: {} }, 'replace', '2026-02-01T00:00:00Z');
    expect(writes[0]).toMatchObject({ id: 'a', deletedAt: '2026-02-01T00:00:00Z' });
    expect(summary[0].removed).toBe(1);
  });

  it('keeps private (vault) items encrypted and out of CSVs', () => {
    const vault = { v: { id: 'v', collection: 'vault', updatedAt: 'x', iv: 'i', ciphertext: 'c' } };
    const exp = buildExport({ vault });
    expect(exp.collections.vault[0].ciphertext).toBe('c');
    expect(buildCsvs({ vault })).toHaveLength(0);
  });

  it('writes CSV with safe quoting', () => {
    const csv = toCsv([{ id: '1', note: 'a, "b"\nc' }]);
    expect(csv).toBe('id,note\r\n1,"a, ""b""\nc"');
  });
});
