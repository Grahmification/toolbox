// Rows of the dimension tables.

import type { Row } from '../../lib/components/DimensionTable.svelte';
import type { ExternalLimits, InternalLimits, Limits } from './limits';
import type { BasicSizes } from './profile';

/** Makes rows highlight together with the drawing, which names its dimensions by symbol. */
export const linked = (rows: readonly Row[]): Row[] => rows.map((r) => ({ ...r, name: r.symbol }));

const PITCH_HINT =
  'Where the teeth and the gaps between them are equally wide. It sets how the flanks fit, so it is the size to control and measure. The target is the middle of the tolerance.';

const row = (
  symbol: string,
  description: string,
  nom: number,
  limits: Limits,
  hint?: string,
): Row => ({
  symbol,
  description,
  dim: { nom, min: limits.min, max: limits.max },
  target: limits.target,
  hint,
});

export function externalRows(basic: BasicSizes, limits: ExternalLimits): Row[] {
  return [
    row(
      'd',
      'Major diameter',
      basic.major,
      limits.major,
      'Crest of the screw: the diameter of the blank.',
    ),
    row('d2', 'Pitch diameter', basic.pitch, limits.pitch, PITCH_HINT),
    {
      symbol: 'd3',
      description: 'Minor diameter',
      dim: { nom: basic.externalMinor, ...limits.minor },
      hint: 'Bottom of the rounded root. The standard gives it no tolerance. The maximum is for the basic root shape on the largest pitch diameter, and the minimum is for the smallest allowed root radius on the smallest pitch diameter.',
    },
    {
      symbol: 'R',
      description: 'Root radius',
      dim: { nom: basic.rootRadius, ...limits.rootRadius },
      hint: 'Smallest allowed radius anywhere in the root: an eighth of the pitch. A sharper root weakens the screw. The basic radius is the largest that still clears the nut in the basic profile.',
    },
  ];
}

export function internalRows(basic: BasicSizes, limits: InternalLimits): Row[] {
  return [
    {
      symbol: 'D',
      description: 'Major diameter',
      dim: { nom: basic.major, ...limits.major },
      hint: 'Only a minimum: the root may be deeper, as long as it clears the screw.',
    },
    row('D2', 'Pitch diameter', basic.pitch, limits.pitch, PITCH_HINT),
    row(
      'D1',
      'Minor diameter',
      basic.internalMinor,
      limits.minor,
      'Crest of the nut: the diameter of the bore.',
    ),
  ];
}
