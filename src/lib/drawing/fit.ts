// Fitting drawings into the available width.

/** Room a view needs around the part for its dimensions, px. */
export interface Pads {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/** Largest scale in [lo, hi] for which `fits(scale)` holds, assuming it holds below some limit. */
export function largestScale(fits: (scale: number) => boolean, lo = 0.05, hi = 1000): number {
  if (!fits(lo)) return lo;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}
