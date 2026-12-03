import { describe, expect, it } from 'vitest';
import { drawValue } from './calc';
import { SCREW_TYPES } from './data';
import { drawingLayout, frontPads, topPads } from './layout';

const GAP = 24;

describe('drawingLayout', () => {
  const cases = SCREW_TYPES.flatMap((t) =>
    t.sizes.flatMap((screw) =>
      [screw.lengths[0]!, screw.lengths.at(-1)!].map((l) => ({ t, screw, l })),
    ),
  );

  for (const width of [360, 1150]) {
    it(`fits every type, size and length in ${width} px`, () => {
      for (const { t, screw, l } of cases) {
        const layout = drawingLayout(t.type, screw, l, width, { gap: GAP });
        const s = layout.scale;
        const tip = t.type === 'din7991' ? l : drawValue(screw.k) + l;
        const dk = drawValue(screw.dk);
        const front = layout.front.left + tip * s + layout.front.right;
        const top = layout.top.left + dk * s + layout.top.right;
        if (layout.stacked) {
          expect(Math.max(front, top)).toBeLessThanOrEqual(width);
        } else {
          expect(front + GAP + top).toBeLessThanOrEqual(width);
        }
        expect(s).toBeGreaterThan(0);
        expect(dk * s).toBeLessThanOrEqual(220 + 1e-9);
      }
    });
  }

  it('stacks the views below the breakpoint', () => {
    const { t, screw, l } = cases[0]!;
    expect(drawingLayout(t.type, screw, l, 500).stacked).toBe(true);
    expect(drawingLayout(t.type, screw, l, 800).stacked).toBe(false);
  });

  it('gives both views the same top and bottom padding so their axes line up', () => {
    for (const { t, screw, l } of cases) {
      const layout = drawingLayout(t.type, screw, l, 900);
      expect(layout.front.top).toBe(layout.top.top);
      expect(layout.front.bottom).toBe(layout.top.bottom);
      expect(layout.front.top).toBeGreaterThanOrEqual(frontPads(t.type, screw, layout.scale).top);
      expect(layout.top.top).toBeGreaterThanOrEqual(topPads(screw, layout.scale).top);
    }
  });

  it('moves the countersunk dk dimension out past the angle', () => {
    const csk = SCREW_TYPES.find((t) => t.type === 'din7991')!.sizes[0]!;
    const cap = SCREW_TYPES.find((t) => t.type === 'iso4762')!.sizes[0]!;
    expect(frontPads('din7991', csk, 20).left).toBeGreaterThan(frontPads('iso4762', cap, 20).left);
  });
});
