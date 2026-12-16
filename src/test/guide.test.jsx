import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { titleCase } from '../lib/titleCase.js';
import { GUIDE, guideFor, searchGuide, searchWhere, WHERE_DOES_IT_GO } from '../data/guide.js';
import { ROOMS } from '../config/rooms.js';

describe('titleCase', () => {
  it('capitalises heading words and keeps small words and acronyms as they are', () => {
    expect(titleCase('My exams')).toBe('My Exams');
    expect(titleCase('Completed exams')).toBe('Completed Exams');
    expect(titleCase('Prep & tests')).toBe('Prep & Tests');
    expect(titleCase('Look and feel')).toBe('Look and Feel');
    expect(titleCase('the four laws')).toBe('The Four Laws');
    expect(titleCase('GRE prep app')).toBe('GRE Prep App');
    expect(titleCase("Du'a of the day")).toBe("Du'a of the Day");
    expect(titleCase('What Changed & Why (overall)')).toBe('What Changed & Why (Overall)');
    expect(titleCase('Well-being')).toBe('Well-being');
  });
  it('leaves sentences alone', () => {
    expect(titleCase('Nothing coming up.')).toBe('Nothing coming up.');
    expect(titleCase('Import your old data?')).toBe('Import your old data?');
    expect(titleCase('I am someone who…')).toBe('I am someone who…');
    expect(titleCase('Day 3, almost there')).toBe('Day 3, almost there');
  });
});

describe('guide', () => {
  it('has an entry for every room and every room tab', () => {
    for (const r of ROOMS) expect(GUIDE.some((g) => g.path === r.path), r.path).toBe(true);
    const dir = join(process.cwd(), 'src/rooms');
    for (const room of readdirSync(dir)) {
      for (const f of readdirSync(join(dir, room))) {
        if (!f.endsWith('.jsx')) continue;
        const src = readFileSync(join(dir, room, f), 'utf8');
        if (!/const TABS = \[/.test(src)) continue;
        for (const m of src.matchAll(/to: '([^']+)'/g)) expect(GUIDE.some((g) => g.path === m[1]), m[1]).toBe(true);
      }
    }
  });
  it('finds the entry for the page she is on', () => {
    expect(guideFor('/').id).toBe('home');
    expect(guideFor('/mind').id).toBe('mind-prep');
    expect(guideFor('/mind/applications').id).toBe('mind-applications');
    expect(guideFor('/heart/archive/').id).toBe('heart-archive');
    expect(guideFor('/settings/guide').id).toBe('settings');
  });
  it('searches by any words', () => {
    expect(searchGuide('').length).toBe(GUIDE.length);
    expect(searchGuide('referee').map((g) => g.id)).toContain('mind-mentors');
    expect(searchWhere('meeting')[0].to).toBe('/calendar');
    expect(searchWhere('').length).toBe(WHERE_DOES_IT_GO.length);
  });
});
