import { describe, expect, it } from 'vitest';
import { finePitches } from '../../../lib/dims/threads';
import { isStandard, STANDARD_SIZES, standardPitches } from './presets';
import { externalPitchTolerance, internalPitchTolerance } from './tolerances';

describe('STANDARD_SIZES', () => {
  it('has increasing diameters and decreasing pitches', () => {
    STANDARD_SIZES.forEach((size, i) => {
      const previous = STANDARD_SIZES[i - 1];
      if (previous) expect(size.d).toBeGreaterThan(previous.d);
      const pitches = standardPitches(size);
      expect(pitches.length).toBeGreaterThan(0);
      expect([...pitches].sort((a, b) => b - a)).toEqual(pitches);
    });
  });

  // Two separate published tables, so this catches copying mistakes in either.
  it('has published pitch diameter tolerances for every size', () => {
    for (const size of STANDARD_SIZES) {
      for (const pitch of standardPitches(size)) {
        const label = `M${size.d} × ${pitch}`;
        expect(externalPitchTolerance(size.d, pitch, 6).source, label).toBe('table');
        expect(internalPitchTolerance(size.d, pitch, 4).source, label).toBe('table');
      }
    }
  });

  it('includes the fine pitches listed on the fastener pages', () => {
    for (const d of [8, 10, 12]) {
      for (const pitch of finePitches(`M${d}`)) expect(isStandard(d, pitch)).toBe(true);
    }
  });
});

describe('isStandard', () => {
  it('needs both the diameter and pitch to match', () => {
    expect(isStandard(10, 1.5)).toBe(true);
    expect(isStandard(10, 1.25)).toBe(true);
    expect(isStandard(100, 6)).toBe(true);
    expect(isStandard(10, 1.75)).toBe(false);
    expect(isStandard(13.7, 0.8)).toBe(false);
  });
});
