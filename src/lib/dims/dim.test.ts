import { describe, expect, it } from 'vitest';
import { MINUS } from '../format';
import { drawValue, formatTol, tolerance, tolParts } from './dim';

const m = MINUS;

/** A symmetric tolerance: 20 js15. */
const L20 = { nom: 20, min: 19.58, max: 20.42 };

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
    expect(formatTol(L20)).toBe('20 ±0.42');
    expect(tolerance(L20)).toEqual({ kind: 'symmetric', nom: 20, dev: 0.42 });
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
    expect(tolParts(L20)).toEqual({ main: '20 ±0.42' });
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
