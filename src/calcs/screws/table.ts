// Rows of the dimension table under the drawing.

import { formatNumber } from '../../lib/format';
import { lengthTolerance, threadLength } from './calc';
import { finePitches, type Dim, type ScrewSize, type ScrewType } from './data';

export interface Row {
  readonly symbol: string;
  readonly description: string;
  /** Name of the dimension in the drawing, for rows that are drawn. */
  readonly name?: string;
  readonly dim?: Dim;
  /** Text for the nominal column instead of a number, for rows without limits. */
  readonly text?: string;
  /** Muted note after the description. */
  readonly note?: string;
  /** What the dimension is, shown as a tooltip on rows the drawing doesn't show. */
  readonly hint?: string;
  readonly unit?: string;
}

/** Lists the fine pitches for a size, if any: the drawing and table are for coarse pitch. */
function fineNote(size: string): string | undefined {
  const fine = finePitches(size);
  return fine.length ? `coarse; fine: ${fine.map((p) => formatNumber(p)).join(', ')}` : undefined;
}

/** The table rows for a screw of nominal length `l`, skipping dimensions it doesn't have. */
export function dimensionRows(type: ScrewType, screw: ScrewSize, l: number): Row[] {
  const b = threadLength(screw, l);
  const list: (Row | false | undefined)[] = [
    {
      symbol: 'd',
      description: 'Thread',
      name: 'd',
      text: `${screw.size} × ${formatNumber(screw.pitch)} – 6g`,
      note: fineNote(screw.size),
    },
    {
      symbol: 'l',
      description: type === 'din7991' ? 'Length, including head' : 'Length',
      name: 'l',
      dim: lengthTolerance(l),
    },
    b === null
      ? {
          symbol: 'b',
          description: 'Thread length',
          text: 'Fully threaded',
          hint: 'The thread runs the whole length, apart from a short incomplete thread (run-out) just under the head.',
        }
      : { symbol: 'b', description: 'Thread length (reference)', name: 'b', dim: { nom: b } },
    { symbol: 'dk', description: 'Head diameter', name: 'dk', dim: screw.dk },
    { symbol: 'k', description: 'Head height', name: 'k', dim: screw.k },
    screw.angle && {
      symbol: 'α',
      description: 'Head angle',
      name: 'angle',
      dim: screw.angle,
      unit: '°',
    },
    screw.c && {
      symbol: 'c',
      description: 'Head edge height (approx.)',
      dim: screw.c,
      hint: 'Height of the short cylindrical edge around the top of the head, above the cone. It keeps the edge from being sharp.',
    },
    screw.rf && {
      symbol: 'rf',
      description: 'Dome radius',
      dim: screw.rf,
      hint: 'Radius of the curved top of the button head.',
    },
    screw.dw && {
      symbol: 'dw',
      description: 'Bearing face diameter',
      dim: screw.dw,
      hint: 'Smallest diameter of the flat ring under the head that presses on the part. A counterbore, washer or the part surface should support at least this diameter.',
    },
    { symbol: 's', description: 'Socket across flats', name: 's', dim: screw.s },
    { symbol: 'e', description: 'Socket across corners', name: 'e', dim: screw.e },
    { symbol: 't', description: 'Socket depth', name: 't', dim: screw.t },
    screw.w && {
      symbol: 'w',
      description: 'Wall under socket',
      dim: screw.w,
      hint: 'Least material between the bottom of the socket and the underside of the head.',
    },
    {
      symbol: 'ds',
      description: 'Shank diameter',
      dim: screw.ds,
      hint: 'Diameter of the unthreaded part of the shank, between the head and the thread. Slightly smaller than the thread diameter.',
    },
    {
      symbol: 'da',
      description: 'Transition diameter',
      dim: screw.da,
      hint: 'Largest diameter of the rounded transition where the shank meets the head. The edge of the hole should clear it (e.g. with a chamfer) so the head sits flat.',
    },
    {
      symbol: 'r',
      description: 'Fillet radius',
      dim: screw.r,
      hint: 'Smallest radius of the rounded corner between the head and the shank. It strengthens the joint between them.',
    },
  ];
  return list.filter((r): r is Row => !!r);
}
