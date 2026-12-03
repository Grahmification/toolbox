// Fine pitches for metric threads, by size: the selection ISO 262 gives for screws, bolts and
// nuts, largest pitch first. Sizes below M8 have none in that selection. The page only lists
// them; the dimension tables are for the coarse pitch.

const FINE_PITCHES: Readonly<Record<string, readonly number[]>> = {
  M8: [1],
  M10: [1.25, 1],
  M12: [1.5, 1.25],
};

/** Fine pitches made for a thread size (e.g. 'M10'), or an empty list. */
export function finePitches(size: string): readonly number[] {
  return FINE_PITCHES[size] ?? [];
}
