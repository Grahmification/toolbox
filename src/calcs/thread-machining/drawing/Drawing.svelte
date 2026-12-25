<script lang="ts">
  // Section through the engaged threads, nut above and screw below, with the tolerance of each part
  // shown as a band at true scale.
  import Dimension from '../../../lib/drawing/Dimension.svelte';
  import { ISO_FORM } from '../iso/thread';
  import type { Results } from '../results';
  import { threadGeometry, type Outlines, type Point } from './geometry';
  import { BAR_WIDTH, drawingLayout } from './layout';

  interface Props {
    pitch: number;
    results: Results;
    /** Name of the highlighted dimension, if any. */
    active?: string | null;
    onactive?: (name: string | null) => void;
  }

  let { pitch, results, active = null, onactive }: Props = $props();
  const clipId = $props.id();

  let width = $state(0);
  const { basic, external, internal } = $derived(results);
  const layout = $derived(
    width > 0 ? drawingLayout(ISO_FORM, pitch, basic, external, internal, width) : null,
  );
  const geometry = $derived(
    layout && threadGeometry(ISO_FORM, pitch, basic, external, internal, layout.halfLength),
  );

  const path = (points: readonly Point[]) =>
    points
      .map(({ x, r }) => layout!.toPx(x, r))
      .map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`)
      .join('');

  /** Room the legend needs to go left of the drawing, under the title. Otherwise it goes below. */
  const LEGEND_WIDTH = 130;
  const legendBeside = $derived(layout !== null && layout.labelsLeft >= LEGEND_WIDTH);

  /** Solid part: everything from its smallest outline to the top or bottom of the drawing. */
  function solid({ leastMaterial }: Outlines, edge: number) {
    const [first, last] = [leastMaterial[0]!, leastMaterial.at(-1)!];
    return `${path(leastMaterial)}V${edge}H${layout!.toPx(first.x, last.r).x}Z`;
  }

  /** Area between the two outlines. */
  const band = ({ leastMaterial, mostMaterial }: Outlines) =>
    `${path([...mostMaterial, ...[...leastMaterial].reverse()])}Z`;
</script>

<div class="drawing">
  <!-- Width is measured on an empty element: measuring .drawing itself would trigger "ResizeObserver
       loop" errors, because its height changes as the drawing re-renders. -->
  <div class="sizer" bind:clientWidth={width}></div>
  {#if layout && geometry}
    <svg
      class="part-view"
      width={layout.width}
      height={layout.height}
      role="img"
      aria-label="Section through the engaged nut and screw threads with their tolerance bands"
    >
      <clipPath id={clipId}>
        <rect x={layout.left} width={layout.right - layout.left} height={layout.height} />
      </clipPath>
      <g clip-path="url(#{clipId})">
        <path class="nut-solid" d={solid(geometry.nut, 0)} />
        <path class="screw-solid" d={solid(geometry.screw, layout.height)} />
        <path class="nut-band" d={band(geometry.nut)} />
        <path class="screw-band" d={band(geometry.screw)} />
        <path class="basic" d={path(geometry.basic)} />
      </g>
      <text class="part" x={layout.left + 8} y={16}>Nut</text>
      <text class="part" x={layout.left + 8} y={layout.height - 8}>Screw</text>
      {#each layout.bars as bar (bar.name)}
        <rect
          class="bar {bar.part}-band"
          class:active={active === bar.name}
          role="presentation"
          x={bar.x}
          y={bar.y}
          width={BAR_WIDTH}
          height={bar.height}
          onpointerenter={() => onactive?.(bar.name)}
          onpointerleave={() => onactive?.(null)}
        />
      {/each}
      {#each layout.dims as dim (dim.name)}
        <Dimension {...dim} {active} {onactive} />
      {/each}
    </svg>
    <ul class="legend muted small-text" class:beside={legendBeside}>
      <li><span class="swatch nut"></span>Nut tolerance</li>
      <li><span class="swatch screw"></span>Screw tolerance</li>
      <li><span class="line"></span>Basic profile</li>
    </ul>
  {/if}
</div>

<style>
  .drawing {
    position: relative;
    --solid: color-mix(in srgb, var(--text-primary) 14%, var(--surface));
    --nut-band: #2f9e6e;
    --screw-band: #9a5fd0;
  }

  .sizer {
    height: 0;
  }

  .nut-solid,
  .screw-solid {
    fill: var(--solid);
  }

  .nut-band {
    fill: color-mix(in srgb, var(--nut-band) 60%, var(--surface));
  }

  .screw-band {
    fill: color-mix(in srgb, var(--screw-band) 60%, var(--surface));
  }

  .bar.active {
    fill: var(--highlight);
  }

  .basic {
    fill: none;
    stroke: var(--text-primary);
    stroke-width: 0.9;
    stroke-dasharray: 7 3;
  }

  .part {
    fill: var(--text-secondary);
    font-size: 12px;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 18px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }

  .legend.beside {
    position: absolute;
    top: 0;
    left: 0;
    flex-direction: column;
    margin: 0;
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .swatch {
    width: 14px;
    height: 10px;
    border-radius: 2px;
  }

  .swatch.nut {
    background: color-mix(in srgb, var(--nut-band) 60%, var(--surface));
  }

  .swatch.screw {
    background: color-mix(in srgb, var(--screw-band) 60%, var(--surface));
  }

  .line {
    width: 20px;
    border-top: 1.5px dashed var(--text-primary);
  }
</style>
