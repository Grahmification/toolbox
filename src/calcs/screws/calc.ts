// Pure calculations for the screw drawing: thread length, length tolerance, tolerance labels and
// the drawing geometry. All values in mm (see data/types.ts), angles in degrees.

import { formatNumber } from '../../lib/format';
import type { Dim, ScrewSize, ScrewType } from './data';

// ---------------------------------------------------------------------------------------------
// Dimensions and tolerances
// ---------------------------------------------------------------------------------------------

/** The value to draw a dimension at: the nominal, else the max, else the min. */
export function drawValue(dim: Dim): number {
  const value = dim.nom ?? dim.max ?? dim.min;
  if (value === undefined) throw new Error('Dimension has no values');
  return value;
}

/**
 * Thread length for nominal length `l`, measured from the tip, or null if the screw is threaded
 * right up to the head.
 */
export function threadLength(screw: ScrewSize, l: number): number | null {
  return l <= screw.fullThreadMaxL ? null : screw.b;
}

/** IT15 tolerance grade in µm, by nominal size range "over … up to and including". */
const IT15: readonly (readonly [upTo: number, um: number])[] = [
  [3, 400],
  [6, 480],
  [10, 580],
  [18, 700],
  [30, 840],
  [50, 1000],
  [80, 1200],
  [120, 1400],
  [180, 1600],
  [250, 1850],
];

/** Rounds to the nearest µm, which removes floating-point noise from mm values. */
const roundUm = (mm: number) => Math.round(mm * 1000) / 1000;

/**
 * Length tolerance for nominal length `l`: js15 (±IT15/2), which ISO 4759-1 product grade A
 * specifies for all three screw types.
 */
export function lengthTolerance(l: number): Dim {
  const grade = IT15.find(([upTo]) => l <= upTo);
  if (!(l > 0) || !grade) throw new RangeError(`No IT15 grade for length ${l}`);
  const half = grade[1] / 2000;
  return { nom: l, min: roundUm(l - half), max: roundUm(l + half) };
}

/** How a dimension's tolerance is written. Deviations are relative to `nom`. */
export type Tolerance =
  | { readonly kind: 'nominal'; readonly nom: number }
  | { readonly kind: 'limit'; readonly which: 'min' | 'max'; readonly value: number }
  | { readonly kind: 'symmetric'; readonly nom: number; readonly dev: number }
  | {
      readonly kind: 'deviations';
      readonly nom: number;
      readonly upper: number;
      readonly lower: number;
    };

/**
 * Picks how to write a dimension's tolerance:
 * - no limits: the nominal alone;
 * - one limit: that limit alone (`min 3`), even if there's a nominal;
 * - both limits: deviations from the nominal, or from the max if there's no nominal
 *   (`10 0/−0.22`). The nominal can lie outside the limits: socket widths are toleranced like
 *   holes, so both deviations can be positive (`5 +0.14/+0.02`).
 */
export function tolerance(dim: Dim): Tolerance {
  const { nom, min, max } = dim;
  if (min === undefined && max === undefined) {
    if (nom === undefined) throw new Error('Dimension has no values');
    return { kind: 'nominal', nom };
  }
  if (min === undefined || max === undefined) {
    return min === undefined
      ? { kind: 'limit', which: 'max', value: max as number }
      : { kind: 'limit', which: 'min', value: min };
  }
  const base = nom ?? max;
  const upper = roundUm(max - base);
  const lower = roundUm(min - base);
  if (upper === 0 && lower === 0) return { kind: 'nominal', nom: base };
  if (upper === -lower) return { kind: 'symmetric', nom: base, dev: upper };
  return { kind: 'deviations', nom: base, upper, lower };
}

/**
 * Formats a dimension with its tolerance on one line, upper deviation first: `10 0/−0.22`,
 * `20 ±0.42`, `5 +0.14/+0.02`, `min 3`. `unit` (e.g. `°`) follows the value and every non-zero
 * deviation.
 */
export function formatTol(dim: Dim, unit = ''): string {
  const { main, upper, lower } = tolParts(dim, unit);
  return upper === undefined ? main : `${main} ${upper}/${lower}`;
}

/**
 * A dimension's label split for drawing: `main` on the line, and for unequal deviations the
 * `upper` and `lower` deviations to stack after it. Symmetric and single-limit tolerances fit
 * in `main` (`20 ±0.42`, `min 3`).
 */
export interface TolParts {
  readonly main: string;
  readonly upper?: string;
  readonly lower?: string;
}

export function tolParts(dim: Dim, unit = ''): TolParts {
  const num = (v: number) => formatNumber(v) + unit;
  const dev = (v: number) => (v === 0 ? '0' : formatNumber(v, { sign: true }) + unit);
  const tol = tolerance(dim);
  switch (tol.kind) {
    case 'nominal':
      return { main: num(tol.nom) };
    case 'limit':
      return { main: `${tol.which} ${num(tol.value)}` };
    case 'symmetric':
      return { main: `${num(tol.nom)} ±${num(tol.dev)}` };
    case 'deviations':
      return { main: num(tol.nom), upper: dev(tol.upper), lower: dev(tol.lower) };
  }
}

/** Thread designation with tolerance class, e.g. `M6 – 6g`. */
export function threadLabel(screw: ScrewSize): string {
  return `${screw.size} – 6g`;
}

// ---------------------------------------------------------------------------------------------
// Drawing geometry
// ---------------------------------------------------------------------------------------------
//
// Front view: x runs along the screw axis from the top of the head (x = 0) to the tip, y is the
// distance from the axis (positive up). Top view: centred on the axis, looking at the head.

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A straight line between two points. */
export type Segment = readonly [Point, Point];

/** Approximate minor diameter of an external metric thread, as usually drawn: d − 1.22687·P. */
export function minorDiameter(screw: ScrewSize): number {
  return screw.d - 1.22687 * screw.pitch;
}

/**
 * Top edge chamfer of a cap head. The standard only says the edge is chamfered or rounded,
 * so this is a size that looks right in the drawing.
 */
export function capChamfer(screw: ScrewSize): number {
  return 0.06 * drawValue(screw.dk);
}

/** Number of straight pieces used to draw arcs. */
const ARC_STEPS = 24;

/**
 * Button head dome. The dome has radius rf and its apex at the top of the head. If that dome
 * would be taller than k at the head diameter, it's lowered to meet the head edge at the
 * bearing face instead, and the top is cut flat at x = 0.
 */
export interface Dome {
  /** Dome radius. */
  readonly radius: number;
  /** x of the dome centre (on the axis). */
  readonly cx: number;
  /** Radius of the flat on top of the head; 0 if the dome reaches the axis. */
  readonly flatRadius: number;
  /** x where the dome meets the head edge (the cylindrical edge runs from here to k). */
  readonly edgeX: number;
}

export function buttonDome(screw: ScrewSize): Dome {
  const rk = drawValue(screw.dk) / 2;
  const k = drawValue(screw.k);
  // A radius below rk can't span the head; use a hemisphere then.
  const radius = Math.max(drawValue(screw.rf ?? { nom: rk }), rk);
  const rise = radius - Math.sqrt(radius ** 2 - rk ** 2);
  if (rise <= k) return { radius, cx: radius, flatRadius: 0, edgeX: rise };
  const cx = k + Math.sqrt(radius ** 2 - rk ** 2);
  return { radius, cx, flatRadius: Math.sqrt(radius ** 2 - cx ** 2), edgeX: k };
}

/** x of the head's top surface at distance y from the axis. */
function headSurfaceX(type: ScrewType, screw: ScrewSize, y: number): number {
  if (type !== 'iso7380-1') return 0;
  const dome = buttonDome(screw);
  if (y <= dome.flatRadius) return 0;
  return dome.cx - Math.sqrt(dome.radius ** 2 - y ** 2);
}

/** Upper half of the head profile, from the top (at or near the axis) to the head edge. */
function headProfile(type: ScrewType, screw: ScrewSize): Point[] {
  const rk = drawValue(screw.dk) / 2;
  const k = drawValue(screw.k);
  switch (type) {
    case 'iso4762': {
      const ch = capChamfer(screw);
      return [
        { x: 0, y: rk - ch },
        { x: ch, y: rk },
        { x: k, y: rk },
      ];
    }
    case 'din7991': {
      // Cylindrical edge of height c, then the cone. k = (dk − d)/2 + c makes the cone 90°.
      const c = drawValue(screw.c ?? { nom: 0 });
      return [
        { x: 0, y: rk },
        { x: c, y: rk },
      ];
    }
    case 'iso7380-1': {
      const dome = buttonDome(screw);
      const points: Point[] = [];
      for (let i = 0; i <= ARC_STEPS; i++) {
        const y = dome.flatRadius + ((rk - dome.flatRadius) * i) / ARC_STEPS;
        points.push({ x: headSurfaceX(type, screw, y), y });
      }
      if (dome.edgeX < k) points.push({ x: k, y: rk });
      return points;
    }
  }
}

/** Fillet under a cap or button head, from the bearing face down to the shank. */
function fillet(k: number, rd: number, r: number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= ARC_STEPS / 4; i++) {
    const a = Math.PI + (Math.PI / 2) * (i / (ARC_STEPS / 4));
    points.push({ x: k + r + r * Math.cos(a), y: rd + r + r * Math.sin(a) });
  }
  return points;
}

export interface FrontGeometry {
  /** Closed outline of the whole screw (visible, thick). */
  readonly outline: readonly Point[];
  /** Other visible edges (thick): head edges, thread end, tip chamfer edge. */
  readonly edges: readonly Segment[];
  /** Thread minor diameter (thin), upper and lower. */
  readonly thread: readonly Segment[];
  /** Hex socket, hidden (dashed): upper and lower sides with the drill-point bottom. */
  readonly socket: readonly (readonly Point[])[];
  /** Key positions for dimensions. */
  readonly ref: {
    /** Bearing face: where l is measured from on cap and button heads. */
    readonly headBottom: number;
    /** Where l is measured from: the bearing face, or the top of a countersunk head. */
    readonly lStart: number;
    readonly tip: number;
    /** x of the thread end, or null if threaded to the head. */
    readonly threadEnd: number | null;
    /** Thread length (from the tip), or null if threaded to the head. */
    readonly b: number | null;
    readonly headRadius: number;
    readonly majorRadius: number;
    readonly minorRadius: number;
    readonly socketHalfWidth: number;
    /** x of the socket depth t (measured from the top of the head). */
    readonly socketDepth: number;
  };
}

export function frontGeometry(type: ScrewType, screw: ScrewSize, l: number): FrontGeometry {
  const k = drawValue(screw.k);
  const rk = drawValue(screw.dk) / 2;
  const rd = screw.d / 2;
  const r1 = minorDiameter(screw) / 2;
  const countersunk = type === 'din7991';

  const lStart = countersunk ? 0 : k;
  const tip = lStart + l;
  const chamfer = rd - r1; // 45° tip chamfer down to the minor diameter
  const b = threadLength(screw, l);
  const threadEnd = b === null ? null : tip - b;
  if (tip - chamfer <= k) throw new RangeError(`Length ${l} is too short to draw`);

  // Upper half from the head top to the tip, mirrored for the lower half.
  const upper: Point[] = [...headProfile(type, screw)];
  if (countersunk) upper.push({ x: k, y: rd });
  else upper.push(...fillet(k, rd, drawValue(screw.r)));
  upper.push({ x: tip - chamfer, y: rd }, { x: tip, y: r1 });
  const lower = upper
    .filter((p) => p.y > 0)
    .map((p) => ({ x: p.x, y: -p.y }))
    .reverse();
  const outline = [...upper, ...lower];

  const across = (x: number, y: number): Segment => [
    { x, y },
    { x, y: -y },
  ];
  const edges: Segment[] = [across(tip - chamfer, rd)];
  if (type === 'iso4762') edges.push(across(capChamfer(screw), rk));
  if (countersunk) edges.push(across(drawValue(screw.c ?? { nom: 0 }), rk), across(k, rd));
  if (type === 'iso7380-1') {
    const dome = buttonDome(screw);
    if (dome.edgeX < k) edges.push(across(dome.edgeX, rk));
  }
  if (threadEnd !== null) edges.push(across(threadEnd, rd));

  const threadStart = threadEnd ?? (countersunk ? k : k + drawValue(screw.r));
  const thread: Segment[] = [1, -1].map((side) => [
    { x: threadStart, y: side * r1 },
    { x: tip, y: side * r1 },
  ]);

  // Hex with flats at the top and bottom of the top view, so the front view sees the width s.
  const hs = drawValue(screw.s) / 2;
  const t = drawValue(screw.t);
  const pointDepth = hs * Math.tan(Math.PI / 6); // 120° drill point
  const top = headSurfaceX(type, screw, hs);
  const socket = [1, -1].map((side) => [
    { x: top, y: side * hs },
    { x: t, y: side * hs },
    { x: t + pointDepth, y: 0 },
  ]);

  return {
    outline,
    edges,
    thread,
    socket,
    ref: {
      headBottom: k,
      lStart,
      tip,
      threadEnd,
      b,
      headRadius: rk,
      majorRadius: rd,
      minorRadius: r1,
      socketHalfWidth: hs,
      socketDepth: t,
    },
  };
}

/** A stretch along the screw axis, mm from the head top. */
export interface Run {
  readonly from: number;
  readonly to: number;
}

/**
 * Longest stretch of the front view that is a plain cylinder with no edges across it: the
 * unthreaded shank, or the thread between its end and the tip chamfer. A long screw can be
 * drawn shortened by cutting a piece out of it.
 */
export function plainRun(type: ScrewType, screw: ScrewSize, l: number): Run {
  const { ref } = frontGeometry(type, screw, l);
  const headEnd = ref.headBottom + (type === 'din7991' ? 0 : drawValue(screw.r));
  const tipStart = ref.tip - (ref.majorRadius - ref.minorRadius);
  const runs: Run[] =
    ref.threadEnd === null
      ? [{ from: headEnd, to: tipStart }]
      : [
          { from: headEnd, to: ref.threadEnd },
          { from: ref.threadEnd, to: tipStart },
        ];
  return runs.reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a));
}

export interface TopGeometry {
  /** Head outline radius (visible). */
  readonly headRadius: number;
  /** Other visible circles on the head: the cap chamfer edge or the button head's flat. */
  readonly circles: readonly number[];
  /** Hex socket outline, flats at the top and bottom. */
  readonly hex: readonly Point[];
  /** Half the socket width across flats (vertical extent of the hex). */
  readonly socketHalfWidth: number;
  /** Half the theoretical width across corners (horizontal extent of the hex). */
  readonly cornerRadius: number;
}

export function topGeometry(type: ScrewType, screw: ScrewSize): TopGeometry {
  const rk = drawValue(screw.dk) / 2;
  const hs = drawValue(screw.s) / 2;
  const cornerRadius = hs / Math.cos(Math.PI / 6);
  const hex = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return { x: cornerRadius * Math.cos(a), y: cornerRadius * Math.sin(a) };
  });

  const circles: number[] = [];
  if (type === 'iso4762') circles.push(rk - capChamfer(screw));
  if (type === 'iso7380-1') {
    const dome = buttonDome(screw);
    if (dome.flatRadius > cornerRadius) circles.push(dome.flatRadius);
  }
  return { headRadius: rk, circles, hex, socketHalfWidth: hs, cornerRadius };
}

/**
 * Radius of the front view outline at `x` (mm from the head top), from its upper half. Used to
 * shade each slice of the body as a cylinder of its own radius. 0 outside the screw.
 */
export function outlineRadius(outline: readonly Point[], x: number): number {
  const lowerStart = outline.findIndex((p) => p.y < 0);
  const upper = lowerStart < 0 ? outline : outline.slice(0, lowerStart);
  let r = 0;
  for (let i = 0; i + 1 < upper.length; i++) {
    const a = upper[i]!;
    const b = upper[i + 1]!;
    if (x < Math.min(a.x, b.x) || x > Math.max(a.x, b.x)) continue;
    // A vertical step counts at its higher end.
    const y = a.x === b.x ? Math.max(a.y, b.y) : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
    r = Math.max(r, y);
  }
  return r;
}
