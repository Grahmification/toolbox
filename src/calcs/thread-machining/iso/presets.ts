// Standard ISO metric thread sizes: the diameters and pitches of the general plan, in mm. Copied from
// a published copy of the standard.

/** 1 is preferred, 2 is the second choice and 3 is to be avoided where possible. */
export type Choice = 1 | 2 | 3;

export interface StandardSize {
  readonly d: number;
  readonly choice: Choice;
  /** Coarse pitch, or null for sizes that only have fine pitches. */
  readonly coarse: number | null;
  /** Fine pitches, largest first. */
  readonly fine: readonly number[];
}

// Some entries are for special uses only: 14 × 1.25 is for spark plugs, 35 × 1.5 is for bearing
// lock nuts, and 30 × 3 and 33 × 3 are to be avoided. They're still standard, so they're listed.
// prettier-ignore
const ROWS: readonly (readonly [number, Choice, number | null, readonly number[]])[] = [
  [1, 1, 0.25, [0.2]],
  [1.1, 2, 0.25, [0.2]],
  [1.2, 1, 0.25, [0.2]],
  [1.4, 2, 0.3, [0.2]],
  [1.6, 1, 0.35, [0.2]],
  [1.8, 2, 0.35, [0.2]],
  [2, 1, 0.4, [0.25]],
  [2.2, 2, 0.45, [0.25]],
  [2.5, 1, 0.45, [0.35]],
  [3, 1, 0.5, [0.35]],
  [3.5, 2, 0.6, [0.35]],
  [4, 1, 0.7, [0.5]],
  [4.5, 2, 0.75, [0.5]],
  [5, 1, 0.8, [0.5]],
  [5.5, 3, null, [0.5]],
  [6, 1, 1, [0.75]],
  [7, 2, 1, [0.75]],
  [8, 1, 1.25, [1, 0.75]],
  [9, 3, 1.25, [1, 0.75]],
  [10, 1, 1.5, [1.25, 1, 0.75]],
  [11, 3, 1.5, [1, 0.75]],
  [12, 1, 1.75, [1.5, 1.25, 1]],
  [14, 2, 2, [1.5, 1.25, 1]],
  [15, 3, null, [1.5, 1]],
  [16, 1, 2, [1.5, 1]],
  [17, 3, null, [1.5, 1]],
  [18, 2, 2.5, [2, 1.5, 1]],
  [20, 1, 2.5, [2, 1.5, 1]],
  [22, 2, 2.5, [2, 1.5, 1]],
  [24, 1, 3, [2, 1.5, 1]],
  [25, 3, null, [2, 1.5, 1]],
  [26, 3, null, [1.5]],
  [27, 2, 3, [2, 1.5, 1]],
  [28, 3, null, [2, 1.5, 1]],
  [30, 1, 3.5, [3, 2, 1.5, 1]],
  [32, 3, null, [2, 1.5]],
  [33, 2, 3.5, [3, 2, 1.5]],
  [35, 3, null, [1.5]],
  [36, 1, 4, [3, 2, 1.5]],
  [38, 3, null, [1.5]],
  [39, 2, 4, [3, 2, 1.5]],
  [40, 3, null, [3, 2, 1.5]],
  [42, 1, 4.5, [4, 3, 2, 1.5]],
  [45, 2, 4.5, [4, 3, 2, 1.5]],
  [48, 1, 5, [4, 3, 2, 1.5]],
  [50, 3, null, [3, 2, 1.5]],
  [52, 2, 5, [4, 3, 2, 1.5]],
  [55, 3, null, [4, 3, 2, 1.5]],
  [56, 1, 5.5, [4, 3, 2, 1.5]],
  [58, 3, null, [4, 3, 2, 1.5]],
  [60, 2, 5.5, [4, 3, 2, 1.5]],
  [62, 3, null, [4, 3, 2, 1.5]],
  [64, 1, 6, [4, 3, 2, 1.5]],
  [65, 3, null, [4, 3, 2, 1.5]],
  [68, 2, 6, [4, 3, 2, 1.5]],
  [70, 3, null, [6, 4, 3, 2, 1.5]],
  [72, 1, null, [6, 4, 3, 2, 1.5]],
  [75, 3, null, [4, 3, 2, 1.5]],
  [76, 2, null, [6, 4, 3, 2, 1.5]],
  [78, 3, null, [2]],
  [80, 1, null, [6, 4, 3, 2, 1.5]],
  [82, 3, null, [2]],
  [85, 2, null, [6, 4, 3, 2]],
  [90, 1, null, [6, 4, 3, 2]],
  [95, 2, null, [6, 4, 3, 2]],
  [100, 1, null, [6, 4, 3, 2]],
  [105, 2, null, [6, 4, 3, 2]],
  [110, 1, null, [6, 4, 3, 2]],
  [115, 2, null, [6, 4, 3, 2]],
  [120, 2, null, [6, 4, 3, 2]],
  [125, 1, null, [8, 6, 4, 3, 2]],
  [130, 2, null, [8, 6, 4, 3, 2]],
  [135, 3, null, [6, 4, 3, 2]],
  [140, 1, null, [8, 6, 4, 3, 2]],
  [145, 3, null, [6, 4, 3, 2]],
  [150, 2, null, [8, 6, 4, 3, 2]],
  [155, 3, null, [6, 4, 3]],
  [160, 1, null, [8, 6, 4, 3]],
  [165, 3, null, [6, 4, 3]],
  [170, 2, null, [8, 6, 4, 3]],
  [175, 3, null, [6, 4, 3]],
  [180, 1, null, [8, 6, 4, 3]],
  [185, 3, null, [6, 4, 3]],
  [190, 2, null, [8, 6, 4, 3]],
  [195, 3, null, [6, 4, 3]],
  [200, 1, null, [8, 6, 4, 3]],
  [205, 3, null, [6, 4, 3]],
  [210, 2, null, [8, 6, 4, 3]],
  [215, 3, null, [6, 4, 3]],
  [220, 1, null, [8, 6, 4, 3]],
  [225, 3, null, [6, 4, 3]],
  [230, 3, null, [8, 6, 4, 3]],
  [235, 3, null, [6, 4, 3]],
  [240, 2, null, [8, 6, 4, 3]],
  [245, 3, null, [6, 4, 3]],
  [250, 1, null, [8, 6, 4, 3]],
  [255, 3, null, [6, 4]],
  [260, 2, null, [8, 6, 4]],
  [265, 3, null, [6, 4]],
  [270, 3, null, [8, 6, 4]],
  [275, 3, null, [6, 4]],
  [280, 1, null, [8, 6, 4]],
  [285, 3, null, [6, 4]],
  [290, 3, null, [8, 6, 4]],
  [295, 3, null, [6, 4]],
  [300, 2, null, [8, 6, 4]],
];

export const STANDARD_SIZES: readonly StandardSize[] = ROWS.map(([d, choice, coarse, fine]) => ({
  d,
  choice,
  coarse,
  fine,
}));

/** All standard pitches of a size, coarse first. */
export function standardPitches(size: StandardSize): readonly number[] {
  return size.coarse === null ? size.fine : [size.coarse, ...size.fine];
}

/** Whether a diameter and pitch are a standard combination. */
export function isStandard(d: number, pitch: number): boolean {
  const size = STANDARD_SIZES.find((s) => s.d === d);
  return size !== undefined && standardPitches(size).includes(pitch);
}
