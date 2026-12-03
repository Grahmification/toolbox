import { describe, expect, it } from 'vitest';
import { drawValue } from '../../../lib/dims/dim';
import { getNut, NUT_TYPES } from '../data';
import {
  chamferDepth,
  chamferRadius,
  collar,
  cornerRadius,
  sideGeometry,
  topGeometry,
  totalHeight,
  type Point,
} from './geometry';

const cases = NUT_TYPES.flatMap((t) => t.sizes.map((nut) => ({ type: t.type, nut })));

const xs = (points: readonly Point[]) => points.map((p) => p.x);
const ys = (points: readonly Point[]) => points.map((p) => p.y);

describe('hex proportions', () => {
  it('draws the corners at the theoretical width across corners, which e min is below', () => {
    for (const { nut } of cases) {
      const R = cornerRadius(nut);
      expect(R).toBeCloseTo(drawValue(nut.s) / Math.sqrt(3), 12);
      expect(2 * R).toBeGreaterThan(drawValue(nut.e));
    }
  });

  it('starts the chamfer inside the flats, so it cuts every corner', () => {
    for (const { nut } of cases) {
      expect(chamferRadius(nut)).toBeLessThan(drawValue(nut.s) / 2);
      expect(chamferDepth(nut, chamferRadius(nut))).toBe(0);
      expect(chamferDepth(nut, 0)).toBe(0);
      expect(chamferDepth(nut, cornerRadius(nut))).toBeGreaterThan(0);
    }
  });

  it('starts the chamfer near the flats, never inside the minimum bearing face', () => {
    for (const { nut } of cases) {
      expect(chamferRadius(nut)).toBeGreaterThanOrEqual(drawValue(nut.dw) / 2);
      expect(chamferRadius(nut)).toBeGreaterThanOrEqual(0.95 * (drawValue(nut.s) / 2) - 1e-9);
    }
    // At M1.6, dw min (2.4) would leave less than half the height straight.
    expect(chamferRadius(getNut('din934', 'M1.6')!)).toBeCloseTo(0.95 * 1.6, 12);
  });

  it('cuts at 30° from the face', () => {
    const nut = getNut('din934', 'M6')!;
    const r = chamferRadius(nut) + 1;
    expect(chamferDepth(nut, r)).toBeCloseTo(Math.tan(Math.PI / 6), 12);
  });
});

describe('topGeometry', () => {
  for (const { type, nut } of cases) {
    describe(`${type} ${nut.size}`, () => {
      const g = topGeometry(nut);

      it('has the corners left and right and the flats top and bottom', () => {
        expect(Math.max(...xs(g.hex))).toBeCloseTo(g.cornerRadius, 12);
        expect(Math.min(...xs(g.hex))).toBeCloseTo(-g.cornerRadius, 12);
        expect(Math.max(...ys(g.hex))).toBeCloseTo(g.flatHalf, 12);
        expect(Math.min(...ys(g.hex))).toBeCloseTo(-g.flatHalf, 12);
      });

      it('nests the circles: hole, thread, countersink, bearing face, inside the flats', () => {
        const [dw, da] = g.circles;
        expect(g.minorRadius).toBeLessThan(g.majorArc.radius);
        expect(g.majorArc.radius).toBeLessThan(da!);
        expect(da).toBeLessThan(dw!);
        expect(dw).toBeLessThan(g.flatHalf);
      });
    });
  }

  it('draws about three quarters of the major diameter, off the centre lines', () => {
    const { majorArc } = topGeometry(getNut('din934', 'M6')!);
    expect(majorArc.to - majorArc.from).toBeGreaterThanOrEqual(240);
    expect(majorArc.to - majorArc.from).toBeLessThanOrEqual(280);
    for (const a of [majorArc.from, majorArc.to]) expect(a % 90).not.toBe(0);
  });
});

describe('sideGeometry', () => {
  for (const { type, nut } of cases) {
    describe(`${type} ${nut.size}`, () => {
      const g = sideGeometry(nut);
      const { ref } = g;

      it('spans the width across corners and the overall height', () => {
        expect(Math.max(...xs(g.outline))).toBeCloseTo(ref.cornerRadius, 12);
        expect(Math.min(...xs(g.outline))).toBeCloseTo(-ref.cornerRadius, 12);
        expect(Math.min(...ys(g.outline))).toBe(0);
        expect(Math.max(...ys(g.outline))).toBeCloseTo(totalHeight(nut), 12);
        expect(ref.height).toBe(totalHeight(nut));
      });

      it('is symmetric about the axis', () => {
        const key = (p: Point) => `${p.x.toFixed(9)},${p.y.toFixed(9)}`;
        const mirrored = new Set(g.outline.map((p) => key({ x: -p.x || 0, y: p.y })));
        for (const p of g.outline) expect(mirrored.has(key({ x: p.x || 0, y: p.y }))).toBe(true);
      });

      it('leaves some straight corner between the top and bottom chamfers', () => {
        expect(ref.cornerCut).toBeGreaterThan(0);
        expect(ref.topCornerCut).toBeGreaterThan(0);
        expect(ref.cornerCut + ref.topCornerCut).toBeLessThan(ref.m);
      });

      it('runs the chamfer curves across the flats, meeting the corners at the corner cut', () => {
        const curves = g.edges.filter((e) => e.length > 2);
        expect(curves).toHaveLength(6);
        for (const curve of curves) {
          const first = curve[0]!;
          const last = curve.at(-1)!;
          const isTop = first.y > ref.m / 2;
          const cornerCut = isTop ? ref.topCornerCut : ref.cornerCut;
          const cutAt = (p: Point) => (isTop ? ref.m - p.y : p.y);
          for (const p of [first, last]) {
            expect(Math.abs(p.x)).toBeLessThanOrEqual(ref.cornerRadius + 1e-9);
            expect(cutAt(p)).toBeCloseTo(cornerCut, 9);
          }
          // Shallowest in the middle of the flat, never deeper than at the corners.
          for (const p of curve) {
            expect(cutAt(p)).toBeGreaterThanOrEqual(0);
            expect(cutAt(p)).toBeLessThanOrEqual(cornerCut + 1e-9);
          }
        }
        // Together the three flats cover the whole width.
        const all = curves.flatMap((c) => xs(c));
        expect(Math.min(...all)).toBeCloseTo(-ref.cornerRadius, 9);
        expect(Math.max(...all)).toBeCloseTo(ref.cornerRadius, 9);
      });

      it('joins the chamfer curves into one line per face, left to right', () => {
        for (const line of [g.chamferLines.top, g.chamferLines.bottom]) {
          expect(line[0]!.x).toBeCloseTo(-ref.cornerRadius, 9);
          expect(line.at(-1)!.x).toBeCloseTo(ref.cornerRadius, 9);
          for (let i = 1; i < line.length; i++) expect(line[i]!.x).toBeGreaterThan(line[i - 1]!.x);
        }
        expect(Math.max(...ys(g.chamferLines.bottom))).toBeLessThan(ref.m / 2);
        expect(Math.min(...ys(g.chamferLines.top))).toBeGreaterThan(ref.m / 2);
      });

      it('draws the corner edges between the flats', () => {
        const corners = g.edges.filter((e) => e.length === 2 && e[0]!.x === e[1]!.x);
        expect(xs(corners.map((c) => c[0]!)).sort()).toEqual([-ref.flatEdge, ref.flatEdge].sort());
        expect(ref.flatEdge).toBeCloseTo(ref.cornerRadius / 2, 12);
      });

      it('keeps every hidden line inside the nut', () => {
        for (const line of g.hidden) {
          for (const p of line) {
            expect(Math.abs(p.x)).toBeLessThan(Math.max(ref.chamferRadius, ref.topChamferRadius));
            expect(p.y).toBeGreaterThanOrEqual(0);
            expect(p.y).toBeLessThanOrEqual(ref.height);
          }
        }
      });
    });
  }

  it('countersinks both faces of a plain nut, from da down to the minor diameter', () => {
    const nut = getNut('din934', 'M6')!;
    const g = sideGeometry(nut);
    const ra = drawValue(nut.da) / 2;
    const sinks = g.hidden.filter((l) => l.length === 2 && l[0]!.x !== l[1]!.x);
    expect(sinks).toHaveLength(4);
    for (const [a, b] of sinks as [Point, Point][]) {
      expect(Math.abs(a.x)).toBe(ra);
      expect([0, g.ref.m]).toContain(a.y);
      // 120° included: the cone's side is 60° from the axis.
      const slope = Math.abs(b.y - a.y) / Math.abs(b.x - a.x);
      expect(slope).toBeCloseTo(1 / Math.tan(Math.PI / 3), 9);
    }
  });

  it('draws the thread as hidden lines at the minor and major diameters', () => {
    const nut = getNut('din934', 'M6')!;
    const g = sideGeometry(nut);
    const along = g.hidden.filter((l) => l.length === 2 && l[0]!.x === l[1]!.x);
    expect(new Set(along.map((l) => Math.abs(l[0]!.x)))).toEqual(new Set([3, (6 - 1.082532) / 2]));
  });

  it('starts the top chamfer at the collar on the lock nut, never inside the bottom one', () => {
    const nut = getNut('din985', 'M6')!;
    const g = sideGeometry(nut);
    expect(g.ref.topChamferRadius).toBe(collar(nut)!.radius);
    expect(g.ref.topChamferRadius).toBeGreaterThanOrEqual(g.ref.chamferRadius);
    expect(g.ref.topCornerCut).toBeLessThanOrEqual(g.ref.cornerCut);
    // The collar rises straight from the hex top.
    const r = collar(nut)!.radius;
    expect(g.outline).toContainEqual({ x: r, y: g.ref.m });
    expect(g.outline).toContainEqual({ x: r, y: g.ref.height - collar(nut)!.lip });
  });

  it('gives only the plain nuts a top countersink and only the lock nut a collar', () => {
    const plain = sideGeometry(getNut('din439b', 'M6')!);
    const lock = sideGeometry(getNut('din985', 'M6')!);
    const topSinks = (g: typeof plain) =>
      g.hidden.filter((l) => l.length === 2 && l[0]!.x !== l[1]!.x && l[0]!.y === g.ref.m);
    expect(topSinks(plain)).toHaveLength(2);
    expect(topSinks(lock)).toHaveLength(0);
    expect(plain.ref.height).toBe(plain.ref.m);
    expect(lock.ref.height).toBeGreaterThan(lock.ref.m);
    expect(plain.collar).toBeNull();
    expect(lock.collar).toEqual(collar(getNut('din985', 'M6')!));
  });
});

describe('collar', () => {
  it('only the nylon-insert nut has one', () => {
    expect(collar(getNut('din934', 'M6')!)).toBeNull();
    expect(collar(getNut('din439b', 'M6')!)).toBeNull();
  });

  for (const nut of NUT_TYPES.find((t) => t.type === 'din985')!.sizes) {
    it(`is just under the width across flats, with the insert inside, for ${nut.size}`, () => {
      const c = collar(nut)!;
      const s2 = drawValue(nut.s) / 2;
      expect(c.radius).toBeLessThan(s2);
      expect(c.radius).toBeGreaterThan(0.9 * s2);
      expect(c.insertRadius).toBeGreaterThan(nut.d / 2);
      expect(c.insertRadius).toBeLessThan(c.radius);
      expect(c.insertTop).toBeGreaterThan(drawValue(nut.m));
      expect(c.insertTop).toBeLessThan(drawValue(nut.h!));
      // The lip is above the insert; the chamfer must leave a flat top outside the thread.
      expect(c.radius - c.lip).toBeGreaterThan(nut.d / 2);
    });
  }
});
