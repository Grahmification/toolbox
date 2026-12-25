// The page's inputs, read from the URL and checked. Diameters and pitches are in mm, coating
// thicknesses in µm.

import { numberParam } from '../../lib/url';
import {
  DEFAULT_EXTERNAL,
  DEFAULT_INTERNAL,
  formatClass,
  parseExternalClass,
  parseInternalClass,
  type ExternalClass,
  type InternalClass,
} from './iso/classes';

export interface Inputs {
  readonly d: number;
  readonly pitch: number;
  readonly external: ExternalClass;
  readonly internal: InternalClass;
  /** Coating thickness per surface, in µm. */
  readonly externalCoating: number;
  readonly internalCoating: number;
  /** Null uses the best wire. */
  readonly wire: number | null;
  /** Null uses a suggested cutter. */
  readonly cutter: number | null;
  readonly tipFlat: number | null;
}

/** Allowed range of each number. */
export const RANGES = {
  d: { min: 0.5, max: 1000 },
  // The tolerance formulas break down at very fine pitches.
  pitch: { min: 0.1, max: 50 },
  coating: { min: 0, max: 500 },
  wire: { min: 0.01, max: 100 },
  cutter: { min: 0.1, max: 1000 },
  tipFlat: { min: 0, max: 50 },
} as const;

/** The parameter if it's a number in range, else the fallback. */
function inRange<T>(
  params: URLSearchParams,
  name: string,
  { min, max }: { readonly min: number; readonly max: number },
  fallback: T,
): number | T {
  const value = numberParam(params, name);
  return value !== undefined && value >= min && value <= max ? value : fallback;
}

/** Inputs from the URL. Anything missing or invalid gets its default. */
export function readInputs(params: URLSearchParams): Inputs {
  return {
    d: inRange(params, 'd', RANGES.d, 10),
    pitch: inRange(params, 'p', RANGES.pitch, 1.5),
    external: parseExternalClass(params.get('ext') ?? '') ?? DEFAULT_EXTERNAL,
    internal: parseInternalClass(params.get('int') ?? '') ?? DEFAULT_INTERNAL,
    externalCoating: inRange(params, 'extcoat', RANGES.coating, 0),
    internalCoating: inRange(params, 'intcoat', RANGES.coating, 0),
    wire: inRange(params, 'wire', RANGES.wire, null),
    cutter: inRange(params, 'cutter', RANGES.cutter, null),
    tipFlat: inRange(params, 'tip', RANGES.tipFlat, null),
  };
}

/** The URL parameters for the inputs, leaving out unused options. */
export function inputParams(inputs: Inputs): Record<string, string | number | null> {
  return {
    d: inputs.d,
    p: inputs.pitch,
    ext: formatClass(inputs.external),
    int: formatClass(inputs.internal),
    extcoat: inputs.externalCoating || null,
    intcoat: inputs.internalCoating || null,
    wire: inputs.wire,
    cutter: inputs.cutter,
    tip: inputs.tipFlat,
  };
}

/** Why a diameter and pitch can't make a thread together, or null if they can. */
export function sizeProblem(d: number, pitch: number): string | null {
  return pitch > d / 2
    ? 'The pitch is too large for this diameter. It can be at most half the diameter.'
    : null;
}
