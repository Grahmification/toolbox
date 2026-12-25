// Size and scale of the thread drawing, and where its dimensions go. In px, except where noted.

import { tolParts, type Dim } from '../../../lib/dims/dim';
import type { DimShape, Pt } from '../../../lib/drawing/Dimension.svelte';
import { estimateWidth, LABEL_GAP, type DimLabel } from '../../../lib/drawing/dimensionStyle';
import { formatNumber } from '../../../lib/format';
import type { ExternalLimits, InternalLimits } from '../limits';
import { triangleHeight, type BasicSizes, type ThreadForm } from '../profile';

/** Largest scale, px per pitch. */
const MAX_PITCH = 260;
/** Fewest and most pitches shown. Narrow drawings show fewer, so the tolerance bands stay visible. */
const MIN_PITCHES = 1.12;
const MAX_PITCHES = 2.4;
/** Solid material shown behind the nut's root and the screw's root. */
const NUT_BODY = 46;
const SCREW_BODY = 52;
/** Between the section and the labels beside it, with the tolerance bars in the middle. */
const LEAD = 14;
export const BAR_WIDTH = 6;
/** Room for labels to differ from their estimated width. */
const SLACK = 6;
/** Length of the root radius's arrow. */
const RADIUS_LEADER = 16;
/** Distance from the nut's root to the pitch dimension. */
const PITCH_ROW = 24;

export interface PlacedDim {
  readonly name: string;
  readonly label: DimLabel;
  readonly shape: DimShape;
}

/** Bar beside the section that spans a diameter's tolerance, at the same scale as the section. */
export interface ToleranceBar {
  /** Name of the dimension it belongs to. */
  readonly name: string;
  readonly part: 'screw' | 'nut';
  readonly x: number;
  readonly y: number;
  readonly height: number;
}

export interface Layout {
  readonly width: number;
  readonly height: number;
  /** Left and right edges of the section. */
  readonly left: number;
  readonly right: number;
  /** Left edge of the labels beside the section. The space before it is free. */
  readonly labelsLeft: number;
  /** Half the length of thread shown, mm. */
  readonly halfLength: number;
  /** Maps a point in the section, in mm, to px. */
  readonly toPx: (x: number, r: number) => Pt;
  readonly dims: readonly PlacedDim[];
  readonly bars: readonly ToleranceBar[];
}

/** A diameter to dimension, and where its features are along the thread, in pitches. */
interface Diameter {
  readonly symbol: string;
  readonly nom: number;
  readonly limits: { readonly min: number; readonly max?: number };
  /** Distance of the first feature from the middle, and between features. */
  readonly offset: number;
  readonly every: number;
}

const labelOf = (symbol: string, dim: Dim): DimLabel => ({ symbol, parts: tolParts(dim) });

const diameterLabel = ({ symbol, nom, limits: { min, max } }: Diameter) =>
  labelOf(symbol, max === undefined ? { nom, min } : { nom, min, max });

export function drawingLayout(
  form: ThreadForm,
  pitch: number,
  basic: BasicSizes,
  external: ExternalLimits,
  internal: InternalLimits,
  width: number,
): Layout {
  const screwDims: Diameter[] = [
    { symbol: 'd', nom: basic.major, limits: external.major, offset: 0.5, every: 1 },
    { symbol: 'd2', nom: basic.pitch, limits: external.pitch, offset: 0.25, every: 0.5 },
    { symbol: 'd3', nom: basic.externalMinor, limits: external.minor, offset: 0, every: 1 },
  ];
  const nutDims: Diameter[] = [
    { symbol: 'D', nom: basic.major, limits: internal.major, offset: 0.5, every: 1 },
    { symbol: 'D2', nom: basic.pitch, limits: internal.pitch, offset: 0.25, every: 0.5 },
    { symbol: 'D1', nom: basic.internalMinor, limits: internal.minor, offset: 0, every: 1 },
  ];

  const margin = (diameters: readonly Diameter[]) =>
    Math.max(...diameters.map((d) => estimateWidth(diameterLabel(d)))) + LEAD + LABEL_GAP + SLACK;
  // Screw on the left and nut on the right, like the tables below the drawing.
  const leftMargin = margin(screwDims);
  const rightMargin = margin(nutDims);
  const available = Math.max(80, width - leftMargin - rightMargin);
  const pitchPx = Math.min(MAX_PITCH, available / MIN_PITCHES);
  const pitches = Math.min(MAX_PITCHES, available / pitchPx);

  const scale = pitchPx / pitch;
  const length = pitches * pitchPx;
  const left = leftMargin + (available - length) / 2;
  const right = left + length;
  const centre = (left + right) / 2;
  const topRadius = internal.major.min / 2;
  const toPx = (x: number, r: number): Pt => ({
    x: centre + x * scale,
    y: NUT_BODY + (topRadius - r) * scale,
  });

  /** A level line from the feature nearest the edge of the section to that edge's label. */
  const level = (side: 1 | -1, diameter: Diameter): PlacedDim => {
    const { symbol, limits, offset, every } = diameter;
    const steps = Math.floor((pitches / 2 - offset) / every);
    const feature = side * (offset + steps * every) * pitch;
    // The middle of the tolerance, or the only limit.
    const at = (limits.min + (limits.max ?? limits.min)) / 2;
    return {
      name: symbol,
      label: diameterLabel(diameter),
      shape: {
        kind: 'level',
        from: toPx(feature, at / 2),
        to: side < 0 ? left - LEAD : right + LEAD,
      },
    };
  };

  /** Bars for the diameters on one side, leaving out any with a single limit. */
  const bars = (side: 1 | -1, diameters: readonly Diameter[]): ToleranceBar[] =>
    diameters.flatMap(({ symbol, limits: { min, max } }) => {
      if (max === undefined) return [];
      const x = (side < 0 ? left - LEAD / 2 : right + LEAD / 2) - BAR_WIDTH / 2;
      const top = toPx(0, max / 2).y;
      const part = side < 0 ? 'screw' : 'nut';
      return [{ name: symbol, part, x, y: top, height: toPx(0, min / 2).y - top }];
    });

  const rootLeft = toPx(-pitch / 2, topRadius);
  const rootRight = toPx(pitch / 2, topRadius);
  // The thread angle is measured in the nut's middle tooth, from the corner its flanks would meet at.
  const corner = toPx(0, basic.pitch / 2 - triangleHeight(form, pitch) / 2);
  const rootBottom = toPx(0, external.minor.min / 2);
  const half = (form.halfAngle * 180) / Math.PI;
  const radius = 0.6 * pitchPx;
  const leg = (side: 1 | -1): Pt => ({
    x: corner.x + side * radius * Math.sin(form.halfAngle),
    y: corner.y - radius * Math.cos(form.halfAngle),
  });

  return {
    width,
    height: rootBottom.y + SCREW_BODY,
    left,
    right,
    labelsLeft: left - leftMargin,
    halfLength: (pitches * pitch) / 2,
    toPx,
    bars: [...bars(-1, screwDims), ...bars(1, nutDims)],
    dims: [
      ...screwDims.map((d) => level(-1, d)),
      ...nutDims.map((d) => level(1, d)),
      {
        name: 'P',
        label: { symbol: 'P', parts: { main: formatNumber(pitch) } },
        shape: { kind: 'linear', dir: 'h', a: rootLeft, b: rootRight, at: rootLeft.y - PITCH_ROW },
      },
      {
        name: 'R',
        label: labelOf('R', external.rootRadius),
        shape: {
          kind: 'leader',
          at: rootBottom,
          to: { x: rootBottom.x, y: rootBottom.y + RADIUS_LEADER },
        },
      },
      {
        name: 'angle',
        label: { parts: { main: `${formatNumber(2 * half)}°` } },
        shape: {
          kind: 'angle',
          center: corner,
          radius,
          from: 90 - half,
          to: 90 + half,
          a: leg(1),
          b: leg(-1),
        },
      },
    ],
  };
}
