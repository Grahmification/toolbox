// DIN 985 prevailing torque hexagon nuts with non-metallic (nylon) insert, thin type, coarse
// thread, M3 to M12.
//
// DIN 985 was replaced by ISO 10511, which is narrower across flats at M10 (16 instead of 17) and
// M12 (18 instead of 19). DIN 985 nuts are still widely sold, so the DIN values are used.
//
// Compiled from public supplier catalogues and reference tables, not the standard itself.
// - Four or more sources agree on every value. Values that match ISO 10511 rather than DIN 985
//   (narrower M10 and M12) were left out. Smaller sizes are rare: only one source lists M2.5,
//   and none M2.
// - The tables have two height columns besides h. Most sources call the larger one (m) the
//   height of the metal nut part and the smaller one (m' or mw) the wrenching height; one calls
//   m the wrenching height. The majority reading is used.

import { columns } from '../../../lib/dims/columns';
import type { NutSize } from './types';

const SIZES = ['M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12'];

// prettier-ignore
const ROWS = {
  d:     [3,    4,    5,    6,    8,     10,    12],
  P:     [0.5,  0.7,  0.8,  1,    1.25,  1.5,   1.75],
  sMax:  [5.5,  7,    8,    10,   13,    17,    19],
  sMin:  [5.32, 6.78, 7.78, 9.78, 12.73, 16.73, 18.67],
  eMin:  [6.01, 7.66, 8.79, 11.05, 14.38, 18.9, 21.1],
  hMax:  [4,    5,    5,    6,    8,     10,    12],
  hMin:  [3.7,  4.7,  4.7,  5.7,  7.64,  9.64,  11.57],
  mMin:  [2.4,  2.9,  3.2,  4,    5.5,   6.5,   8],
  mwMin: [1.65, 2.2,  2.75, 3.3,  4.4,   5.5,   6.6],
  dwMin: [4.6,  5.9,  6.9,  8.9,  11.6,  15.6,  17.4],
  daMin: [3,    4,    5,    6,    8,     10,    12],
  daMax: [3.45, 4.6,  5.75, 6.75, 8.75,  10.8,  13],
};

export const DIN985: readonly NutSize[] = columns(ROWS, SIZES.length).map((c, i) => ({
  size: SIZES[i] ?? '',
  d: c.d,
  pitch: c.P,
  s: { min: c.sMin, max: c.sMax },
  e: { min: c.eMin },
  m: { min: c.mMin },
  h: { min: c.hMin, max: c.hMax },
  mw: { min: c.mwMin },
  dw: { min: c.dwMin },
  da: { min: c.daMin, max: c.daMax },
}));
