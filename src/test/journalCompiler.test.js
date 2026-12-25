import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArchiveFile } from '../lib/archiveImport.js';
import { piecesFromFile, piecesToEntries } from '../lib/writingImport.js';

const TOOL = path.resolve('tools/journal-compiler');
const hasPython = spawnSync('python3', ['--version']).status === 0;

describe('Journal compiler', () => {
  it('keeps "date guessed" from an archive file', async () => {
    const text = JSON.stringify([
      { date: '2020-01-01', body: 'A', dateGuessed: true, dateHow: 'the year 2020 in the text' },
      { date: '2020-01-02', body: 'B' },
    ]);
    expect(parseArchiveFile(text, 'a.json').entries.map((e) => e.dateGuessed)).toEqual([true, false]);
    const pieces = await piecesFromFile(new File([text], 'journalArchive.json'));
    expect(pieces[0].dateHow).toBe('the year 2020 in the text');
    expect(piecesToEntries(pieces, '2026-01-01').map((e) => e.dateGuessed)).toEqual([true, false]);
  });

  it.skipIf(!hasPython)('writes a file that Bring in writing reads in full', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'journal-'));
    try {
      mkdirSync(path.join(dir, 'in/Penzu/Private'), { recursive: true });
      writeFileSync(path.join(dir, 'in/Penzu/a.txt'), '2023-08-22 9:15 PM\nRain today.\n2023-08-23\nDear Rafi,\nHello.');
      writeFileSync(path.join(dir, 'in/Penzu/Private/b.txt'), '2023-08-24\nQuiet.');
      const run = spawnSync('python3', [path.join(TOOL, 'compile_journal.py'), '--input', path.join(dir, 'in'), '--output', path.join(dir, 'out')], { encoding: 'utf8' });
      expect(run.status, run.stderr).toBe(0);
      const entries = piecesToEntries(await piecesFromFile(new File([readFileSync(path.join(dir, 'out/journalArchive.json'))], 'journalArchive.json')), '2026-01-01');
      expect(entries).toMatchObject([
        { date: '2023-08-22', time: '21:15', body: 'Rain today.', source: 'Penzu', type: 'journal', private: false, dateGuessed: false },
        { date: '2023-08-23', type: 'letter', to: ['Rafi'] },
        { date: '2023-08-24', private: true },
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it.skipIf(!hasPython)('passes its own tests', () => {
    const run = spawnSync('python3', ['-m', 'unittest', 'discover', '-s', TOOL], { encoding: 'utf8' });
    expect(run.status, run.stderr).toBe(0);
  }, 60000);
});
