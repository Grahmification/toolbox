// All dimensions are in millimetres, not base SI like the rest of the toolbox (see lib/dims/dim.ts).

import type { Dim } from '../../../lib/dims/dim';

export type { Dim };

export type NutType = 'din934' | 'din439b' | 'din985';

export interface NutSize {
  /** Thread designation, e.g. 'M6'. */
  readonly size: string;
  /** Nominal thread diameter. */
  readonly d: number;
  /** Coarse thread pitch. */
  readonly pitch: number;

  /** Width across flats. */
  readonly s: Dim;
  /** Width across corners. */
  readonly e: Dim;
  /** Nut height. For the nylon-insert nut, the height of the metal hex part only. */
  readonly m: Dim;
  /** Total height, including the nylon insert collar (nylon-insert nut only). */
  readonly h?: Dim;
  /** Minimum wrenching height: how much of the hex a spanner can grip. */
  readonly mw: Dim;
  /** Bearing face diameter. */
  readonly dw: Dim;
  /** Diameter of the countersink at the thread, on the bearing face. */
  readonly da: Dim;
}
