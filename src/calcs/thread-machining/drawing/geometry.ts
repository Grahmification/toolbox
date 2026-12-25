// Outlines of the engaged threads in a section along the axis. Coordinates are in mm: x along the
// axis, with a groove of the screw (and so a tooth of the nut) centred on 0, and r the radius.

import type { ExternalLimits, InternalLimits } from '../limits';
import { triangleHeight, type BasicSizes, type ThreadForm } from '../profile';

export interface Point {
  readonly x: number;
  readonly r: number;
}

/** Diameters that set one outline. */
interface Diameters {
  readonly major: number;
  readonly pitch: number;
  readonly minor: number;
}

/** Straight pieces used to draw each half of a rounded root. */
const ARC_STEPS = 8;

/** Half of one groove, from its centre to the middle of the next tooth. */
type HalfGroove = readonly Point[];

/**
 * Half the width of the groove between two teeth of the screw at radius `r`, which is also half the
 * width of the nut's tooth in it. At the pitch line it's a quarter pitch.
 *
 * Both parts use the same formula. A larger pitch diameter makes the groove narrower, which is a
 * thicker tooth on the screw and a thinner one on the nut.
 */
const grooveHalfWidth = (form: ThreadForm, pitch: number, pitchDiameter: number, r: number) =>
  Math.max(0, pitch / 4 + (r - pitchDiameter / 2) * Math.tan(form.halfAngle));

/** Groove with a flat bottom at the minor diameter. */
export function flatGroove(form: ThreadForm, pitch: number, d: Diameters): HalfGroove {
  const [top, bottom] = [d.major / 2, d.minor / 2];
  return [
    { x: 0, r: bottom },
    { x: grooveHalfWidth(form, pitch, d.pitch, bottom), r: bottom },
    { x: grooveHalfWidth(form, pitch, d.pitch, top), r: top },
    { x: pitch / 2, r: top },
  ];
}

/** Groove with a round bottom that blends into the flanks and reaches down to the minor diameter. */
export function roundGroove(form: ThreadForm, pitch: number, d: Diameters): HalfGroove {
  const { halfAngle } = form;
  const [top, bottom] = [d.major / 2, d.minor / 2];
  // From the sharp corner of the groove up to the root, which sets the radius.
  const corner = d.pitch / 2 - triangleHeight(form, pitch) / 2;
  const radius = (bottom - corner) / (1 / Math.sin(halfAngle) - 1);
  const end = Math.PI / 2 - halfAngle;
  const arc = Array.from({ length: ARC_STEPS + 1 }, (_, i) => {
    const angle = (end * i) / ARC_STEPS;
    return { x: radius * Math.sin(angle), r: bottom + radius * (1 - Math.cos(angle)) };
  });
  return [
    ...arc,
    { x: grooveHalfWidth(form, pitch, d.pitch, top), r: top },
    { x: pitch / 2, r: top },
  ];
}

/** Repeats a groove along the axis until it covers -halfLength to halfLength, left to right. */
export function repeat(half: HalfGroove, pitch: number, halfLength: number): Point[] {
  const count = Math.ceil(halfLength / pitch);
  const groove = [...half.map(({ x, r }) => ({ x: -x, r })).reverse(), ...half];
  return Array.from({ length: 2 * count + 1 }, (_, i) => (i - count) * pitch).flatMap((centre) =>
    groove.map(({ x, r }) => ({ x: centre + x, r })),
  );
}

/** Outlines at the two ends of a part's tolerance. */
export interface Outlines {
  readonly leastMaterial: readonly Point[];
  readonly mostMaterial: readonly Point[];
}

export interface Geometry {
  readonly screw: Outlines;
  readonly nut: Outlines;
  readonly basic: readonly Point[];
}

export function threadGeometry(
  form: ThreadForm,
  pitch: number,
  basic: BasicSizes,
  external: ExternalLimits,
  internal: InternalLimits,
  halfLength: number,
): Geometry {
  const screw = (which: 'min' | 'max') =>
    roundGroove(form, pitch, {
      major: external.major[which],
      pitch: external.pitch[which],
      minor: external.minor[which],
    });
  // The nut's root has no upper limit, so both outlines have it at its minimum.
  const nut = (which: 'min' | 'max') =>
    flatGroove(form, pitch, {
      major: internal.major.min,
      pitch: internal.pitch[which],
      minor: internal.minor[which],
    });
  const all = (half: HalfGroove) => repeat(half, pitch, halfLength);
  return {
    screw: { leastMaterial: all(screw('min')), mostMaterial: all(screw('max')) },
    nut: { leastMaterial: all(nut('max')), mostMaterial: all(nut('min')) },
    basic: all(
      flatGroove(form, pitch, {
        major: basic.major,
        pitch: basic.pitch,
        minor: basic.internalMinor,
      }),
    ),
  };
}
