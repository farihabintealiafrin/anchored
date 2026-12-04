import { describe, it, expect } from 'vitest';
import { THEMES } from '../themes/themes.js';
import { contrast, PAIRS, MARK_PAIRS } from '../lib/contrast.js';

describe('every theme is readable (WCAG AA, 4.5:1)', () => {
  for (const [id, theme] of Object.entries(THEMES)) {
    it(`${theme.label} passes every text pair and sets color-scheme`, () => {
      expect(['light', 'dark']).toContain(theme.colorScheme);
      for (const [fg, bg] of PAIRS) {
        const ratio = contrast(theme.tokens[fg], theme.tokens[bg]);
        expect(ratio, `${id}: ${fg} on ${bg} is ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
      }
      for (const [fg, bg] of MARK_PAIRS) {
        const ratio = contrast(theme.tokens[fg], theme.tokens[bg]);
        expect(ratio, `${id}: icon ${fg} on ${bg} is ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(3);
      }
    });
  }
  it('works out known ratios', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrast('#777', '#777')).toBe(1);
  });
});
