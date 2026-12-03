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
