<script lang="ts">
  // Side view: looking at a flat, bearing face down, with the thread hidden and the heights
  // dimensioned on the right.
  import Dimension, { type DimShape, type Pt } from '../../../lib/drawing/Dimension.svelte';
  import type { DimLabel } from '../../../lib/drawing/dimensionStyle';
  import type { NutSize, NutType } from '../data';
  import { collar, sideGeometry, type Point } from './geometry';
  import { nutLabels, sideDims, type Pads } from './layout';

  interface Props {
    type: NutType;
    nut: NutSize;
    /** px per mm. */
    scale: number;
    pads: Pads;
    active?: string | null;
    onactive?: (name: string | null) => void;
  }

  let { type, nut, scale, pads, active = null, onactive }: Props = $props();

  // Unique ids for the gradient and clip path, since several drawings can be on one page.
  const uid = $props.id();

  const geom = $derived(sideGeometry(type, nut));
  const ref = $derived(geom.ref);
  const R = $derived(ref.cornerRadius);
  const col = $derived(collar(nut));

  // mm (x across from the axis, y up from the bearing face) to px (y down).
  const X = (x: number) => pads.left + (R + x) * scale;
  const Y = (y: number) => pads.top + (ref.height - y) * scale;
  const P = (p: Point): Pt => ({ x: X(p.x), y: Y(p.y) });
  const points = (ps: readonly Point[]) => ps.map((p) => `${X(p.x)},${Y(p.y)}`).join(' ');

  const width = $derived(pads.left + 2 * R * scale + pads.right);
  const height = $derived(pads.top + ref.height * scale + pads.bottom);

  /** The three visible flats, lit from the top left: the left one lightest. */
  const flats = $derived([
    { cls: 'flat-left', from: -R, to: -ref.flatEdge },
    { cls: 'flat-mid', from: -ref.flatEdge, to: ref.flatEdge },
    { cls: 'flat-right', from: ref.flatEdge, to: R },
  ]);

  /** The chamfered areas above and below the chamfer lines (clipped to the outline). */
  const chamfers = $derived({
    top: points([...geom.chamferLines.top, { x: R, y: ref.m }, { x: -R, y: ref.m }]),
    bottom: points([...geom.chamferLines.bottom, { x: R, y: 0 }, { x: -R, y: 0 }]),
  });

  const labels = $derived(nutLabels(nut));

  const dims = $derived.by(() => {
    const offsets = sideDims(nut, scale);
    const bottom = P({ x: ref.chamferRadius, y: 0 });
    const list: { name: string; shape: DimShape; label: DimLabel }[] = [
      {
        name: 'm',
        label: labels.m,
        shape: {
          kind: 'linear',
          dir: 'v',
          a: P({ x: ref.topChamferRadius, y: ref.m }),
          b: bottom,
          at: X(R) + offsets.m,
        },
      },
    ];
    if (labels.h && offsets.h !== null) {
      list.push({
        name: 'h',
        label: labels.h,
        shape: {
          kind: 'linear',
          dir: 'v',
          a: P({ x: ref.topHalf, y: ref.height }),
          b: bottom,
          at: X(R) + offsets.h,
        },
      });
    }
    return list;
  });
</script>

<svg {width} {height} viewBox="0 0 {width} {height}" role="img" aria-label="Side view">
  <defs>
    <!-- The collar is a cylinder: lit from the left, darker round to the right. -->
    <linearGradient id="{uid}-collar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" class="c-edge" />
      <stop offset="0.3" class="c-light" />
      <stop offset="0.65" class="c-mid" />
      <stop offset="1" class="c-dark" />
    </linearGradient>
    <clipPath id="{uid}-clip">
      <polygon points={points(geom.outline)} />
    </clipPath>
  </defs>
  <g clip-path="url(#{uid}-clip)">
    {#each flats as flat (flat.cls)}
      <rect
        class={flat.cls}
        x={X(flat.from) - 0.3}
        y={Y(ref.m)}
        width={(flat.to - flat.from) * scale + 0.6}
        height={ref.m * scale}
      />
    {/each}
    <polygon class="chamfer-top" points={chamfers.top} />
    <polygon class="chamfer-bottom" points={chamfers.bottom} />
    {#if col}
      <rect
        x={X(-col.radius)}
        y={Y(ref.height)}
        width={2 * col.radius * scale}
        height={(ref.height - ref.m) * scale}
        fill="url(#{uid}-collar)"
      />
    {/if}
  </g>
  <polygon class="visible" points={points(geom.outline)} />
  {#each geom.edges as edge, i (i)}
    <polyline class="visible" points={points(edge)} />
  {/each}
  {#each geom.hidden as line, i (i)}
    <polyline class="hidden" points={points(line)} />
  {/each}
  <line class="centre" x1={X(0)} y1={Y(ref.height) - 8} x2={X(0)} y2={Y(0) + 8} />
  {#each dims as dim (dim.name)}
    <Dimension {...dim} {active} {onactive} />
  {/each}
</svg>

<style>
  svg {
    display: block;
    overflow: visible;
    --flat-left: #e4e7ea;
    --flat-mid: #c3c8ce;
    --flat-right: #9da3ab;
    --c-edge: #8d939b;
    --c-light: #f1f3f5;
    --c-mid: #c3c8ce;
    --c-dark: #7d838b;
  }

  @media (prefers-color-scheme: dark) {
    svg {
      --flat-left: #6e747d;
      --flat-mid: #555a62;
      --flat-right: #3f434a;
      --c-edge: #3a3e44;
      --c-light: #7a808a;
      --c-mid: #555a62;
      --c-dark: #2c2f34;
    }
  }

  .flat-left {
    fill: var(--flat-left);
  }
  .flat-mid {
    fill: var(--flat-mid);
  }
  .flat-right {
    fill: var(--flat-right);
  }

  .c-edge {
    stop-color: var(--c-edge);
  }
  .c-light {
    stop-color: var(--c-light);
  }
  .c-mid {
    stop-color: var(--c-mid);
  }
  .c-dark {
    stop-color: var(--c-dark);
  }

  /* The top chamfer faces up into the light; the bottom one faces away from it. */
  .chamfer-top {
    fill: #fff;
    opacity: 0.25;
  }

  .chamfer-bottom {
    fill: #000;
    opacity: 0.18;
  }

  .visible,
  .hidden,
  .centre {
    fill: none;
    stroke: var(--text-primary);
    stroke-linejoin: round;
  }

  .visible {
    stroke-width: 1.5;
  }

  .hidden {
    stroke-width: 0.75;
    stroke-dasharray: 4 2.5;
  }

  .centre {
    stroke: var(--text-secondary);
    stroke-width: 0.6;
    stroke-dasharray: 12 3 2 3;
  }
</style>
