// Rows of the dimension table under the drawing.

import type { Row } from '../../lib/components/DimensionTable.svelte';
import { finePitchNote } from '../../lib/dims/threads';
import { formatNumber } from '../../lib/format';
import type { NutSize, NutType } from './data';

/** Thread designation with pitch and tolerance class, e.g. `M6 × 1 – 6H`. */
export function threadText(nut: NutSize): string {
  return `${nut.size} × ${formatNumber(nut.pitch)} – 6H`;
}

/** The table rows for a nut, skipping dimensions it doesn't have. */
export function dimensionRows(type: NutType, nut: NutSize): Row[] {
  const lock = type === 'din985';
  const list: (Row | false | undefined)[] = [
    {
      symbol: 'd',
      description: 'Thread',
      text: threadText(nut),
      note: finePitchNote(nut.size),
      hint: 'Metric internal thread, tolerance class 6H. The top view draws it the usual way: a thick circle for the hole (the minor diameter) and a thin three-quarter circle at the nominal diameter.',
    },
    { symbol: 's', description: 'Width across flats', name: 's', dim: nut.s },
    { symbol: 'e', description: 'Width across corners', name: 'e', dim: nut.e },
    {
      symbol: 'm',
      description: lock ? 'Height of the hex part' : 'Height',
      name: 'm',
      dim: nut.m,
    },
    nut.h && {
      symbol: 'h',
      description: 'Overall height, including the nylon insert',
      name: 'h',
      dim: nut.h,
    },
    {
      symbol: 'mw',
      description: 'Wrenching height',
      dim: nut.mw,
      hint: 'Least height of the flats a spanner can grip. It is less than m because the chamfers on the faces take some of the height.',
    },
    {
      symbol: 'dw',
      description: 'Bearing face diameter',
      dim: nut.dw,
      hint: 'Smallest allowed diameter of the flat ring on the face that presses on the part or washer. The outer circle in the top view is the edge of that ring, where the chamfer on the corners starts; it is drawn at a typical size, larger than this minimum.',
    },
    {
      symbol: 'da',
      description: 'Countersink diameter',
      dim: nut.da,
      hint: 'Diameter of the countersink at the mouth of the thread, on the bearing face: the second circle in the top view. It helps the bolt start, and keeps a raised first thread from stopping the nut sitting flat.',
    },
  ];
  return list.filter((r): r is Row => !!r);
}
