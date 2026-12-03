<script lang="ts">
  // Table of the screw's dimensions. Drawn rows highlight together with the drawing; the others
  // explain themselves in a tooltip.
  import { formatNumber } from '../../lib/format';
  import type { ScrewSize, ScrewType } from './data';
  import { dimensionRows, type Row } from './table';

  interface Props {
    type: ScrewType;
    screw: ScrewSize;
    /** Nominal length, mm. */
    l: number;
    /** Name of the dimension highlighted in both the drawing and the table. */
    active?: string | null;
    /** Called with a drawn row's name on hover, and null when the pointer leaves. */
    onactive?: (name: string | null) => void;
  }

  let { type, screw, l, active = null, onactive }: Props = $props();

  const rows = $derived(dimensionRows(type, screw, l));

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
            onpointerenter={row.name ? () => onactive?.(row.name ?? null) : undefined}
            onpointerleave={row.name ? () => onactive?.(null) : undefined}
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

<style>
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
