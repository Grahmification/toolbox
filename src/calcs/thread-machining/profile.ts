// Geometry of a symmetric thread profile, from its flank angle and truncations. Nothing here is
// specific to one thread standard. Lengths are in mm and angles in radians.

import { roundUm } from '../../lib/dims/dim';

/**
 * Shape of a thread profile. The truncations are how far a crest or root is from the sharp corner
 * of the triangle the flanks would form, as a fraction of that triangle's height.
 */
export interface ThreadForm {
  /** Angle between one flank and a line square to the thread axis: half the thread angle. */
  readonly halfAngle: number;
  /** Major diameter, of both threads. */
  readonly majorTruncation: number;
  /** Minor diameter of the internal thread, which is its crest. */
  readonly internalMinorTruncation: number;
  /** Minor diameter of the external thread, at the bottom of its rounded root. */
  readonly externalRootTruncation: number;
  /** Smallest allowed root radius of the external thread, as a fraction of the pitch. */
  readonly minRootRadius: number;
}

/** Height of the sharp triangle. */
export function triangleHeight(form: ThreadForm, pitch: number): number {
  return pitch / (2 * Math.tan(form.halfAngle));
}

/**
 * Difference in diameter between the pitch line and a crest or root with this truncation. The
 * pitch line is halfway up the sharp triangle.
 */
export function heightFromPitchLine(form: ThreadForm, pitch: number, truncation: number): number {
  return triangleHeight(form, pitch) * (1 - 2 * truncation);
}

/** Truncation of a rounded root that blends into both flanks. */
export function roundedRootTruncation(form: ThreadForm, pitch: number, radius: number): number {
  return (radius * (1 / Math.sin(form.halfAngle) - 1)) / triangleHeight(form, pitch);
}

/** Radius of a rounded root with this truncation: the reverse of `roundedRootTruncation`. */
function rootRadius(form: ThreadForm, pitch: number, truncation: number): number {
  return (truncation * triangleHeight(form, pitch)) / (1 / Math.sin(form.halfAngle) - 1);
}

/** Basic diameters and root radius, before any tolerance. */
export interface BasicSizes {
  readonly major: number;
  readonly pitch: number;
  readonly internalMinor: number;
  readonly externalMinor: number;
  /** Root radius of the external thread. */
  readonly rootRadius: number;
}

/**
 * Basic sizes for a major diameter and pitch, rounded to 0.001 mm. Published limits are made
 * by adding tolerances to the rounded sizes, so rounding later would give different limits.
 */
export function basicSizes(form: ThreadForm, major: number, pitch: number): BasicSizes {
  const height = (truncation: number) => heightFromPitchLine(form, pitch, truncation);
  const pitchDiameter = major - height(form.majorTruncation);
  return {
    major: roundUm(major),
    pitch: roundUm(pitchDiameter),
    internalMinor: roundUm(pitchDiameter - height(form.internalMinorTruncation)),
    externalMinor: roundUm(pitchDiameter - height(form.externalRootTruncation)),
    rootRadius: roundUm(rootRadius(form, pitch, form.externalRootTruncation)),
  };
}

/** Lead angle at the pitch diameter of a single-start thread. */
export function leadAngle(pitchDiameter: number, pitch: number): number {
  return Math.atan(pitch / (Math.PI * pitchDiameter));
}
