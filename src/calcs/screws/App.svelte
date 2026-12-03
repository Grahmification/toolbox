<script lang="ts">
  // Screw dimensions: pick a type, size and length; see the drawing and a table of dimensions.
  import Header from '../../lib/components/Header.svelte';
  import { formatNumber } from '../../lib/format';
  import { numberParam, readParams, writeParams } from '../../lib/url';
  import { lengthTolerance, threadLength } from './calc';
  import { finePitches, getScrewType, SCREW_TYPES, type Dim, type ScrewType } from './data';
  import Drawing from './Drawing.svelte';
  import { resolveSelection } from './selection';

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

  interface Row {
    symbol: string;
    description: string;
    /** Name of the dimension in the drawing, for rows that are drawn. */
    name?: string;
    dim?: Dim;
    /** Text for the nominal column instead of a number, for rows without limits. */
    text?: string;
    /** Muted note after the description. */
    note?: string;
    unit?: string;
  }

  /** Lists the fine pitches for a size, if any: the drawing and table are for coarse pitch. */
  function fineNote(size: string): string | undefined {
    const fine = finePitches(size);
    return fine.length ? `coarse; fine: ${fine.map((p) => formatNumber(p)).join(', ')}` : undefined;
  }

  const rows = $derived.by((): Row[] => {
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
        ? { symbol: 'b', description: 'Thread length', text: 'Fully threaded' }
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
      screw.c && { symbol: 'c', description: 'Head edge height (approx.)', dim: screw.c },
      screw.rf && { symbol: 'rf', description: 'Dome radius', dim: screw.rf },
      screw.dw && { symbol: 'dw', description: 'Bearing face diameter', dim: screw.dw },
      { symbol: 's', description: 'Socket across flats', name: 's', dim: screw.s },
      { symbol: 'e', description: 'Socket across corners', name: 'e', dim: screw.e },
      { symbol: 't', description: 'Socket depth', name: 't', dim: screw.t },
      screw.w && { symbol: 'w', description: 'Wall under socket', dim: screw.w },
      { symbol: 'ds', description: 'Shank diameter', dim: screw.ds },
      { symbol: 'da', description: 'Transition diameter', dim: screw.da },
      { symbol: 'r', description: 'Fillet radius', dim: screw.r },
    ];
    return list.filter((r): r is Row => !!r);
  });

  const fmt = (v: number | undefined, unit = '') => (v === undefined ? '' : formatNumber(v) + unit);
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

  <section class="panel">
    <h2 class="panel-title">Dimensions (mm)</h2>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Symbol</th>
            <th scope="col" class="desc">Description</th>
            <th scope="col" class="n">Nominal</th>
            <th scope="col" class="n">Min</th>
            <th scope="col" class="n">Max</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as row (row.symbol)}
            <tr
              class:drawn={row.name}
              class:active={row.name !== undefined && row.name === active}
              onpointerenter={row.name ? () => (active = row.name ?? null) : undefined}
              onpointerleave={row.name ? () => (active = null) : undefined}
            >
              <th scope="row" class="sym">
                {row.symbol[0]}<sub>{row.symbol.slice(1)}</sub>
              </th>
              <td class="desc">
                {row.description}
                {#if row.note}<span class="muted note">({row.note})</span>{/if}
              </td>
              {#if row.text !== undefined}
                <td class="n" colspan="3">{row.text}</td>
              {:else}
                <td class="n">{fmt(row.dim?.nom, row.unit)}</td>
                <td class="n">{fmt(row.dim?.min, row.unit)}</td>
                <td class="n">{fmt(row.dim?.max, row.unit)}</td>
              {/if}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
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

  .table-wrap {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
  }

  th,
  td {
    padding: 4px 10px;
    text-align: left;
    border-bottom: 1px solid var(--border);
    white-space: nowrap;
  }

  thead th {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .sym {
    font-style: italic;
    font-weight: 500;
  }

  .desc {
    width: 100%;
    white-space: normal;
  }

  .note {
    font-size: 13px;
  }

  .n {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 600px) {
    th,
    td {
      padding: 4px 5px;
    }

    table {
      font-size: 13px;
    }
  }

  tr.drawn .sym {
    color: var(--accent);
  }

  tr.active {
    background: var(--surface-2);
  }

  tr.active .sym {
    color: var(--highlight);
  }
</style>
