import { describe, expect, it } from 'vitest';
import { MINUS } from '../../lib/format';
import {
  buttonDome,
  drawValue,
  formatTol,
  frontGeometry,
  lengthTolerance,
  minorDiameter,
  outlineRadius,
  threadLength,
  tolerance,
  tolParts,
  topGeometry,
  type Point,
} from './calc';
import { getScrew, SCREW_TYPES } from './data';

const m = MINUS;

function screw(type: Parameters<typeof getScrew>[0], size: string) {
  const s = getScrew(type, size);
  if (!s) throw new Error(`No ${type} ${size}`);
  return s;
}

describe('threadLength', () => {
  const m6 = screw('iso4762', 'M6');

  it('is null up to and including the full-thread cutoff', () => {
    expect(threadLength(m6, 10)).toBeNull();
    expect(threadLength(m6, m6.fullThreadMaxL)).toBeNull();
  });

  it('is b above the cutoff', () => {
    expect(threadLength(m6, 35)).toBe(24);
    expect(threadLength(m6, 60)).toBe(24);
  });
});

describe('lengthTolerance', () => {
  // l min / l max from the source tables.
  it.each([
    [3, 2.8, 3.2],
    [6, 5.76, 6.24],
    [10, 9.71, 10.29],
    [20, 19.58, 20.42],
    [50, 49.5, 50.5],
    [80, 79.4, 80.6],
    [90, 89.3, 90.7],
    [120, 119.3, 120.7],
  ])('l = %d is %d to %d', (l, min, max) => {
    expect(lengthTolerance(l)).toEqual({ nom: l, min, max });
  });

  it('uses the lower grade at a range boundary and the next one just above it', () => {
    expect(lengthTolerance(2.5)).toEqual({ nom: 2.5, min: 2.3, max: 2.7 });
    expect(lengthTolerance(30).max).toBe(30.42);
    expect(lengthTolerance(35).max).toBe(35.5);
  });

  it('covers every standard length', () => {
    for (const { sizes } of SCREW_TYPES) {
      for (const s of sizes)
        for (const l of s.lengths) expect(() => lengthTolerance(l)).not.toThrow();
    }
  });

  it('rejects lengths outside the table', () => {
    expect(() => lengthTolerance(0)).toThrow(RangeError);
    expect(() => lengthTolerance(-5)).toThrow(RangeError);
    expect(() => lengthTolerance(300)).toThrow(RangeError);
    expect(() => lengthTolerance(NaN)).toThrow(RangeError);
  });
});

describe('drawValue', () => {
  it('prefers nom, then max, then min', () => {
    expect(drawValue({ nom: 5, min: 5.02, max: 5.14 })).toBe(5);
    expect(drawValue({ min: 9.78, max: 10 })).toBe(10);
    expect(drawValue({ min: 3 })).toBe(3);
  });

  it('throws on an empty dimension', () => {
    expect(() => drawValue({})).toThrow();
  });
});

describe('tolerance and formatTol', () => {
  it('writes deviations from the nominal, upper first', () => {
    expect(formatTol({ nom: 10, min: 9.78, max: 10 })).toBe(`10 0/${m}0.22`);
    expect(tolerance({ nom: 10, min: 9.78, max: 10 })).toEqual({
      kind: 'deviations',
      nom: 10,
      upper: 0,
      lower: -0.22,
    });
  });

  it('uses the max as the base when there is no nominal', () => {
    expect(formatTol({ min: 9.78, max: 10 })).toBe(`10 0/${m}0.22`);
    expect(formatTol({ min: 5.7, max: 6 })).toBe(`6 0/${m}0.3`);
  });

  it('handles a nominal below both limits (socket widths)', () => {
    expect(formatTol({ nom: 5, min: 5.02, max: 5.14 })).toBe('5 +0.14/+0.02');
    expect(formatTol({ nom: 8, min: 8.025, max: 8.175 })).toBe('8 +0.175/+0.025');
  });

  it('writes symmetric tolerances with ±', () => {
    expect(formatTol(lengthTolerance(20))).toBe('20 ±0.42');
    expect(tolerance(lengthTolerance(20))).toEqual({ kind: 'symmetric', nom: 20, dev: 0.42 });
  });

  it('writes one-sided dimensions as min or max', () => {
    expect(formatTol({ min: 3 })).toBe('min 3');
    expect(formatTol({ max: 1.7 })).toBe('max 1.7');
    expect(formatTol({ nom: 2, min: 1.9 })).toBe('min 1.9');
  });

  it('writes a nominal alone', () => {
    expect(formatTol({ nom: 0.3 })).toBe('0.3');
    expect(formatTol({ nom: 4, min: 4, max: 4 })).toBe('4');
  });

  it('splits stacked deviations from the main label', () => {
    expect(tolParts({ nom: 10, min: 9.78, max: 10 })).toEqual({
      main: '10',
      upper: '0',
      lower: `${m}0.22`,
    });
    expect(tolParts({ nom: 90, min: 90, max: 92 }, '°')).toEqual({
      main: '90°',
      upper: '+2°',
      lower: '0',
    });
    expect(tolParts(lengthTolerance(20))).toEqual({ main: '20 ±0.42' });
    expect(tolParts({ min: 3 })).toEqual({ main: 'min 3' });
  });

  it('adds the unit to the value and non-zero deviations', () => {
    expect(formatTol({ nom: 90, min: 90, max: 92 }, '°')).toBe('90° +2°/0');
    expect(formatTol({ min: 90 }, '°')).toBe('min 90°');
  });

  it('throws on an empty dimension', () => {
    expect(() => tolerance({})).toThrow();
  });
});

// ---------------------------------------------------------------------------------------------

const bounds = (points: readonly Point[]) => ({
  xMin: Math.min(...points.map((p) => p.x)),
  xMax: Math.max(...points.map((p) => p.x)),
  yMax: Math.max(...points.map((p) => p.y)),
  yMin: Math.min(...points.map((p) => p.y)),
});

describe.each(SCREW_TYPES)('$standard geometry', ({ type, sizes }) => {
  // Every size at its shortest and longest length, plus the full-thread cutoff and the next
  // length up (the first partially threaded one).
  const cases = sizes.flatMap((s) => {
    const next = s.lengths.find((l) => l > s.fullThreadMaxL);
    const ls = [s.lengths[0], s.fullThreadMaxL, next, s.lengths.at(-1)];
    return [...new Set(ls)]
      .filter((l): l is number => l !== undefined)
      .map((l) => ({ name: `${s.size}x${l}`, screw: s, l }));
  });

  describe.each(cases)('$name', ({ screw: s, l }) => {
    const g = frontGeometry(type, s, l);
    const box = bounds(g.outline);
    const k = drawValue(s.k);

    it('has a symmetric outline from the head top to the tip', () => {
      expect(box.xMin).toBeCloseTo(0, 9);
      expect(box.xMax).toBeCloseTo(g.ref.tip, 9);
      expect(box.yMax).toBeCloseTo(drawValue(s.dk) / 2, 9);
      expect(box.yMin).toBeCloseTo(-box.yMax, 9);
      for (const p of g.outline) {
        expect(g.outline.some((q) => q.x === p.x && q.y === -p.y)).toBe(true);
      }
    });

    it('has no repeated points (a closed polygon without zero-length sides)', () => {
      for (let i = 0; i < g.outline.length; i++) {
        const p = g.outline[i] as Point;
        const q = g.outline[(i + 1) % g.outline.length] as Point;
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(1e-9);
      }
    });

    it('has the nominal length from where l is measured', () => {
      expect(g.ref.tip - g.ref.lStart).toBeCloseTo(l, 9);
      expect(g.ref.lStart).toBe(type === 'din7991' ? 0 : k);
      expect(g.ref.headBottom).toBe(k);
    });

    it('has the head height k', () => {
      const headPoints = g.outline.filter((p) => p.y > g.ref.majorRadius + drawValue(s.r) + 1e-9);
      expect(bounds(headPoints).xMax).toBeCloseTo(type === 'din7991' ? drawValue(s.c!) : k, 9);
    });

    it('puts the thread end inside the shank, b from the tip', () => {
      if (g.ref.threadEnd === null) {
        expect(l).toBeLessThanOrEqual(s.fullThreadMaxL);
        return;
      }
      expect(g.ref.tip - g.ref.threadEnd).toBe(s.b);
      expect(g.ref.threadEnd).toBeGreaterThan(k);
      expect(g.edges.some(([a, b]) => a.x === g.ref.threadEnd && b.x === g.ref.threadEnd)).toBe(
        true,
      );
    });

    it('draws the thread at the minor diameter, ending at the tip', () => {
      expect(g.ref.minorRadius).toBeCloseTo(minorDiameter(s) / 2, 12);
      expect(g.ref.minorRadius).toBeLessThan(g.ref.majorRadius);
      for (const [a, b] of g.thread) {
        expect(Math.abs(a.y)).toBe(g.ref.minorRadius);
        expect(b.x).toBe(g.ref.tip);
        expect(a.x).toBe(g.ref.threadEnd ?? a.x);
        expect(a.x).toBeGreaterThanOrEqual(k);
      }
    });

    it('keeps the flat socket depth inside the head', () => {
      // The drill point below t can go past the head (countersunk heads are shallow).
      for (const side of g.socket) {
        const sb = bounds(side);
        expect(sb.xMin).toBeGreaterThanOrEqual(0);
        expect(side[1]?.x).toBeLessThan(k);
        expect(Math.max(sb.yMax, -sb.yMin)).toBe(drawValue(s.s) / 2);
      }
      expect(g.ref.socketDepth).toBe(drawValue(s.t));
    });
  });

  describe.each(sizes)('$size top view', (s) => {
    const g = topGeometry(type, s);

    it('has a hex socket s across flats inside the head', () => {
      const hb = bounds(g.hex);
      expect(g.hex).toHaveLength(6);
      expect(hb.yMax * 2).toBeCloseTo(drawValue(s.s), 9);
      expect(hb.yMin).toBeCloseTo(-hb.yMax, 9);
      expect(hb.xMax).toBeCloseTo(g.cornerRadius, 9);
      // About e min apart. e min is based on s min, so a hex drawn at s nom can be a hair under
      // (M1.6: 1.732 vs 1.733).
      expect(g.cornerRadius * 2).toBeGreaterThan(drawValue(s.e) * 0.99);
      expect(g.cornerRadius).toBeLessThan(g.headRadius);
    });

    it('draws extra circles between the socket and the head outline', () => {
      for (const r of g.circles) {
        expect(r).toBeGreaterThan(g.cornerRadius);
        expect(r).toBeLessThan(g.headRadius);
      }
    });
  });
});

describe('button head dome', () => {
  it('reaches the axis when it fits within k (M6)', () => {
    const s = screw('iso7380-1', 'M6');
    const dome = buttonDome(s);
    expect(dome.flatRadius).toBe(0);
    expect(dome.cx).toBe(dome.radius);
    expect(dome.edgeX).toBeLessThanOrEqual(drawValue(s.k));
  });

  it('has a flat top when the dome would be taller than k (M12)', () => {
    const s = screw('iso7380-1', 'M12');
    const dome = buttonDome(s);
    expect(dome.edgeX).toBe(drawValue(s.k));
    expect(dome.flatRadius).toBeGreaterThan(0);
    // The flat is smaller than the socket here, so the top view has no circle for it.
    expect(dome.flatRadius).toBeLessThan(topGeometry('iso7380-1', s).cornerRadius);
    expect(topGeometry('iso7380-1', s).circles).toHaveLength(0);
  });

  it('passes through the head edge', () => {
    for (const s of SCREW_TYPES.find((t) => t.type === 'iso7380-1')!.sizes) {
      const dome = buttonDome(s);
      const rk = drawValue(s.dk) / 2;
      expect(Math.hypot(dome.edgeX - dome.cx, rk)).toBeCloseTo(dome.radius, 9);
    }
  });
});

describe('frontGeometry', () => {
  it('rejects a length too short to draw', () => {
    expect(() => frontGeometry('din7991', screw('din7991', 'M12'), 5)).toThrow(RangeError);
  });
});

describe('outlineRadius', () => {
  it('follows the head, the countersink cone, the shank and the tip', () => {
    const csk = screw('din7991', 'M6');
    const g = frontGeometry('din7991', csk, 20);
    const { headRadius: rk, majorRadius: rd, minorRadius: r1, headBottom: k, tip } = g.ref;
    const c = drawValue(csk.c!);
    expect(outlineRadius(g.outline, 0)).toBeCloseTo(rk);
    expect(outlineRadius(g.outline, (c + k) / 2)).toBeCloseTo((rk + rd) / 2);
    expect(outlineRadius(g.outline, 10)).toBeCloseTo(rd);
    expect(outlineRadius(g.outline, tip)).toBeCloseTo(r1);
    expect(outlineRadius(g.outline, tip + 1)).toBe(0);
  });

  it('follows the button dome from its apex', () => {
    const g = frontGeometry('iso7380-1', screw('iso7380-1', 'M3'), 10);
    expect(outlineRadius(g.outline, 0)).toBeCloseTo(0, 5);
    expect(outlineRadius(g.outline, g.ref.headBottom)).toBeCloseTo(g.ref.headRadius);
  });
});
