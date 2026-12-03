// Pixel layout of the screw drawing. The views draw the screw at `scale` px per mm, but labels,
// arrows and the spacing between dimensions stay a constant size in px. This file works out the
// room each view needs around the screw for its dimensions, and the scale that fits both views
// in the available width. The views use the same constants to place the dimensions.

import {
  buttonDome,
  capChamfer,
  drawValue,
  lengthTolerance,
  plainRun,
  type Run,
  threadLength,
  threadLabel,
  tolParts,
  type TolParts,
} from './calc';
import type { ScrewSize, ScrewType } from './data';

/** Label font size, px. */
export const FONT = 12;
/** Font size of stacked deviations and subscripts, px. */
export const SMALL_FONT = 9;
/** How far a label reaches above its baseline (the upper deviation), px. */
export const ASCENT = 13;
/** How far a label reaches below its baseline (the lower deviation), px. */
export const DESCENT = 4;
/** Space between a dimension line and its label, px. */
export const LABEL_GAP = 3;
/** Depth a label takes beside its dimension line. */
export const LABEL_DEPTH = LABEL_GAP + ASCENT + DESCENT;
/** Distance from the drawing to the first dimension line, px. */
export const FIRST_ROW = 14;
/** Distance between rows of dimension lines, px. */
export const ROW = 28;
/** Spare space at the edge of each view, px. */
export const EDGE = 6;
/** Arrowhead length and half-width, px. */
export const ARROW = 7;
export const ARROW_HALF_WIDTH = 2.5;
/** Gap between a feature and its extension line, and how far the line runs past the arrow, px. */
export const EXT_GAP = 2;
export const EXT_OVER = 3;
/** How far the countersink angle's arc lies outside the head edge, px. */
export const ANGLE_CLEARANCE = 24;

/** A dimension label: an optional symbol (`dk` is drawn as d with subscript k) and its value. */
export interface DimLabel {
  readonly symbol?: string;
  readonly parts: TolParts;
}

/** Rough widths of a label's pieces in px, before the browser can measure them. */
export function estimateWidths(label: DimLabel): { symbol: number; main: number; dev: number } {
  const chars = (text: string | undefined, size: number) => (text ?? '').length * size * 0.58;
  const { symbol } = label;
  return {
    symbol: symbol ? chars(symbol[0], FONT) + chars(symbol.slice(1), SMALL_FONT) : 0,
    main: chars(label.parts.main, FONT),
    dev: Math.max(chars(label.parts.upper, SMALL_FONT), chars(label.parts.lower, SMALL_FONT)),
  };
}

/** Space between a label's symbol and value, and between the value and its deviations, px. */
export const SYMBOL_SPACE = 4;
export const DEV_SPACE = 2;

/** Total width of a label from the piece widths. */
export function labelWidth(widths: { symbol: number; main: number; dev: number }): number {
  return (
    (widths.symbol ? widths.symbol + SYMBOL_SPACE : 0) +
    widths.main +
    (widths.dev ? DEV_SPACE + widths.dev : 0)
  );
}

const estimateWidth = (label: DimLabel) => labelWidth(estimateWidths(label));

/** Space between a label and the ends of the gap it sits in, px. */
export const TEXT_PAD = 3;
/** Least space between a vertical dimension's label and the drawing, px. */
const LABEL_CLEARANCE = 8;

/**
 * Whether a label of `size` px (its extent along the line) fits in a gap in a dimension line
 * `span` px long, with arrows inside. Otherwise the label goes beside the line.
 */
export function fitsInLine(span: number, size: number): boolean {
  return span >= size + 2 * TEXT_PAD + 2 * ARROW + 4;
}

/** Whether a short dimension's arrows fit inside its extension lines. */
export const arrowsInside = (span: number) => span >= 2 * ARROW + 4;

/** Length of the line beyond the end arrow before an end label, px. */
const END_TAIL = 6;

/** Line beyond the end of a dimension, up to an end label: past the outside arrow if any, px. */
export const endTail = (span: number) => (arrowsInside(span) ? END_TAIL : ARROW + END_TAIL);

/**
 * How far a horizontal dimension's label reaches past its right end, when it doesn't fit in the
 * line and is set beyond the right arrow (`labelSide: 'end'`), px. 0 if it fits in the line.
 */
export function endLabelReach(span: number, labelW: number): number {
  if (fitsInLine(span, labelW)) return 0;
  return endTail(span) + TEXT_PAD + labelW;
}

/**
 * Placement of a vertical dimension whose features span `span` px. Text is always horizontal
 * (ANSI style), so the line has to sit far enough out to clear it:
 * - `offset`: distance from the drawing to the dimension line;
 * - `near` / `far`: how far the label reaches from the line towards / away from the drawing.
 */
export function verticalDim(label: DimLabel, span: number) {
  const w = estimateWidth(label);
  if (fitsInLine(span, ASCENT + DESCENT)) {
    return { offset: Math.max(FIRST_ROW, LABEL_CLEARANCE + w / 2), near: w / 2, far: w / 2 };
  }
  return { offset: FIRST_ROW, near: 0, far: LABEL_GAP + w };
}

// ---------------------------------------------------------------------------------------------
// Labels, shared by the views and the layout
// ---------------------------------------------------------------------------------------------

export function screwLabels(type: ScrewType, screw: ScrewSize, l: number) {
  return {
    l: { symbol: 'l', parts: tolParts(lengthTolerance(l)) },
    k: { symbol: 'k', parts: tolParts(screw.k) },
    b: { symbol: 'b', parts: { main: `${screw.b}` } },
    d: { parts: { main: threadLabel(screw) } },
    dk: { symbol: 'dk', parts: tolParts(screw.dk) },
    t: { symbol: 't', parts: tolParts(screw.t) },
    s: { symbol: 's', parts: tolParts(screw.s) },
    e: { symbol: 'e', parts: tolParts(screw.e) },
    angle: angleLabel(type, screw),
  } satisfies Record<string, DimLabel | undefined>;
}

/** The countersink angle's label, or undefined for heads without one. */
function angleLabel(type: ScrewType, screw: ScrewSize): DimLabel | undefined {
  return type === 'din7991' && screw.angle ? { parts: tolParts(screw.angle, '°') } : undefined;
}

// ---------------------------------------------------------------------------------------------
// Front view
// ---------------------------------------------------------------------------------------------

/**
 * Distance from the axis to where the flat head top ends, in mm: where the k and t extension
 * lines leave the head top (x = 0).
 */
export function headTopEdge(type: ScrewType, screw: ScrewSize): number {
  const rk = drawValue(screw.dk) / 2;
  switch (type) {
    case 'iso4762':
      return rk - capChamfer(screw);
    case 'din7991':
      return rk;
    case 'iso7380-1':
      return buttonDome(screw).flatRadius;
  }
}

/**
 * Countersink angle arc: centred on the cone's apex on the axis (`apexX`, mm), with a radius in
 * px that puts it just outside the head edge.
 */
export function angleArc(screw: ScrewSize, scale: number) {
  const rk = drawValue(screw.dk) / 2;
  const c = drawValue(screw.c ?? { nom: 0 });
  return { apexX: c + rk, radius: rk * Math.SQRT2 * scale + ANGLE_CLEARANCE };
}

/** Left end of the countersink angle's label, px from the head top (negative), or 0. */
function angleLeft(type: ScrewType, screw: ScrewSize, scale: number): number {
  const angle = angleLabel(type, screw);
  if (!angle) return 0;
  const arc = angleArc(screw, scale);
  return arc.apexX * scale - arc.radius - LABEL_GAP - estimateWidth(angle);
}

/** Span of the front view's thread dimension, px. */
export const threadSpan = (screw: ScrewSize, scale: number) => screw.d * scale;

export interface Pads {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/**
 * Room k's label needs past the bearing face when it's set beyond k's end arrow, px: it has to
 * end before b's extension line at the thread end. 0 if the label fits in k's line.
 */
function kLabelNeed(type: ScrewType, screw: ScrewSize, l: number, scale: number): number {
  const k = drawValue(screw.k);
  const reach = endLabelReach(k * scale, estimateWidth(screwLabels(type, screw, l).k));
  return reach === 0 ? 0 : reach + TEXT_PAD;
}

/**
 * How far k's label runs past b's extension line, px; zero or less if it's clear (or there's
 * no b).
 */
export function kLabelOverrun(
  type: ScrewType,
  screw: ScrewSize,
  l: number,
  scale: number,
  cut: Run | null,
): number {
  const b = threadLength(screw, l);
  const need = kLabelNeed(type, screw, l, scale);
  if (b === null || need === 0) return 0;
  const k = drawValue(screw.k);
  const tip = type === 'din7991' ? l : k + l;
  return need - (cutX(tip - b, scale, cut) - cutX(k, scale, cut));
}

/** Room the front view needs around the screw, px. */
export function frontPads(type: ScrewType, screw: ScrewSize, scale: number): Pads {
  const d = verticalDim({ parts: { main: threadLabel(screw) } }, threadSpan(screw, scale));
  return {
    top: FIRST_ROW + ROW + LABEL_DEPTH + EDGE,
    right: d.offset + d.far + EDGE,
    bottom: FIRST_ROW + LABEL_DEPTH + EDGE,
    // k and t can have outside arrows, with the line running past the head top.
    left: Math.max(ARROW + 8, -angleLeft(type, screw, scale)) + EDGE,
  };
}

// ---------------------------------------------------------------------------------------------
// Top view
// ---------------------------------------------------------------------------------------------

/** Room the top view needs around the head, px. */
export function topPads(screw: ScrewSize, scale: number): Pads {
  const rk = (drawValue(screw.dk) / 2) * scale;
  // dk (below) and e (above) are centred on the head and can be wider than it.
  const widest = Math.max(
    estimateWidth({ symbol: 'dk', parts: tolParts(screw.dk) }),
    estimateWidth({ symbol: 'e', parts: tolParts(screw.e) }),
  );
  const overhang = widest / 2 - rk;
  const s = topSocketDim(screw, scale);
  return {
    top: FIRST_ROW + LABEL_DEPTH + EDGE,
    right: Math.max(0, overhang) + EDGE,
    bottom: FIRST_ROW + LABEL_DEPTH + EDGE,
    left: Math.max(s.offset + s.far, overhang) + EDGE,
  };
}

/** Placement of the top view's s dimension, measured from the head edge. */
export function topSocketDim(screw: ScrewSize, scale: number) {
  return verticalDim({ symbol: 's', parts: tolParts(screw.s) }, drawValue(screw.s) * scale);
}

// ---------------------------------------------------------------------------------------------
// Both views
// ---------------------------------------------------------------------------------------------

export interface LayoutOptions {
  /** Below this width the views are stacked instead of side by side, px. */
  readonly stackBelow?: number;
  /** Space between the views, px. */
  readonly gap?: number;
  /** Largest head diameter on screen, so short screws aren't drawn huge, px. */
  readonly maxHead?: number;
}

export interface DrawingLayout {
  /** px per mm, the same in both views. */
  readonly scale: number;
  readonly stacked: boolean;
  readonly front: Pads;
  readonly top: Pads;
  /** Piece cut out of the front view to shorten a long screw (mm), or null. */
  readonly cut: Run | null;
}

/** A long screw is drawn shortened if its head would otherwise be smaller than this, px. */
export const MIN_HEAD = 64;
/** Space between the two pieces of a shortened screw, px. */
export const CUT_GAP = 10;
/** Least length left on either side of the cut, px. */
const CUT_MARGIN = 14;
/** A cut must remove at least this much, or it isn't worth drawing, px. */
const MIN_CUT = 30;

/** Front view x (mm from the head top) to px from the head top, skipping the cut. */
export function cutX(x: number, scale: number, cut: Run | null): number {
  if (!cut || x <= cut.from) return x * scale;
  if (x >= cut.to) return (x - (cut.to - cut.from)) * scale + CUT_GAP;
  return cut.from * scale + CUT_GAP / 2;
}

/** Largest scale in [lo, hi] for which `fits(scale)` holds, assuming it holds below some limit. */
function largestScale(fits: (scale: number) => boolean, lo = 0.05, hi = 1000): number {
  if (!fits(lo)) return lo;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Picks the scale and padding for both views to fit `width` px. Side by side the views share
 * their top and bottom padding, so their axes line up. If the head would come out smaller than
 * MIN_HEAD, a piece is cut out of the longest plain stretch of the screw (see `plainRun`), just
 * enough to draw the head at MIN_HEAD, or as large as the cut allows.
 */
export function drawingLayout(
  type: ScrewType,
  screw: ScrewSize,
  l: number,
  width: number,
  { stackBelow = 640, gap = 24, maxHead = 220 }: LayoutOptions = {},
): DrawingLayout {
  const dk = drawValue(screw.dk);
  const tip = type === 'din7991' ? l : drawValue(screw.k) + l;
  const topWidth = (s: number) => {
    const p = topPads(screw, s);
    return p.left + dk * s + p.right;
  };
  const stacked = width < stackBelow;
  /** Width left for the front view's pads and screw, px. */
  const frontRoom = (s: number) => (stacked ? width : width - gap - topWidth(s));
  const frontPadsWidth = (s: number) => {
    const p = frontPads(type, screw, s);
    return p.left + p.right;
  };
  const fits = (s: number, removed = 0) =>
    topWidth(s) <= width &&
    frontPadsWidth(s) + (tip - removed) * s + (removed > 0 ? CUT_GAP : 0) <= frontRoom(s);
  let scale = Math.min(largestScale(fits), maxHead / dk);

  let cut: Run | null = null;
  if (dk * scale < MIN_HEAD) {
    const run = plainRun(type, screw, l);
    // Cutting the shank leaves room before the thread end for k's label.
    const threadEnd = run.to === tip - (threadLength(screw, l) ?? -1);
    const maxRemoved = (s: number) => {
      let max = run.to - run.from - (2 * CUT_MARGIN) / s;
      if (threadEnd) {
        const k = drawValue(screw.k);
        max = Math.min(max, run.to - k - (kLabelNeed(type, screw, l, s) - CUT_GAP) / s);
      }
      return Math.max(0, max);
    };
    const target = Math.min(
      largestScale((s) => fits(s, maxRemoved(s))),
      MIN_HEAD / dk,
      maxHead / dk,
    );
    // Least removal that fits at the target scale.
    const removed = Math.min(
      maxRemoved(target),
      Math.max(0, tip - (frontRoom(target) - frontPadsWidth(target) - CUT_GAP) / target),
    );
    if (target > scale && removed * target >= MIN_CUT) {
      scale = target;
      const from = run.from + (run.to - run.from - removed) / 2;
      cut = { from, to: from + removed };
    }
  }

  const front = frontPads(type, screw, scale);
  const top = topPads(screw, scale);
  const shared = { top: Math.max(front.top, top.top), bottom: Math.max(front.bottom, top.bottom) };
  return {
    scale,
    stacked,
    front: { ...front, ...shared },
    top: { ...top, ...shared },
    cut,
  };
}
