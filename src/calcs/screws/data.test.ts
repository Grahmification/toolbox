import { describe, expect, it } from 'vitest';
import { finePitches, getScrew, SCREW_TYPES, type Dim } from './data';
import { columns, lengthRange } from './data/table';

/** Largest and smallest values a dimension can take, whichever fields are set. */
const upper = (dim: Dim) => dim.max ?? dim.nom ?? dim.min ?? NaN;
const lower = (dim: Dim) => dim.min ?? dim.nom ?? dim.max ?? NaN;

describe.each(SCREW_TYPES)('$standard', ({ type, sizes }) => {
  it('lists sizes in ascending order', () => {
    const ds = sizes.map((s) => s.d);
    expect(ds).toEqual([...ds].sort((a, b) => a - b));
  });

  describe.each(sizes)('$size', (screw) => {
    const dims = Object.entries(screw).filter(
      (entry): entry is [string, Dim] => typeof entry[1] === 'object' && !Array.isArray(entry[1]),
    );

    it.each(dims)('%s is a valid dimension', (_, dim) => {
      const values = [dim.min, dim.nom, dim.max].filter((v) => v !== undefined);
      expect(values.length).toBeGreaterThan(0);
      for (const v of values) expect(v).toBeGreaterThan(0);
      // The nominal can lie outside the limits: socket widths are toleranced like holes,
      // e.g. s = 5 with limits 5.02 to 5.14.
      if (dim.min !== undefined && dim.max !== undefined) {
        expect(dim.min).toBeLessThan(dim.max);
      }
    });

    it('has a size name matching d', () => {
      expect(screw.size).toBe(`M${screw.d}`);
    });

    it('has consistent head and shank dimensions', () => {
      expect(upper(screw.ds)).toBe(screw.d);
      expect(lower(screw.dk)).toBeGreaterThan(screw.d);
      expect(upper(screw.da)).toBeGreaterThan(screw.d);
      expect(upper(screw.da)).toBeLessThan(lower(screw.dk));
      if (screw.dw) {
        expect(lower(screw.dw)).toBeGreaterThan(screw.d);
        expect(lower(screw.dw)).toBeLessThan(lower(screw.dk));
      }
    });

    it('has a socket that fits in the head', () => {
      expect(lower(screw.e)).toBeGreaterThan(upper(screw.s));
      expect(upper(screw.e)).toBeLessThan(lower(screw.dk));
      expect(upper(screw.t)).toBeLessThan(lower(screw.k));
    });

    it('has sorted, unique lengths', () => {
      expect(screw.lengths.length).toBeGreaterThan(0);
      expect([...new Set(screw.lengths)].sort((a, b) => a - b)).toEqual(screw.lengths);
    });

    it('has a full-thread cutoff that is one of its lengths', () => {
      expect(screw.lengths).toContain(screw.fullThreadMaxL);
    });

    it('leaves an unthreaded shank on partially threaded lengths', () => {
      const headInLength = type === 'din7991' ? upper(screw.k) : 0;
      for (const l of screw.lengths.filter((l) => l > screw.fullThreadMaxL)) {
        expect(l - screw.b).toBeGreaterThan(headInLength);
      }
    });
  });
});

describe('DIN 7991', () => {
  const { sizes } = SCREW_TYPES.find((t) => t.type === 'din7991')!;

  it.each(sizes)('$size head height matches a 90° cone plus the cylindrical edge', (screw) => {
    const cone = (upper(screw.dk) - screw.d) / 2;
    expect(upper(screw.k)).toBeCloseTo(cone + (screw.c?.nom ?? NaN), 9);
  });
});

describe('spot checks against the sources', () => {
  it('ISO 4762 M6', () => {
    const s = getScrew('iso4762', 'M6')!;
    expect(s.dk).toEqual({ min: 9.78, max: 10 });
    expect(s.k).toEqual({ min: 5.7, max: 6 });
    expect(s.s).toEqual({ nom: 5, min: 5.02, max: 5.14 });
    expect(s.t).toEqual({ min: 3 });
    expect(s.b).toBe(24);
    expect(s.lengths).toEqual([10, 12, 16, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
  });

  it('ISO 4762 M1.6', () => {
    const s = getScrew('iso4762', 'M1.6')!;
    expect(s.pitch).toBe(0.35);
    expect(s.e).toEqual({ min: 1.733 });
    expect(s.lengths).toEqual([2.5, 3, 4, 5, 6, 8, 10, 12, 16]);
    expect(s.fullThreadMaxL).toBe(16);
  });

  it('DIN 7991 M8', () => {
    const s = getScrew('din7991', 'M8')!;
    expect(s.dk).toEqual({ nom: 16, min: 15.57, max: 16 });
    expect(s.k).toEqual({ max: 4.4 });
    expect(s.t).toEqual({ nom: 3.5, min: 3.2, max: 3.5 });
    expect(s.b).toBe(22);
    expect(s.fullThreadMaxL).toBe(40);
    expect(s.lengths).toEqual([10, 12, 16, 20, 25, 30, 35, 40, 50, 60]);
  });

  it('ISO 7380-1 M10', () => {
    const s = getScrew('iso7380-1', 'M10')!;
    expect(s.dk).toEqual({ min: 17.07, max: 17.5 });
    expect(s.k).toEqual({ min: 5.2, max: 5.5 });
    expect(s.rf).toEqual({ min: 9.2, max: 9.8 });
    expect(s.t).toEqual({ min: 3.12 });
    expect(s.lengths[0]).toBe(16);
    expect(s.lengths.at(-1)).toBe(90);
  });

  it('returns undefined for sizes a standard does not cover', () => {
    expect(getScrew('din7991', 'M2')).toBeUndefined();
    expect(getScrew('iso7380-1', 'M2.5')).toBeUndefined();
  });
});

describe('table helpers', () => {
  it('turns rows into columns', () => {
    expect(columns({ a: [1, 2], b: [3, 4] }, 2)).toEqual([
      { a: 1, b: 3 },
      { a: 2, b: 4 },
    ]);
  });

  it('rejects rows of the wrong length', () => {
    expect(() => columns({ a: [1, 2], b: [3] }, 2)).toThrow(/'b'/);
  });

  it('picks lengths from the preferred series', () => {
    expect(lengthRange(16, 40)).toEqual([16, 20, 25, 30, 35, 40]);
  });
});

describe('finePitches', () => {
  it('lists finer pitches than the coarse one, largest first, for M8 and up only', () => {
    for (const { sizes } of SCREW_TYPES) {
      for (const screw of sizes) {
        const fine = finePitches(screw.size);
        expect(fine.length > 0).toBe(screw.d >= 8);
        for (const p of fine) expect(p).toBeLessThan(screw.pitch);
        expect(fine).toEqual([...fine].sort((a, b) => b - a));
      }
    }
  });

  it('gives the common fine pitches', () => {
    expect(finePitches('M8')).toEqual([1]);
    expect(finePitches('M10')).toEqual([1.25, 1]);
    expect(finePitches('M12')).toEqual([1.5, 1.25]);
    expect(finePitches('M6')).toEqual([]);
  });
});
