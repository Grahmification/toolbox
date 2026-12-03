// Dimensions with tolerance limits, for the fastener pages. Values are in mm (degrees for
// angles), copied from mm tables, rather than in base SI like the rest of the toolbox.

import { formatNumber } from '../format';

/** A dimension and its limits. At least one field is set. */
export interface Dim {
  /** Nominal value, only where the source defines one. */
  readonly nom?: number;
  readonly min?: number;
  readonly max?: number;
}

/** The value to draw a dimension at: the nominal, else the max, else the min. */
export function drawValue(dim: Dim): number {
  const value = dim.nom ?? dim.max ?? dim.min;
  if (value === undefined) throw new Error('Dimension has no values');
  return value;
}

/** Rounds to the nearest µm, which removes floating-point noise from mm values. */
export const roundUm = (mm: number) => Math.round(mm * 1000) / 1000;

/** How a dimension's tolerance is written. Deviations are relative to `nom`. */
export type Tolerance =
  | { readonly kind: 'nominal'; readonly nom: number }
  | { readonly kind: 'limit'; readonly which: 'min' | 'max'; readonly value: number }
  | { readonly kind: 'symmetric'; readonly nom: number; readonly dev: number }
  | {
      readonly kind: 'deviations';
      readonly nom: number;
      readonly upper: number;
      readonly lower: number;
    };

/**
 * Picks how to write a dimension's tolerance:
 * - no limits: the nominal alone;
 * - one limit: that limit alone (`min 3`), even if there's a nominal;
 * - both limits: deviations from the nominal, or from the max if there's no nominal
 *   (`10 0/−0.22`). The nominal can lie outside the limits: socket widths are toleranced like
 *   holes, so both deviations can be positive (`5 +0.14/+0.02`).
 */
export function tolerance(dim: Dim): Tolerance {
  const { nom, min, max } = dim;
  if (min === undefined && max === undefined) {
    if (nom === undefined) throw new Error('Dimension has no values');
    return { kind: 'nominal', nom };
  }
  if (min === undefined || max === undefined) {
    return min === undefined
      ? { kind: 'limit', which: 'max', value: max as number }
      : { kind: 'limit', which: 'min', value: min };
  }
  const base = nom ?? max;
  const upper = roundUm(max - base);
  const lower = roundUm(min - base);
  if (upper === 0 && lower === 0) return { kind: 'nominal', nom: base };
  if (upper === -lower) return { kind: 'symmetric', nom: base, dev: upper };
  return { kind: 'deviations', nom: base, upper, lower };
}

/**
 * Formats a dimension with its tolerance on one line, upper deviation first: `10 0/−0.22`,
 * `20 ±0.42`, `5 +0.14/+0.02`, `min 3`. `unit` (e.g. `°`) follows the value and every non-zero
 * deviation.
 */
export function formatTol(dim: Dim, unit = ''): string {
  const { main, upper, lower } = tolParts(dim, unit);
  return upper === undefined ? main : `${main} ${upper}/${lower}`;
}

/**
 * A dimension's label split for drawing: `main` on the line, and for unequal deviations the
 * `upper` and `lower` deviations to stack after it. Symmetric and single-limit tolerances fit
 * in `main` (`20 ±0.42`, `min 3`).
 */
export interface TolParts {
  readonly main: string;
  readonly upper?: string;
  readonly lower?: string;
}

export function tolParts(dim: Dim, unit = ''): TolParts {
  const num = (v: number) => formatNumber(v) + unit;
  const dev = (v: number) => (v === 0 ? '0' : formatNumber(v, { sign: true }) + unit);
  const tol = tolerance(dim);
  switch (tol.kind) {
    case 'nominal':
      return { main: num(tol.nom) };
    case 'limit':
      return { main: `${tol.which} ${num(tol.value)}` };
    case 'symmetric':
      return { main: `${num(tol.nom)} ±${num(tol.dev)}` };
    case 'deviations':
      return { main: num(tol.nom), upper: dev(tol.upper), lower: dev(tol.lower) };
  }
}
