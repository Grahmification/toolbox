import { describe, expect, it } from 'vitest';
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

// Published limits of finished threads for the medium classes. They're from a different part of the
// standard than the tolerance tables, so they check the tables, the formulas for the basic sizes
// and the signs together.
// prettier-ignore
const EXTERNAL_6G = [
  // d, P, major max, major min, pitch max, pitch min
  [1.6, 0.35, 1.581, 1.496, 1.354, 1.291],
  [2, 0.4, 1.981, 1.886, 1.721, 1.654],
  [3, 0.5, 2.98, 2.874, 2.655, 2.58],
  [5, 0.8, 4.976, 4.826, 4.456, 4.361],
  [6, 1, 5.974, 5.794, 5.324, 5.212],
  [8, 1.25, 7.972, 7.76, 7.16, 7.042],
  [10, 1.5, 9.968, 9.732, 8.994, 8.862],
  [10, 1, 9.974, 9.794, 9.324, 9.212],
  [12, 1.75, 11.966, 11.701, 10.829, 10.679],
  [12, 1.25, 11.972, 11.76, 11.16, 11.028],
  [20, 2.5, 19.958, 19.623, 18.334, 18.164],
  [24, 2, 23.962, 23.682, 22.663, 22.493],
  [30, 3.5, 29.947, 29.522, 27.674, 27.462],
  [45, 4.5, 44.937, 44.437, 42.014, 41.778],
  [48, 3, 47.952, 47.577, 46.003, 45.791],
  [64, 6, 63.92, 63.32, 60.023, 59.743],
  [64, 4, 63.94, 63.465, 61.342, 61.106],
] as const;

// prettier-ignore
const INTERNAL_6H = [
  // D, P, pitch max, pitch min, minor max, minor min
  [1.6, 0.35, 1.458, 1.373, 1.321, 1.221],
  [2, 0.4, 1.83, 1.74, 1.679, 1.567],
  [3, 0.5, 2.775, 2.675, 2.599, 2.459],
  [5, 0.8, 4.605, 4.48, 4.334, 4.134],
  [6, 1, 5.5, 5.35, 5.153, 4.917],
  [8, 1.25, 7.348, 7.188, 6.912, 6.647],
  [10, 1.5, 9.206, 9.026, 8.676, 8.376],
  [10, 1, 9.5, 9.35, 9.153, 8.917],
  [12, 1.75, 11.063, 10.863, 10.441, 10.106],
  [12, 1.25, 11.368, 11.188, 10.912, 10.647],
  [20, 2.5, 18.6, 18.376, 17.744, 17.294],
  [24, 2, 22.925, 22.701, 22.21, 21.835],
  [30, 3.5, 28.007, 27.727, 26.771, 26.211],
  [45, 4.5, 42.392, 42.077, 40.799, 40.129],
  [48, 3, 46.331, 46.051, 45.252, 44.752],
  [64, 6, 60.478, 60.103, 58.305, 57.505],
  [64, 4, 61.717, 61.402, 60.27, 59.67],
] as const;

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
