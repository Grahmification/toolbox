import { describe, expect, it } from 'vitest';
import { readInputs } from '../inputs';
import { STANDARD_SIZES, standardPitches } from '../iso/presets';
import { ISO_FORM } from '../iso/thread';
import { calculate } from '../results';
import { flatGroove, repeat, roundGroove, threadGeometry, type Point } from './geometry';

const M10 = { major: 9.968, pitch: 8.994, minor: 8.128 };

function geometry(search: string) {
  const inputs = readInputs(new URLSearchParams(search));
  const { basic, external, internal } = calculate(inputs);
  return threadGeometry(ISO_FORM, inputs.pitch, basic, external, internal, 1.2 * inputs.pitch);
}

/** Radius of an outline at `x`. */
function radiusAt(points: readonly Point[], x: number): number {
  const i = points.findIndex((p) => p.x >= x);
  const [a, b] = [points[Math.max(0, i - 1)]!, points[i]!];
  return b.x === a.x ? b.r : a.r + ((b.r - a.r) * (x - a.x)) / (b.x - a.x);
}

describe('grooves', () => {
  it('are half a pitch wide at the pitch line', () => {
    for (const groove of [flatGroove, roundGroove]) {
      const points = groove(ISO_FORM, 1.5, M10);
      expect(radiusAt(points, 1.5 / 4)).toBeCloseTo(M10.pitch / 2, 9);
    }
  });

  it('run from the minor to the major diameter', () => {
    for (const groove of [flatGroove, roundGroove]) {
      const points = groove(ISO_FORM, 1.5, M10);
      expect(points[0]).toEqual({ x: 0, r: M10.minor / 2 });
      expect(points.at(-1)).toEqual({ x: 0.75, r: M10.major / 2 });
    }
  });

  it('blend a round root into the flank without a corner', () => {
    const points = roundGroove(ISO_FORM, 1.5, M10);
    // The arc ends where the flank, at 30° from the radius, starts.
    const [end, crest] = [points.at(-3)!, points.at(-2)!];
    expect((crest.x - end.x) / (crest.r - end.r)).toBeCloseTo(Math.tan(Math.PI / 6), 6);
  });
});

describe('repeat', () => {
  it('covers the length from left to right', () => {
    const points = repeat(flatGroove(ISO_FORM, 1.5, M10), 1.5, 1.8);
    expect(points[0]!.x).toBeLessThanOrEqual(-1.8);
    expect(points.at(-1)!.x).toBeGreaterThanOrEqual(1.8);
    points.slice(1).forEach((p, i) => expect(p.x).toBeGreaterThanOrEqual(points[i]!.x - 1e-9));
  });
});

describe('threadGeometry', () => {
  it('never lets the parts overlap for any standard size', () => {
    for (const size of STANDARD_SIZES) {
      for (const pitch of standardPitches(size)) {
        const { screw, nut } = geometry(`?d=${size.d}&p=${pitch}`);
        for (let x = 0.01; x < 0.5; x += 0.02) {
          const radii = [
            screw.leastMaterial,
            screw.mostMaterial,
            nut.mostMaterial,
            nut.leastMaterial,
          ].map((outline) => radiusAt(outline, x * pitch));
          const label = `M${size.d} × ${pitch} at ${x.toFixed(2)}`;
          radii.slice(1).forEach((r, i) => expect(r, label).toBeGreaterThan(radii[i]! - 1e-9));
        }
      }
    }
  });
});
