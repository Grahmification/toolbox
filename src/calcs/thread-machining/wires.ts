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

export function measureOverWires(
  form: ThreadForm,
  pitch: number,
  { major, pitch: pitchLimits }: ExternalLimits,
  wire: number,
): WireMeasurement {
  const read = (pitchDiameter: number) => overWires(form, pitch, pitchDiameter, wire);
  const reading = {
    min: read(pitchLimits.min),
    target: read(pitchLimits.target),
    max: read(pitchLimits.max),
  };

  // The straight flanks are only sure to reach as far down as the mating crest.
  const bottom =
    pitchLimits.target - heightFromPitchLine(form, pitch, form.internalMinorTruncation);
  const margin = FLANK_MARGIN * (major.min - bottom);
  const contact = contactDiameter(form, pitch, pitchLimits.target, wire);

  const warnings: WireWarning[] = [];
  if (contact > major.min - margin) warnings.push('near-crest');
  if (contact < bottom + margin) warnings.push('near-root');
  if (reading.min <= major.max) warnings.push('below-crest');
  return { reading, warnings };
}
