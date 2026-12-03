import { describe, expect, it } from 'vitest';
import { drawValue, frontGeometry, plainRun } from './calc';
import { getScrew, SCREW_TYPES } from './data';
import {
  cutX,
  CUT_GAP,
  drawingLayout,
  endLabelReach,
  estimateWidths,
  frontPads,
  kLabelOverrun,
  labelWidth,
  MIN_HEAD,
  screwLabels,
  topPads,
} from './layout';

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
        const front = layout.front.left + cutX(tip, s, layout.cut) + layout.front.right;
        const top = layout.top.left + dk * s + layout.top.right;
        if (layout.stacked) {
          expect(Math.max(front, top)).toBeLessThanOrEqual(width + 1e-9);
        } else {
          expect(front + GAP + top).toBeLessThanOrEqual(width + 1e-9);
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

  it('leaves room left of a countersunk head for the angle and its label', () => {
    const csk = getScrew('din7991', 'M6')!;
    const cap = getScrew('iso4762', 'M6')!;
    expect(frontPads('din7991', csk, 20).left).toBeGreaterThan(frontPads('iso4762', cap, 20).left);
  });

  it("doesn't cut so much shank that k's label runs into b", () => {
    for (const { t, screw, l } of cases) {
      const layout = drawingLayout(t.type, screw, l, 321);
      if (layout.cut) {
        expect(kLabelOverrun(t.type, screw, l, layout.scale, layout.cut)).toBeLessThanOrEqual(
          Math.max(0, kLabelOverrun(t.type, screw, l, layout.scale, null)) + 1e-9,
        );
      }
    }
  });

  it("keeps the k and t end labels inside the front view's width", () => {
    for (const width of [321, 1150]) {
      for (const { t, screw, l } of cases) {
        const layout = drawingLayout(t.type, screw, l, width);
        const s = layout.scale;
        const tip = t.type === 'din7991' ? l : drawValue(screw.k) + l;
        const labels = screwLabels(t.type, screw, l);
        for (const [x, label] of [
          [drawValue(screw.k), labels.k],
          [drawValue(screw.t), labels.t],
        ] as const) {
          const end = x * s + endLabelReach(x * s, labelWidth(estimateWidths(label)));
          expect(end).toBeLessThanOrEqual(cutX(tip, s, layout.cut) + layout.front.right);
        }
      }
    }
  });

  it('only shortens screws whose head would be drawn smaller than MIN_HEAD', () => {
    for (const { t, screw, l } of cases) {
      const wide = drawingLayout(t.type, screw, l, 1150, { gap: GAP });
      if (drawValue(screw.dk) * wide.scale >= MIN_HEAD) expect(wide.cut).toBeNull();
    }
  });

  it('shortens a long screw on a narrow screen, cutting inside a plain stretch', () => {
    const screw = getScrew('iso4762', 'M12')!;
    const layout = drawingLayout('iso4762', screw, 120, 320);
    const cut = layout.cut!;
    expect(cut).not.toBeNull();
    const run = plainRun('iso4762', screw, 120);
    expect(cut.from).toBeGreaterThan(run.from);
    expect(cut.to).toBeLessThan(run.to);
    // Uncut, the head would be about 13 px. The thread isn't cut, so the head may stay below
    // MIN_HEAD, but it's much larger.
    expect(drawValue(screw.dk) * layout.scale).toBeGreaterThan(40);
    expect(drawValue(screw.dk) * layout.scale).toBeLessThanOrEqual(MIN_HEAD + 1e-9);
  });
});

describe('cutX', () => {
  const cut = { from: 10, to: 30 };
  it('maps x to px, closing up the cut to CUT_GAP', () => {
    expect(cutX(5, 2, null)).toBe(10);
    expect(cutX(5, 2, cut)).toBe(10);
    expect(cutX(10, 2, cut)).toBe(20);
    expect(cutX(30, 2, cut)).toBe(20 + CUT_GAP);
    expect(cutX(40, 2, cut)).toBe(40 + CUT_GAP);
  });
});

describe('plainRun', () => {
  it('is the shank on a long screw and the thread on a fully threaded one', () => {
    const screw = getScrew('iso4762', 'M6')!;
    const long = frontGeometry('iso4762', screw, 100).ref;
    expect(plainRun('iso4762', screw, 100)).toEqual({
      from: long.headBottom + drawValue(screw.r),
      to: long.threadEnd,
    });
    const short = frontGeometry('iso4762', screw, 20).ref;
    expect(plainRun('iso4762', screw, 20).to).toBeCloseTo(
      short.tip - (short.majorRadius - short.minorRadius),
    );
  });
});
