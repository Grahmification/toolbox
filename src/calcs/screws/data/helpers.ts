/** Preferred nominal lengths for socket screws. */
export const LENGTH_SERIES = [
  2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 80, 90, 100, 110, 120,
] as const;

/** The lengths from LENGTH_SERIES between min and max, inclusive. */
export function lengthRange(min: number, max: number): number[] {
  return LENGTH_SERIES.filter((l) => l >= min && l <= max);
}
