// Pure calculations from the screw specs: thread length, length tolerance and thread label.
// All values in mm (see data/types.ts), angles in degrees.

import { roundUm, type Dim } from '../../lib/dims/dim';
import type { ScrewSize } from './data';

/**
 * Thread length for nominal length `l`, measured from the tip, or null if the screw is threaded
 * right up to the head.
 */
export function threadLength(screw: ScrewSize, l: number): number | null {
  return l <= screw.fullThreadMaxL ? null : screw.b;
}

/** IT15 tolerance grade in µm, by nominal size range "over … up to and including". */
const IT15: readonly (readonly [upTo: number, um: number])[] = [
  [3, 400],
  [6, 480],
  [10, 580],
  [18, 700],
  [30, 840],
  [50, 1000],
  [80, 1200],
  [120, 1400],
  [180, 1600],
  [250, 1850],
];

/**
 * Length tolerance for nominal length `l`: js15 (±IT15/2), which ISO 4759-1 product grade A
 * specifies for all three screw types.
 */
export function lengthTolerance(l: number): Dim {
  const grade = IT15.find(([upTo]) => l <= upTo);
  if (!(l > 0) || !grade) throw new RangeError(`No IT15 grade for length ${l}`);
  const half = grade[1] / 2000;
  return { nom: l, min: roundUm(l - half), max: roundUm(l + half) };
}

/** Thread designation with tolerance class, e.g. `M6 – 6g`. */
export function threadLabel(screw: ScrewSize): string {
  return `${screw.size} – 6g`;
}
