// Metric thread helpers for the fastener pages.

import { formatNumber } from '../format';

// Fine pitches by size: the selection ISO 262 gives for screws, bolts and nuts, largest pitch
// first. Sizes below M8 have none in that selection. The pages only list them; the dimension
// tables are for the coarse pitch.

const FINE_PITCHES: Readonly<Record<string, readonly number[]>> = {
  M8: [1],
  M10: [1.25, 1],
  M12: [1.5, 1.25],
};

/** Fine pitches made for a thread size (e.g. 'M10'), or an empty list. */
export function finePitches(size: string): readonly number[] {
  return FINE_PITCHES[size] ?? [];
}

/**
 * Note for a thread row listing the fine pitches, if any (`coarse; fine: 1.25, 1`): the drawings
 * and tables are for the coarse pitch.
 */
export function finePitchNote(size: string): string | undefined {
  const fine = finePitches(size);
  return fine.length ? `coarse; fine: ${fine.map((p) => formatNumber(p)).join(', ')}` : undefined;
}

/** Approximate minor diameter of an external metric thread, as usually drawn: d − 1.22687·P. */
export function minorDiameter(thread: { readonly d: number; readonly pitch: number }): number {
  return thread.d - 1.22687 * thread.pitch;
}

/**
 * Minor diameter of an internal metric thread (the hole a nut's thread is cut in):
 * D1 = D − 1.082532·P.
 */
export function internalMinorDiameter(thread: {
  readonly d: number;
  readonly pitch: number;
}): number {
  return thread.d - 1.082532 * thread.pitch;
}
