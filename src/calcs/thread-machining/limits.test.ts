import { describe, expect, it } from 'vitest';
import { parseExternalClass, parseInternalClass } from './iso/classes';
import { EXTERNAL_6G, INTERNAL_6H } from './iso/published.fixture';
import { externalTolerances, internalTolerances, ISO_FORM } from './iso/thread';
import {
  externalBeforeCoating,
  externalLimits,
  internalBeforeCoating,
  internalLimits,
  pitchClearance,
} from './limits';
import { basicSizes } from './profile';

function external(d: number, pitch: number, name = '6g') {
  const cls = parseExternalClass(name);
  if (!cls) throw new Error(`Bad class ${name}`);
  const { tolerances } = externalTolerances(d, pitch, cls);
  return externalLimits(ISO_FORM, basicSizes(ISO_FORM, d, pitch), pitch, tolerances);
}

function internal(d: number, pitch: number, name = '6H') {
  const cls = parseInternalClass(name);
  if (!cls) throw new Error(`Bad class ${name}`);
  const { tolerances } = internalTolerances(d, pitch, cls);
  return internalLimits(basicSizes(ISO_FORM, d, pitch), tolerances);
}

describe('externalLimits', () => {
  it.each(EXTERNAL_6G)('M%d × %d 6g', (d, pitch, majorMax, majorMin, pitchMax, pitchMin) => {
    const { major, pitch: pitchDiameter } = external(d, pitch);
    expect(major).toMatchObject({ min: majorMin, max: majorMax });
    expect(pitchDiameter).toMatchObject({ min: pitchMin, max: pitchMax });
  });

  it('puts the target in the middle', () => {
    expect(external(10, 1.5).major.target).toBeCloseTo(9.85, 9);
    expect(external(10, 1.5).pitch.target).toBeCloseTo(8.928, 9);
  });

  it('derives the minor diameter from the pitch diameter and root shape', () => {
    // 8.994 − 0.577350 · 1.5 and 8.862 − 0.616025 · 1.5.
    expect(external(10, 1.5).minor).toEqual({ min: 7.938, max: 8.128 });
    // 8.376 − 0.032.
    expect(external(10, 1.5).clearRoot).toBe(8.344);
    // 0.125 · 1.5 = 0.1875.
    expect(external(10, 1.5).rootRadius).toEqual({ min: 0.188 });
  });

  it('uses each grade of a mixed class for its own diameter', () => {
    const mixed = external(10, 1.5, '4g6g');
    expect(mixed.major).toEqual(external(10, 1.5, '6g').major);
    // Grade 4 is 85 µm.
    expect(mixed.pitch).toMatchObject({ min: 8.909, max: 8.994 });
  });
});

describe('internalLimits', () => {
  it.each(INTERNAL_6H)('M%d × %d 6H', (d, pitch, pitchMax, pitchMin, minorMax, minorMin) => {
    const { major, pitch: pitchDiameter, minor } = internal(d, pitch);
    expect(major.min).toBe(d);
    expect(pitchDiameter).toMatchObject({ min: pitchMin, max: pitchMax });
    expect(minor).toMatchObject({ min: minorMin, max: minorMax });
  });

  it('moves every limit up for position G', () => {
    const { major, pitch, minor } = internal(10, 1.5, '6G');
    expect(major.min).toBe(10.032);
    expect(pitch).toMatchObject({ min: 9.058, max: 9.238 });
    expect(minor).toMatchObject({ min: 8.408, max: 8.708 });
  });
});

describe('sources', () => {
  it('reports where each tolerance comes from', () => {
    const cls = { pitch: 6, major: 8, position: 'g' } as const;
    expect(externalTolerances(10, 0.5, cls).sources).toEqual({
      deviation: 'table',
      major: 'excluded',
      pitch: 'calculated',
    });
  });
});

describe('pitchClearance', () => {
  it('compares opposite limits', () => {
    expect(pitchClearance(external(10, 1.5), internal(10, 1.5))).toEqual({
      min: 0.032,
      max: 0.344,
    });
  });

  it('is zero at the tightest for h and H', () => {
    expect(pitchClearance(external(10, 1.5, '6h'), internal(10, 1.5)).min).toBe(0);
  });
});

describe('coating', () => {
  const t = 0.008;

  it('makes the external thread smaller: 4t on the pitch diameter, 2t elsewhere', () => {
    const finished = external(10, 1.5);
    const machined = externalBeforeCoating(ISO_FORM, finished, t);
    for (const key of ['min', 'target', 'max'] as const) {
      expect(machined.pitch[key]).toBeCloseTo(finished.pitch[key] - 0.032, 9);
      expect(machined.major[key]).toBeCloseTo(finished.major[key] - 0.016, 9);
    }
    expect(machined.minor.min).toBeCloseTo(finished.minor.min - 0.016, 9);
    expect(machined.minor.max).toBeCloseTo(finished.minor.max - 0.016, 9);
    expect(machined.clearRoot).toBeCloseTo(finished.clearRoot - 0.016, 9);
    expect(machined.rootRadius.min).toBeCloseTo(finished.rootRadius.min + 0.008, 9);
  });

  it('makes the internal thread larger by the same amounts', () => {
    const finished = internal(10, 1.5);
    const machined = internalBeforeCoating(ISO_FORM, finished, t);
    for (const key of ['min', 'target', 'max'] as const) {
      expect(machined.pitch[key]).toBeCloseTo(finished.pitch[key] + 0.032, 9);
      expect(machined.minor[key]).toBeCloseTo(finished.minor[key] + 0.016, 9);
    }
    expect(machined.major.min).toBeCloseTo(finished.major.min + 0.016, 9);
  });

  it('changes nothing at zero thickness', () => {
    expect(externalBeforeCoating(ISO_FORM, external(10, 1.5), 0)).toEqual(external(10, 1.5));
    expect(internalBeforeCoating(ISO_FORM, internal(10, 1.5), 0)).toEqual(internal(10, 1.5));
  });
});
