<script lang="ts">
  // Front view: the screw from the side, head on the left, with its dimensions.
  import { drawValue } from '../../../lib/dims/dim';
  import Dimension, { type DimShape, type Pt } from '../../../lib/drawing/Dimension.svelte';
  import { FIRST_ROW, ROW, verticalDim, type DimLabel } from '../../../lib/drawing/dimensionStyle';
  import type { ScrewSize, ScrewType } from '../data';
  import { buttonDome, frontGeometry, outlineRadius, type Point, type Run } from './geometry';
  import {
    angleArc,
    cutX,
    CUT_GAP,
    headTopEdge,
    screwLabels,
    type Pads,
    threadSpan,
  } from './layout';

  interface Props {
    type: ScrewType;
    screw: ScrewSize;
    /** Nominal length, mm. */
    l: number;
    /** px per mm. */
    scale: number;
    pads: Pads;
    /** Piece cut out to shorten a long screw (mm), or null. */
    cut?: Run | null;
    active?: string | null;
    onactive?: (name: string | null) => void;
  }

  let { type, screw, l, scale, pads, cut = null, active = null, onactive }: Props = $props();

  // Unique ids for the gradients and clip path, since several drawings can be on one page.
  const uid = $props.id();

  const geom = $derived(frontGeometry(type, screw, l));
  const ref = $derived(geom.ref);
  const rk = $derived(ref.headRadius);

  // mm (y up, from the axis) to px (y down). The body is drawn whole with BX; for a shortened
  // screw it's drawn twice, each copy clipped to one side of the cut and the far one shifted
  // left. Dimensions and the centre line use X, which skips the cut.
  const BX = (x: number) => pads.left + x * scale;
  const X = (x: number) => pads.left + cutX(x, scale, cut);
  const Y = (y: number) => pads.top + (rk - y) * scale;
  const P = (p: Point): Pt => ({ x: X(p.x), y: Y(p.y) });
  const BP = (p: Point): Pt => ({ x: BX(p.x), y: Y(p.y) });
  const points = (ps: readonly Point[]) => ps.map((p) => `${BX(p.x)},${Y(p.y)}`).join(' ');

  // Shading: the body is cut into slices along the axis, each shaded as a cylinder of its own
  // radius and clipped to the outline, so the highlight follows cones, domes and chamfers. Only
  // the head and tip change radius; the shank between them is one slice. The threaded part is a
  // little darker, with slanted lines one pitch apart where they're big enough to see.
  const HEAD_SLICES = 48;
  const TIP_SLICES = 6;

  const slices = $derived.by(() => {
    const headEnd = ref.headBottom + (type === 'din7991' ? 0 : drawValue(screw.r));
    const tipStart = ref.tip - (ref.majorRadius - ref.minorRadius);
    const out: { x0: number; x1: number; r: number }[] = [];
    const slice = (x0: number, x1: number) =>
      out.push({
        x0,
        x1,
        r: Math.max(outlineRadius(geom.outline, x0), outlineRadius(geom.outline, x1)),
      });
    const sliceRange = (from: number, to: number, n: number) => {
      for (let i = 0; i < n; i++)
        slice(from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n);
    };
    sliceRange(0, headEnd, HEAD_SLICES);
    out.push({ x0: headEnd, x1: tipStart, r: ref.majorRadius });
    sliceRange(tipStart, ref.tip, TIP_SLICES);
    return out;
  });

  const threadStart = $derived(geom.thread[0]?.[0].x ?? ref.tip);
  const threadLines = $derived.by(() => {
    const p = screw.pitch;
    if (p * scale < 4) return [];
    const rd = ref.majorRadius;
    const lines: [Pt, Pt][] = [];
    for (let x = threadStart; x < ref.tip; x += p) {
      lines.push([BP({ x, y: rd }), BP({ x: x + p / 2, y: -rd })]);
    }
    return lines;
  });

  const width = $derived(X(ref.tip) + pads.right);
  const height = $derived(pads.top + 2 * rk * scale + pads.bottom);

  // Break lines for a shortened screw: a thin S-shaped wave across the shank at the end of each
  // piece. Each piece is clipped along the same wave.
  const cutLines = $derived.by(() => {
    if (!cut) return null;
    const top = Y(ref.majorRadius);
    const h = 2 * ref.majorRadius * scale;
    const amp = Math.min(3, h * 0.12);
    const wave = (x0: number) =>
      Array.from({ length: 17 }, (_, i) => ({
        x: x0 + amp * Math.sin((2 * Math.PI * i) / 16),
        y: top + (h * i) / 16,
      }));
    const left = wave(BX(cut.from));
    const right = wave(BX(cut.from) + CUT_GAP);
    const far = 1e5;
    const clip = (edge: Pt[], outside: number) =>
      [
        { x: outside, y: -far },
        { x: edge[0]!.x, y: -far },
        ...edge,
        { x: edge.at(-1)!.x, y: far },
        { x: outside, y: far },
      ]
        .map((p) => `${p.x},${p.y}`)
        .join(' ');
    return {
      left,
      right,
      leftClip: clip(left, -far),
      rightClip: clip(right, far),
      shift: X(cut.to) - BX(cut.to),
    };
  });
  const line = (ps: readonly Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(' ');

  const labels = $derived(screwLabels(type, screw, l));

  const dims = $derived.by(() => {
    const k = ref.headBottom;
    const countersunk = type === 'din7991';
    const topY = headTopEdge(type, screw);
    const row1 = Y(rk) - FIRST_ROW;
    const row2 = row1 - ROW;
    const chamferX = ref.tip - (ref.majorRadius - ref.minorRadius);
    const tipPt = P({ x: ref.tip, y: ref.minorRadius });
    const lStart = countersunk ? P({ x: 0, y: rk }) : P({ x: k, y: rk });

    const list: { name: string; shape: DimShape; label: DimLabel }[] = [
      {
        name: 'k',
        label: labels.k,
        shape: {
          kind: 'linear',
          dir: 'h',
          a: P({ x: 0, y: topY }),
          b: P({ x: k, y: countersunk ? ref.majorRadius : rk }),
          at: row1,
          labelSide: 'end',
        },
      },
      {
        name: 'l',
        label: labels.l,
        shape: { kind: 'linear', dir: 'h', a: lStart, b: tipPt, at: row2 },
      },
      {
        name: 't',
        label: labels.t,
        shape: {
          kind: 'linear',
          dir: 'h',
          a: P({ x: 0, y: -topY }),
          b: P({ x: ref.socketDepth, y: -ref.socketHalfWidth }),
          at: Y(-rk) + FIRST_ROW,
          labelSide: 'end',
        },
      },
      {
        name: 'd',
        label: labels.d,
        shape: {
          kind: 'linear',
          dir: 'v',
          a: P({ x: chamferX, y: ref.majorRadius }),
          b: P({ x: chamferX, y: -ref.majorRadius }),
          at: X(ref.tip) + verticalDim(labels.d, threadSpan(screw, scale)).offset,
        },
      },
    ];
    if (ref.threadEnd !== null) {
      list.push({
        name: 'b',
        label: labels.b,
        shape: {
          kind: 'linear',
          dir: 'h',
          a: P({ x: ref.threadEnd, y: ref.majorRadius }),
          b: tipPt,
          at: row1,
        },
      });
    }
    if (labels.angle) {
      const arc = angleArc(screw, scale);
      const c = drawValue(screw.c ?? { nom: 0 });
      list.push({
        name: 'angle',
        label: labels.angle,
        shape: {
          kind: 'angle',
          center: P({ x: arc.apexX, y: 0 }),
          radius: arc.radius,
          from: 135,
          to: 225,
          a: P({ x: c, y: rk }),
          b: P({ x: c, y: -rk }),
        },
      });
    }
    return list;
  });
</script>

{#snippet body()}
  <g clip-path="url(#{uid}-clip)">
    {#each slices as slice, i (i)}
      <rect
        x={BX(slice.x0) - 0.3}
        y={Y(slice.r)}
        width={(slice.x1 - slice.x0) * scale + 0.6}
        height={2 * slice.r * scale}
        fill="url(#{uid}-metal)"
      />
    {/each}
    {#if type === 'iso7380-1'}
      <rect
        x={BX(0)}
        y={Y(rk)}
        width={buttonDome(screw).edgeX * scale}
        height={2 * rk * scale}
        fill="url(#{uid}-rim)"
      />
    {:else if type === 'din7991'}
      <!-- The cone faces the shank, away from the light. -->
      {@const c = drawValue(screw.c ?? { nom: 0 })}
      <rect
        class="cone-shade"
        x={BX(c)}
        y={Y(rk)}
        width={(ref.headBottom - c) * scale}
        height={2 * rk * scale}
      />
    {/if}
    <rect
      class="thread-shade"
      x={BX(threadStart)}
      y={Y(ref.majorRadius)}
      width={(ref.tip - threadStart) * scale}
      height={2 * ref.majorRadius * scale}
    />
    {#each threadLines as [p, q], i (i)}
      <line class="thread-line" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
    {/each}
  </g>
  <polygon class="visible" points={points(geom.outline)} />
  {#each geom.edges as [p, q], i (i)}
    <line class="visible" x1={BX(p.x)} y1={Y(p.y)} x2={BX(q.x)} y2={Y(q.y)} />
  {/each}
  {#each geom.thread as [p, q], i (i)}
    <line class="thin" x1={BX(p.x)} y1={Y(p.y)} x2={BX(q.x)} y2={Y(q.y)} />
  {/each}
  {#each geom.socket as socketLine, i (i)}
    <polyline class="hidden" points={points(socketLine)} />
  {/each}
{/snippet}

<svg {width} {height} viewBox="0 0 {width} {height}" role="img" aria-label="Front view">
  <defs>
    <!-- Metal, lit from above: stretched over each slice's own diameter. -->
    <linearGradient id="{uid}-metal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="m-edge" />
      <stop offset="0.28" class="m-light" />
      <stop offset="0.6" class="m-mid" />
      <stop offset="1" class="m-dark" />
    </linearGradient>
    <!-- Button dome: darker towards its rim at the head top, where it turns away. -->
    <linearGradient id="{uid}-rim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0.45" />
      <stop offset="1" stop-color="#000" stop-opacity="0" />
    </linearGradient>
    <clipPath id="{uid}-clip">
      <polygon points={points(geom.outline)} />
    </clipPath>
    {#if cutLines}
      <clipPath id="{uid}-left">
        <polygon points={cutLines.leftClip} />
      </clipPath>
      <clipPath id="{uid}-right">
        <polygon points={cutLines.rightClip} />
      </clipPath>
    {/if}
  </defs>
  {#if cutLines}
    <g clip-path="url(#{uid}-left)">{@render body()}</g>
    <g clip-path="url(#{uid}-right)">
      <g transform="translate({cutLines.shift} 0)">{@render body()}</g>
    </g>
    <polyline class="thin" points={line(cutLines.left)} />
    <polyline class="thin" points={line(cutLines.right)} />
  {:else}
    {@render body()}
  {/if}
  <line class="centre" x1={X(0) - 8} y1={Y(0)} x2={X(ref.tip) + 8} y2={Y(0)} />
  {#each dims as dim (dim.name)}
    <Dimension {...dim} {active} {onactive} />
  {/each}
</svg>

<style>
  svg {
    display: block;
    overflow: visible;
    --m-edge: #8d939b;
    --m-light: #f1f3f5;
    --m-mid: #c3c8ce;
    --m-dark: #7d838b;
  }

  @media (prefers-color-scheme: dark) {
    svg {
      --m-edge: #3a3e44;
      --m-light: #7a808a;
      --m-mid: #555a62;
      --m-dark: #2c2f34;
    }
  }

  .m-edge {
    stop-color: var(--m-edge);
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

  .cone-shade {
    fill: #000;
    opacity: 0.12;
  }

  .thread-shade {
    fill: #000;
    opacity: 0.12;
  }

  .thread-line {
    stroke: #000;
    stroke-width: 0.6;
    opacity: 0.25;
  }

  .visible,
  .thin,
  .hidden,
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
