<script lang="ts">
  // Limits of both threads, with the sizes to machine if there's a coating.
  import DimensionTable from '../../lib/components/DimensionTable.svelte';
  import { formatNumber } from '../../lib/format';
  import type { Inputs } from './inputs';
  import type { Results } from './results';
  import { externalRows, internalRows, linked } from './table';

  interface Props {
    inputs: Inputs;
    results: Results;
    /** Name of the dimension highlighted in both the drawing and the tables. */
    active?: string | null;
    onactive?: (name: string | null) => void;
  }

  let { inputs, results, active = null, onactive }: Props = $props();
  const { basic, clearance } = $derived(results);
</script>

<div class="tables">
  <DimensionTable
    title="Screw{inputs.externalCoating ? ', finished' : ''} (mm)"
    nominal="Basic"
    showTarget
    rows={linked(externalRows(basic, results.external))}
    {active}
    {onactive}
  />
  <DimensionTable
    title="Nut{inputs.internalCoating ? ', finished' : ''} (mm)"
    nominal="Basic"
    showTarget
    rows={linked(internalRows(basic, results.internal))}
    {active}
    {onactive}
  />
  {#if inputs.externalCoating}
    <DimensionTable
      title="Screw, machine to before coating (mm)"
      nominal="Basic"
      showTarget
      rows={externalRows(basic, results.externalMachined)}
    />
  {/if}
  {#if inputs.internalCoating}
    <DimensionTable
      title="Nut, machine to before coating (mm)"
      nominal="Basic"
      showTarget
      rows={internalRows(basic, results.internalMachined)}
    />
  {/if}
</div>
{#if inputs.externalCoating || inputs.internalCoating}
  <p class="muted small-text note">
    The chosen class applies to the finished, coated thread. A coating changes the pitch diameter by
    four times its thickness and the other diameters by twice. The thickness is taken as exact, so
    any variation in it uses up part of the tolerance: aim for the target.
  </p>
{/if}
<p class="panel clearance">
  Pitch diameter clearance: <strong class="num">
    {formatNumber(clearance.min)} to {formatNumber(clearance.max)} mm
  </strong>
</p>

<style>
  .tables {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr));
    gap: 12px;
  }

  .note {
    max-width: 75ch;
    margin: 10px 0 0;
  }

  .clearance {
    margin: 12px 0 0;
  }
</style>
