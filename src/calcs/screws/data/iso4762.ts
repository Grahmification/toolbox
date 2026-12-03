// ISO 4762 hexagon socket head cap screws (replaces DIN 912), coarse thread, M1.6 to M12.
//
// Compiled from public supplier catalogues and reference tables, not the standard itself.
// - Dimensions: several sources agree on every value. One lists the knurled-head dk max; the
//   plain-head value is used here.
// - Fully threaded lengths: from a supplier data sheet that gives the length from which each
//   size is partially threaded.

import { columns } from '../../../lib/dims/columns';
import { lengthRange } from './helpers';
import type { ScrewSize } from './types';

const SIZES = ['M1.6', 'M2', 'M2.5', 'M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12'];

// prettier-ignore
const ROWS = {
  d:     [1.6,   2,     2.5,   3,     4,     5,     6,     8,     10,    12],
  P:     [0.35,  0.4,   0.45,  0.5,   0.7,   0.8,   1,     1.25,  1.5,   1.75],
  b:     [15,    16,    17,    18,    20,    22,    24,    28,    32,    36],
  dkMax: [3,     3.8,   4.5,   5.5,   7,     8.5,   10,    13,    16,    18],
  dkMin: [2.86,  3.62,  4.32,  5.32,  6.78,  8.28,  9.78,  12.73, 15.73, 17.73],
  kMax:  [1.6,   2,     2.5,   3,     4,     5,     6,     8,     10,    12],
  kMin:  [1.46,  1.86,  2.36,  2.86,  3.82,  4.82,  5.7,   7.64,  9.64,  11.57],
  sNom:  [1.5,   1.5,   2,     2.5,   3,     4,     5,     6,     8,     10],
  sMax:  [1.58,  1.58,  2.08,  2.58,  3.08,  4.095, 5.14,  6.14,  8.175, 10.175],
  sMin:  [1.52,  1.52,  2.02,  2.52,  3.02,  4.02,  5.02,  6.02,  8.025, 10.025],
  eMin:  [1.733, 1.733, 2.303, 2.873, 3.443, 4.583, 5.723, 6.863, 9.149, 11.429],
  tMin:  [0.7,   1,     1.1,   1.3,   2,     2.5,   3,     4,     5,     6],
  dsMax: [1.6,   2,     2.5,   3,     4,     5,     6,     8,     10,    12],
  dsMin: [1.46,  1.86,  2.36,  2.86,  3.82,  4.82,  5.82,  7.78,  9.78,  11.73],
  daMax: [2,     2.6,   3.1,   3.6,   4.7,   5.7,   6.8,   9.2,   11.2,  13.7],
  rMin:  [0.1,   0.1,   0.1,   0.1,   0.2,   0.2,   0.25,  0.4,   0.4,   0.6],
  wMin:  [0.55,  0.55,  0.85,  1.15,  1.4,   1.9,   2.3,   3.3,   4,     4.8],
  dwMin: [2.72,  3.48,  4.18,  5.07,  6.53,  8.03,  9.38,  12.33, 15.33, 17.23],
  lMin:  [2.5,   3,     4,     5,     6,     8,     10,    12,    16,    20],
  lMax:  [16,    20,    25,    30,    40,    50,    60,    80,    100,   120],
  // M1.6 to M2.5 are fully threaded at every length.
  fullThreadMaxL: [16, 20, 25, 20, 25, 25, 30, 35, 40, 50],
};

export const ISO4762: readonly ScrewSize[] = columns(ROWS, SIZES.length).map((c, i) => ({
  size: SIZES[i] ?? '',
  d: c.d,
  pitch: c.P,
  b: c.b,
  fullThreadMaxL: c.fullThreadMaxL,
  lengths: lengthRange(c.lMin, c.lMax),
  dk: { min: c.dkMin, max: c.dkMax },
  k: { min: c.kMin, max: c.kMax },
  ds: { min: c.dsMin, max: c.dsMax },
  da: { max: c.daMax },
  r: { min: c.rMin },
  s: { nom: c.sNom, min: c.sMin, max: c.sMax },
  e: { min: c.eMin },
  t: { min: c.tMin },
  dw: { min: c.dwMin },
  w: { min: c.wMin },
}));
