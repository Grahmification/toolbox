<script lang="ts" module>
  /** A point in px, SVG coordinates (y down). */
  export interface Pt {
    readonly x: number;
    readonly y: number;
  }

  /**
   * What a dimension measures, in px:
   * - `linear`: the horizontal (`h`) or vertical (`v`) distance between features `a` and `b`,
   *   with the dimension line at y = `at` (h) or x = `at` (v). The label is horizontal, in a gap
   *   in the line if it fits, otherwise beside the line on the side away from the features, or
   *   with `labelSide: 'end'` (horizontal only) on the line past the right arrow.
   * - `angle`: an arc centred on `center` from angle `from` to `to` (degrees, anticlockwise from
   *   +x as seen on screen), with extension lines from features `a` and `b` on the two legs.
   * - `level`: a horizontal line from feature `from` to x = `to`, with the label past its end. For
   *   diameters whose axis is outside the drawing.
   * - `leader`: an arrow pointing at `at` from `to`, below it, with the label under `to`. For radii.
   */
  export type DimShape =
    | {
        readonly kind: 'linear';
        readonly dir: 'h' | 'v';
        readonly a: Pt;
        readonly b: Pt;
        readonly at: number;
        readonly labelSide?: 'end';
      }
    | {
        readonly kind: 'angle';
        readonly center: Pt;
        readonly radius: number;
        readonly from: number;
        readonly to: number;
        readonly a: Pt;
        readonly b: Pt;
      }
    | { readonly kind: 'leader'; readonly at: Pt; readonly to: Pt }
    | { readonly kind: 'level'; readonly from: Pt; readonly to: number };
</script>

<script lang="ts">
  import {
    ARROW,
    ARROW_HALF_WIDTH,
    ASCENT,
    DESCENT,
    DEV_SPACE,
    EXT_GAP,
    EXT_OVER,
    FONT,
    LABEL_GAP,
    SMALL_FONT,
    SYMBOL_SPACE,
    TEXT_PAD,
    arrowsInside,
    endTail,
    fitsInLine,
    estimateWidths,
    labelWidth,
    type DimLabel,
  } from './dimensionStyle';

  interface Props {
    shape: DimShape;
    label: DimLabel;
    /** Identifies the dimension for highlighting, e.g. `dk`. */
    name: string;
    /** Name of the highlighted dimension, if any. */
    active?: string | null;
    /** Called with this dimension's name on hover, and null when the pointer leaves. */
    onactive?: (name: string | null) => void;
  }

  let { shape, label, name, active = null, onactive }: Props = $props();

  type Line = readonly [Pt, Pt];
  type Align = 'start' | 'middle' | 'end';

  const add = (p: Pt, v: Pt, k = 1): Pt => ({ x: p.x + v.x * k, y: p.y + v.y * k });

  /** Arrowhead with its tip at `p`, pointing along the unit vector `u`. */
  function arrow(p: Pt, u: Pt): string {
    const back = add(p, u, -ARROW);
    const n = { x: -u.y, y: u.x };
    const l = add(back, n, ARROW_HALF_WIDTH);
    const r = add(back, n, -ARROW_HALF_WIDTH);
    return `M${p.x} ${p.y}L${l.x} ${l.y}L${r.x} ${r.y}Z`;
  }

  /** Extension line from feature `p` towards `q`, leaving a gap at the feature and running past `q`. */
  function extension(p: Pt, q: Pt): Line | null {
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    if (len <= EXT_GAP) return null;
    const u = { x: (q.x - p.x) / len, y: (q.y - p.y) / len };
    return [add(p, u, EXT_GAP), add(q, u, EXT_OVER)];
  }

  interface Drawn {
    /** Dimension line as an SVG path. */
    path: string;
    extensions: Line[];
    arrows: string[];
    /** Label baseline anchor. */
    labelAt: Pt;
    align: Align;
  }

  /** Baseline offset that centres a label's height on a point. */
  const MIDDLE = (ASCENT - DESCENT) / 2;

  /**
   * ANSI style: text is always horizontal. It sits in a gap in the dimension line when it fits,
   * otherwise beside the line on the side away from the features.
   */
  function linear(
    dir: 'h' | 'v',
    a: Pt,
    b: Pt,
    at: number,
    labelW: number,
    labelSide?: 'end',
  ): Drawn {
    // Work in (along, across) coordinates: along the dimension line, and across it.
    const along = (p: Pt) => (dir === 'h' ? p.x : p.y);
    const across = (p: Pt) => (dir === 'h' ? p.y : p.x);
    const pt = (u: number, v: number): Pt => (dir === 'h' ? { x: u, y: v } : { x: v, y: u });
    const segment = (u1: number, u2: number) => {
      const p = pt(u1, at);
      const q = pt(u2, at);
      return `M${p.x} ${p.y}L${q.x} ${q.y}`;
    };

    const u1 = Math.min(along(a), along(b));
    const u2 = Math.max(along(a), along(b));
    const mid = (u1 + u2) / 2;
    const extensions = [a, b]
      .map((p) => extension(p, pt(along(p), at)))
      .filter((line): line is Line => line !== null);

    // The label's extent along the line.
    const size = dir === 'h' ? labelW : ASCENT + DESCENT;
    if (fitsInLine(u2 - u1, size)) {
      const half = size / 2 + TEXT_PAD;
      return {
        path: segment(u1, mid - half) + segment(mid + half, u2),
        extensions,
        arrows: [arrow(pt(u1, at), pt(-1, 0)), arrow(pt(u2, at), pt(1, 0))],
        labelAt: dir === 'h' ? { x: mid, y: at + MIDDLE } : { x: at, y: mid + MIDDLE },
        align: 'middle',
      };
    }

    // Arrows inside if they fit, otherwise outside pointing in.
    const inside = arrowsInside(u2 - u1);
    const lead = inside ? 0 : ARROW + 8;
    const sign = inside ? 1 : -1;
    const away = Math.sign(at - (across(a) + across(b)) / 2) || -1;
    const arrows = [arrow(pt(u1, at), pt(-sign, 0)), arrow(pt(u2, at), pt(sign, 0))];
    if (dir === 'h' && labelSide === 'end') {
      // The line runs on past the right arrow, with the label on it.
      const tail = endTail(u2 - u1);
      return {
        path: segment(u1 - lead, u2 + tail),
        extensions,
        arrows,
        labelAt: { x: u2 + tail + TEXT_PAD, y: at + MIDDLE },
        align: 'start',
      };
    }
    let labelAt: Pt;
    let align: Align = 'middle';
    if (dir === 'h') {
      labelAt = { x: mid, y: away < 0 ? at - LABEL_GAP - DESCENT : at + LABEL_GAP + ASCENT };
    } else {
      labelAt = { x: at + away * LABEL_GAP, y: mid + MIDDLE };
      align = away < 0 ? 'end' : 'start';
    }
    return { path: segment(u1 - lead, u2 + lead), extensions, arrows, labelAt, align };
  }

  function angle(center: Pt, radius: number, from: number, to: number, a: Pt, b: Pt): Drawn {
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const at = (deg: number, r = radius): Pt => ({
      x: center.x + r * Math.cos(rad(deg)),
      y: center.y - r * Math.sin(rad(deg)),
    });
    // Unit tangent in the direction of increasing angle.
    const tangent = (deg: number): Pt => ({ x: -Math.sin(rad(deg)), y: -Math.cos(rad(deg)) });
    const p1 = at(from);
    const p2 = at(to);
    const large = to - from > 180 ? 1 : 0;
    const extensions = [extension(a, p1), extension(b, p2)].filter(
      (line): line is Line => line !== null,
    );
    const mid = (from + to) / 2;
    const cos = Math.cos(rad(mid));
    const align = cos < -0.3 ? 'end' : cos > 0.3 ? 'start' : 'middle';
    // Above or below the arc, the label has to clear it by half its height as well.
    const clear = align === 'middle' ? (ASCENT + DESCENT) / 2 : 0;
    const labelPt = at(mid, radius + LABEL_GAP + clear);
    return {
      path: `M${p1.x} ${p1.y}A${radius} ${radius} 0 ${large} 0 ${p2.x} ${p2.y}`,
      extensions,
      arrows: [arrow(p1, add({ x: 0, y: 0 }, tangent(from), -1)), arrow(p2, tangent(to))],
      // Centre the text height on the arc's midpoint.
      labelAt: { x: labelPt.x, y: labelPt.y + MIDDLE - 1 },
      align,
    };
  }

  function leader(at: Pt, to: Pt): Drawn {
    const length = Math.hypot(at.x - to.x, at.y - to.y);
    return {
      path: `M${to.x} ${to.y}L${at.x} ${at.y}`,
      extensions: [],
      arrows: [arrow(at, { x: (at.x - to.x) / length, y: (at.y - to.y) / length })],
      labelAt: { x: to.x, y: to.y + LABEL_GAP + ASCENT - DESCENT },
      align: 'middle',
    };
  }

  function level(from: Pt, to: number): Drawn {
    const side = to < from.x ? -1 : 1;
    return {
      path: `M${from.x} ${from.y}H${to}`,
      extensions: [],
      arrows: [],
      labelAt: { x: to + side * LABEL_GAP, y: from.y + MIDDLE },
      align: side < 0 ? 'end' : 'start',
    };
  }

  // Label layout: symbol, value, then the deviations stacked upper over lower. The pieces are
  // measured once rendered; until then their widths are estimated.
  let symbolEl: SVGTextElement | undefined = $state();
  let mainEl: SVGTextElement | undefined = $state();
  let upperEl: SVGTextElement | undefined = $state();
  let lowerEl: SVGTextElement | undefined = $state();
  let measured: { symbol: number; main: number; dev: number } | null = $state(null);

  // The label's text, so the pieces are re-measured whenever it changes.
  const text = $derived(
    [label.symbol, label.parts.main, label.parts.upper, label.parts.lower].join('|'),
  );

  $effect(() => {
    if (!text || !mainEl) return;
    measured = {
      symbol: symbolEl?.getComputedTextLength() ?? 0,
      main: mainEl.getComputedTextLength(),
      dev: Math.max(upperEl?.getComputedTextLength() ?? 0, lowerEl?.getComputedTextLength() ?? 0),
    };
  });

  const widths = $derived(measured ?? estimateWidths(label));
  const total = $derived(labelWidth(widths));
  const mainX = $derived(widths.symbol ? widths.symbol + SYMBOL_SPACE : 0);
  const devX = $derived(mainX + widths.main + DEV_SPACE);
  const drawn = $derived(
    shape.kind === 'linear'
      ? linear(shape.dir, shape.a, shape.b, shape.at, total, shape.labelSide)
      : shape.kind === 'level'
        ? level(shape.from, shape.to)
        : shape.kind === 'leader'
          ? leader(shape.at, shape.to)
          : angle(shape.center, shape.radius, shape.from, shape.to, shape.a, shape.b),
  );

  const offset = $derived(
    drawn.align === 'middle' ? -total / 2 : drawn.align === 'end' ? -total : 0,
  );
</script>

<g
  class="dim"
  class:active={active === name}
  role="presentation"
  onpointerenter={() => onactive?.(name)}
  onpointerleave={() => onactive?.(null)}
>
  {#each drawn.extensions as [p, q], i (i)}
    <line class="ext" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
  {/each}
  <path class="line" d={drawn.path} />
  <path class="hit" d={drawn.path} />
  {#each drawn.arrows as d, i (i)}
    <path class="arrow" {d} />
  {/each}
  <g transform="translate({drawn.labelAt.x} {drawn.labelAt.y})">
    <g transform="translate({offset} 0)">
      <rect class="hit-box" x={-2} y={-ASCENT} width={total + 4} height={ASCENT + DESCENT} />
      {#if label.symbol}
        <text class="symbol" bind:this={symbolEl} font-size={FONT}>
          {label.symbol[0]}<tspan font-size={SMALL_FONT} dy="2">{label.symbol.slice(1)}</tspan>
        </text>
      {/if}
      <text bind:this={mainEl} x={mainX} font-size={FONT}>{label.parts.main}</text>
      {#if label.parts.upper !== undefined}
        <text bind:this={upperEl} x={devX} y={-6} font-size={SMALL_FONT}>{label.parts.upper}</text>
        <text bind:this={lowerEl} x={devX} y={4} font-size={SMALL_FONT}>{label.parts.lower}</text>
      {/if}
    </g>
  </g>
</g>

<style>
  .dim {
    color: var(--accent);
  }

  .dim.active {
    color: var(--highlight);
  }

  .line,
  .ext {
    fill: none;
    stroke: currentColor;
    stroke-width: 0.75;
  }

  .active .line,
  .active .ext {
    stroke-width: 1.25;
  }

  .arrow {
    fill: currentColor;
  }

  text {
    fill: currentColor;
    font-variant-numeric: tabular-nums;
  }

  .symbol {
    font-style: italic;
  }

  /* Invisible targets that make thin lines and labels easier to hover. */
  .hit {
    fill: none;
    stroke: transparent;
    stroke-width: 10;
  }

  .hit-box {
    fill: transparent;
  }
</style>
