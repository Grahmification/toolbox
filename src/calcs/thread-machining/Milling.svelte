<script lang="ts">
  // Path values for a single-profile thread mill, for both threads.
  import NumberInput from '../../lib/components/NumberInput.svelte';
  import { formatNumber } from '../../lib/format';
  import { RANGES, type Inputs } from './inputs';
  import type { MillingPath, MillingWarning } from './milling';
  import type { Results } from './results';

  interface Props {
    inputs: Inputs;
    results: Results;
    onchange: (change: Partial<Inputs>) => void;
  }

  let { inputs, results, onchange }: Props = $props();
  const { suggested, external, internal } = $derived(results.milling);

  const WARNINGS: Record<MillingWarning, string> = {
    'tip-too-wide': 'The cutter tip is too wide: the root is too shallow for the mating crest.',
    'tip-too-narrow': 'The cutter tip is too narrow: the root is deeper than the minimum.',
    'cutter-too-large': "The cutter doesn't fit in the bore.",
    'cutter-large': 'The cutter is large for this thread and will also cut into the flanks.',
  };

  /** There's no path if the cutter is as large as the thread. */
  const positive = (v: number) => (v > 0 ? formatNumber(v) : '–');

  const ROWS: readonly (readonly [string, (path: MillingPath) => string])[] = [
    ['Path diameter (cutter centre)', (p) => positive(p.pathDiameter)],
    ['Path radius', (p) => positive(p.pathRadius)],
    ['Root diameter', (p) => formatNumber(p.rootDiameter)],
    ['Radial depth of cut', (p) => formatNumber(p.radialDepth)],
    ['Axial travel per turn', (p) => formatNumber(p.pitch)],
    ['Lead angle', (p) => `${formatNumber((p.leadAngle * 180) / Math.PI, { maxDecimals: 2 })}°`],
  ];
</script>

<section class="panel">
  <h2 class="panel-title">Thread milling, single-profile cutter</h2>
  <div class="columns">
    <div>
      <div class="fields">
        <NumberInput
          label="Cutter diameter"
          name="cutter"
          value={inputs.cutter}
          {...RANGES.cutter}
          placeholder={formatNumber(suggested.diameter)}
          onchange={(cutter) => onchange({ cutter })}
        />
        <NumberInput
          label="Tip flat"
          name="tip"
          value={inputs.tipFlat}
          {...RANGES.tipFlat}
          placeholder={formatNumber(suggested.tipFlat)}
          onchange={(tipFlat) => onchange({ tipFlat })}
        />
      </div>
      {#each external.warnings as warning (warning)}<p class="warning">
          Screw: {WARNINGS[warning]}
        </p>{/each}
      {#each internal.warnings as warning (warning)}<p class="warning">
          Nut: {WARNINGS[warning]}
        </p>{/each}
      <p class="muted small-text note">
        For a 60° cutter with one row of teeth, cutting to the target pitch diameter. The tip flat
        is the width of the flat at the end of the teeth. If the fields are empty, a typical cutter
        is used. A flat tip leaves corners in the root: where the screw's root radius matters, use a
        cutter with a tip radius of at least {formatNumber(results.externalMachined.rootRadius.min)} mm.
      </p>
    </div>
    <table>
      <thead>
        <tr>
          <th>
            Target size{inputs.externalCoating || inputs.internalCoating ? ' before coating' : ''} (mm)
          </th><th class="n">Screw</th><th class="n">Nut</th>
        </tr>
      </thead>
      <tbody>
        {#each ROWS as [label, value] (label)}
          <tr>
            <th>{label}</th><td class="n">{value(external)}</td><td class="n">{value(internal)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>

<style>
  .fields {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 20px;
  }

  .columns {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 12px 40px;
  }

  .columns > div {
    flex: 1 1 280px;
    max-width: 60ch;
  }

  table {
    border-collapse: collapse;
    font-size: 14px;
  }

  th,
  td {
    padding: 4px 10px;
    text-align: left;
    font-weight: 400;
    border-bottom: 1px solid var(--border);
  }

  thead th {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .n {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .note {
    margin: 10px 0 0;
  }

  .warning {
    margin: 8px 0 0;
    color: var(--warn);
  }
</style>
