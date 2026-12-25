// Limits of size for a pair of mating threads, the clearance between them, and the sizes to machine
// before coating. All values are diameters in mm unless noted.

import { roundUm } from '../../lib/dims/dim';
import {
  heightFromPitchLine,
  roundedRootTruncation,
  type BasicSizes,
  type ThreadForm,
} from './profile';

export interface ExternalTolerances {
  /** From the basic size to the upper limits: zero or negative. */
  readonly deviation: number;
  readonly major: number;
  readonly pitch: number;
}

export interface InternalTolerances {
  /** From the basic size to the lower limits: zero or positive. */
  readonly deviation: number;
  readonly minor: number;
  readonly pitch: number;
}

/** A toleranced diameter. The target is the middle of the tolerance, so it can end in half a µm. */
export interface Limits {
  readonly min: number;
  readonly target: number;
  readonly max: number;
}

export interface ExternalLimits {
  readonly major: Limits;
  readonly pitch: Limits;
  /**
   * Bottom of the rounded root. It has no tolerance of its own: the limits follow from the pitch
   * diameter and the root shape. There's no target, as the cutter decides where it ends up.
   */
  readonly minor: { readonly min: number; readonly max: number };
  /**
   * Largest minor diameter that still clears the mating crest. It's above `minor.max`, because a
   * flat root can be shallower than a rounded one that ends its flanks at the same place.
   */
  readonly clearRoot: number;
  /** Root radius. Only a minimum is specified. */
  readonly rootRadius: { readonly min: number };
}

export interface InternalLimits {
  /** Only a minimum: the root may be any amount deeper. */
  readonly major: { readonly min: number };
  readonly pitch: Limits;
  readonly minor: Limits;
}

function limits(min: number, max: number): Limits {
  return { min: roundUm(min), target: (roundUm(min) + roundUm(max)) / 2, max: roundUm(max) };
}

export function externalLimits(
  form: ThreadForm,
  basic: BasicSizes,
  pitch: number,
  tolerances: ExternalTolerances,
): ExternalLimits {
  const majorMax = basic.major + tolerances.deviation;
  const pitchMax = basic.pitch + tolerances.deviation;
  const pitchMin = pitchMax - tolerances.pitch;
  const minRadius = form.minRootRadius * pitch;
  const sharpest = roundedRootTruncation(form, pitch, minRadius);
  return {
    major: limits(majorMax - tolerances.major, majorMax),
    pitch: limits(pitchMin, pitchMax),
    minor: {
      min: roundUm(pitchMin - heightFromPitchLine(form, pitch, sharpest)),
      max: roundUm(pitchMax - heightFromPitchLine(form, pitch, form.externalRootTruncation)),
    },
    clearRoot: roundUm(basic.internalMinor + tolerances.deviation),
    rootRadius: { min: roundUm(minRadius) },
  };
}

export function internalLimits(basic: BasicSizes, tolerances: InternalTolerances): InternalLimits {
  const { deviation } = tolerances;
  const pitchMin = basic.pitch + deviation;
  const minorMin = basic.internalMinor + deviation;
  return {
    major: { min: roundUm(basic.major + deviation) },
    pitch: limits(pitchMin, pitchMin + tolerances.pitch),
    minor: limits(minorMin, minorMin + tolerances.minor),
  };
}

/** Clearance between the pitch diameters. Negative means the threads can interfere. */
export function pitchClearance(
  external: ExternalLimits,
  internal: InternalLimits,
): { readonly min: number; readonly max: number } {
  return {
    min: roundUm(internal.pitch.min - external.pitch.max),
    max: roundUm(internal.pitch.max - external.pitch.min),
  };
}

/**
 * How much a coating changes the diameters. Its thickness is measured square to the surface, so it
 * moves crests and roots by the thickness itself but sloping flanks by more.
 */
function coatingGrowth(form: ThreadForm, thickness: number) {
  return { crest: 2 * thickness, pitch: (2 * thickness) / Math.sin(form.halfAngle) };
}

const shift = ({ min, target, max }: Limits, by: number): Limits => ({
  min: min + by,
  target: target + by,
  max: max + by,
});

/** Limits to machine an external thread to, so that it meets `finished` once coated. */
export function externalBeforeCoating(
  form: ThreadForm,
  finished: ExternalLimits,
  thickness: number,
): ExternalLimits {
  const growth = coatingGrowth(form, thickness);
  return {
    major: shift(finished.major, -growth.crest),
    pitch: shift(finished.pitch, -growth.pitch),
    minor: { min: finished.minor.min - growth.crest, max: finished.minor.max - growth.crest },
    clearRoot: finished.clearRoot - growth.crest,
    // The coating fills in the hollow of the root, so its radius ends up smaller.
    rootRadius: { min: finished.rootRadius.min + thickness },
  };
}

/** Limits to machine an internal thread to, so that it meets `finished` once coated. */
export function internalBeforeCoating(
  form: ThreadForm,
  finished: InternalLimits,
  thickness: number,
): InternalLimits {
  const growth = coatingGrowth(form, thickness);
  return {
    major: { min: finished.major.min + growth.crest },
    pitch: shift(finished.pitch, growth.pitch),
    minor: shift(finished.minor, growth.crest),
  };
}
