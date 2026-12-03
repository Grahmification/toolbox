// The page's selection (type, size, length), kept valid: when the type or size changes, a size
// or length that no longer exists becomes the nearest one that does.

import { diameterOf, nearest } from '../../lib/dims/nearest';
import { getScrewType, SCREW_TYPES, type ScrewSize, type ScrewType } from './data';

export interface Selection {
  readonly type: ScrewType;
  readonly screw: ScrewSize;
  /** Nominal length, mm. */
  readonly l: number;
}

export const DEFAULT_TYPE: ScrewType = 'iso4762';
export const DEFAULT_SIZE = 'M6';
export const DEFAULT_LENGTH = 20;

export function isScrewType(value: string | null | undefined): value is ScrewType {
  return SCREW_TYPES.some((t) => t.type === value);
}

/**
 * A valid selection from possibly invalid or missing values (e.g. from the URL, or after the
 * type changed). An unknown type falls back to the default. A size the type doesn't have becomes
 * the one with the nearest thread diameter, and a length the size doesn't have the nearest
 * standard length.
 */
export function resolveSelection(
  type: string | null | undefined,
  size: string | null | undefined,
  l: number | null | undefined,
): Selection {
  const info = getScrewType(isScrewType(type) ? type : DEFAULT_TYPE);
  const wanted = info.sizes.find((s) => s.size === size);
  const screw =
    wanted ?? nearest(info.sizes, diameterOf(size) ?? diameterOf(DEFAULT_SIZE)!, (s) => s.d);
  const target = l !== null && l !== undefined && Number.isFinite(l) ? l : DEFAULT_LENGTH;
  const length = nearest(screw.lengths, target, (v) => v);
  return { type: info.type, screw, l: length };
}
