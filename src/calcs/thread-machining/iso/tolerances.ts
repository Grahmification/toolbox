// Tolerances and fundamental deviations of ISO metric threads. Published values are used where they
// exist. Everything else is calculated the way the standard calculated its tables: from the grade 6
// formula, rounded to a series of preferred numbers. Results are in µm; diameters and pitches are
// in mm and must be positive.

import {
  DEVIATIONS,
  EXTERNAL_MAJOR,
  EXTERNAL_MAJOR_GRADES,
  EXTERNAL_PITCH,
  EXTERNAL_PITCH_GRADES,
  INTERNAL_GRADES,
  INTERNAL_MINOR,
  INTERNAL_PITCH,
  RANGE_LIMITS,
  type PitchRow,
  type Row,
} from './tables';

export type ExternalMajorGrade = (typeof EXTERNAL_MAJOR_GRADES)[number];
export type ExternalPitchGrade = (typeof EXTERNAL_PITCH_GRADES)[number];
export type InternalGrade = (typeof INTERNAL_GRADES)[number];

export type ExternalPosition = 'e' | 'f' | 'g' | 'h';
export type InternalPosition = 'G' | 'H';

/**
 * Where a value comes from:
 * - `table`: published;
 * - `calculated`: the pitch isn't in the published table (for this diameter range);
 * - `excluded`: also calculated, but the table has the pitch and leaves this grade or position out
 *   on purpose, because it's too coarse for the pitch.
 */
export type Source = 'table' | 'calculated' | 'excluded';

export interface Value {
  readonly um: number;
  readonly source: Source;
}

/** Preferred numbers (R40 series) that the published values are rounded to. */
// prettier-ignore
const PREFERRED = [
  1, 1.06, 1.12, 1.18, 1.25, 1.32, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2, 2.12, 2.24, 2.36, 2.5, 2.65,
  2.8, 3, 3.15, 3.35, 3.55, 3.75, 4, 4.25, 4.5, 4.75, 5, 5.3, 5.6, 6, 6.3, 6.7, 7.1, 7.5, 8, 8.5,
  9, 9.5, 10,
];

/** Rounds to the nearest preferred number, then to a whole number. */
export function roundPreferred(value: number): number {
  const decade = 10 ** Math.floor(Math.log10(value));
  const nearest = PREFERRED.reduce((best, n) =>
    Math.abs(n * decade - value) < Math.abs(best * decade - value) ? n : best,
  );
  // Clears floating-point noise so halves are exact. They go to the even number, as in the
  // published tables (42.5 is given as 42 and 37.5 as 38).
  const exact = Number((nearest * decade).toPrecision(6));
  const floor = Math.floor(exact);
  return exact - floor === 0.5 ? floor + (floor % 2) : Math.round(exact);
}

/** The published diameter range containing `d` (over, up to and including), or null if none. */
export function diameterRange(d: number): { readonly over: number; readonly upTo: number } | null {
  for (let i = 1; i < RANGE_LIMITS.length; i++) {
    const over = RANGE_LIMITS[i - 1] as number;
    const upTo = RANGE_LIMITS[i] as number;
    if (d > over && d <= upTo) return { over, upTo };
  }
  return null;
}

// Tolerances of the other grades, as multiples of grade 6. Internal pitch diameter tolerances are
// multiples of the external grade 6 one, so they have no 1.
const EXTERNAL_MAJOR_FACTORS: Record<ExternalMajorGrade, number> = { 4: 0.63, 6: 1, 8: 1.6 };
// prettier-ignore
const EXTERNAL_PITCH_FACTORS: Record<ExternalPitchGrade, number> = {
  3: 0.5, 4: 0.63, 5: 0.8, 6: 1, 7: 1.25, 8: 1.6, 9: 2,
};
// prettier-ignore
const INTERNAL_MINOR_FACTORS: Record<InternalGrade, number> = {
  4: 0.63, 5: 0.8, 6: 1, 7: 1.25, 8: 1.6,
};
// prettier-ignore
const INTERNAL_PITCH_FACTORS: Record<InternalGrade, number> = {
  4: 0.85, 5: 1.06, 6: 1.32, 7: 1.7, 8: 2.12,
};

/** Published value if there is one, else grade 6 times the grade's factor, rounded. */
function lookUp(row: Row | undefined, column: number, grade6: () => number, factor: number): Value {
  const published = row?.[column];
  if (typeof published === 'number') return { um: published, source: 'table' };
  return { um: roundPreferred(grade6() * factor), source: row ? 'excluded' : 'calculated' };
}

function pitchRow(table: readonly PitchRow[], d: number, pitch: number): Row | undefined {
  const range = diameterRange(d);
  return table.find(([upTo, p]) => upTo === range?.upTo && p === pitch)?.[2];
}

/** Major diameter tolerance of the external thread. */
export function externalMajorTolerance(pitch: number, grade: ExternalMajorGrade): Value {
  const row = EXTERNAL_MAJOR.get(pitch);
  const grade6 = () =>
    row?.[EXTERNAL_MAJOR_GRADES.indexOf(6)] ??
    roundPreferred(180 * pitch ** (2 / 3) - 3.15 / Math.sqrt(pitch));
  return lookUp(row, EXTERNAL_MAJOR_GRADES.indexOf(grade), grade6, EXTERNAL_MAJOR_FACTORS[grade]);
}

/**
 * Pitch diameter tolerance of the external thread, grade 6. The formula uses the geometric mean of
 * the diameter range, or the diameter itself outside the published ranges.
 */
function externalPitchGrade6(d: number, pitch: number): number {
  const published = pitchRow(EXTERNAL_PITCH, d, pitch)?.[EXTERNAL_PITCH_GRADES.indexOf(6)];
  if (typeof published === 'number') return published;
  const range = diameterRange(d);
  const mean = range ? Math.sqrt(range.over * range.upTo) : d;
  return roundPreferred(90 * pitch ** 0.4 * mean ** 0.1);
}

/** Pitch diameter tolerance of the external thread. */
export function externalPitchTolerance(d: number, pitch: number, grade: ExternalPitchGrade): Value {
  return lookUp(
    pitchRow(EXTERNAL_PITCH, d, pitch),
    EXTERNAL_PITCH_GRADES.indexOf(grade),
    () => externalPitchGrade6(d, pitch),
    EXTERNAL_PITCH_FACTORS[grade],
  );
}

/** Pitch diameter tolerance of the internal thread. */
export function internalPitchTolerance(d: number, pitch: number, grade: InternalGrade): Value {
  return lookUp(
    pitchRow(INTERNAL_PITCH, d, pitch),
    INTERNAL_GRADES.indexOf(grade),
    () => externalPitchGrade6(d, pitch),
    INTERNAL_PITCH_FACTORS[grade],
  );
}

/**
 * Minor diameter tolerance of the internal thread, grade 6. There's one formula for pitches up to
 * 0.8 mm and another from 1 mm; between them the result is interpolated.
 */
function internalMinorGrade6(pitch: number): number {
  const small = (p: number) => 433 * p - 190 * p ** 1.22;
  const large = (p: number) => 230 * p ** 0.7;
  if (pitch <= 0.8) return small(pitch);
  if (pitch >= 1) return large(pitch);
  return small(0.8) + ((large(1) - small(0.8)) * (pitch - 0.8)) / 0.2;
}

/** Minor diameter tolerance of the internal thread. */
export function internalMinorTolerance(pitch: number, grade: InternalGrade): Value {
  const row = INTERNAL_MINOR.get(pitch);
  const grade6 = () =>
    row?.[INTERNAL_GRADES.indexOf(6)] ?? roundPreferred(internalMinorGrade6(pitch));
  return lookUp(row, INTERNAL_GRADES.indexOf(grade), grade6, INTERNAL_MINOR_FACTORS[grade]);
}

/**
 * Fundamental deviation: how far the tolerance zone starts from the basic size. Zero or negative
 * for external threads (upper limit), zero or positive for internal threads (lower limit).
 */
export function fundamentalDeviation(
  pitch: number,
  position: ExternalPosition | InternalPosition,
): Value {
  if (position === 'h' || position === 'H') return { um: 0, source: 'table' };
  const column = { e: 0, f: 1, g: 2, G: 2 }[position];
  const offset = { e: 50, f: 30, g: 15, G: 15 }[position];
  const { um, source } = lookUp(DEVIATIONS.get(pitch), column, () => offset + 11 * pitch, 1);
  return { um: position === 'G' ? um : -um, source };
}
