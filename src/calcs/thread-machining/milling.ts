// Path values for milling a thread with a single-profile cutter: one with a single row of teeth in
// the shape of the groove, moved along a helix. The path is for the target pitch diameter. Pass the
// limits before coating. Lengths are in mm and angles in radians.

import type { ExternalLimits, InternalLimits } from './limits';
import { leadAngle, type ThreadForm } from './profile';

export interface Cutter {
  readonly diameter: number;
  /** Width of the flat at the tip of the teeth. */
  readonly tipFlat: number;
}

/**
 * - `tip-too-wide`: the root is too shallow, so the mating crest could touch it;
 * - `tip-too-narrow`: the root of the external thread is deeper than its minimum;
 * - `cutter-too-large`: the cutter doesn't fit in the bore;
 * - `cutter-large`: it fits, but is large enough to cut noticeably into the flanks of an internal
 *   thread as it follows the helix.
 */
export type MillingWarning =
  'tip-too-wide' | 'tip-too-narrow' | 'cutter-too-large' | 'cutter-large';

export interface MillingPath {
  /** Diameter of the groove bottom that the cutter leaves. */
  readonly rootDiameter: number;
  /** Diameter and radius of the helix that the cutter centre follows. */
  readonly pathDiameter: number;
  readonly pathRadius: number;
  /** Depth of cut from the blank or bore at its target size, measured on the radius. */
  readonly radialDepth: number;
  /** Axial travel per turn. */
  readonly pitch: number;
  /** At the target pitch diameter. */
  readonly leadAngle: number;
  readonly warnings: readonly MillingWarning[];
}

/** Largest cutter for an internal thread, as a fraction of the root diameter. A rule of thumb. */
const LARGE_CUTTER = 2 / 3;

/** How far the tip reaches past the pitch line, where the groove is half a pitch wide. */
function tipDepth(form: ThreadForm, pitch: number, tipFlat: number): number {
  return (pitch / 2 - tipFlat) / (2 * Math.tan(form.halfAngle));
}

export function millExternal(
  form: ThreadForm,
  pitch: number,
  machined: ExternalLimits,
  cutter: Cutter,
): MillingPath {
  const pitchDiameter = machined.pitch.target;
  const rootDiameter = pitchDiameter - 2 * tipDepth(form, pitch, cutter.tipFlat);
  const pathDiameter = rootDiameter + cutter.diameter;

  const warnings: MillingWarning[] = [];
  if (rootDiameter > machined.clearRoot) warnings.push('tip-too-wide');
  if (rootDiameter < machined.minor.min) warnings.push('tip-too-narrow');

  return {
    rootDiameter,
    pathDiameter,
    pathRadius: pathDiameter / 2,
    radialDepth: (machined.major.target - rootDiameter) / 2,
    pitch,
    leadAngle: leadAngle(pitchDiameter, pitch),
    warnings,
  };
}

/** The path diameter is zero or negative if the cutter is as large as the root diameter. */
export function millInternal(
  form: ThreadForm,
  pitch: number,
  machined: InternalLimits,
  cutter: Cutter,
): MillingPath {
  const pitchDiameter = machined.pitch.target;
  const rootDiameter = pitchDiameter + 2 * tipDepth(form, pitch, cutter.tipFlat);
  const pathDiameter = rootDiameter - cutter.diameter;

  const warnings: MillingWarning[] = [];
  if (rootDiameter < machined.major.min) warnings.push('tip-too-wide');
  if (cutter.diameter >= machined.minor.target) warnings.push('cutter-too-large');
  else if (cutter.diameter > LARGE_CUTTER * rootDiameter) warnings.push('cutter-large');

  return {
    rootDiameter,
    pathDiameter,
    pathRadius: pathDiameter / 2,
    radialDepth: (rootDiameter - machined.minor.target) / 2,
    pitch,
    leadAngle: leadAngle(pitchDiameter, pitch),
    warnings,
  };
}
