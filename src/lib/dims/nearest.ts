// Picking the nearest valid value, for keeping a page's selection valid when a size or length
// doesn't exist for the chosen type.

/** The value in `values` closest to `target`; the smaller one on a tie. */
export function nearest<T>(values: readonly T[], target: number, key: (v: T) => number): T {
  let best = values[0];
  if (best === undefined) throw new Error('No values to choose from');
  for (const v of values) {
    if (Math.abs(key(v) - target) < Math.abs(key(best) - target)) best = v;
  }
  return best;
}

/** Thread diameter from a designation like 'M6' or 'M2.5', or undefined if it isn't one. */
export function diameterOf(size: string | null | undefined): number | undefined {
  const match = /^M(\d+(?:\.\d+)?)$/.exec(size ?? '');
  return match ? Number(match[1]) : undefined;
}
