// The page's selection (type, size), kept valid: when the type changes, a size it doesn't have
// becomes the nearest one it does.

import { diameterOf, nearest } from '../../lib/dims/nearest';
import { getNutType, NUT_TYPES, type NutSize, type NutType } from './data';

export interface Selection {
  readonly type: NutType;
  readonly nut: NutSize;
}

export const DEFAULT_TYPE: NutType = 'din934';
export const DEFAULT_SIZE = 'M6';

export function isNutType(value: string | null | undefined): value is NutType {
  return NUT_TYPES.some((t) => t.type === value);
}

/**
 * A valid selection from possibly invalid or missing values (e.g. from the URL, or after the
 * type changed). An unknown type falls back to the default, and a size the type doesn't have
 * becomes the one with the nearest thread diameter.
 */
export function resolveSelection(
  type: string | null | undefined,
  size: string | null | undefined,
): Selection {
  const info = getNutType(isNutType(type) ? type : DEFAULT_TYPE);
  const nut =
    info.sizes.find((s) => s.size === size) ??
    nearest(info.sizes, diameterOf(size) ?? diameterOf(DEFAULT_SIZE)!, (s) => s.d);
  return { type: info.type, nut };
}
