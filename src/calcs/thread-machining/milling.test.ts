import { describe, expect, it } from 'vitest';
import { DEFAULT_EXTERNAL, DEFAULT_INTERNAL } from './iso/classes';
import { externalTolerances, internalTolerances, ISO_FORM } from './iso/thread';
import { externalBeforeCoating, externalLimits, internalLimits } from './limits';
import { millExternal, millInternal } from './milling';
import { basicSizes } from './profile';

const P = 1.5;
const basic = basicSizes(ISO_FORM, 10, P);
const external = externalLimits(
  ISO_FORM,
  basic,
  P,
  externalTolerances(10, P, DEFAULT_EXTERNAL).tolerances,
);
const internal = internalLimits(basic, internalTolerances(10, P, DEFAULT_INTERNAL).tolerances);

// Threads with no tolerance, so the target is the basic size.
const exactExternal = externalLimits(ISO_FORM, basic, P, { deviation: 0, major: 0, pitch: 0 });
const exactInternal = internalLimits(basic, { deviation: 0, minor: 0, pitch: 0 });

describe('millExternal', () => {
  it('cuts to the basic internal minor diameter with a tip of P/4', () => {
    const path = millExternal(ISO_FORM, P, exactExternal, { diameter: 8, tipFlat: P / 4 });
    expect(path.rootDiameter).toBeCloseTo(8.376, 3);
  });

  it('gives the path outside the thread', () => {
    // Tip depth is 0.866025 · (0.75 − 0.2) = 0.476314.
    const path = millExternal(ISO_FORM, P, external, { diameter: 8, tipFlat: 0.2 });
    expect(path.rootDiameter).toBeCloseTo(7.975372, 5);
    expect(path.pathDiameter).toBeCloseTo(15.975372, 5);
    expect(path.pathRadius).toBeCloseTo(7.987686, 5);
    // From a 9.85 blank.
    expect(path.radialDepth).toBeCloseTo(0.937314, 5);
    expect(path.pitch).toBe(1.5);
    expect((path.leadAngle * 180) / Math.PI).toBeCloseTo(3.061, 3);
    expect(path.warnings).toEqual([]);
  });

  it('warns about the tip width', () => {
    const warnings = (tipFlat: number) =>
      millExternal(ISO_FORM, P, external, { diameter: 8, tipFlat }).warnings;
    expect(warnings(0.1)).toEqual(['tip-too-narrow']);
    expect(warnings(P / 4)).toEqual([]);
    expect(warnings(0.45)).toEqual(['tip-too-wide']);
  });

  it('follows the sizes before coating', () => {
    const cutter = { diameter: 8, tipFlat: 0.2 };
    const machined = externalBeforeCoating(ISO_FORM, external, 0.01);
    const coated = millExternal(ISO_FORM, P, machined, cutter);
    const plain = millExternal(ISO_FORM, P, external, cutter);
    expect(coated.pathDiameter).toBeCloseTo(plain.pathDiameter - 0.04, 9);
  });
});

describe('millInternal', () => {
  it('cuts to the basic major diameter with a tip of P/8', () => {
    const path = millInternal(ISO_FORM, P, exactInternal, { diameter: 6, tipFlat: P / 8 });
    expect(path.rootDiameter).toBeCloseTo(10, 3);
  });

  it('gives the path inside the thread', () => {
    // Pitch diameter target 9.116; tip depth is 0.866025 · (0.75 − 0.15) = 0.519615.
    const path = millInternal(ISO_FORM, P, internal, { diameter: 6, tipFlat: 0.15 });
    expect(path.rootDiameter).toBeCloseTo(10.15523, 5);
    expect(path.pathDiameter).toBeCloseTo(4.15523, 5);
    expect(path.pathRadius).toBeCloseTo(2.077615, 5);
    // From an 8.526 bore.
    expect(path.radialDepth).toBeCloseTo(0.814615, 5);
    expect(path.warnings).toEqual([]);
  });

  it('warns about a tip that is too wide, sooner than for the external thread', () => {
    const cutter = { diameter: 6, tipFlat: P / 4 };
    expect(millInternal(ISO_FORM, P, internal, cutter).warnings).toEqual(['tip-too-wide']);
  });

  it('warns about large cutters', () => {
    const warnings = (diameter: number) =>
      millInternal(ISO_FORM, P, internal, { diameter, tipFlat: 0.15 }).warnings;
    expect(warnings(7)).toEqual(['cutter-large']);
    expect(warnings(9)).toEqual(['cutter-too-large']);
  });
});
