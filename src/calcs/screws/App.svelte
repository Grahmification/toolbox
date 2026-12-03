<script lang="ts">
  // Screw dimensions: pick a type, size and length; see the drawing and a table of dimensions.
  import Header from '../../lib/components/Header.svelte';
  import { formatNumber } from '../../lib/format';
  import { numberParam, readParams, writeParams } from '../../lib/url';
  import { lengthTolerance, threadLength } from './calc';
  import { finePitches, getScrewType, SCREW_TYPES, type Dim, type ScrewType } from './data';
  import Drawing from './drawing/Drawing.svelte';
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
    /** What the dimension is, shown as a tooltip on rows the drawing doesn't show. */
    hint?: string;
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
        ? {
            symbol: 'b',
            description: 'Thread length',
            text: 'Fully threaded',
            hint: 'The thread runs the whole length, apart from a short incomplete thread (run-out) just under the head.',
          }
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
      screw.c && {
        symbol: 'c',
        description: 'Head edge height (approx.)',
        dim: screw.c,
        hint: 'Height of the short cylindrical edge around the top of the head, above the cone. It keeps the edge from being sharp.',
      },
      screw.rf && {
        symbol: 'rf',
        description: 'Dome radius',
        dim: screw.rf,
        hint: 'Radius of the curved top of the button head.',
      },
      screw.dw && {
        symbol: 'dw',
        description: 'Bearing face diameter',
        dim: screw.dw,
        hint: 'Smallest diameter of the flat ring under the head that presses on the part. A counterbore, washer or the part surface should support at least this diameter.',
      },
      { symbol: 's', description: 'Socket across flats', name: 's', dim: screw.s },
      { symbol: 'e', description: 'Socket across corners', name: 'e', dim: screw.e },
      { symbol: 't', description: 'Socket depth', name: 't', dim: screw.t },
      screw.w && {
        symbol: 'w',
        description: 'Wall under socket',
        dim: screw.w,
        hint: 'Least material between the bottom of the socket and the underside of the head.',
      },
      {
        symbol: 'ds',
        description: 'Shank diameter',
        dim: screw.ds,
        hint: 'Diameter of the unthreaded part of the shank, between the head and the thread. Slightly smaller than the thread diameter.',
      },
      {
        symbol: 'da',
        description: 'Transition diameter',
        dim: screw.da,
        hint: 'Largest diameter of the rounded transition where the shank meets the head. The edge of the hole should clear it (e.g. with a chamfer) so the head sits flat.',
      },
      {
        symbol: 'r',
        description: 'Fillet radius',
        dim: screw.r,
        hint: 'Smallest radius of the rounded corner between the head and the shank. It strengthens the joint between them.',
      },
    ];
    return list.filter((r): r is Row => !!r);
  });

  // One tooltip for the table, positioned in the panel rather than the table's scrolling
  // wrapper so it isn't clipped. Shown on hover, and on focus for keyboards and touch.
  let tablePanel: HTMLElement | undefined = $state();
  let tip: { symbol: string; text: string; x: number; y: number } | null = $state(null);

  function showTip(row: Row, el: HTMLElement) {
    if (!tablePanel || !row.hint) return;
    const panel = tablePanel.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    tip = {
      symbol: row.symbol,
      text: row.hint,
      x: box.left - panel.left,
      y: box.bottom - panel.top,
    };
  }

  function hideTip(row: Row) {
    if (tip?.symbol === row.symbol) tip = null;
  }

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

  <section class="panel table-panel" bind:this={tablePanel}>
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
                {#if row.hint}
                  <button
                    type="button"
                    class="hint"
                    aria-describedby={tip?.symbol === row.symbol ? 'dim-tip' : undefined}
                    onpointerenter={(e) => showTip(row, e.currentTarget)}
                    onpointerleave={(e) => e.pointerType !== 'touch' && hideTip(row)}
                    onfocus={(e) => showTip(row, e.currentTarget)}
                    onblur={() => hideTip(row)}
                    onkeydown={(e) => e.key === 'Escape' && hideTip(row)}
                  >
                    {row.description}
                  </button>
                {:else}
                  {row.description}
                {/if}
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
    {#if tip}
      <div
        id="dim-tip"
        class="tip"
        role="tooltip"
        style:left="{tip.x}px"
        style:top="{tip.y + 4}px"
        style:max-width="min(320px, calc(100% - {tip.x + 8}px))"
      >
        {tip.text}
      </div>
    {/if}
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

  .table-panel {
    position: relative;
  }

  .hint {
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: help;
    text-decoration: underline dotted var(--text-secondary);
    text-underline-offset: 3px;
  }

  .tip {
    position: absolute;
    z-index: 1;
    width: max-content;
    padding: 6px 9px;
    font-size: 13px;
    line-height: 1.4;
    color: var(--text-primary);
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    pointer-events: none;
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
