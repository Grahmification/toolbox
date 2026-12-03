// Pixel layout of the nut drawing. The views draw the nut at `scale` px per mm, but labels,
// arrows and the spacing between dimensions stay a constant size in px (see
// lib/drawing/dimensionStyle.ts). This file works out the room each view needs around the nut for
// its dimensions, and the scale that fits both views in the available width. Nuts vary little
// in proportion, so one scale always works: there's no cut and no special case for long parts.

import { drawValue, tolParts } from '../../../lib/dims/dim';
import {
  ARROW,
  estimateWidth,
  FIRST_ROW,
  LABEL_DEPTH,
  ROW,
  verticalDim,
  type DimLabel,
} from '../../../lib/drawing/dimensionStyle';
import { largestScale, type Pads } from '../../../lib/drawing/fit';
import type { NutSize } from '../data';
import { cornerRadius, hexHeight, totalHeight } from './geometry';

export type { Pads };

/** Spare space at the edge of each view, px. */
export const EDGE = 6;
/** Least space between a dimension's label and the next dimension line out, px. */
const LABEL_SPACE = 8;

export function nutLabels(nut: NutSize) {
  return {
    s: { symbol: 's', parts: tolParts(nut.s) },
    e: { symbol: 'e', parts: tolParts(nut.e) },
    m: { symbol: 'm', parts: tolParts(nut.m) },
    h: nut.h ? { symbol: 'h', parts: tolParts(nut.h) } : undefined,
  } satisfies Record<string, DimLabel | undefined>;
}

// ---------------------------------------------------------------------------------------------
// Top view: e above the hex, s on the left
// ---------------------------------------------------------------------------------------------

/** Placement of the top view's s dimension, measured from the left corner. */
export function topFlatsDim(nut: NutSize, scale: number) {
  return verticalDim(nutLabels(nut).s, drawValue(nut.s) * scale);
}

/** Room the top view needs around the hex, px. */
export function topPads(nut: NutSize, scale: number): Pads {
  const R = cornerRadius(nut) * scale;
  // e is centred on the hex and its label can be wider than it.
  const overhang = Math.max(0, estimateWidth(nutLabels(nut).e) / 2 - R);
  const s = topFlatsDim(nut, scale);
  return {
    top: FIRST_ROW + LABEL_DEPTH + EDGE,
    right: overhang + EDGE,
    bottom: EDGE,
    left: Math.max(s.offset + s.far, overhang) + EDGE,
  };
}

// ---------------------------------------------------------------------------------------------
// Side view: m, then h further out for the nylon-insert nut, on the right
// ---------------------------------------------------------------------------------------------

/**
 * Distances from the right corner to the m and h dimension lines, px, and how far the outer
 * one's label reaches beyond its line. h clears m's label, or is a row out, whichever is more.
 */
export function sideDims(nut: NutSize, scale: number) {
  const labels = nutLabels(nut);
  const m = verticalDim(labels.m, hexHeight(nut) * scale);
  if (!labels.h) return { m: m.offset, h: null, reach: m.offset + m.far };
  const h = verticalDim(labels.h, totalHeight(nut) * scale);
  const hOffset = Math.max(m.offset + m.far + LABEL_SPACE + h.near, m.offset + ROW);
  return { m: m.offset, h: hOffset, reach: hOffset + h.far };
}

/** Room the side view needs around the nut, px. */
export function sidePads(nut: NutSize, scale: number): Pads {
  // Short vertical dimensions have their arrows outside, past the top and bottom.
  const ends = ARROW + 8 + EDGE;
  return { top: ends, right: sideDims(nut, scale).reach + EDGE, bottom: ends, left: EDGE };
}

// ---------------------------------------------------------------------------------------------
// Both views
// ---------------------------------------------------------------------------------------------

export interface LayoutOptions {
  /** Below this width the views are stacked instead of side by side, px. */
  readonly stackBelow?: number;
  /** Space between the views, px. */
  readonly gap?: number;
  /** Largest width across corners on screen, so small nuts aren't drawn huge, px. */
  readonly maxWidth?: number;
}

export interface DrawingLayout {
  /** px per mm, the same in both views. */
  readonly scale: number;
  readonly stacked: boolean;
  readonly top: Pads;
  readonly side: Pads;
}

/**
 * Picks the scale and padding for both views to fit `width` px. Side by side, the views get extra
 * padding above or below so the middle of the nut is level in both and they're the same height.
 */
export function drawingLayout(
  nut: NutSize,
  width: number,
  { stackBelow = 640, gap = 24, maxWidth = 200 }: LayoutOptions = {},
): DrawingLayout {
  const across = 2 * cornerRadius(nut);
  const stacked = width < stackBelow;
  const viewWidth = (pads: Pads, scale: number) => pads.left + across * scale + pads.right;
  const topWidth = (s: number) => viewWidth(topPads(nut, s), s);
  const sideWidth = (s: number) => viewWidth(sidePads(nut, s), s);
  const fits = (s: number) =>
    stacked
      ? Math.max(topWidth(s), sideWidth(s)) <= width
      : topWidth(s) + gap + sideWidth(s) <= width;
  const scale = Math.min(largestScale(fits), maxWidth / across);

  let top = topPads(nut, scale);
  let side = sidePads(nut, scale);
  if (!stacked) {
    // Half heights of the nut in each view, px.
    const topHalf = (drawValue(nut.s) / 2) * scale;
    const sideHalf = (totalHeight(nut) / 2) * scale;
    const above = Math.max(top.top + topHalf, side.top + sideHalf);
    const below = Math.max(top.bottom + topHalf, side.bottom + sideHalf);
    top = { ...top, top: above - topHalf, bottom: below - topHalf };
    side = { ...side, top: above - sideHalf, bottom: below - sideHalf };
  }
  return { scale, stacked, top, side };
}
