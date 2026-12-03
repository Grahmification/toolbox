// ISO 7380-1 hexagon socket button head screws, coarse thread, M3 to M12.
//
// Compiled from public supplier catalogues and reference tables, not the standard itself.
// - Dimensions: the sources agree, except that one source's t min row repeats its w min row;
//   the others' t min is used. rf is the dome radius (r1 in some tables). Some tables also list
//   dL and rt, which none of them defines, so they're left out.
// - Lengths: the range for each size from one reference, filled with the preferred length
//   series. (Others list much shorter ranges, e.g. M3 6-12, which match the older
//   ISO 7380:2004.)
// - Fully threaded lengths: no source gives them. ISO 7380-1 uses the same b as ISO 4762, so
//   the ISO 4762 cutoffs are assumed.

import { columns } from '../../../lib/dims/columns';
import { lengthRange } from './helpers';
import type { ScrewSize } from './types';

const SIZES = ['M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12'];

// prettier-ignore
const ROWS = {
  d:     [3,     4,     5,     6,     8,     10,    12],
  P:     [0.5,   0.7,   0.8,   1,     1.25,  1.5,   1.75],
  b:     [18,    20,    22,    24,    28,    32,    36],
  dkMax: [5.7,   7.6,   9.5,   10.5,  14,    17.5,  21],
  dkMin: [5.4,   7.24,  9.14,  10.07, 13.57, 17.07, 20.48],
  kMax:  [1.65,  2.2,   2.75,  3.3,   4.4,   5.5,   6.6],
  kMin:  [1.4,   1.95,  2.5,   3,     4.1,   5.2,   6.24],
  rfMax: [3.7,   4.6,   5.75,  6.15,  7.95,  9.8,   11.2],
  rfMin: [3.3,   4.2,   5.25,  5.65,  7.45,  9.2,   10.5],
  sNom:  [2,     2.5,   3,     4,     5,     6,     8],
  sMax:  [2.08,  2.58,  3.08,  4.095, 5.14,  6.14,  8.175],
  sMin:  [2.02,  2.52,  3.02,  4.02,  5.02,  6.02,  8.025],
  eMin:  [2.303, 2.873, 3.443, 4.583, 5.723, 6.863, 9.149],
  tMin:  [1.04,  1.3,   1.56,  2.08,  2.6,   3.12,  4.16],
  dsMax: [3,     4,     5,     6,     8,     10,    12],
  dsMin: [2.86,  3.82,  4.82,  5.82,  7.78,  9.78,  11.73],
  daMax: [3.6,   4.7,   5.7,   6.8,   9.2,   11.2,  13.7],
  rMin:  [0.1,   0.2,   0.2,   0.25,  0.4,   0.4,   0.6],
  wMin:  [0.2,   0.3,   0.38,  0.74,  1.05,  1.45,  1.63],
  dwMin: [5,     6.84,  8.74,  9.57,  13.07, 16.57, 19.68],
  lMin:  [6,     6,     6,     8,     12,    16,    20],
  lMax:  [30,    40,    50,    60,    80,    90,    90],
  fullThreadMaxL: [20, 25, 25, 30, 35, 40, 50],
};

export const ISO7380_1: readonly ScrewSize[] = columns(ROWS, SIZES.length).map((c, i) => ({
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
  rf: { min: c.rfMin, max: c.rfMax },
}));
