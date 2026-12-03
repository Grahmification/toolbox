// DIN 934 hexagon nuts, coarse thread, M1.6 to M12.
//
// DIN 934 was replaced by ISO 4032, which is narrower across flats at M10 (16 instead of 17) and
// M12 (18 instead of 19) and has different heights. DIN 934 nuts are still widely sold, so the
// DIN values are used.
//
// Compiled from public supplier catalogues and reference tables, not the standard itself.
// - s, e, m: several sources agree. Some pages titled DIN 934 show the ISO 4032 values; those
//   were not used. s min and m min at M3 come from a single source, but s min matches the
//   other nuts with the same width across flats.
// - dw: three sources agree for M3 to M12. These are slightly smaller than the DIN 439 B and
//   DIN 985 values for the same widths across flats (e.g. M8 11.3 instead of 11.6), and the
//   ISO 4032 values some pages show are different again.
// - da: M3 to M12 from two sources, which disagree on the max at M6 (6.75 or 6.78) and M12
//   (13 or 13.1). The values that match DIN 439 B and DIN 985 are used.
// - mw: two sources for M3 to M12. The column is labelled m' or mw.
// - M1.6 to M2.5: dw, da and mw come from two sites with identical tables, possibly one source.

import { columns } from '../../../lib/dims/columns';
import type { NutSize } from './types';

const SIZES = ['M1.6', 'M2', 'M2.5', 'M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12'];

// prettier-ignore
const ROWS = {
  d:     [1.6,  2,    2.5,  3,    4,    5,    6,    8,     10,    12],
  P:     [0.35, 0.4,  0.45, 0.5,  0.7,  0.8,  1,    1.25,  1.5,   1.75],
  sMax:  [3.2,  4,    5,    5.5,  7,    8,    10,   13,    17,    19],
  sMin:  [3.02, 3.82, 4.82, 5.32, 6.78, 7.78, 9.78, 12.73, 16.73, 18.67],
  eMin:  [3.41, 4.32, 5.45, 6.01, 7.66, 8.79, 11.05, 14.38, 18.9, 21.1],
  mMax:  [1.3,  1.6,  2,    2.4,  3.2,  4,    5,    6.5,   8,     10],
  mMin:  [1.05, 1.35, 1.75, 2.15, 2.9,  3.7,  4.7,  6.14,  7.64,  9.64],
  mwMin: [0.84, 1.08, 1.4,  1.72, 2.32, 2.96, 3.76, 4.91,  6.11,  7.71],
  dwMin: [2.4,  3.2,  4.1,  4.5,  5.8,  6.8,  8.8,  11.3,  15.3,  17.2],
  daMin: [1.6,  2,    2.5,  3,    4,    5,    6,    8,     10,    12],
  daMax: [1.84, 2.3,  2.9,  3.45, 4.6,  5.75, 6.75, 8.75,  10.8,  13],
};

export const DIN934: readonly NutSize[] = columns(ROWS, SIZES.length).map((c, i) => ({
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
