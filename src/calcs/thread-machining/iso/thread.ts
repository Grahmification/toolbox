// The ISO metric thread as inputs for the general thread calculations: its profile, and the
// tolerances of a pair of classes.

import type { ExternalTolerances, InternalTolerances } from '../limits';
import type { ThreadForm } from '../profile';
import type { ExternalClass, InternalClass } from './classes';
import {
  externalMajorTolerance,
  externalPitchTolerance,
  fundamentalDeviation,
  internalMinorTolerance,
  internalPitchTolerance,
  type Source,
  type Value,
} from './tolerances';

export const ISO_FORM: ThreadForm = {
  halfAngle: Math.PI / 6,
  majorTruncation: 1 / 8,
  internalMinorTruncation: 1 / 4,
  externalRootTruncation: 1 / 6,
  minRootRadius: 1 / 8,
};

const mm = (value: Value) => value.um / 1000;

/** Tolerances in mm, and where each one comes from. */
export interface Sourced<T> {
  readonly tolerances: T;
  readonly sources: Readonly<Record<keyof T, Source>>;
}

export function externalTolerances(
  d: number,
  pitch: number,
  cls: ExternalClass,
): Sourced<ExternalTolerances> {
  const deviation = fundamentalDeviation(pitch, cls.position);
  const major = externalMajorTolerance(pitch, cls.major);
  const pitchDiameter = externalPitchTolerance(d, pitch, cls.pitch);
  return {
    tolerances: { deviation: mm(deviation), major: mm(major), pitch: mm(pitchDiameter) },
    sources: { deviation: deviation.source, major: major.source, pitch: pitchDiameter.source },
  };
}

export function internalTolerances(
  d: number,
  pitch: number,
  cls: InternalClass,
): Sourced<InternalTolerances> {
  const deviation = fundamentalDeviation(pitch, cls.position);
  const minor = internalMinorTolerance(pitch, cls.minor);
  const pitchDiameter = internalPitchTolerance(d, pitch, cls.pitch);
  return {
    tolerances: { deviation: mm(deviation), minor: mm(minor), pitch: mm(pitchDiameter) },
    sources: { deviation: deviation.source, minor: minor.source, pitch: pitchDiameter.source },
  };
}
