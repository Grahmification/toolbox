import { describe, expect, it } from 'vitest';
import { MINUS } from '../../lib/format';
import { drawValue, formatTol, lengthTolerance, threadLength, tolerance, tolParts } from './calc';
import { getScrew, SCREW_TYPES } from './data';

const m = MINUS;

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

describe('drawValue', () => {
  it('prefers nom, then max, then min', () => {
    expect(drawValue({ nom: 5, min: 5.02, max: 5.14 })).toBe(5);
    expect(drawValue({ min: 9.78, max: 10 })).toBe(10);
    expect(drawValue({ min: 3 })).toBe(3);
  });

  it('throws on an empty dimension', () => {
    expect(() => drawValue({})).toThrow();
  });
});

describe('tolerance and formatTol', () => {
  it('writes deviations from the nominal, upper first', () => {
    expect(formatTol({ nom: 10, min: 9.78, max: 10 })).toBe(`10 0/${m}0.22`);
    expect(tolerance({ nom: 10, min: 9.78, max: 10 })).toEqual({
      kind: 'deviations',
      nom: 10,
      upper: 0,
      lower: -0.22,
    });
  });

  it('uses the max as the base when there is no nominal', () => {
    expect(formatTol({ min: 9.78, max: 10 })).toBe(`10 0/${m}0.22`);
    expect(formatTol({ min: 5.7, max: 6 })).toBe(`6 0/${m}0.3`);
  });

  it('handles a nominal below both limits (socket widths)', () => {
    expect(formatTol({ nom: 5, min: 5.02, max: 5.14 })).toBe('5 +0.14/+0.02');
    expect(formatTol({ nom: 8, min: 8.025, max: 8.175 })).toBe('8 +0.175/+0.025');
  });

  it('writes symmetric tolerances with ±', () => {
    expect(formatTol(lengthTolerance(20))).toBe('20 ±0.42');
    expect(tolerance(lengthTolerance(20))).toEqual({ kind: 'symmetric', nom: 20, dev: 0.42 });
  });

  it('writes one-sided dimensions as min or max', () => {
    expect(formatTol({ min: 3 })).toBe('min 3');
    expect(formatTol({ max: 1.7 })).toBe('max 1.7');
    expect(formatTol({ nom: 2, min: 1.9 })).toBe('min 1.9');
  });

  it('writes a nominal alone', () => {
    expect(formatTol({ nom: 0.3 })).toBe('0.3');
    expect(formatTol({ nom: 4, min: 4, max: 4 })).toBe('4');
  });

  it('splits stacked deviations from the main label', () => {
    expect(tolParts({ nom: 10, min: 9.78, max: 10 })).toEqual({
      main: '10',
      upper: '0',
      lower: `${m}0.22`,
    });
    expect(tolParts({ nom: 90, min: 90, max: 92 }, '°')).toEqual({
      main: '90°',
      upper: '+2°',
      lower: '0',
    });
    expect(tolParts(lengthTolerance(20))).toEqual({ main: '20 ±0.42' });
    expect(tolParts({ min: 3 })).toEqual({ main: 'min 3' });
  });

  it('adds the unit to the value and non-zero deviations', () => {
    expect(formatTol({ nom: 90, min: 90, max: 92 }, '°')).toBe('90° +2°/0');
    expect(formatTol({ min: 90 }, '°')).toBe('min 90°');
  });

  it('throws on an empty dimension', () => {
    expect(() => tolerance({})).toThrow();
  });
});
