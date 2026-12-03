<script lang="ts">
  // Nut dimensions: pick a type and size; see the drawing and a table of dimensions.
  import DimensionTable from '../../lib/components/DimensionTable.svelte';
  import Header from '../../lib/components/Header.svelte';
  import { readParams, writeParams } from '../../lib/url';
  import { getNutType, NUT_TYPES, type NutType } from './data';
  import Drawing from './drawing/Drawing.svelte';
  import { resolveSelection } from './selection';
  import { dimensionRows } from './table';

  /** Short names for the type selector, shown with the standard. */
  const TYPE_LABELS: Record<NutType, string> = {
    din934: 'Hex nut',
    din439b: 'Thin (jam) nut',
    din985: 'Nylon lock nut',
  };

  const params = readParams();
  let selection = $state(resolveSelection(params.get('type'), params.get('size')));
  const { type, nut } = $derived(selection);
  const info = $derived(getNutType(type));

  $effect(() => writeParams({ type, size: nut.size }));

  function select(next: { type?: string; size?: string }) {
    selection = resolveSelection(next.type ?? type, next.size ?? nut.size);
  }

  /** Parts of the drawing whose sizes aren't in the data. */
  const drawnTypical = $derived(
    type === 'din985'
      ? 'chamfers, countersink, collar and nylon insert'
      : 'chamfers and countersinks',
  );

  /** Name of the dimension highlighted in both the drawing and the table. */
  let active: string | null = $state(null);
</script>

<Header title="Nut dimensions" />

<main class="page">
  <section class="panel controls" aria-label="Nut">
    <label class="field">
      <span class="label">Type</span>
      <select
        name="type"
        class="input"
        value={type}
        onchange={(e) => select({ type: e.currentTarget.value })}
      >
        {#each NUT_TYPES as t (t.type)}
          <option value={t.type}>{TYPE_LABELS[t.type]} ({t.standard})</option>
        {/each}
      </select>
    </label>

    <label class="field">
      <span class="label">Size</span>
      <select
        name="size"
        class="input"
        value={nut.size}
        onchange={(e) => select({ size: e.currentTarget.value })}
      >
        {#each info.sizes as s (s.size)}
          <option value={s.size}>{s.size}</option>
        {/each}
      </select>
    </label>
  </section>

  <section class="panel">
    <h2 class="title">
      {info.name}, {info.standard}
      <span class="muted">– {nut.size}</span>
    </h2>
    <p class="muted small-text related">{info.related}.</p>
    <Drawing {type} {nut} {active} onactive={(n) => (active = n)} />
  </section>

  <DimensionTable rows={dimensionRows(type, nut)} {active} onactive={(n) => (active = n)} />
</main>

<footer class="footer">
  Dimensions compiled from public supplier data. Check against the standard before relying on them
  for critical work. The thread tolerance class is 6H. The drawing's {drawnTypical} are drawn to typical
  proportions; only the values in the table come from the data.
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
