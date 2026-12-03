// Geometry of the nut drawing, in mm.
// - Top view: looking along the axis at the bearing face, centred on the axis, x right and y up.
//   Corners at the left and right, flats at the top and bottom.
// - Side view: looking straight at a flat, axis vertical. x runs across (0 on the axis), y up
//   from the bearing face (y = 0). The view's width is the width across corners.
//
// The hex faces are chamfered with a 30° cone, which cuts the corners: straight 30° lines at the
// outline and curves on the flats. The standards don't fix where the chamfer starts; they only
// require the flat bearing face inside it to be at least dw min across. Real nuts are chamfered
// close to the flats, so the chamfer starts at 0.95 × s, or at dw min if that is larger. Starting
// at dw min would draw the small sizes with chamfers taking half the height or more.

import { drawValue } from '../../../lib/dims/dim';
import { internalMinorDiameter } from '../../../lib/dims/threads';
import type { NutSize, NutType } from '../data';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type Polyline = readonly Point[];

/** Angle between the chamfer cone and the face, degrees. */
export const CHAMFER_ANGLE = 30;
/** Included angle of the countersink at the thread, degrees (the standards allow 90° to 120°). */
export const COUNTERSINK_ANGLE = 120;
/** Number of straight pieces used to draw each chamfer curve on a flat. */
const STEPS = 16;

const tanChamfer = Math.tan((CHAMFER_ANGLE * Math.PI) / 180);
/** Depth of the countersink per mm of radius. */
const countersinkSlope = 1 / Math.tan(((COUNTERSINK_ANGLE / 2) * Math.PI) / 180);

/** Half the theoretical width across corners: s / (2 cos 30°). */
export function cornerRadius(nut: NutSize): number {
  return drawValue(nut.s) / 2 / Math.cos(Math.PI / 6);
}

/** Chamfer diameter as a fraction of the width across flats. */
export const CHAMFER_DIAMETER_RATIO = 0.95;

/** Radius where the chamfer cone starts on each face: the edge of the bearing face. */
export function chamferRadius(nut: NutSize): number {
  return Math.max(CHAMFER_DIAMETER_RATIO * drawValue(nut.s), drawValue(nut.dw)) / 2;
}

/**
 * How deep the chamfer cuts into the hex at distance `r` from the axis, from the face, for a
 * chamfer starting at radius `from` (the bearing face edge unless given).
 */
export function chamferDepth(nut: NutSize, r: number, from = chamferRadius(nut)): number {
  return Math.max(0, r - from) * tanChamfer;
}

/** Height of the metal hex part. */
export const hexHeight = (nut: NutSize) => drawValue(nut.m);

/** Overall height: h for the nylon-insert nut, otherwise m. */
export const totalHeight = (nut: NutSize) => (nut.h ? drawValue(nut.h) : drawValue(nut.m));

/**
 * The nylon-insert nut's collar and insert. The sources give only the total height, so the
 * diameters are proportions that look right: the collar is just under the width across flats,
 * and the insert ring sits halfway between the thread and the collar's outside. The top edge of
 * the collar is turned in over the insert. The hex's top chamfer starts at the collar.
 */
export interface Collar {
  /** Outside radius. */
  readonly radius: number;
  /** Size of the 45° rounding at the top outside edge, drawn as a chamfer. */
  readonly lip: number;
  /** Outside radius of the nylon insert ring; its inside is the thread's minor radius. */
  readonly insertRadius: number;
  /** y of the top of the insert, just under the turned-in lip. */
  readonly insertTop: number;
}

export function collar(nut: NutSize): Collar | null {
  if (!nut.h) return null;
  const m = hexHeight(nut);
  const h = totalHeight(nut);
  const radius = 0.95 * (drawValue(nut.s) / 2);
  const lip = 0.25 * (h - m);
  return {
    radius,
    lip,
    insertRadius: (nut.d / 2 + radius) / 2,
    insertTop: h - lip,
  };
}

// ---------------------------------------------------------------------------------------------
// Top view
// ---------------------------------------------------------------------------------------------

/** A circular arc, angles in degrees anticlockwise from +x. */
export interface Arc {
  readonly radius: number;
  readonly from: number;
  readonly to: number;
}

export interface TopGeometry {
  /** Hex outline, corners at the left and right. */
  readonly hex: readonly Point[];
  /** Half the width across flats (vertical extent of the hex). */
  readonly flatHalf: number;
  /** Half the theoretical width across corners (horizontal extent of the hex). */
  readonly cornerRadius: number;
  /** Visible circles, largest first: the bearing face edge (where the chamfer starts) and the countersink (da). */
  readonly circles: readonly number[];
  /** The thread's minor diameter, drawn as a thick circle: the edge of the hole. */
  readonly minorRadius: number;
  /** The thread's major diameter, drawn as a thin arc of about three quarters of a circle. */
  readonly majorArc: Arc;
}

/** Ends of the thin major-diameter arc: open in the upper right quadrant, clear of the axes. */
const MAJOR_ARC = { from: 100, to: 350 };

export function topGeometry(nut: NutSize): TopGeometry {
  const r = cornerRadius(nut);
  const hex = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  });
  return {
    hex,
    flatHalf: drawValue(nut.s) / 2,
    cornerRadius: r,
    circles: [chamferRadius(nut), drawValue(nut.da) / 2],
    minorRadius: internalMinorDiameter(nut) / 2,
    majorArc: { radius: nut.d / 2, ...MAJOR_ARC },
  };
}

// ---------------------------------------------------------------------------------------------
// Side view
// ---------------------------------------------------------------------------------------------

export interface SideGeometry {
  /** Closed outline (visible, thick): the hex with its chamfered corners, and any collar. */
  readonly outline: readonly Point[];
  /**
   * Other visible edges (thick): the corners between the flats, the chamfer curves on the
   * three visible flats, and the edge of the collar's lip.
   */
  readonly edges: readonly Polyline[];
  /** Hidden lines (dashed): the thread's minor and major diameters, countersinks, insert. */
  readonly hidden: readonly Polyline[];
  /**
   * Where the chamfers end on the flats, as one line across the whole width for each face,
   * left to right: the boundary of the chamfered areas, for shading.
   */
  readonly chamferLines: { readonly top: Polyline; readonly bottom: Polyline };
  /** Key positions for dimensions. */
  readonly ref: {
    readonly cornerRadius: number;
    /** x of the corners between the middle flat and the side flats. */
    readonly flatEdge: number;
    readonly chamferRadius: number;
    /** Depth of the bottom chamfer at the corners. */
    readonly cornerCut: number;
    /** Depth of the top chamfer at the corners: less on the nylon-insert nut. */
    readonly topCornerCut: number;
    /** Where the top chamfer starts: the bearing face edge, or the collar. */
    readonly topChamferRadius: number;
    /** Height of the hex. */
    readonly m: number;
    /** Overall height. */
    readonly height: number;
    /** Half the width of the top: where the extension line for the overall height starts. */
    readonly topHalf: number;
  };
}

/** Which faces of the hex have a countersink at the thread. */
function countersinks(type: NutType) {
  // The nylon-insert nut's collar sits on top, so only its bearing face has one.
  return { bottomCountersink: true, topCountersink: type !== 'din985' };
}

/** Points sorted left to right, without repeats where the curves meet at the corners. */
function byX(points: readonly Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x);
  return sorted.filter((p, i) => i === 0 || p.x - sorted[i - 1]!.x > 1e-9);
}

const mirror = (points: Polyline): Point[] => points.map((p) => ({ x: -p.x, y: p.y }));

export function sideGeometry(type: NutType, nut: NutSize): SideGeometry {
  const s2 = drawValue(nut.s) / 2;
  const R = cornerRadius(nut);
  const rc = chamferRadius(nut);
  const m = hexHeight(nut);
  const height = totalHeight(nut);
  const col = collar(nut);
  const rcTop = col ? col.radius : rc;
  const cut = chamferDepth(nut, R);
  const topCut = chamferDepth(nut, R, rcTop);
  if (cut + topCut >= m) {
    throw new RangeError(`Chamfers leave nothing of the corners of ${nut.size}`);
  }

  // Outline, right half from the bottom face up, then mirrored.
  const right: Point[] = [
    { x: rc, y: 0 },
    { x: R, y: cut },
    { x: R, y: m - topCut },
    { x: rcTop, y: m },
  ];
  if (col) {
    right.push({ x: col.radius, y: height - col.lip }, { x: col.radius - col.lip, y: height });
  }
  const outline = [...right, ...mirror(right).reverse()];

  const edges: Polyline[] = [1, -1].map((side) => [
    { x: (side * R) / 2, y: cut },
    { x: (side * R) / 2, y: m - topCut },
  ]);
  const bottoms: Point[] = [];
  const tops: Point[] = [];
  // Chamfer curves on the flats facing 30°, 90° and 150° (the middle one faces the viewer).
  // A point u along a flat from its middle is at x = (s/2)·cos φ − u·sin φ and r² = (s/2)² + u².
  for (const phi of [30, 90, 150]) {
    const a = (phi * Math.PI) / 180;
    const bottom: Point[] = [];
    const top: Point[] = [];
    for (let i = 0; i <= STEPS; i++) {
      const u = (R / 2) * (2 * (i / STEPS) - 1);
      const x = s2 * Math.cos(a) - u * Math.sin(a);
      const r = Math.hypot(s2, u);
      bottom.push({ x, y: chamferDepth(nut, r) });
      top.push({ x, y: m - chamferDepth(nut, r, rcTop) });
    }
    edges.push(bottom, top);
    bottoms.push(...bottom);
    tops.push(...top);
  }
  if (col) {
    edges.push([
      { x: -col.radius, y: height - col.lip },
      { x: col.radius, y: height - col.lip },
    ]);
  }

  // Thread and countersinks, hidden. Each countersink runs from da on the face down to the
  // minor diameter; the major diameter line starts where it meets the countersink.
  const r1 = internalMinorDiameter(nut) / 2;
  const rd = nut.d / 2;
  const ra = drawValue(nut.da) / 2;
  const { bottomCountersink, topCountersink } = countersinks(type);
  const sinkDepth = (r: number) => (ra - r) * countersinkSlope;
  const start = (r: number) => (bottomCountersink ? sinkDepth(r) : 0);
  const end = (r: number) => (topCountersink ? m - sinkDepth(r) : m);
  const hidden: Polyline[] = [];
  for (const side of [1, -1]) {
    hidden.push(
      [
        { x: side * r1, y: start(r1) },
        { x: side * r1, y: end(r1) },
      ],
      [
        { x: side * rd, y: start(rd) },
        { x: side * rd, y: end(rd) },
      ],
    );
    if (bottomCountersink) {
      hidden.push([
        { x: side * ra, y: 0 },
        { x: side * r1, y: sinkDepth(r1) },
      ]);
    }
    if (topCountersink) {
      hidden.push([
        { x: side * ra, y: m },
        { x: side * r1, y: m - sinkDepth(r1) },
      ]);
    }
    if (col) {
      hidden.push([
        { x: side * r1, y: m },
        { x: side * col.insertRadius, y: m },
        { x: side * col.insertRadius, y: col.insertTop },
        { x: side * r1, y: col.insertTop },
        { x: side * r1, y: m },
      ]);
    }
  }

  return {
    outline,
    edges,
    hidden,
    chamferLines: { top: byX(tops), bottom: byX(bottoms) },
    ref: {
      cornerRadius: R,
      flatEdge: R / 2,
      chamferRadius: rc,
      cornerCut: cut,
      topCornerCut: topCut,
      topChamferRadius: rcTop,
      m,
      height,
      topHalf: col ? col.radius - col.lip : rc,
    },
  };
}
