<script lang="ts">
  // Both views at a common scale that fits the available width: top view on the left, front
  // view on the right, sharing the axis. They stack on narrow screens.
  import type { ScrewSize, ScrewType } from '../data';
  import FrontView from './FrontView.svelte';
  import { drawingLayout } from './layout';
  import TopView from './TopView.svelte';

  interface Props {
    type: ScrewType;
    screw: ScrewSize;
    /** Nominal length, mm. */
    l: number;
    /** Name of the highlighted dimension, if any. */
    active?: string | null;
    onactive?: (name: string | null) => void;
  }

  let { type, screw, l, active = null, onactive }: Props = $props();

  const GAP = 24;

  let width = $state(0);
  const layout = $derived(width > 0 ? drawingLayout(type, screw, l, width, { gap: GAP }) : null);
</script>

<div class="drawing">
  <!-- Width is measured on an empty element: measuring .drawing itself would trigger "ResizeObserver
       loop" errors, because its height changes as the views re-render inside the observer callback. -->
  <div class="sizer" bind:clientWidth={width}></div>
  {#if layout}
    <div class="views" class:stacked={layout.stacked} style:gap="{GAP}px">
      <TopView {type} {screw} scale={layout.scale} pads={layout.top} {active} {onactive} />
      <FrontView
        {type}
        {screw}
        {l}
        scale={layout.scale}
        pads={layout.front}
        cut={layout.cut}
        {active}
        {onactive}
      />
    </div>
  {/if}
</div>

<style>
  .sizer {
    height: 0;
  }

  .views {
    display: flex;
    justify-content: center;
    align-items: flex-start;
  }

  .views.stacked {
    flex-direction: column;
    align-items: center;
  }
</style>
