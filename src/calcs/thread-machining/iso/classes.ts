// Tolerance classes of ISO metric threads, such as 6g, 5g6g and 6H. The first grade is for the
// pitch diameter and the second for the crest diameter (major for external threads, minor for
// internal). One grade means both are the same.

import { EXTERNAL_MAJOR_GRADES, EXTERNAL_PITCH_GRADES, INTERNAL_GRADES } from './tables';
import type {
  ExternalMajorGrade,
  ExternalPitchGrade,
  ExternalPosition,
  InternalGrade,
  InternalPosition,
} from './tolerances';

export const EXTERNAL_POSITIONS: readonly ExternalPosition[] = ['e', 'f', 'g', 'h'];
export const INTERNAL_POSITIONS: readonly InternalPosition[] = ['G', 'H'];

export interface ExternalClass {
  readonly pitch: ExternalPitchGrade;
  readonly major: ExternalMajorGrade;
  readonly position: ExternalPosition;
}

export interface InternalClass {
  readonly pitch: InternalGrade;
  readonly minor: InternalGrade;
  readonly position: InternalPosition;
}

export const DEFAULT_EXTERNAL: ExternalClass = { pitch: 6, major: 6, position: 'g' };
export const DEFAULT_INTERNAL: InternalClass = { pitch: 6, minor: 6, position: 'H' };

/** Splits a class into grades and position. Both parts must have the same position. */
function split(text: string): { pitch: number; crest: number; position: string } | null {
  const match = /^(\d)([a-zA-Z])(?:(\d)\2)?$/.exec(text.trim());
  if (!match) return null;
  const [, pitch, position = '', crest = pitch] = match;
  return { pitch: Number(pitch), crest: Number(crest), position };
}

/** The member of `options` equal to `value`, which gives it the narrower type. */
const member = <T extends string | number>(options: readonly T[], value: string | number) =>
  options.find((option) => option === value);

/**
 * Parses an external class, or returns null if it isn't one. Case matters: g is external and G
 * internal. `5g` is not valid, as grade 5 doesn't exist for the major diameter; `5g6g` is.
 */
export function parseExternalClass(text: string): ExternalClass | null {
  const parts = split(text);
  if (!parts) return null;
  const pitch = member(EXTERNAL_PITCH_GRADES, parts.pitch);
  const major = member(EXTERNAL_MAJOR_GRADES, parts.crest);
  const position = member(EXTERNAL_POSITIONS, parts.position);
  return pitch && major && position ? { pitch, major, position } : null;
}

/** Parses an internal class, or returns null if it isn't one. */
export function parseInternalClass(text: string): InternalClass | null {
  const parts = split(text);
  if (!parts) return null;
  const pitch = member(INTERNAL_GRADES, parts.pitch);
  const minor = member(INTERNAL_GRADES, parts.crest);
  const position = member(INTERNAL_POSITIONS, parts.position);
  return pitch && minor && position ? { pitch, minor, position } : null;
}

/** Writes a class the usual way: `6g`, or `5g6g` when the grades differ. */
export function formatClass(cls: ExternalClass | InternalClass): string {
  const crest = 'major' in cls ? cls.major : cls.minor;
  const pitchPart = `${cls.pitch}${cls.position}`;
  return crest === cls.pitch ? pitchPart : `${pitchPart}${crest}${cls.position}`;
}
