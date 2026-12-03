<script lang="ts">
  // Top view: looking along the axis at the bearing face, with the thread and its dimensions.
  import Dimension, { type DimShape } from '../../../lib/drawing/Dimension.svelte';
  import { FIRST_ROW, type DimLabel } from '../../../lib/drawing/dimensionStyle';
  import type { NutSize } from '../data';
  import { topGeometry } from './geometry';
  import { nutLabels, topFlatsDim, type Pads } from './layout';

  interface Props {
    nut: NutSize;
    /** px per mm. */
    scale: number;
    pads: Pads;
    active?: string | null;
    onactive?: (name: string | null) => void;
  }

  let { nut, scale, pads, active = null, onactive }: Props = $props();

  const uid = $props.id();

  const geom = $derived(topGeometry(nut));
  const R = $derived(geom.cornerRadius * scale);
  const hs = $derived(geom.flatHalf * scale);
  const cx = $derived(pads.left + R);
  const cy = $derived(pads.top + hs);
  const width = $derived(pads.left + 2 * R + pads.right);
  const height = $derived(pads.top + 2 * hs + pads.bottom);

  const labels = $derived(nutLabels(nut));

  const hex = $derived(geom.hex.map((p) => `${cx + p.x * scale},${cy - p.y * scale}`).join(' '));
  const [bearing = 0, countersink = 0] = $derived(geom.circles.map((r) => r * scale));

  /** The thin major-diameter arc, anticlockwise on screen from `from` to `to`. */
  const majorArc = $derived.by(() => {
    const { radius, from, to } = geom.majorArc;
    const r = radius * scale;
    const at = (deg: number) => {
      const a = (deg * Math.PI) / 180;
      return `${cx + r * Math.cos(a)} ${cy - r * Math.sin(a)}`;
    };
    return `M${at(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 0 ${at(to)}`;
  });

  const dims = $derived.by((): { name: string; shape: DimShape; label: DimLabel }[] => [
    {
      name: 'e',
      label: labels.e,
      shape: {
        kind: 'linear',
        dir: 'h',
        a: { x: cx - R, y: cy },
        b: { x: cx + R, y: cy },
        at: cy - hs - FIRST_ROW,
      },
    },
    {
      name: 's',
      label: labels.s,
      shape: {
        kind: 'linear',
        dir: 'v',
        a: { x: cx - R / 2, y: cy - hs },
        b: { x: cx - R / 2, y: cy + hs },
        at: cx - R - topFlatsDim(nut, scale).offset,
      },
    },
  ]);
</script>

<svg {width} {height} viewBox="0 0 {width} {height}" role="img" aria-label="Top view">
  <defs>
    <!-- Lit from the top left, like the side view. -->
    <radialGradient id="{uid}-face" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" class="m-light" />
      <stop offset="0.55" class="m-mid" />
      <stop offset="1" class="m-dark" />
    </radialGradient>
  </defs>
  <!-- Chamfered corners, then the flat bearing face, the countersink and the hole. -->
  <polygon points={hex} class="chamfer" />
  <circle {cx} {cy} r={bearing} fill="url(#{uid}-face)" />
  <circle {cx} {cy} r={countersink} class="countersink" />
  <circle {cx} {cy} r={geom.minorRadius * scale} class="hole" />
  <line class="centre" x1={cx - R - 8} y1={cy} x2={cx + R + 8} y2={cy} />
  <line class="centre" x1={cx} y1={cy - hs - 8} x2={cx} y2={cy + hs + 8} />
  <polygon class="visible" points={hex} />
  <circle class="visible" {cx} {cy} r={bearing} />
  <circle class="visible" {cx} {cy} r={countersink} />
  <circle class="visible" {cx} {cy} r={geom.minorRadius * scale} />
  <path class="thin" d={majorArc} />
  {#each dims as dim (dim.name)}
    <Dimension {...dim} {active} {onactive} />
  {/each}
</svg>

<style>
  svg {
    display: block;
    overflow: visible;
    --m-light: #f1f3f5;
    --m-mid: #c3c8ce;
    --m-dark: #8d939b;
    --chamfer: #a9aeb5;
    --countersink: #7d838b;
    --hole: #2a2d31;
  }

  @media (prefers-color-scheme: dark) {
    svg {
      --m-light: #7a808a;
      --m-mid: #555a62;
      --m-dark: #3a3e44;
      --chamfer: #484c53;
      --countersink: #2c2f34;
      --hole: #111214;
    }
  }

  .m-light {
    stop-color: var(--m-light);
  }
  .m-mid {
    stop-color: var(--m-mid);
  }
  .m-dark {
    stop-color: var(--m-dark);
  }

  .chamfer {
    fill: var(--chamfer);
  }

  .countersink {
    fill: var(--countersink);
  }

  .hole {
    fill: var(--hole);
  }

  .visible,
  .thin,
  .centre {
    fill: none;
    stroke: var(--text-primary);
    stroke-linejoin: round;
  }

  .visible {
    stroke-width: 1.5;
  }

  .thin {
    stroke-width: 0.75;
  }

  .centre {
    stroke: var(--text-secondary);
    stroke-width: 0.6;
    stroke-dasharray: 12 3 2 3;
  }
</style>
