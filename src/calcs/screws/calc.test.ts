import { describe, expect, it } from 'vitest';
import { lengthTolerance, threadLength } from './calc';
import { getScrew, SCREW_TYPES } from './data';

function screw(type: Parameters<typeof getScrew>[0], size: string) {
  const s = getScrew(type, size);
  if (!s) throw new Error(`No ${type} ${size}`);
  return s;
}

describe('threadLength', () => {
  const m6 = screw('iso4762', 'M6');

  it('is null up to and including the full-thread cutoff', () => {
    expect(threadLength(m6, 10)).toBeNull();
    expect(threadLength(m6, m6.fullThreadMaxL)).toBeNull();
  });

  it('is b above the cutoff', () => {
    expect(threadLength(m6, 35)).toBe(24);
    expect(threadLength(m6, 60)).toBe(24);
  });
});

describe('lengthTolerance', () => {
  // l min / l max from the source tables.
  it.each([
    [3, 2.8, 3.2],
    [6, 5.76, 6.24],
    [10, 9.71, 10.29],
    [20, 19.58, 20.42],
    [50, 49.5, 50.5],
    [80, 79.4, 80.6],
    [90, 89.3, 90.7],
    [120, 119.3, 120.7],
  ])('l = %d is %d to %d', (l, min, max) => {
    expect(lengthTolerance(l)).toEqual({ nom: l, min, max });
  });

  it('uses the lower grade at a range boundary and the next one just above it', () => {
    expect(lengthTolerance(2.5)).toEqual({ nom: 2.5, min: 2.3, max: 2.7 });
    expect(lengthTolerance(30).max).toBe(30.42);
    expect(lengthTolerance(35).max).toBe(35.5);
  });

  it('covers every standard length', () => {
    for (const { sizes } of SCREW_TYPES) {
      for (const s of sizes)
        for (const l of s.lengths) expect(() => lengthTolerance(l)).not.toThrow();
    }
  });

  it('rejects lengths outside the table', () => {
    expect(() => lengthTolerance(0)).toThrow(RangeError);
    expect(() => lengthTolerance(-5)).toThrow(RangeError);
    expect(() => lengthTolerance(300)).toThrow(RangeError);
    expect(() => lengthTolerance(NaN)).toThrow(RangeError);
  });
});
