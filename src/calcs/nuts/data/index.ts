import { DIN439B } from './din439b';
import { DIN934 } from './din934';
import { DIN985 } from './din985';
import type { NutSize, NutType } from './types';

export type { Dim, NutSize, NutType } from './types';

export interface NutTypeInfo {
  readonly type: NutType;
  /** Short name for selectors. */
  readonly name: string;
  readonly standard: string;
  /** The newer standard people may know it by. */
  readonly related: string;
  readonly sizes: readonly NutSize[];
}

export const NUT_TYPES: readonly NutTypeInfo[] = [
  {
    type: 'din934',
    name: 'Hex nut',
    standard: 'DIN 934',
    related:
      'Replaced by ISO 4032, which has different heights and is narrower across flats at M10 (16) and M12 (18)',
    sizes: DIN934,
  },
  {
    type: 'din439b',
    name: 'Thin (jam) nut, chamfered',
    standard: 'DIN 439 B',
    related: 'Replaced by ISO 4035, which is narrower across flats at M10 (16) and M12 (18)',
    sizes: DIN439B,
  },
  {
    type: 'din985',
    name: 'Nylon-insert lock nut',
    standard: 'DIN 985',
    related: 'Replaced by ISO 10511, which is narrower across flats at M10 (16) and M12 (18)',
    sizes: DIN985,
  },
];

export function getNutType(type: NutType): NutTypeInfo {
  const info = NUT_TYPES.find((t) => t.type === type);
  if (!info) throw new Error(`Unknown nut type '${type}'`);
  return info;
}

export function getNut(type: NutType, size: string): NutSize | undefined {
  return getNutType(type).sizes.find((s) => s.size === size);
}
