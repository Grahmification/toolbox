import { describe, expect, it } from 'vitest';
import { diameterOf, nearest } from './nearest';

describe('nearest', () => {
  it('picks the closest value, the earlier one on a tie', () => {
    expect(nearest([10, 20, 30], 22, (v) => v)).toBe(20);
    expect(nearest([10, 20, 30], 25, (v) => v)).toBe(20);
    expect(nearest([10, 20, 30], 99, (v) => v)).toBe(30);
  });

  it('compares by key', () => {
    expect(nearest([{ d: 3 }, { d: 6 }], 5, (s) => s.d)).toEqual({ d: 6 });
  });

  it('throws on an empty list', () => {
    expect(() => nearest([], 1, (v: number) => v)).toThrow();
  });
});

describe('diameterOf', () => {
  it('reads metric designations', () => {
    expect(diameterOf('M6')).toBe(6);
    expect(diameterOf('M2.5')).toBe(2.5);
  });

  it('rejects anything else', () => {
    for (const s of ['M', '6', 'M6x1', 'm6', '', null, undefined]) {
      expect(diameterOf(s)).toBeUndefined();
    }
  });
});
