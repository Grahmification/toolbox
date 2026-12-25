import { describe, expect, it } from 'vitest';
import { DEFAULT_EXTERNAL } from './iso/classes';
import { standardPitches, STANDARD_SIZES } from './iso/presets';
import { externalTolerances, ISO_FORM } from './iso/thread';
import { externalLimits } from './limits';
import { basicSizes, triangleHeight, type ThreadForm } from './profile';
import { bestWire, contactDiameter, measureOverWires, overWires } from './wires';

const TRAPEZOIDAL: ThreadForm = { ...ISO_FORM, halfAngle: (14.5 * Math.PI) / 180 };

const limits = (d: number, pitch: number) =>
  externalLimits(
    ISO_FORM,
    basicSizes(ISO_FORM, d, pitch),
    pitch,
    externalTolerances(d, pitch, DEFAULT_EXTERNAL).tolerances,
  );

describe('bestWire', () => {
  it('is 0.57735·P for 60°', () => {
    expect(bestWire(ISO_FORM, 1.5)).toBeCloseTo(0.866025, 6);
  });

  it.each([ISO_FORM, TRAPEZOIDAL])('touches at the pitch line', (form) => {
    expect(contactDiameter(form, 2, 20, bestWire(form, 2))).toBeCloseTo(20, 9);
  });
});

describe('overWires', () => {
  it('is d2 + 3·W − 0.866025·P plus the lead correction', () => {
    // 8.928 + 3 · 0.9 − 1.299038 = 10.328962. The correction is 0.9 · 0.75 · (1.5/(π · 8.928))².
    expect(overWires(ISO_FORM, 1.5, 8.928, 0.9)).toBeCloseTo(10.328962 + 0.001931, 5);
  });

  it.each([ISO_FORM, TRAPEZOIDAL])('rests a wire on both flanks', (form) => {
    // A large diameter makes the lead correction negligible.
    const [pitch, d2, wire] = [2, 1e6, 1.2];
    const centre = overWires(form, pitch, d2, wire) / 2 - wire / 2;
    // Distance from the wire centre to a flank through the sharp corner of the groove.
    const corner = d2 / 2 - triangleHeight(form, pitch) / 2;
    expect((centre - corner) * Math.sin(form.halfAngle)).toBeCloseTo(wire / 2, 6);
  });
});

describe('measureOverWires', () => {
  const m10 = limits(10, 1.5);

  it('reads at the limits and target', () => {
    const { reading, warnings } = measureOverWires(ISO_FORM, 1.5, m10, bestWire(ISO_FORM, 1.5));
    expect(reading.min).toBeCloseTo(10.163, 3);
    expect(reading.target).toBeCloseTo(10.229, 3);
    expect(reading.max).toBeCloseTo(10.295, 3);
    expect(warnings).toEqual([]);
  });

  it('accepts the best wire for all but the finest standard threads', () => {
    const flagged = STANDARD_SIZES.flatMap((size) =>
      standardPitches(size).flatMap((pitch) => {
        const wire = bestWire(ISO_FORM, pitch);
        const { warnings } = measureOverWires(ISO_FORM, pitch, limits(size.d, pitch), wire);
        return warnings.map((warning) => `${size.d} × ${pitch} ${warning}`);
      }),
    );
    // The tolerances of these are large for the thread height. With the smallest pitch diameter and
    // the largest major diameter, the best wire ends up a few µm below the crest.
    expect(flagged).toEqual([
      '1 × 0.2 below-crest',
      '1.1 × 0.2 below-crest',
      '1.2 × 0.2 below-crest',
      '1.4 × 0.2 below-crest',
      '1.6 × 0.2 below-crest',
      '1.8 × 0.2 below-crest',
      '2 × 0.25 below-crest',
      '2.2 × 0.25 below-crest',
    ]);
  });

  it('warns about wires that are too large', () => {
    expect(measureOverWires(ISO_FORM, 1.5, m10, 1.5).warnings).toEqual(['near-crest']);
  });

  it('warns about wires that are too small', () => {
    expect(measureOverWires(ISO_FORM, 1.5, m10, 0.5).warnings).toContain('near-root');
    expect(measureOverWires(ISO_FORM, 1.5, m10, 0.5).warnings).toContain('below-crest');
    expect(measureOverWires(ISO_FORM, 1.5, m10, 0.78).warnings).toEqual(['below-crest']);
  });
});
