// DIN 439 B hexagon thin (jam) nuts, chamfered, coarse thread, M1.6 to M12.
//
// DIN 439 was replaced by ISO 4035, which is narrower across flats at M10 (16 instead of 17) and
// M12 (18 instead of 19). DIN 439 B nuts are still widely sold, so the DIN values are used.
//
// Compiled from public supplier catalogues and reference tables, not the standard itself.
// - Three full tables agree on nearly every value. One gives s min 3.02 and e min 3.41 for
//   M1.6 where the other two give 3.08 and 3.48; the majority is used.
// - A fourth source gives only nominal widths and heights, from M5 up, and agrees.
// - mw: the column is labelled m' or mw. At M2.5 it is 1.06, where 0.8 × m min (the ratio at
//   every other size) would give 1.08; the sources agree on 1.06.

import { columns } from '../../../lib/dims/columns';
import type { NutSize } from './types';

const SIZES = ['M1.6', 'M2', 'M2.5', 'M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12'];

// prettier-ignore
const ROWS = {
  d:     [1.6,  2,    2.5,  3,    4,    5,    6,    8,     10,    12],
  P:     [0.35, 0.4,  0.45, 0.5,  0.7,  0.8,  1,    1.25,  1.5,   1.75],
  sMax:  [3.2,  4,    5,    5.5,  7,    8,    10,   13,    17,    19],
  sMin:  [3.08, 3.82, 4.82, 5.32, 6.78, 7.78, 9.78, 12.73, 16.73, 18.67],
  eMin:  [3.48, 4.32, 5.45, 6.01, 7.66, 8.79, 11.05, 14.38, 18.9, 21.1],
  mMax:  [1,    1.2,  1.6,  1.8,  2.2,  2.7,  3.2,  4,     5,     6],
  mMin:  [0.75, 0.95, 1.35, 1.55, 1.95, 2.45, 2.9,  3.7,   4.7,   5.7],
  mwMin: [0.6,  0.76, 1.06, 1.24, 1.56, 1.96, 2.32, 2.96,  3.76,  4.56],
  dwMin: [2.4,  3.1,  4.1,  4.6,  5.9,  6.9,  8.9,  11.6,  15.6,  17.4],
  daMin: [1.6,  2,    2.5,  3,    4,    5,    6,    8,     10,    12],
  daMax: [1.84, 2.3,  2.9,  3.45, 4.6,  5.75, 6.75, 8.75,  10.8,  13],
};

export const DIN439B: readonly NutSize[] = columns(ROWS, SIZES.length).map((c, i) => ({
  size: SIZES[i] ?? '',
  d: c.d,
  pitch: c.P,
  s: { min: c.sMin, max: c.sMax },
  e: { min: c.eMin },
  m: { min: c.mMin, max: c.mMax },
  mw: { min: c.mwMin },
  dw: { min: c.dwMin },
  da: { min: c.daMin, max: c.daMax },
}));
