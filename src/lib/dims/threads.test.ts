import { describe, expect, it } from 'vitest';
import { finePitches, finePitchNote, internalMinorDiameter, minorDiameter } from './threads';

describe('finePitches', () => {
  it('gives the common fine pitches', () => {
    expect(finePitches('M8')).toEqual([1]);
    expect(finePitches('M10')).toEqual([1.25, 1]);
    expect(finePitches('M12')).toEqual([1.5, 1.25]);
    expect(finePitches('M6')).toEqual([]);
    expect(finePitches('nonsense')).toEqual([]);
  });

  it('writes a note only for sizes that have fine pitches', () => {
    expect(finePitchNote('M10')).toBe('coarse; fine: 1.25, 1');
    expect(finePitchNote('M6')).toBeUndefined();
  });
});

describe('minorDiameter', () => {
  it('is d − 1.22687·P', () => {
    expect(minorDiameter({ d: 6, pitch: 1 })).toBeCloseTo(4.77313, 12);
    expect(minorDiameter({ d: 12, pitch: 1.75 })).toBeCloseTo(9.8529775, 12);
  });
});

describe('internalMinorDiameter', () => {
  // D1 from ISO 724.
  it.each([
    [1.6, 0.35, 1.221],
    [6, 1, 4.917],
    [12, 1.75, 10.106],
  ])('M%d × %d has D1 = %d', (d, pitch, d1) => {
    expect(internalMinorDiameter({ d, pitch })).toBeCloseTo(d1, 3);
  });

  it('is larger than the external minor diameter', () => {
    expect(internalMinorDiameter({ d: 6, pitch: 1 })).toBeGreaterThan(
      minorDiameter({ d: 6, pitch: 1 }),
    );
  });
});
