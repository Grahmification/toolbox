<script lang="ts">
  // Top view: looking down on the head, with the hex socket and its dimensions.
  import Dimension, { type DimShape } from '../../../lib/drawing/Dimension.svelte';
  import { FIRST_ROW, type DimLabel } from '../../../lib/drawing/dimensionStyle';
  import type { ScrewSize, ScrewType } from '../data';
  import { topGeometry } from './geometry';
  import { screwLabels, topSocketDim, type Pads } from './layout';

  interface Props {
    type: ScrewType;
    screw: ScrewSize;
    /** px per mm. */
    scale: number;
    pads: Pads;
    active?: string | null;
    onactive?: (name: string | null) => void;
  }

  let { type, screw, scale, pads, active = null, onactive }: Props = $props();

  const uid = $props.id();

  const geom = $derived(topGeometry(type, screw));
  const R = $derived(geom.headRadius * scale);
  const cx = $derived(pads.left + R);
  const cy = $derived(pads.top + R);
  const width = $derived(pads.left + 2 * R + pads.right);
  const height = $derived(pads.top + 2 * R + pads.bottom);

  // Lengths in the labels don't matter here; only the head's are used.
  const labels = $derived(screwLabels(type, screw, screw.lengths[0] ?? 1));

  const hex = $derived(geom.hex.map((p) => `${cx + p.x * scale},${cy - p.y * scale}`).join(' '));

  const dims = $derived.by((): { name: string; shape: DimShape; label: DimLabel }[] => {
    const cr = geom.cornerRadius * scale;
    const hs = geom.socketHalfWidth * scale;
    return [
      {
        name: 'dk',
        label: labels.dk,
        shape: {
          kind: 'linear',
          dir: 'h',
          a: { x: cx - R, y: cy },
          b: { x: cx + R, y: cy },
          at: cy + R + FIRST_ROW,
        },
      },
      {
        name: 'e',
        label: labels.e,
        shape: {
          kind: 'linear',
          dir: 'h',
          a: { x: cx - cr, y: cy },
          b: { x: cx + cr, y: cy },
          at: cy - R - FIRST_ROW,
        },
      },
      {
        name: 's',
        label: labels.s,
        shape: {
          kind: 'linear',
          dir: 'v',
          a: { x: cx - cr / 2, y: cy - hs },
          b: { x: cx - cr / 2, y: cy + hs },
          at: cx - R - topSocketDim(screw, scale).offset,
        },
      },
    ];
  });
</script>

<svg {width} {height} viewBox="0 0 {width} {height}" role="img" aria-label="Top view">
  <line class="centre" x1={cx - R - 8} y1={cy} x2={cx + R + 8} y2={cy} />
  <line class="centre" x1={cx} y1={cy - R - 8} x2={cx} y2={cy + R + 8} />
  <defs>
    <!-- Lit from the top left, like the front view. -->
    <radialGradient id="{uid}-face" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" class="m-light" />
      <stop offset="0.55" class="m-mid" />
      <stop offset="1" class="m-dark" />
    </radialGradient>
    <linearGradient id="{uid}-socket" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="s-dark" />
      <stop offset="1" class="s-light" />
    </linearGradient>
  </defs>
  <circle {cx} {cy} r={R} fill="url(#{uid}-face)" />
  <polygon points={hex} fill="url(#{uid}-socket)" />
  <circle class="visible" {cx} {cy} r={R} />
  {#each geom.circles as r, i (i)}
    <circle class="visible" {cx} {cy} r={r * scale} />
  {/each}
  <polygon class="visible" points={hex} />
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
    --s-dark: #2a2d31;
    --s-light: #5a5f66;
  }

  @media (prefers-color-scheme: dark) {
    svg {
      --m-light: #7a808a;
      --m-mid: #555a62;
      --m-dark: #3a3e44;
      --s-dark: #111214;
      --s-light: #2c2f34;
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
  .s-dark {
    stop-color: var(--s-dark);
  }
  .s-light {
    stop-color: var(--s-light);
  }

  .visible,
  .centre {
    fill: none;
    stroke: var(--text-primary);
    stroke-linejoin: round;
  }

  .visible {
    stroke-width: 1.5;
  }

  .centre {
    stroke: var(--text-secondary);
    stroke-width: 0.6;
    stroke-dasharray: 12 3 2 3;
  }
</style>
