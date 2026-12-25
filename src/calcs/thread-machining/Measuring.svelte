<script lang="ts">
  // Readings over three wires, before coating and finished.
  import NumberInput from '../../lib/components/NumberInput.svelte';
  import { formatNumber } from '../../lib/format';
  import { RANGES, type Inputs } from './inputs';
  import type { Results } from './results';
  import type { WireWarning } from './wires';

  interface Props {
    inputs: Inputs;
    results: Results;
    onchange: (change: Partial<Inputs>) => void;
  }

  let { inputs, results, onchange }: Props = $props();
  const { best, range, finished, machined } = $derived(results.wires);

  const WARNINGS: Record<WireWarning, string> = {
    'near-crest': 'The wire is too large: it touches the flanks near the crest, or misses them.',
    'near-root': 'The wire is too small: it touches the flanks near the root, or rests on it.',
    'below-crest': 'The wire can sit below the crests at the limits. Use a larger wire.',
  };

  const readings = $derived(
    inputs.externalCoating
      ? [
          { label: 'Before coating', ...machined },
          { label: 'Finished', ...finished },
        ]
      : [{ label: 'Over wires', ...finished }],
  );
  const warnings = $derived([...new Set(readings.flatMap((r) => r.warnings))]);
</script>

<section class="panel">
  <h2 class="panel-title">Measuring the screw over three wires</h2>
  <div class="columns">
    <div>
      <NumberInput
        label="Wire diameter"
        name="wire"
        value={inputs.wire}
        {...RANGES.wire}
        placeholder="{formatNumber(best)} (best)"
        onchange={(wire) => onchange({ wire })}
      />
      <p class="small-text range">
        Wires from <strong class="num">
          {formatNumber(range.min)} to {formatNumber(range.max)} mm
        </strong> work for this thread.
      </p>
      {#each warnings as warning (warning)}<p class="warning">{WARNINGS[warning]}</p>{/each}
    </div>
    <table>
      <thead>
        <tr>
          <th>Reading (mm)</th><th class="n">Min</th><th class="n">Target</th><th class="n">Max</th>
        </tr>
      </thead>
      <tbody>
        {#each readings as { label, reading } (label)}
          <tr>
            <th>{label}</th>
            <td class="n">{formatNumber(reading.min)}</td>
            <td class="n">{formatNumber(reading.target)}</td>
            <td class="n">{formatNumber(reading.max)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <p class="muted small-text note">
      Readings include the correction for the lead angle. The best wire touches the flanks at the
      pitch line, where errors in the thread angle matter least. A thread micrometer reads the pitch
      diameter directly, so use the limits of d<sub>2</sub> instead.
    </p>
  </div>
</section>

<style>
  .columns {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 12px 40px;
  }

  .columns > div {
    max-width: 320px;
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

  .range {
    margin: 6px 0 0;
  }

  .note {
    flex: 1 1 280px;
    max-width: 60ch;
    margin: 0;
  }

  .warning {
    margin: 8px 0 0;
    color: var(--warn);
  }
</style>
