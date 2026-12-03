/**
 * Turns a table written row by row (one array per dimension, one entry per size, like the
 * source tables) into one record per size. Writing the data this way keeps it easy to check
 * against the sources line by line.
 */
export function columns<K extends string>(
  rows: Record<K, readonly number[]>,
  count: number,
): Record<K, number>[] {
  const keys = Object.keys(rows) as K[];
  for (const key of keys) {
    if (rows[key].length !== count) {
      throw new Error(`Row '${key}' has ${rows[key].length} entries, expected ${count}`);
    }
  }
  return Array.from(
    { length: count },
    (_, i) => Object.fromEntries(keys.map((key) => [key, rows[key][i]])) as Record<K, number>,
  );
}

/** Preferred nominal lengths for socket screws. */
export const LENGTH_SERIES = [
  2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 80, 90, 100, 110, 120,
] as const;

/** The lengths from LENGTH_SERIES between min and max, inclusive. */
export function lengthRange(min: number, max: number): number[] {
  return LENGTH_SERIES.filter((l) => l >= min && l <= max);
}
