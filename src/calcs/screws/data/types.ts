// All dimensions are in millimetres (angles in degrees), not base SI like the rest of the toolbox.
// The data is copied from mm tables and only ever displayed or drawn, so converting it would make
// it harder to check against the sources for no benefit.

export type ScrewType = 'iso4762' | 'din7991' | 'iso7380-1';

/** A dimension and its limits. At least one field is set. */
export interface Dim {
  /** Nominal value, only where the source defines one. */
  readonly nom?: number;
  readonly min?: number;
  readonly max?: number;
}

export interface ScrewSize {
  /** Thread designation, e.g. 'M6'. */
  readonly size: string;
  /** Nominal thread diameter. */
  readonly d: number;
  /** Coarse thread pitch. */
  readonly pitch: number;
  /** Reference thread length, measured from the screw tip. */
  readonly b: number;
  /** Nominal lengths up to and including this are threaded right up to the head. */
  readonly fullThreadMaxL: number;
  /** Standard nominal lengths, ascending. For countersunk screws l includes the head. */
  readonly lengths: readonly number[];

  /** Head diameter. Countersunk: the theoretical sharp-edge diameter. */
  readonly dk: Dim;
  /** Head height. */
  readonly k: Dim;
  /** Unthreaded shank diameter. */
  readonly ds: Dim;
  /** Transition diameter under the head. */
  readonly da: Dim;
  /** Fillet radius under the head. */
  readonly r: Dim;

  /** Hex socket width across flats. */
  readonly s: Dim;
  /** Hex socket width across corners. */
  readonly e: Dim;
  /** Hex socket depth. */
  readonly t: Dim;

  /** Bearing face diameter (cap and button heads). */
  readonly dw?: Dim;
  /** Wall thickness between the bottom of the socket and the bearing face (cap and button heads). */
  readonly w?: Dim;
  /** Dome radius (button head). */
  readonly rf?: Dim;
  /** Included head angle (countersunk). */
  readonly angle?: Dim;
  /** Height of the cylindrical edge at the top of the head (countersunk, approximate). */
  readonly c?: Dim;
}
