<script lang="ts">
  // Screw dimensions: pick a type, size and length; see the drawing and a table of dimensions.
  import DimensionTable from '../../lib/components/DimensionTable.svelte';
  import Header from '../../lib/components/Header.svelte';
  import { numberParam, readParams, writeParams } from '../../lib/url';
  import { getScrewType, SCREW_TYPES, type ScrewType } from './data';
  import Drawing from './drawing/Drawing.svelte';
  import { resolveSelection } from './selection';
  import { dimensionRows } from './table';

  /** Short names for the type selector, shown with the standard. */
  const TYPE_LABELS: Record<ScrewType, string> = {
    iso4762: 'Cap head',
    din7991: 'Countersunk',
    'iso7380-1': 'Button head',
  };

  const params = readParams();
  let selection = $state(
    resolveSelection(params.get('type'), params.get('size'), numberParam(params, 'l')),
  );
  const { type, screw, l } = $derived(selection);
  const info = $derived(getScrewType(type));

  $effect(() => writeParams({ type, size: screw.size, l }));

  function select(next: { type?: string; size?: string; l?: number }) {
    selection = resolveSelection(next.type ?? type, next.size ?? screw.size, next.l ?? l);
  }

  /** Name of the dimension highlighted in both the drawing and the table. */
  let active: string | null = $state(null);
</script>

<Header title="Screw dimensions" />

<main class="page">
  <section class="panel controls" aria-label="Screw">
    <label class="field">
      <span class="label">Type</span>
      <select
        name="type"
        class="input"
        value={type}
        onchange={(e) => select({ type: e.currentTarget.value })}
      >
        {#each SCREW_TYPES as t (t.type)}
          <option value={t.type}>{TYPE_LABELS[t.type]} ({t.standard})</option>
        {/each}
      </select>
    </label>

    <label class="field">
      <span class="label">Size</span>
      <select
        name="size"
        class="input"
        value={screw.size}
        onchange={(e) => select({ size: e.currentTarget.value })}
      >
        {#each info.sizes as s (s.size)}
          <option value={s.size}>{s.size}</option>
        {/each}
      </select>
    </label>

    <label class="field">
      <span class="label">Length (mm)</span>
      <select
        name="l"
        class="input num"
        value={l}
        onchange={(e) => select({ l: Number(e.currentTarget.value) })}
      >
        {#each screw.lengths as len (len)}
          <option value={len}>{len}</option>
        {/each}
      </select>
    </label>
  </section>

  <section class="panel">
    <h2 class="title">
      {info.name}, {info.standard}
      <span class="muted">– {screw.size} × {l}</span>
    </h2>
    <p class="muted small-text related">{info.related}.</p>
    <Drawing {type} {screw} {l} {active} onactive={(n) => (active = n)} />
  </section>

  <DimensionTable rows={dimensionRows(type, screw, l)} {active} onactive={(n) => (active = n)} />
</main>

<footer class="footer">
  Dimensions compiled from public supplier data. Check against the standard before relying on them
  for critical work. The length tolerance is js15 (product grade A).
  {#if type === 'iso7380-1'}
    The standard lengths and which lengths are fully threaded are the least certain data for button
    head screws.
  {/if}
</footer>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 12px 20px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .label {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  select.input {
    min-width: 80px;
  }

  .title {
    font-size: 16px;
  }

  .related {
    margin: 2px 0 8px;
  }
</style>
