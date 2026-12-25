// Three-wire measurement of an external thread: the reading over wires laid in the grooves, two on
// one side and one on the other. Lengths are in mm.

import type { ExternalLimits, Limits } from './limits';
import { heightFromPitchLine, leadAngle, triangleHeight, type ThreadForm } from './profile';

/** Wire diameter that touches the flanks exactly at the pitch line, so flank angle errors matter least. */
export function bestWire(form: ThreadForm, pitch: number): number {
  return pitch / (2 * Math.cos(form.halfAngle));
}

/** Reading over the wires for a pitch diameter, with the usual correction for the lead angle. */
export function overWires(
  form: ThreadForm,
  pitch: number,
  pitchDiameter: number,
  wire: number,
): number {
  const { halfAngle } = form;
  // The wires follow the helix, so they sit slightly higher than in straight grooves.
  const lead =
    (Math.tan(leadAngle(pitchDiameter, pitch)) ** 2 * Math.cos(halfAngle)) /
    (2 * Math.tan(halfAngle));
  return pitchDiameter - triangleHeight(form, pitch) + wire * (1 + 1 / Math.sin(halfAngle) + lead);
}

/** Diameter at which a wire touches the flanks, ignoring the lead angle. */
export function contactDiameter(
  form: ThreadForm,
  pitch: number,
  pitchDiameter: number,
  wire: number,
): number {
  const { halfAngle } = form;
  const centres = pitchDiameter - triangleHeight(form, pitch) + wire / Math.sin(halfAngle);
  return centres - wire * Math.sin(halfAngle);
}

/**
 * - `near-crest`: the wire is so large that it touches the flanks near the crest or misses them;
 * - `near-root`: it's so small that it touches near the root or rests on it;
 * - `below-crest`: it doesn't stand clear of the crests, so it can't be measured over.
 */
export type WireWarning = 'near-crest' | 'near-root' | 'below-crest';

export interface WireMeasurement {
  /** Readings at the limits and target of the pitch diameter. */
  readonly reading: Limits;
  readonly warnings: readonly WireWarning[];
}

/** Part of the flank height, at each end, where a wire shouldn't touch. */
const FLANK_MARGIN = 0.1;

/** Wire diameters at which each warning starts. */
function wireLimits(form: ThreadForm, pitch: number, external: ExternalLimits) {
  const { major, pitch: pitchLimits } = external;
  // The straight flanks are only sure to reach as far down as the mating crest.
  const bottom =
    pitchLimits.target - heightFromPitchLine(form, pitch, form.internalMinorTruncation);
  const margin = FLANK_MARGIN * (major.min - bottom);

  // The contact diameter and the reading both grow in proportion to the wire, so each limit follows
  // from the value for no wire and the growth per mm of wire.
  const solve = (value: (wire: number) => number, target: number) =>
    (target - value(0)) / (value(1) - value(0));
  const contact = (wire: number) => contactDiameter(form, pitch, pitchLimits.target, wire);
  const smallestReading = (wire: number) => overWires(form, pitch, pitchLimits.min, wire);
  return {
    nearCrest: solve(contact, major.min - margin),
    nearRoot: solve(contact, bottom + margin),
    belowCrest: solve(smallestReading, major.max),
  };
}

/**
 * Wire diameters that give no warnings for any of the given limits, such as those before and after
 * coating. Rounded inwards to 0.001 mm, so both ends work.
 */
export function wireRange(
  form: ThreadForm,
  pitch: number,
  externals: readonly ExternalLimits[],
): { readonly min: number; readonly max: number } {
  const all = externals.map((external) => wireLimits(form, pitch, external));
  const min = Math.max(...all.flatMap((l) => [l.nearRoot, l.belowCrest]));
  const max = Math.min(...all.map((l) => l.nearCrest));
  return { min: (Math.floor(min * 1000) + 1) / 1000, max: Math.floor(max * 1000) / 1000 };
}

export function measureOverWires(
  form: ThreadForm,
  pitch: number,
  external: ExternalLimits,
  wire: number,
): WireMeasurement {
  const read = (pitchDiameter: number) => overWires(form, pitch, pitchDiameter, wire);
  const { min, target, max } = external.pitch;
  const limits = wireLimits(form, pitch, external);

  const warnings: WireWarning[] = [];
  if (wire > limits.nearCrest) warnings.push('near-crest');
  if (wire < limits.nearRoot) warnings.push('near-root');
  if (wire <= limits.belowCrest) warnings.push('below-crest');
  return { reading: { min: read(min), target: read(target), max: read(max) }, warnings };
}
