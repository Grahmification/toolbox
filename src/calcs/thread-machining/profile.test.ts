import { describe, expect, it } from 'vitest';
import { ISO_FORM } from './iso/thread';
import {
  basicSizes,
  heightFromPitchLine,
  leadAngle,
  roundedRootTruncation,
  triangleHeight,
  type ThreadForm,
} from './profile';

/** A 29° trapezoidal form, to check that nothing assumes 60°. */
const TRAPEZOIDAL: ThreadForm = { ...ISO_FORM, halfAngle: (14.5 * Math.PI) / 180 };

describe('triangleHeight', () => {
  it('follows the flank angle', () => {
    expect(triangleHeight(ISO_FORM, 1)).toBeCloseTo(0.866025, 6);
    expect(triangleHeight(TRAPEZOIDAL, 1)).toBeCloseTo(1.933357, 5);
  });
});

describe('heightFromPitchLine', () => {
  it('gives the usual ISO metric factors', () => {
    expect(heightFromPitchLine(ISO_FORM, 1, 1 / 8)).toBeCloseTo(0.649519, 6);
    expect(heightFromPitchLine(ISO_FORM, 1, 1 / 4)).toBeCloseTo(0.433013, 6);
    expect(heightFromPitchLine(ISO_FORM, 1, 1 / 6)).toBeCloseTo(0.57735, 6);
  });

  it('is zero at the pitch line', () => {
    expect(heightFromPitchLine(ISO_FORM, 1, 1 / 2)).toBe(0);
  });
});

describe('roundedRootTruncation', () => {
  it('gives 0.616025·P below the pitch line for the smallest ISO radius', () => {
    const truncation = roundedRootTruncation(ISO_FORM, 2, 0.25);
    expect(heightFromPitchLine(ISO_FORM, 2, truncation)).toBeCloseTo(2 * 0.616025, 5);
  });

  it('gives H/6 for the basic ISO radius', () => {
    expect(roundedRootTruncation(ISO_FORM, 1, 0.144338)).toBeCloseTo(1 / 6, 5);
  });
});

describe('basicSizes', () => {
  it('gives the basic sizes of M10 × 1.5, to 0.001 mm', () => {
    expect(basicSizes(ISO_FORM, 10, 1.5)).toEqual({
      major: 10,
      pitch: 9.026,
      internalMinor: 8.376,
      externalMinor: 8.16,
      rootRadius: 0.217,
    });
  });
});

describe('leadAngle', () => {
  it('is the slope of one turn unrolled', () => {
    expect((leadAngle(9.026, 1.5) * 180) / Math.PI).toBeCloseTo(3.028, 3);
  });
});
