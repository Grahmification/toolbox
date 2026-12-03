import { describe, expect, it } from 'vitest';
import { drawValue } from '../../../lib/dims/dim';
import { estimateWidth, FIRST_ROW, ROW } from '../../../lib/drawing/dimensionStyle';
import { getNut, NUT_TYPES } from '../data';
import { cornerRadius, totalHeight } from './geometry';
import {
  drawingLayout,
  EDGE,
  nutLabels,
  sideDims,
  sidePads,
  topFlatsDim,
  topPads,
  type DrawingLayout,
} from './layout';

const GAP = 24;
const nuts = NUT_TYPES.flatMap((t) => t.sizes.map((nut) => ({ type: t.type, nut })));

function widths(nut: (typeof nuts)[number]['nut'], layout: DrawingLayout) {
  const across = 2 * cornerRadius(nut) * layout.scale;
  return {
    top: layout.top.left + across + layout.top.right,
    side: layout.side.left + across + layout.side.right,
  };
}

const heights = (nut: (typeof nuts)[number]['nut'], layout: DrawingLayout) => ({
  top: layout.top.top + drawValue(nut.s) * layout.scale + layout.top.bottom,
  side: layout.side.top + totalHeight(nut) * layout.scale + layout.side.bottom,
});

describe('drawingLayout', () => {
  for (const width of [320, 360, 640, 1150]) {
    it(`fits every type and size in ${width} px`, () => {
      for (const { nut } of nuts) {
        const layout = drawingLayout(nut, width, { gap: GAP });
        const w = widths(nut, layout);
        if (layout.stacked) expect(Math.max(w.top, w.side)).toBeLessThanOrEqual(width + 1e-9);
        else expect(w.top + GAP + w.side).toBeLessThanOrEqual(width + 1e-9);
        expect(layout.scale).toBeGreaterThan(0);
      }
    });
  }

  it('draws every nut the same width across corners when there is room', () => {
    for (const { nut } of nuts) {
      const layout = drawingLayout(nut, 1150, { maxWidth: 200 });
      expect(2 * cornerRadius(nut) * layout.scale).toBeCloseTo(200, 6);
    }
  });

  it('stacks the views below the breakpoint', () => {
    const nut = getNut('din934', 'M6')!;
    expect(drawingLayout(nut, 500).stacked).toBe(true);
    expect(drawingLayout(nut, 800).stacked).toBe(false);
  });

  it('levels the middle of the nut in side-by-side views, and makes them the same height', () => {
    for (const { nut } of nuts) {
      const layout = drawingLayout(nut, 900);
      const h = heights(nut, layout);
      expect(h.top).toBeCloseTo(h.side, 9);
      const topMiddle = layout.top.top + (drawValue(nut.s) / 2) * layout.scale;
      const sideMiddle = layout.side.top + (totalHeight(nut) / 2) * layout.scale;
      expect(topMiddle).toBeCloseTo(sideMiddle, 9);
      // Never less room than each view needs.
      const top = topPads(nut, layout.scale);
      const side = sidePads(nut, layout.scale);
      expect(layout.top.top).toBeGreaterThanOrEqual(top.top - 1e-9);
      expect(layout.top.bottom).toBeGreaterThanOrEqual(top.bottom - 1e-9);
      expect(layout.side.top).toBeGreaterThanOrEqual(side.top - 1e-9);
      expect(layout.side.bottom).toBeGreaterThanOrEqual(side.bottom - 1e-9);
    }
  });

  it("doesn't pad stacked views to match", () => {
    const nut = getNut('din934', 'M6')!;
    const layout = drawingLayout(nut, 400);
    expect(layout.top).toEqual(topPads(nut, layout.scale));
    expect(layout.side).toEqual(sidePads(nut, layout.scale));
  });
});

describe('top view', () => {
  it("leaves room on the left for s's line and label", () => {
    for (const { nut } of nuts) {
      for (const scale of [5, 20, 60]) {
        const s = topFlatsDim(nut, scale);
        expect(topPads(nut, scale).left).toBeGreaterThanOrEqual(s.offset + s.far + EDGE);
      }
    }
  });

  it("leaves room for e's label when it's wider than the hex", () => {
    const nut = getNut('din934', 'M1.6')!;
    const scale = 5;
    const overhang = estimateWidth(nutLabels(nut).e) / 2 - cornerRadius(nut) * scale;
    expect(overhang).toBeGreaterThan(0);
    expect(topPads(nut, scale).right).toBeGreaterThanOrEqual(overhang + EDGE);
  });
});

describe('side view', () => {
  it('has an h dimension only for the nylon-insert nut', () => {
    expect(sideDims(getNut('din934', 'M6')!, 20).h).toBeNull();
    expect(sideDims(getNut('din439b', 'M6')!, 20).h).toBeNull();
    expect(sideDims(getNut('din985', 'M6')!, 20).h).not.toBeNull();
  });

  it("puts h outside m's label, at least a row out", () => {
    for (const nut of NUT_TYPES.find((t) => t.type === 'din985')!.sizes) {
      for (const scale of [5, 20, 60]) {
        const dims = sideDims(nut, scale);
        expect(dims.m).toBeGreaterThanOrEqual(FIRST_ROW);
        expect(dims.h!).toBeGreaterThanOrEqual(dims.m + ROW);
        const mLabel = estimateWidth(nutLabels(nut).m);
        // m's label is either centred on its line or set beside it, away from the nut.
        expect(dims.h! - dims.m).toBeGreaterThan(mLabel / 2);
        expect(dims.reach).toBeGreaterThan(dims.h!);
      }
    }
  });

  it('leaves room on the right for the outermost label', () => {
    for (const { nut } of nuts) {
      expect(sidePads(nut, 20).right).toBe(sideDims(nut, 20).reach + EDGE);
    }
  });
});

describe('nutLabels', () => {
  it('writes the tolerances like the table', () => {
    const labels = nutLabels(getNut('din985', 'M6')!);
    expect(labels.m.parts).toEqual({ main: 'min 4' });
    expect(labels.e.parts).toEqual({ main: 'min 11.05' });
    expect(labels.s.parts.main).toBe('10');
    expect(labels.h?.parts.main).toBe('6');
  });
});
