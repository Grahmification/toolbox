// DIN 7991 hexagon socket countersunk head screws, coarse thread, M3 to M12.
//
// DIN 7991 was replaced by ISO 10642, but the ISO version has a noticeably different head
// (e.g. M3 dk 6.72 instead of 6) and thread length, and DIN 7991 is what suppliers actually
// sell, so the DIN values are used.
//
// Compiled from public supplier catalogues and reference tables, not the standard itself.
// - Dimensions: the sources agree, except that one gives t min 1.55 for M4 where the others
//   give 1.5. None of them gives k min.
// - Lengths and fully threaded lengths: from a supplier ls/lg table. Lengths with no ls are
//   fully threaded. Its partially threaded rows all satisfy l - lg max = b.
// - b depends on length in DIN 7991 (l <= 125, 125 < l <= 200, l > 200). Every length listed
//   here is <= 70, so only the first band is stored.

import { columns } from '../../../lib/dims/columns';
import type { ScrewSize } from './types';

const SIZES = ['M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12'];

// prettier-ignore
const ROWS = {
  d:     [3,     4,     5,     6,     8,     10,    12],
  P:     [0.5,   0.7,   0.8,   1,     1.25,  1.5,   1.75],
  b:     [12,    14,    16,    18,    22,    26,    30],
  c:     [0.2,   0.3,   0.3,   0.3,   0.4,   0.5,   0.5],
  dkMax: [6,     8,     10,    12,    16,    20,    24],
  dkMin: [5.7,   7.64,  9.64,  11.57, 15.57, 19.48, 23.48],
  kMax:  [1.7,   2.3,   2.8,   3.3,   4.4,   5.5,   6.5],
  sNom:  [2,     2.5,   3,     4,     5,     6,     8],
  sMin:  [2.02,  2.52,  3.02,  4.02,  5.02,  6.02,  8.025],
  sMax:  [2.1,   2.6,   3.1,   4.12,  5.14,  6.14,  8.175],
  eMin:  [2.3,   2.87,  3.44,  4.58,  5.72,  6.86,  9.15],
  tMax:  [1.2,   1.8,   2.3,   2.5,   3.5,   4.4,   4.6],
  tMin:  [0.95,  1.5,   2.05,  2.25,  3.2,   4.1,   4.3],
  dsMax: [3,     4,     5,     6,     8,     10,    12],
  dsMin: [2.86,  3.82,  4.82,  5.82,  7.78,  9.78,  11.73],
  daMax: [3.6,   4.7,   5.7,   6.8,   9.2,   11.2,  13.7],
  rMin:  [0.1,   0.2,   0.2,   0.3,   0.5,   0.5,   1],
  fullThreadMaxL: [20, 25, 30, 35, 40, 40, 50],
};

// Not a regular series: the source table has no 45, 55 or 65 mm rows.
const LENGTHS: Record<string, readonly number[]> = {
  M3: [8, 10, 12, 16, 20, 25, 30],
  M4: [8, 10, 12, 16, 20, 25, 30, 35, 40],
  M5: [8, 10, 12, 16, 20, 25, 30, 35, 40, 50],
  M6: [8, 10, 12, 16, 20, 25, 30, 35, 40, 50],
  M8: [10, 12, 16, 20, 25, 30, 35, 40, 50, 60],
  M10: [12, 16, 20, 25, 30, 35, 40, 50, 60, 70],
  M12: [20, 25, 30, 35, 40, 50, 60, 70],
};

export const DIN7991: readonly ScrewSize[] = columns(ROWS, SIZES.length).map((c, i) => {
  const size = SIZES[i] ?? '';
  return {
    size,
    d: c.d,
    pitch: c.P,
    b: c.b,
    fullThreadMaxL: c.fullThreadMaxL,
    lengths: LENGTHS[size] ?? [],
    // DIN 7991 defines the max as the nominal size for dk, ds and t.
    dk: { nom: c.dkMax, min: c.dkMin, max: c.dkMax },
    k: { max: c.kMax },
    ds: { nom: c.dsMax, min: c.dsMin, max: c.dsMax },
    da: { max: c.daMax },
    r: { min: c.rMin },
    s: { nom: c.sNom, min: c.sMin, max: c.sMax },
    e: { min: c.eMin },
    t: { nom: c.tMax, min: c.tMin, max: c.tMax },
    angle: { nom: 90, min: 90, max: 92 },
    c: { nom: c.c },
  };
});
