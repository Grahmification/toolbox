import { DIN7991 } from './din7991';
import { ISO4762 } from './iso4762';
import { ISO7380_1 } from './iso7380-1';
import type { ScrewSize, ScrewType } from './types';

export type { Dim, ScrewSize, ScrewType } from './types';

export interface ScrewTypeInfo {
  readonly type: ScrewType;
  /** Full name, for the page title. */
  readonly name: string;
  /** Short name for the type selector, shown with the standard. */
  readonly label: string;
  readonly standard: string;
  /** The older or newer standard people may know it by. */
  readonly related: string;
  readonly sizes: readonly ScrewSize[];
}

export const SCREW_TYPES: readonly ScrewTypeInfo[] = [
  {
    type: 'iso4762',
    name: 'Socket head cap screw',
    label: 'Cap head',
    standard: 'ISO 4762',
    related: 'Replaces DIN 912',
    sizes: ISO4762,
  },
  {
    type: 'din7991',
    name: 'Countersunk (flat head) screw',
    label: 'Countersunk',
    standard: 'DIN 7991',
    related: 'Replaced by ISO 10642, which has slightly different dimensions',
    sizes: DIN7991,
  },
  {
    type: 'iso7380-1',
    name: 'Button head screw',
    label: 'Button head',
    standard: 'ISO 7380-1',
    related: 'Replaces ISO 7380',
    sizes: ISO7380_1,
  },
];

export function getScrewType(type: ScrewType): ScrewTypeInfo {
  const info = SCREW_TYPES.find((t) => t.type === type);
  if (!info) throw new Error(`Unknown screw type '${type}'`);
  return info;
}

export function getScrew(type: ScrewType, size: string): ScrewSize | undefined {
  return getScrewType(type).sizes.find((s) => s.size === size);
}
