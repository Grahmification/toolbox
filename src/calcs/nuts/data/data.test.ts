import { describe, expect, it } from 'vitest';
import { getNut, hasInsert, NUT_TYPES, type Dim } from '.';

/** Largest and smallest values a dimension can take, whichever fields are set. */
const upper = (dim: Dim) => dim.max ?? dim.nom ?? dim.min ?? NaN;
const lower = (dim: Dim) => dim.min ?? dim.nom ?? dim.max ?? NaN;

describe.each(NUT_TYPES)('$standard', ({ sizes }) => {
  it('lists sizes in ascending order', () => {
    const ds = sizes.map((s) => s.d);
    expect(ds).toEqual([...ds].sort((a, b) => a - b));
  });

  describe.each(sizes)('$size', (nut) => {
    const dims = Object.entries(nut).filter(
      (entry): entry is [string, Dim] => typeof entry[1] === 'object',
    );

    it.each(dims)('%s is a valid dimension', (_, dim) => {
      const values = [dim.min, dim.nom, dim.max].filter((v) => v !== undefined);
      expect(values.length).toBeGreaterThan(0);
      for (const v of values) expect(v).toBeGreaterThan(0);
      if (dim.min !== undefined && dim.max !== undefined) {
        expect(dim.min).toBeLessThan(dim.max);
      }
    });

    it('has a size name matching d', () => {
      expect(nut.size).toBe(`M${nut.d}`);
    });

    it('has a hexagon around the thread', () => {
      expect(lower(nut.s)).toBeGreaterThan(nut.d);
      expect(lower(nut.e)).toBeGreaterThan(upper(nut.s));
      // A regular hexagon's corners are 2/√3 times its flats apart; corners are rounded off.
      expect(lower(nut.e)).toBeLessThan((upper(nut.s) * 2) / Math.sqrt(3));
    });

    it('has a bearing face between the countersink and the flats', () => {
      expect(lower(nut.da)).toBe(nut.d);
      expect(upper(nut.da)).toBeLessThan(lower(nut.dw));
      expect(upper(nut.dw)).toBeLessThan(lower(nut.s));
    });

    it('has a wrenching height within the nut height', () => {
      expect(upper(nut.mw)).toBeLessThan(lower(nut.m));
      if (nut.h) expect(upper(nut.m)).toBeLessThan(lower(nut.h));
    });
  });
});

describe('hasInsert', () => {
  it.each(NUT_TYPES)('is true for every size of $standard only if it is DIN 985', (t) => {
    for (const nut of t.sizes) expect(hasInsert(nut)).toBe(t.type === 'din985');
  });
});

describe('spot checks against the sources', () => {
  it('DIN 934 M6', () => {
    const n = getNut('din934', 'M6')!;
    expect(n.pitch).toBe(1);
    expect(n.s).toEqual({ min: 9.78, max: 10 });
    expect(n.e).toEqual({ min: 11.05 });
    expect(n.m).toEqual({ min: 4.7, max: 5 });
    expect(n.dw).toEqual({ min: 8.8 });
    expect(n.h).toBeUndefined();
  });

  it('DIN 934 M10 has the DIN width across flats, not the ISO one', () => {
    const n = getNut('din934', 'M10')!;
    expect(n.s).toEqual({ min: 16.73, max: 17 });
    expect(n.e).toEqual({ min: 18.9 });
    expect(n.m).toEqual({ min: 7.64, max: 8 });
  });

  it('DIN 934 M1.6', () => {
    const n = getNut('din934', 'M1.6')!;
    expect(n.s).toEqual({ min: 3.02, max: 3.2 });
    expect(n.da).toEqual({ min: 1.6, max: 1.84 });
    expect(n.mw).toEqual({ min: 0.84 });
  });

  it('DIN 439 B M8', () => {
    const n = getNut('din439b', 'M8')!;
    expect(n.m).toEqual({ min: 3.7, max: 4 });
    expect(n.mw).toEqual({ min: 2.96 });
    expect(n.dw).toEqual({ min: 11.6 });
  });

  it('DIN 985 M12', () => {
    const n = getNut('din985', 'M12')!;
    expect(n.s).toEqual({ min: 18.67, max: 19 });
    expect(n.h).toEqual({ min: 11.57, max: 12 });
    expect(n.m).toEqual({ min: 8 });
    expect(n.mw).toEqual({ min: 6.6 });
    expect(n.da).toEqual({ min: 12, max: 13 });
  });

  it('returns undefined for sizes a standard does not cover', () => {
    expect(getNut('din985', 'M2.5')).toBeUndefined();
    expect(getNut('din934', 'M14')).toBeUndefined();
  });
});
