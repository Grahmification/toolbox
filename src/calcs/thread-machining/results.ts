// Everything the page shows, worked out from its inputs.

import type { Inputs } from './inputs';
import { isStandard } from './iso/presets';
import { diameterRange } from './iso/tolerances';
import { externalTolerances, internalTolerances, ISO_FORM } from './iso/thread';
import {
  externalBeforeCoating,
  externalLimits,
  internalBeforeCoating,
  internalLimits,
  pitchClearance,
} from './limits';
import { millExternal, millInternal } from './milling';
import { basicSizes } from './profile';
import { bestWire, measureOverWires, wireRange } from './wires';

/**
 * Tip flat that suits both threads at the usual tolerances, as a fraction of the pitch. The nut needs
 * a tip of about P/8 or less to clear the screw's crest. The screw needs one a little wider than P/8
 * so that its root isn't too deep. The tolerances leave room for a value in between.
 */
const SUGGESTED_TIP = 0.137;

/** Expects a diameter and pitch that fit together. */
export function calculate(inputs: Inputs) {
  const { d, pitch } = inputs;
  const basic = basicSizes(ISO_FORM, d, pitch);
  const externalTol = externalTolerances(d, pitch, inputs.external);
  const internalTol = internalTolerances(d, pitch, inputs.internal);
  const external = externalLimits(ISO_FORM, basic, pitch, externalTol.tolerances);
  const internal = internalLimits(basic, internalTol.tolerances);
  const externalMachined = externalBeforeCoating(ISO_FORM, external, inputs.externalCoating / 1000);
  const internalMachined = internalBeforeCoating(ISO_FORM, internal, inputs.internalCoating / 1000);

  const best = bestWire(ISO_FORM, pitch);
  const wire = inputs.wire ?? best;
  const suggested = { diameter: Math.round(d * 6) / 10, tipFlat: SUGGESTED_TIP * pitch };
  const cutter = {
    diameter: inputs.cutter ?? suggested.diameter,
    tipFlat: inputs.tipFlat ?? suggested.tipFlat,
  };
  const sources = [...Object.values(externalTol.sources), ...Object.values(internalTol.sources)];

  return {
    basic,
    external,
    internal,
    externalMachined,
    internalMachined,
    clearance: pitchClearance(external, internal),
    wires: {
      best,
      range: wireRange(ISO_FORM, pitch, [external, externalMachined]),
      wire,
      finished: measureOverWires(ISO_FORM, pitch, external, wire),
      machined: measureOverWires(ISO_FORM, pitch, externalMachined, wire),
    },
    milling: {
      suggested,
      external: millExternal(ISO_FORM, pitch, externalMachined, cutter),
      internal: millInternal(ISO_FORM, pitch, internalMachined, cutter),
    },
    standard: isStandard(d, pitch),
    /** The standard has no tolerances for diameters this small or large. */
    outsideStandard: diameterRange(d) === null,
    calculated: sources.includes('calculated'),
    excluded: sources.includes('excluded'),
  };
}

export type Results = ReturnType<typeof calculate>;
