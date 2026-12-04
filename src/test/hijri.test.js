import { describe, it, expect } from 'vitest';
import { hijriParts, hijriLabel, hijriDayMonth } from '../lib/hijri.js';

const at = (y, m, d) => new Date(y, m - 1, d, 12);

describe('Hijri dates (Umm al-Qura), the same on every device', () => {
  it.each([
    [[2026, 12, 4], { year: 1448, month: 6, day: 24 }],
    [[2023, 3, 23], { year: 1444, month: 9, day: 1 }], // 1 Ramadan 1444
    [[2024, 3, 11], { year: 1445, month: 9, day: 1 }], // 1 Ramadan 1445
    [[2024, 4, 10], { year: 1445, month: 10, day: 1 }], // Eid al-Fitr 1445
    [[2023, 7, 19], { year: 1445, month: 1, day: 1 }], // 1 Muharram 1445
    [[2025, 3, 1], { year: 1446, month: 9, day: 1 }], // 1 Ramadan 1446
  ])('%j is %j', (g, h) => {
    expect(hijriParts(at(...g))).toEqual(h);
  });

  it('always uses Islamic month names and AH', () => {
    expect(hijriLabel(at(2026, 12, 4))).toBe('Jumada II 24, 1448 AH');
    expect(hijriLabel(at(2024, 3, 11))).toBe('Ramadan 1, 1445 AH');
    expect(hijriDayMonth(at(2026, 12, 4))).toBe('24 Jumada II');
    expect(hijriLabel(at(2026, 12, 4))).not.toMatch(/BC|June/);
  });

  it('applies her ±1 day adjustment', () => {
    expect(hijriLabel(at(2026, 12, 4), 1)).toBe('Jumada II 25, 1448 AH');
    expect(hijriLabel(at(2026, 12, 4), -1)).toBe('Jumada II 23, 1448 AH');
    expect(hijriParts(at(2024, 3, 10), 1)).toEqual({ year: 1445, month: 9, day: 1 });
  });

  it('still gives a sensible date outside the Umm al-Qura table', () => {
    const far = hijriParts(at(2090, 6, 1));
    expect(far.year).toBe(1513);
    expect(far.month).toBeGreaterThanOrEqual(1);
    expect(far.month).toBeLessThanOrEqual(12);
  });
});
