import { describe, expect, it } from 'vitest';
import { largestScale } from './fit';

describe('largestScale', () => {
  it('finds the limit to well under a px at any sensible scale', () => {
    expect(largestScale((s) => s * 12.5 <= 300)).toBeCloseTo(24, 6);
    expect(largestScale((s) => s <= 999)).toBeCloseTo(999, 6);
  });

  it('never returns a scale that does not fit, unless nothing fits', () => {
    const fits = (s: number) => 7 * s + 40 <= 360;
    expect(fits(largestScale(fits))).toBe(true);
    expect(largestScale(() => false)).toBe(0.05);
  });
});
