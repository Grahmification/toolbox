import { describe, expect, it } from 'vitest';
import { EXTERNAL_6G, INTERNAL_6H } from './published.fixture';
import {
  EXTERNAL_MAJOR,
  EXTERNAL_MAJOR_GRADES,
  EXTERNAL_PITCH,
  EXTERNAL_PITCH_GRADES,
  INTERNAL_GRADES,
  INTERNAL_MINOR,
  INTERNAL_PITCH,
  type Row,
} from './tables';
import {
  diameterRange,
  externalMajorTolerance,
  externalPitchTolerance,
  fundamentalDeviation,
  internalMinorTolerance,
  internalPitchTolerance,
  roundPreferred,
} from './tolerances';

const round3 = (v: number) => Math.round(v * 1000) / 1000;

describe('published limits', () => {
  it.each(EXTERNAL_6G)('M%d × %d 6g', (d, pitch, majorMax, majorMin, pitchMax, pitchMin) => {
    const es = fundamentalDeviation(pitch, 'g').um / 1000;
    const d2 = round3(d - 0.649519 * pitch);
    expect(round3(d + es)).toBe(majorMax);
    expect(round3(d + es - externalMajorTolerance(pitch, 6).um / 1000)).toBe(majorMin);
    expect(round3(d2 + es)).toBe(pitchMax);
    expect(round3(d2 + es - externalPitchTolerance(d, pitch, 6).um / 1000)).toBe(pitchMin);
  });

  it.each(INTERNAL_6H)('M%d × %d 6H', (d, pitch, pitchMax, pitchMin, minorMax, minorMin) => {
    const d2 = round3(d - 0.649519 * pitch);
    const d1 = round3(d - 1.082532 * pitch);
    expect(d2).toBe(pitchMin);
    expect(round3(d2 + internalPitchTolerance(d, pitch, 6).um / 1000)).toBe(pitchMax);
    expect(d1).toBe(minorMin);
    expect(round3(d1 + internalMinorTolerance(pitch, 6).um / 1000)).toBe(minorMax);
  });
});

describe('tables', () => {
  // The published rounding isn't fully regular, but no value is far from its formula. A slipped
  // row or column would be.
  const expectNear = (row: Row, grade6: number, factors: readonly number[], label: string) => {
    expect(row, label).toHaveLength(factors.length);
    row.forEach((published, i) => {
      if (published === null) return;
      const calculated = grade6 * (factors[i] ?? NaN);
      expect(Math.abs(published / calculated - 1), `${label}, column ${i}`).toBeLessThan(0.075);
    });
  };
  const pitch6 = (upTo: number, p: number) => {
    const range = diameterRange(upTo);
    if (!range) throw new Error('Not a diameter range');
    return 90 * p ** 0.4 * Math.sqrt(range.over * range.upTo) ** 0.1;
  };

  it('agree with the formulas for the external major diameter', () => {
    expect(EXTERNAL_MAJOR_GRADES).toEqual([4, 6, 8]);
    for (const [p, row] of EXTERNAL_MAJOR) {
      expectNear(row, 180 * p ** (2 / 3) - 3.15 / Math.sqrt(p), [0.63, 1, 1.6], `P ${p}`);
    }
  });

  it('agree with the formulas for the internal minor diameter', () => {
    expect(INTERNAL_GRADES).toEqual([4, 5, 6, 7, 8]);
    for (const [p, row] of INTERNAL_MINOR) {
      const grade6 = p < 1 ? 433 * p - 190 * p ** 1.22 : 230 * p ** 0.7;
      expectNear(row, grade6, [0.63, 0.8, 1, 1.25, 1.6], `P ${p}`);
    }
  });

  it('agree with the formulas for the pitch diameters', () => {
    expect(EXTERNAL_PITCH_GRADES).toEqual([3, 4, 5, 6, 7, 8, 9]);
    for (const [d, p, row] of EXTERNAL_PITCH) {
      expectNear(row, pitch6(d, p), [0.5, 0.63, 0.8, 1, 1.25, 1.6, 2], `d ${d}, P ${p}`);
    }
    for (const [d, p, row] of INTERNAL_PITCH) {
      expectNear(row, pitch6(d, p), [0.85, 1.06, 1.32, 1.7, 2.12], `D ${d}, P ${p}`);
    }
  });
});

describe('diameterRange', () => {
  it('includes the upper limit but not the lower', () => {
    expect(diameterRange(11.2)).toEqual({ over: 5.6, upTo: 11.2 });
    expect(diameterRange(11.21)).toEqual({ over: 11.2, upTo: 22.4 });
    expect(diameterRange(355)).toEqual({ over: 180, upTo: 355 });
  });

  it('is null outside the published ranges', () => {
    expect(diameterRange(0.99)).toBeNull();
    expect(diameterRange(356)).toBeNull();
  });
});

describe('roundPreferred', () => {
  it.each([
    [130.2, 132],
    [171.8, 170],
    [1010, 1000],
    [98, 100],
    [33.4, 34],
    [42.4, 42],
    [37.6, 38],
  ])('%d → %d', (value, rounded) => expect(roundPreferred(value)).toBe(rounded));
});

describe('sources', () => {
  it('uses published values where there are any', () => {
    expect(externalPitchTolerance(10, 1.5, 6)).toEqual({ um: 132, source: 'table' });
    expect(externalPitchTolerance(100, 6, 9)).toEqual({ um: 600, source: 'table' });
    expect(internalPitchTolerance(300, 8, 8)).toEqual({ um: 750, source: 'table' });
    expect(externalMajorTolerance(8, 8)).toEqual({ um: 1180, source: 'table' });
    expect(internalMinorTolerance(0.8, 8)).toEqual({ um: 315, source: 'table' });
  });

  it('calculates pitches the table does not have for the diameter', () => {
    // 90 · 0.5^0.4 · 7.92^0.1 = 83.9, rounded to 85.
    expect(externalPitchTolerance(10, 0.5, 6)).toEqual({ um: 85, source: 'calculated' });
    // 85 × 1.32 = 112.2, rounded to 112.
    expect(internalPitchTolerance(10, 0.5, 6)).toEqual({ um: 112, source: 'calculated' });
    // 180 · 1.1^(2/3) − 3.15/√1.1 = 188.8, rounded to 190.
    expect(externalMajorTolerance(1.1, 6)).toEqual({ um: 190, source: 'calculated' });
  });

  it('calculates and marks grades the table leaves out', () => {
    // Published grade 6 (106) × 1.6 = 169.6, rounded to 170.
    expect(externalMajorTolerance(0.5, 8)).toEqual({ um: 170, source: 'excluded' });
    expect(externalPitchTolerance(1.6, 0.35, 8).source).toBe('excluded');
    expect(internalPitchTolerance(1.2, 0.25, 6).source).toBe('excluded');
  });

  it('uses the diameter itself outside the published ranges', () => {
    // 90 · 6^0.4 · 400^0.1 = 335.6, rounded to 335.
    expect(externalPitchTolerance(400, 6, 6)).toEqual({ um: 335, source: 'calculated' });
  });

  it('interpolates the internal minor tolerance between the two formulas', () => {
    // Halfway between 201.7 at 0.8 and 230 at 1 is 215.9, rounded to 212.
    expect(internalMinorTolerance(0.9, 6)).toEqual({ um: 212, source: 'calculated' });
  });
});

describe('fundamentalDeviation', () => {
  it('is zero for h and H at any pitch', () => {
    expect(fundamentalDeviation(1.5, 'h')).toEqual({ um: 0, source: 'table' });
    expect(fundamentalDeviation(1.37, 'H')).toEqual({ um: 0, source: 'table' });
  });

  it('is negative for external threads and positive for internal', () => {
    expect(fundamentalDeviation(1.5, 'g').um).toBe(-32);
    expect(fundamentalDeviation(1.5, 'f').um).toBe(-45);
    expect(fundamentalDeviation(1.5, 'e').um).toBe(-67);
    expect(fundamentalDeviation(1.5, 'G').um).toBe(32);
  });

  it('calculates other pitches', () => {
    // 15 + 11 · 1.1 = 27.1, rounded to 26.5 and then to 26.
    expect(fundamentalDeviation(1.1, 'g')).toEqual({ um: -26, source: 'calculated' });
    expect(fundamentalDeviation(0.35, 'e').source).toBe('excluded');
  });
});
