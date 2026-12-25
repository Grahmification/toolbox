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
const MIN_PITCHES = 1.2;
const MAX_PITCHES = 2.4;
/** Solid material shown behind the nut's root and the screw's root. */
const NUT_BODY = 46;
const SCREW_BODY = 34;
/** Between the section and the labels beside it. */
const LEAD = 10;
/** Room for labels to differ from their estimated width. */
const SLACK = 6;
/** Distance from the nut's root to the pitch dimension. */
const PITCH_ROW = 24;

export interface PlacedDim {
  readonly name: string;
  readonly label: DimLabel;
  readonly shape: DimShape;
}

export interface Layout {
  readonly width: number;
  readonly height: number;
  /** Left and right edges of the section. */
  readonly left: number;
  readonly right: number;
  /** Half the length of thread shown, mm. */
  readonly halfLength: number;
  /** Maps a point in the section, in mm, to px. */
  readonly toPx: (x: number, r: number) => Pt;
  readonly dims: readonly PlacedDim[];
}

const labelOf = (symbol: string, dim: Dim): DimLabel => ({ symbol, parts: tolParts(dim) });
const widest = (labels: readonly DimLabel[]) => Math.max(...labels.map(estimateWidth));

export function drawingLayout(
  form: ThreadForm,
  pitch: number,
  basic: BasicSizes,
  external: ExternalLimits,
  internal: InternalLimits,
  width: number,
): Layout {
  // Each diameter: its label, the diameter to point at, and where along the thread that feature is,
  // as an offset and a spacing in pitches.
  const screwDims = [
    {
      label: labelOf('d', { nom: basic.major, min: external.major.min, max: external.major.max }),
      at: external.major.target,
      offset: 0.5,
      every: 1,
    },
    {
      label: labelOf('d2', { nom: basic.pitch, min: external.pitch.min, max: external.pitch.max }),
      at: external.pitch.target,
      offset: 0.25,
      every: 0.5,
    },
    {
      label: labelOf('d3', { nom: basic.externalMinor, ...external.minor }),
      at: (external.minor.min + external.minor.max) / 2,
      offset: 0,
      every: 1,
    },
  ];
  const nutDims = [
    {
      label: labelOf('D', { nom: basic.major, ...internal.major }),
      at: internal.major.min,
      offset: 0.5,
      every: 1,
    },
    {
      label: labelOf('D2', { nom: basic.pitch, min: internal.pitch.min, max: internal.pitch.max }),
      at: internal.pitch.target,
      offset: 0.25,
      every: 0.5,
    },
    {
      label: labelOf('D1', {
        nom: basic.internalMinor,
        min: internal.minor.min,
        max: internal.minor.max,
      }),
      at: internal.minor.target,
      offset: 0,
      every: 1,
    },
  ];

  const margin = (labels: readonly DimLabel[]) => widest(labels) + LEAD + LABEL_GAP + SLACK;
  // Screw on the left and nut on the right, like the tables below the drawing.
  const leftMargin = margin(screwDims.map((d) => d.label));
  const rightMargin = margin(nutDims.map((d) => d.label));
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
  const level = (side: 1 | -1, { label, at, offset, every }: (typeof screwDims)[number]) => {
    const steps = Math.floor((pitches / 2 - offset) / every);
    const feature = side * (offset + steps * every) * pitch;
    const to = side < 0 ? left - LEAD : right + LEAD;
    const shape: DimShape = { kind: 'level', from: toPx(feature, at / 2), to };
    return { name: label.symbol ?? '', label, shape };
  };

  const rootLeft = toPx(-pitch / 2, topRadius);
  const rootRight = toPx(pitch / 2, topRadius);
  // The thread angle is measured in the nut's middle tooth, from the corner its flanks would meet at.
  const corner = toPx(0, basic.pitch / 2 - triangleHeight(form, pitch) / 2);
  const half = (form.halfAngle * 180) / Math.PI;
  const radius = 0.6 * pitchPx;
  const leg = (side: 1 | -1): Pt => ({
    x: corner.x + side * radius * Math.sin(form.halfAngle),
    y: corner.y - radius * Math.cos(form.halfAngle),
  });

  return {
    width,
    height: toPx(0, external.minor.min / 2).y + SCREW_BODY,
    left,
    right,
    halfLength: (pitches * pitch) / 2,
    toPx,
    dims: [
      ...screwDims.map((d) => level(-1, d)),
      ...nutDims.map((d) => level(1, d)),
      {
        name: 'P',
        label: { symbol: 'P', parts: { main: formatNumber(pitch) } },
        shape: { kind: 'linear', dir: 'h', a: rootLeft, b: rootRight, at: rootLeft.y - PITCH_ROW },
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
